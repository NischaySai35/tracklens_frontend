import { useState, useEffect } from 'react';
import { Search, Plus } from 'lucide-react';
import {
  pb,
  Expense,
  UserIncome,
  EXPENSE_CATEGORIES,
  EXPENSE_CATEGORY_DISPLAY,
  normalizeExpenseCategory,
  getExpenseCategoryDisplay
} from '../lib/pocketbase';
import { useUser } from '../context/UserContext';

export function ExpensePage() {
  const { currentUser } = useUser();
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [income, setIncome] = useState<UserIncome | null>(null);
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState<string>(EXPENSE_CATEGORIES[0]);
  const [note, setNote] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (currentUser) {
      loadData();
    }
  }, [currentUser]);

  const loadData = async () => {
    if (!currentUser) return;

    try {
      const expenseRecords = await pb.collection('expenses').getFullList({
        filter: `user_id="${currentUser.id}"`,
        sort: '-date',
        requestKey: `load-expenses-${currentUser.id}`
      });
      setExpenses(expenseRecords as unknown as Expense[]);

      const incomeRecords = await pb.collection('user_income').getFullList({
        filter: `user_id="${currentUser.id}"`,
        requestKey: `load-income-${currentUser.id}`
      });
      if (incomeRecords.length > 0) {
        setIncome(incomeRecords[0] as unknown as UserIncome);
      }
    } catch (error: any) {
      // Ignore cancellation errors (status 0)
      if (error.status === 0) {
        return; // Request was cancelled, ignore it
      }
      console.error('Error loading data:', error);
    }
  };

  const handleAddExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || !amount) return;

    setLoading(true);
    try {
      await pb.collection('expenses').create({
        user_id: currentUser.id,
        amount: parseFloat(amount),
        category,
        note: note || '',
        date: new Date().toISOString().split('T')[0]
      });

      setAmount('');
      setNote('');
      await loadData();
    } catch (error: any) {
      console.error('Error adding expense:', error);
      if (error.data) {
        console.error('Error details:', JSON.stringify(error.data, null, 2));
        // Show user-friendly error message
        const errorMessage = error.data?.category?.message || error.data?.message || error.message;
        alert(`Failed to add expense: ${errorMessage}`);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateIncome = async (newIncome: string) => {
    if (!currentUser || !newIncome) return;

    try {
      const existing = await pb.collection('user_income').getFirstListItem(
        `user_id="${currentUser.id}"`
      );

      await pb.collection('user_income').update(existing.id, {
        total_income: parseFloat(newIncome),
        updated_at: new Date().toISOString().split('T')[0]
      });
    } catch (error: any) {
      if (error.status === 404) {
        // Create if doesn't exist
        await pb.collection('user_income').create({
          user_id: currentUser.id,
          total_income: parseFloat(newIncome),
          updated_at: new Date().toISOString().split('T')[0]
        });
      } else {
        console.error('Error updating income:', error);
      }
    }

    await loadData();
  };

  const totalSpent = expenses.reduce((sum, exp) => sum + parseFloat(exp.amount.toString()), 0);
  const totalIncome = income?.total_income || 0;
  const remainingBalance = totalIncome - totalSpent;

  const categoryTotals = EXPENSE_CATEGORIES.map(cat => {
    const total = expenses
      .filter(exp => normalizeExpenseCategory(exp.category) === cat)
      .reduce((sum, exp) => sum + parseFloat(exp.amount.toString()), 0);
    return { category: cat, displayName: EXPENSE_CATEGORY_DISPLAY[cat] || cat, total };
  });

  const searchValue = searchTerm.toLowerCase();
  const filteredExpenses = expenses.filter(exp => {
    const categoryValue = normalizeExpenseCategory(exp.category).toLowerCase();
    const noteValue = (exp.note || '').toLowerCase();
    return (
      categoryValue.includes(searchValue) ||
      noteValue.includes(searchValue) ||
      exp.amount.toString().includes(searchTerm)
    );
  });

  const chartColors = [
    'bg-blue-500',
    'bg-emerald-500',
    'bg-amber-500',
    'bg-rose-500',
    'bg-purple-500',
    'bg-cyan-500',
    'bg-orange-500'
  ];

  return (
    <div className="flex-1 p-3 sm:p-4 lg:p-6 xl:p-8 overflow-auto">
      <div className="max-w-7xl mx-auto space-y-4 sm:space-y-6 lg:space-y-8">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 lg:gap-6">
          <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-lg lg:rounded-xl p-4 sm:p-5 lg:p-6 border border-blue-200">
            <div className="text-xs sm:text-sm font-medium text-blue-600 mb-1.5 sm:mb-2">Total Income</div>
            <div className="text-xl sm:text-2xl lg:text-3xl font-bold text-blue-900 mb-1.5 sm:mb-2">₹{totalIncome.toFixed(2)}</div>
            <input
              type="number"
              placeholder="Set income"
              onBlur={e => e.target.value && handleUpdateIncome(e.target.value)}
              className="w-full px-2 sm:px-3 py-1.5 sm:py-2 text-xs sm:text-sm border border-blue-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="bg-gradient-to-br from-emerald-50 to-emerald-100 rounded-lg lg:rounded-xl p-4 sm:p-5 lg:p-6 border border-emerald-200">
            <div className="text-xs sm:text-sm font-medium text-emerald-600 mb-1.5 sm:mb-2">Remaining Balance</div>
            <div className="text-xl sm:text-2xl lg:text-3xl font-bold text-emerald-900">₹{remainingBalance.toFixed(2)}</div>
          </div>

          <div className="bg-gradient-to-br from-rose-50 to-rose-100 rounded-lg lg:rounded-xl p-4 sm:p-5 lg:p-6 border border-rose-200">
            <div className="text-xs sm:text-sm font-medium text-rose-600 mb-1.5 sm:mb-2">Total Spent</div>
            <div className="text-xl sm:text-2xl lg:text-3xl font-bold text-rose-900">₹{totalSpent.toFixed(2)}</div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6 lg:gap-8">
          <div className="lg:col-span-2 bg-white rounded-lg lg:rounded-xl p-4 sm:p-5 lg:p-6 border border-gray-200">
            <h3 className="text-sm sm:text-base lg:text-lg font-semibold text-gray-800 mb-3 sm:mb-4">Category Spending</h3>
            <div className="space-y-2 sm:space-y-3">
              {categoryTotals.map((item, index) => {
                const percentage = totalSpent > 0 ? (item.total / totalSpent) * 100 : 0;
                return (
                  <div key={item.category}>
                    <div className="flex items-center justify-between mb-1">
                      <div className="flex items-center gap-1.5 sm:gap-2">
                        <div className={`w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full ${chartColors[index]}`} />
                        <span className="text-xs sm:text-sm font-medium text-gray-700">{item.displayName}</span>
                      </div>
                      <span className="text-xs sm:text-sm font-semibold text-gray-800">₹{item.total.toFixed(2)}</span>
                    </div>
                    <div className="w-full bg-gray-100 rounded-full h-1.5 sm:h-2">
                      <div
                        className={`h-1.5 sm:h-2 rounded-full ${chartColors[index]}`}
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="bg-white rounded-lg lg:rounded-xl p-4 sm:p-5 lg:p-6 border border-gray-200">
            <h3 className="text-sm sm:text-base lg:text-lg font-semibold text-gray-800 mb-3 sm:mb-4">Add Expense</h3>
            <form onSubmit={handleAddExpense} className="space-y-3 sm:space-y-4">
              <div>
                <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1.5 sm:mb-2">Amount</label>
                <input
                  type="number"
                  step="0.01"
                  value={amount}
                  onChange={e => setAmount(e.target.value)}
                  required
                  className="w-full px-3 sm:px-4 py-1.5 sm:py-2 text-xs sm:text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  placeholder="0.00"
                />
              </div>
              <div>
                <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1.5 sm:mb-2">Category</label>
                <select
                  value={category}
                  onChange={e => setCategory(e.target.value)}
                  className="w-full px-3 sm:px-4 py-1.5 sm:py-2 text-xs sm:text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  {EXPENSE_CATEGORIES.map(cat => (
                    <option key={cat} value={cat}>
                      {EXPENSE_CATEGORY_DISPLAY[cat] || cat}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1.5 sm:mb-2">Note (Optional)</label>
                <textarea
                  value={note}
                  onChange={e => setNote(e.target.value)}
                  className="w-full px-3 sm:px-4 py-1.5 sm:py-2 text-xs sm:text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 resize-none"
                  rows={3}
                  placeholder="Add a note..."
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full flex items-center justify-center gap-1.5 sm:gap-2 py-2 sm:py-2.5 lg:py-3 bg-emerald-500 text-white text-xs sm:text-sm font-medium rounded-lg hover:bg-emerald-600 transition-colors disabled:opacity-50"
              >
                <Plus className="w-4 h-4 sm:w-5 sm:h-5" />
                Add Expense
              </button>
            </form>
          </div>
        </div>

        <div className="bg-white rounded-lg lg:rounded-xl p-4 sm:p-5 lg:p-6 border border-gray-200">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-4 mb-3 sm:mb-4">
            <h3 className="text-sm sm:text-base lg:text-lg font-semibold text-gray-800">Recent Transactions</h3>
            <div className="relative w-full sm:w-auto">
              <Search className="absolute left-2 sm:left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 sm:w-4 sm:h-4 text-gray-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                placeholder="Search transactions..."
                className="w-full sm:w-auto pl-8 sm:pl-10 pr-3 sm:pr-4 py-1.5 sm:py-2 text-xs sm:text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="text-left py-2 sm:py-3 px-2 sm:px-4 text-xs sm:text-sm font-semibold text-gray-700">Date</th>
                  <th className="text-left py-2 sm:py-3 px-2 sm:px-4 text-xs sm:text-sm font-semibold text-gray-700">Category</th>
                  <th className="text-left py-2 sm:py-3 px-2 sm:px-4 text-xs sm:text-sm font-semibold text-gray-700 hidden sm:table-cell">Note</th>
                  <th className="text-right py-2 sm:py-3 px-2 sm:px-4 text-xs sm:text-sm font-semibold text-gray-700">Amount</th>
                </tr>
              </thead>
              <tbody>
                {filteredExpenses.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="text-center py-6 sm:py-8 text-xs sm:text-sm text-gray-500">
                      No transactions found
                    </td>
                  </tr>
                ) : (
                  filteredExpenses.map(expense => (
                    <tr key={expense.id} className="border-b border-gray-100 hover:bg-gray-50">
                      <td className="py-2 sm:py-3 px-2 sm:px-4 text-xs sm:text-sm text-gray-600">
                        {expense.date ? new Date(expense.date).toLocaleDateString() : new Date(expense.created).toLocaleDateString()}
                      </td>
                      <td className="py-2 sm:py-3 px-2 sm:px-4 text-xs sm:text-sm text-gray-800 font-medium">
                        {getExpenseCategoryDisplay(expense.category)}
                      </td>
                      <td className="py-2 sm:py-3 px-2 sm:px-4 text-xs sm:text-sm text-gray-600 hidden sm:table-cell">{expense.note || '-'}</td>
                      <td className="py-2 sm:py-3 px-2 sm:px-4 text-xs sm:text-sm font-semibold text-gray-800 text-right">
                        ₹{parseFloat(expense.amount.toString()).toFixed(2)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}