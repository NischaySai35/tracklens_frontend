import { useState, useEffect } from 'react';
import { Filter } from 'lucide-react';
import { PieChart, Pie, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Cell } from 'recharts';
import {
  pb,
  Expense,
  EXPENSE_CATEGORIES,
  EXPENSE_CATEGORY_DISPLAY,
  normalizeExpenseCategory
} from '../lib/pocketbase';
import { useUser } from '../context/UserContext';

type Timeframe = 'daily' | 'weekly' | 'monthly' | 'yearly';

export function AnalysisPage() {
  const { currentUser } = useUser();
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [timeframe, setTimeframe] = useState<Timeframe>('monthly');
  const [filteredExpenses, setFilteredExpenses] = useState<Expense[]>([]);

  useEffect(() => {
    if (currentUser) {
      loadExpenses();
    }
  }, [currentUser]);

  useEffect(() => {
    applyFilters();
  }, [expenses, selectedCategory, timeframe]);

  const loadExpenses = async () => {
    if (!currentUser) return;

    try {
      const records = await pb.collection('expenses').getFullList({
        filter: `user_id="${currentUser.id}"`,
        sort: '-date',
        requestKey: `load-expenses-analysis-${currentUser.id}`
      });
      setExpenses(records as unknown as Expense[]);
    } catch (error: any) {
      // Ignore cancellation errors (status 0)
      if (error.status === 0) {
        return; // Request was cancelled, ignore it
      }
      console.error('Error loading expenses:', error);
    }
  };

  const applyFilters = () => {
    let filtered = [...expenses];

    if (selectedCategory !== 'All') {
      filtered = filtered.filter(exp => normalizeExpenseCategory(exp.category) === selectedCategory);
    }

    const now = new Date();
    filtered = filtered.filter(exp => {
      const expDate = new Date(exp.date || exp.created);
      switch (timeframe) {
        case 'daily':
          return expDate.toDateString() === now.toDateString();
        case 'weekly':
          const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
          return expDate >= weekAgo;
        case 'monthly':
          return (
            expDate.getMonth() === now.getMonth() &&
            expDate.getFullYear() === now.getFullYear()
          );
        case 'yearly':
          return expDate.getFullYear() === now.getFullYear();
        default:
          return true;
      }
    });

    setFilteredExpenses(filtered);
  };

  const categoryAnalysis = EXPENSE_CATEGORIES.map(cat => {
    const categoryExpenses = filteredExpenses.filter(exp => normalizeExpenseCategory(exp.category) === cat);
    const total = categoryExpenses.reduce(
      (sum, exp) => sum + parseFloat(exp.amount.toString()),
      0
    );
    const count = categoryExpenses.length;
    return { category: cat, total, count };
  }).filter(item => item.total > 0);

  const grandTotal = categoryAnalysis.reduce((sum, item) => sum + item.total, 0);

  const pieChartData = categoryAnalysis.map(item => ({
    name: item.category,
    value: parseFloat(item.total.toFixed(2))
  }));

  const overallSpendingTrend = [];
  for (let i = 11; i >= 0; i--) {
    const now = new Date();
    const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const monthYear = date.toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
    const monthTotal = expenses
      .filter(exp => {
        const expDate = new Date(exp.date || exp.created);
        return expDate.getMonth() === date.getMonth() && expDate.getFullYear() === date.getFullYear();
      })
      .reduce((sum, exp) => sum + parseFloat(exp.amount.toString()), 0);
    overallSpendingTrend.push({ month: monthYear, spent: parseFloat(monthTotal.toFixed(2)) });
  }

  const COLORS = ['#10b981', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#06b6d4', '#6366f1'];

  const quickFilters: (string | typeof EXPENSE_CATEGORIES[number])[] = ['All', ...EXPENSE_CATEGORIES];

  return (
    <div className="flex-1 p-3 sm:p-4 lg:p-6 xl:p-8 overflow-auto">
      <div className="max-w-7xl mx-auto space-y-4 sm:space-y-6 lg:space-y-8">
        <div className="flex items-center justify-between">
          <h2 className="text-lg sm:text-xl lg:text-2xl font-bold text-gray-800">Spending Analysis</h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
          <div className="bg-white rounded-lg lg:rounded-xl p-4 sm:p-5 lg:p-6 border border-gray-200">
            <h3 className="text-sm sm:text-base lg:text-lg font-semibold text-gray-800 mb-3 sm:mb-4">Overall Spending Distribution</h3>
            {pieChartData.length === 0 ? (
              <div className="h-60 sm:h-72 lg:h-80 flex items-center justify-center text-xs sm:text-sm text-gray-500">
                No spending data available
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={240}>
                <PieChart>
                  <Pie
                    data={pieChartData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, value }) => `${name}: ₹${value}`}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {pieChartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value) => `₹${value.toFixed(2)}`} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>

          <div className="bg-white rounded-lg lg:rounded-xl p-4 sm:p-5 lg:p-6 border border-gray-200">
            <h3 className="text-sm sm:text-base lg:text-lg font-semibold text-gray-800 mb-3 sm:mb-4">Spending Trend (Last 12 Months)</h3>
            {overallSpendingTrend.every(d => d.spent === 0) ? (
              <div className="h-60 sm:h-72 lg:h-80 flex items-center justify-center text-xs sm:text-sm text-gray-500">
                No spending data available
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={240}>
                <LineChart data={overallSpendingTrend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis dataKey="month" stroke="#6b7280" fontSize={10} />
                  <YAxis stroke="#6b7280" fontSize={10} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#fff', border: '1px solid #e5e7eb', borderRadius: '8px', fontSize: '12px' }}
                    formatter={(value) => `₹${value.toFixed(2)}`}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Line
                    type="monotone"
                    dataKey="spent"
                    stroke="#ef4444"
                    strokeWidth={2}
                    dot={{ fill: '#ef4444', r: 3 }}
                    activeDot={{ r: 5 }}
                    name="Monthly Spending"
                  />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="bg-white rounded-lg lg:rounded-xl p-4 sm:p-5 lg:p-6 border border-gray-200">
          <div className="flex items-center gap-2 sm:gap-3 lg:gap-4 mb-4 sm:mb-6">
            <Filter className="w-4 h-4 sm:w-5 sm:h-5 text-gray-600" />
            <h3 className="text-sm sm:text-base lg:text-lg font-semibold text-gray-800">Filters</h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
            <div>
              <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1.5 sm:mb-2">Category</label>
              <select
                value={selectedCategory}
                onChange={e => setSelectedCategory(e.target.value)}
                className="w-full px-3 sm:px-4 py-1.5 sm:py-2 text-xs sm:text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <option value="All">All Categories</option>
                {EXPENSE_CATEGORIES.map(cat => (
                  <option key={cat} value={cat}>
                    {EXPENSE_CATEGORY_DISPLAY[cat] || cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1.5 sm:mb-2">Timeframe</label>
              <select
                value={timeframe}
                onChange={e => setTimeframe(e.target.value as Timeframe)}
                className="w-full px-3 sm:px-4 py-1.5 sm:py-2 text-xs sm:text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
                <option value="monthly">Monthly</option>
                <option value="yearly">Yearly</option>
              </select>
            </div>

            <div className="flex items-end">
              <button
                onClick={applyFilters}
                className="w-full py-1.5 sm:py-2 bg-emerald-500 text-white text-xs sm:text-sm font-medium rounded-lg hover:bg-emerald-600 transition-colors"
              >
                View
              </button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 sm:gap-6">
          <div className="lg:col-span-3 bg-white rounded-lg lg:rounded-xl p-4 sm:p-5 lg:p-6 border border-gray-200">
            <h3 className="text-sm sm:text-base lg:text-lg font-semibold text-gray-800 mb-3 sm:mb-4">
              Category Breakdown
              <span className="text-xs sm:text-sm font-normal text-gray-500 ml-1 sm:ml-2">
                ({filteredExpenses.length} transactions)
              </span>
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-200">
                    <th className="text-left py-2 sm:py-3 px-2 sm:px-4 text-xs sm:text-sm font-semibold text-gray-700">
                      Category
                    </th>
                    <th className="text-center py-2 sm:py-3 px-2 sm:px-4 text-xs sm:text-sm font-semibold text-gray-700">
                      Transactions
                    </th>
                    <th className="text-right py-2 sm:py-3 px-2 sm:px-4 text-xs sm:text-sm font-semibold text-gray-700">
                      Total Spent
                    </th>
                    <th className="text-right py-2 sm:py-3 px-2 sm:px-4 text-xs sm:text-sm font-semibold text-gray-700">
                      Percentage
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {categoryAnalysis.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="text-center py-6 sm:py-8 text-xs sm:text-sm text-gray-500">
                        No expenses found for selected filters
                      </td>
                    </tr>
                  ) : (
                    <>
                      {categoryAnalysis.map(item => {
                        const percentage = grandTotal > 0 ? (item.total / grandTotal) * 100 : 0;
                        return (
                          <tr key={item.category} className="border-b border-gray-100 hover:bg-gray-50">
                            <td className="py-2 sm:py-3 px-2 sm:px-4 text-xs sm:text-sm font-medium text-gray-800">
                              {EXPENSE_CATEGORY_DISPLAY[item.category] || item.category}
                            </td>
                            <td className="py-2 sm:py-3 px-2 sm:px-4 text-xs sm:text-sm text-gray-600 text-center">
                              {item.count}
                            </td>
                            <td className="py-2 sm:py-3 px-2 sm:px-4 text-xs sm:text-sm font-semibold text-gray-800 text-right">
                              ₹{item.total.toFixed(2)}
                            </td>
                            <td className="py-2 sm:py-3 px-2 sm:px-4 text-xs sm:text-sm text-gray-600 text-right">
                              {percentage.toFixed(1)}%
                            </td>
                          </tr>
                        );
                      })}
                      <tr className="bg-gray-50 font-semibold">
                        <td className="py-2 sm:py-3 px-2 sm:px-4 text-xs sm:text-sm text-gray-800">Total</td>
                        <td className="py-2 sm:py-3 px-2 sm:px-4 text-xs sm:text-sm text-gray-800 text-center">
                          {filteredExpenses.length}
                        </td>
                        <td className="py-2 sm:py-3 px-2 sm:px-4 text-xs sm:text-sm text-gray-800 text-right">
                          ₹{grandTotal.toFixed(2)}
                        </td>
                        <td className="py-2 sm:py-3 px-2 sm:px-4 text-xs sm:text-sm text-gray-800 text-right">100%</td>
                      </tr>
                    </>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="bg-white rounded-lg lg:rounded-xl p-4 sm:p-5 lg:p-6 border border-gray-200">
            <h3 className="text-sm sm:text-base lg:text-lg font-semibold text-gray-800 mb-3 sm:mb-4">Quick Filters</h3>
            <div className="space-y-1.5 sm:space-y-2">
              {quickFilters.map(filter => (
                <button
                  key={filter}
                  onClick={() => setSelectedCategory(filter)}
                  className={`w-full text-left px-3 sm:px-4 py-2 sm:py-2.5 lg:py-3 rounded-lg text-xs sm:text-sm font-medium transition-colors ${
                    selectedCategory === filter
                      ? 'bg-emerald-50 text-emerald-600 border border-emerald-200'
                      : 'bg-gray-50 text-gray-700 hover:bg-gray-100'
                  }`}
                >
                  {filter === 'All' ? 'All' : (EXPENSE_CATEGORY_DISPLAY[filter] || filter)}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}