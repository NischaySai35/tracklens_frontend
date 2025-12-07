import { useState, useEffect } from 'react';
import { Plus, Download, RefreshCw, Eye } from 'lucide-react';
import { PieChart, Pie, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Cell } from 'recharts';
import { pb, Investment, InvestmentInstallment } from '../lib/pocketbase';
import { useUser } from '../context/UserContext';

type InvestmentWithInstallments = Investment & {
  installments: InvestmentInstallment[];
  totalInvested: number;
  installmentCount: number;
};

export function InvestmentPage() {
  const { currentUser } = useUser();
  const [investments, setInvestments] = useState<InvestmentWithInstallments[]>([]);
  const [mode, setMode] = useState<'new' | 'existing'>('new');
  const [companyName, setCompanyName] = useState('');
  const [initialAmount, setInitialAmount] = useState('');
  const [selectedInvestment, setSelectedInvestment] = useState<string>('');
  const [installmentAmount, setInstallmentAmount] = useState('');
  const [loading, setLoading] = useState(false);
  const [viewingInvestment, setViewingInvestment] = useState<string | null>(null);

  useEffect(() => {
    if (currentUser) {
      loadInvestments();
    }
  }, [currentUser]);

  const loadInvestments = async () => {
    if (!currentUser) return;

    try {
      const investmentData = await pb.collection('investments').getFullList({
        filter: `user_id="${currentUser.id}"`,
        sort: '-id',
        requestKey: `load-investments-${currentUser.id}`
      });

      const investmentsWithDetails = await Promise.all(
        investmentData.map(async inv => {
          const installments = await pb.collection('investment_installments').getFullList({
            filter: `investment_id="${inv.id}"`,
            sort: '-date',
            requestKey: `load-installments-${inv.id}`
          });

          const totalInvested = installments.reduce(
            (sum, inst) => sum + parseFloat(inst.amount.toString()),
            0
          );

          return {
            ...inv,
            installments: installments as InvestmentInstallment[],
            totalInvested,
            installmentCount: installments.length
          };
        })
      );

      setInvestments(investmentsWithDetails as InvestmentWithInstallments[]);
    } catch (error: any) {
      // Ignore cancellation errors (status 0)
      if (error.status === 0) {
        return; // Request was cancelled, ignore it
      }
      console.error('Error loading investments:', error);
    }
  };

  const handleCreateInvestment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || !companyName || !initialAmount) return;

    setLoading(true);
    try {
      const investment = await pb.collection('investments').create({
        user_id: currentUser.id,
        company_name: companyName
      });

      await pb.collection('investment_installments').create({
        investment_id: investment.id,
        amount: parseFloat(initialAmount),
        date: new Date().toISOString().split('T')[0]
      });

      setCompanyName('');
      setInitialAmount('');
      await loadInvestments();
    } catch (error) {
      console.error('Error creating investment:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAddInstallment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedInvestment || !installmentAmount) return;

    setLoading(true);
    try {
      await pb.collection('investment_installments').create({
        investment_id: selectedInvestment,
        amount: parseFloat(installmentAmount),
        date: new Date().toISOString().split('T')[0]
      });

      setInstallmentAmount('');
      await loadInvestments();
    } catch (error) {
      console.error('Error adding installment:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleExport = () => {
    const csvContent = [
      ['Company Name', 'Total Invested', 'Number of Installments', 'Created Date'],
      ...investments.map(inv => [
        inv.company_name,
        inv.totalInvested.toFixed(2),
        inv.installmentCount.toString(),
        new Date(inv.created).toLocaleDateString()
      ])
    ]
      .map(row => row.join(','))
      .join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `investments_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
  };

  const viewedInvestment = investments.find(inv => inv.id === viewingInvestment);

  const totalInvested = investments.reduce((sum, inv) => sum + inv.totalInvested, 0);
  const now = new Date();
  const thisMonthInvestment = investments.reduce((sum, inv) => {
    const monthInvestment = inv.installments
      .filter(inst => {
        const instDate = new Date(inst.date);
        return instDate.getMonth() === now.getMonth() && instDate.getFullYear() === now.getFullYear();
      })
      .reduce((s, inst) => s + parseFloat(inst.amount.toString()), 0);
    return sum + monthInvestment;
  }, 0);

  const thisYearInvestment = investments.reduce((sum, inv) => {
    const yearInvestment = inv.installments
      .filter(inst => {
        const instDate = new Date(inst.date);
        return instDate.getFullYear() === now.getFullYear();
      })
      .reduce((s, inst) => s + parseFloat(inst.amount.toString()), 0);
    return sum + yearInvestment;
  }, 0);

  const pieChartData = investments.map(inv => ({
    name: inv.company_name,
    value: parseFloat(inv.totalInvested.toFixed(2))
  }));

  const monthlyData = [];
  for (let i = 11; i >= 0; i--) {
    const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const monthYear = date.toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
    const monthTotal = investments.reduce((sum, inv) => {
      const monthInv = inv.installments
        .filter(inst => {
          const instDate = new Date(inst.date);
          return instDate.getMonth() === date.getMonth() && instDate.getFullYear() === date.getFullYear();
        })
        .reduce((s, inst) => s + parseFloat(inst.amount.toString()), 0);
      return sum + monthInv;
    }, 0);
    monthlyData.push({ month: monthYear, invested: parseFloat(monthTotal.toFixed(2)) });
  }

  const COLORS = ['#10b981', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#06b6d4', '#6366f1'];

  return (
    <div className="flex-1 p-3 sm:p-4 lg:p-6 xl:p-8 overflow-auto">
      <div className="max-w-7xl mx-auto space-y-4 sm:space-y-6 lg:space-y-8">
        <div className="flex items-center justify-between">
          <h2 className="text-lg sm:text-xl lg:text-2xl font-bold text-gray-800">Investment Tracker</h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 lg:gap-6">
          <div className="bg-gradient-to-br from-emerald-50 to-emerald-100 rounded-lg lg:rounded-xl p-4 sm:p-5 lg:p-6 border border-emerald-200">
            <div className="text-xs sm:text-sm font-medium text-emerald-600 mb-1.5 sm:mb-2">Total Invested</div>
            <div className="text-xl sm:text-2xl lg:text-3xl font-bold text-emerald-900">₹{totalInvested.toFixed(2)}</div>
          </div>

          <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-lg lg:rounded-xl p-4 sm:p-5 lg:p-6 border border-blue-200">
            <div className="text-xs sm:text-sm font-medium text-blue-600 mb-1.5 sm:mb-2">This Month</div>
            <div className="text-xl sm:text-2xl lg:text-3xl font-bold text-blue-900">₹{thisMonthInvestment.toFixed(2)}</div>
          </div>

          <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-lg lg:rounded-xl p-4 sm:p-5 lg:p-6 border border-purple-200">
            <div className="text-xs sm:text-sm font-medium text-purple-600 mb-1.5 sm:mb-2">This Year</div>
            <div className="text-xl sm:text-2xl lg:text-3xl font-bold text-purple-900">₹{thisYearInvestment.toFixed(2)}</div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
          <div className="bg-white rounded-lg lg:rounded-xl p-4 sm:p-5 lg:p-6 border border-gray-200">
            <h3 className="text-sm sm:text-base lg:text-lg font-semibold text-gray-800 mb-3 sm:mb-4">Investment Distribution</h3>
            {pieChartData.length === 0 ? (
              <div className="h-60 sm:h-72 lg:h-80 flex items-center justify-center text-xs sm:text-sm text-gray-500">
                No investments yet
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
            <h3 className="text-sm sm:text-base lg:text-lg font-semibold text-gray-800 mb-3 sm:mb-4">Monthly Investment Trend</h3>
            {monthlyData.every(d => d.invested === 0) ? (
              <div className="h-60 sm:h-72 lg:h-80 flex items-center justify-center text-xs sm:text-sm text-gray-500">
                No investment data available
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={240}>
                <LineChart data={monthlyData}>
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
                    dataKey="invested"
                    stroke="#10b981"
                    strokeWidth={2}
                    dot={{ fill: '#10b981', r: 3 }}
                    activeDot={{ r: 5 }}
                    name="Monthly Investment"
                  />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6 lg:gap-8">
          <div className="lg:col-span-2 space-y-4 sm:space-y-6">
            <div className="bg-white rounded-lg lg:rounded-xl p-4 sm:p-5 lg:p-6 border border-gray-200">
              <div className="flex gap-2 mb-4 sm:mb-6">
                <button
                  onClick={() => setMode('new')}
                  className={`flex-1 py-1.5 sm:py-2 px-3 sm:px-4 rounded-lg text-xs sm:text-sm font-medium transition-colors ${
                    mode === 'new'
                      ? 'bg-emerald-500 text-white'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  Create New Investment
                </button>
                <button
                  onClick={() => setMode('existing')}
                  className={`flex-1 py-1.5 sm:py-2 px-3 sm:px-4 rounded-lg text-xs sm:text-sm font-medium transition-colors ${
                    mode === 'existing'
                      ? 'bg-emerald-500 text-white'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  Add to Existing
                </button>
              </div>

              {mode === 'new' ? (
                <form onSubmit={handleCreateInvestment} className="space-y-3 sm:space-y-4">
                  <div>
                    <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1.5 sm:mb-2">
                      Company Name
                    </label>
                    <input
                      type="text"
                      value={companyName}
                      onChange={e => setCompanyName(e.target.value)}
                      required
                      className="w-full px-3 sm:px-4 py-1.5 sm:py-2 text-xs sm:text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      placeholder="e.g., Tesla Inc."
                    />
                  </div>
                  <div>
                    <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1.5 sm:mb-2">
                      Initial Amount
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={initialAmount}
                      onChange={e => setInitialAmount(e.target.value)}
                      required
                      className="w-full px-3 sm:px-4 py-1.5 sm:py-2 text-xs sm:text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      placeholder="0.00"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full flex items-center justify-center gap-1.5 sm:gap-2 py-2 sm:py-2.5 lg:py-3 bg-emerald-500 text-white text-xs sm:text-sm font-medium rounded-lg hover:bg-emerald-600 transition-colors disabled:opacity-50"
                  >
                    <Plus className="w-4 h-4 sm:w-5 sm:h-5" />
                    Create Investment
                  </button>
                </form>
              ) : (
                <form onSubmit={handleAddInstallment} className="space-y-3 sm:space-y-4">
                  <div>
                    <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1.5 sm:mb-2">
                      Select Investment
                    </label>
                    <select
                      value={selectedInvestment}
                      onChange={e => setSelectedInvestment(e.target.value)}
                      required
                      className="w-full px-3 sm:px-4 py-1.5 sm:py-2 text-xs sm:text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    >
                      <option value="">Choose a company...</option>
                      {investments.map(inv => (
                        <option key={inv.id} value={inv.id}>
                          {inv.company_name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1.5 sm:mb-2">
                      Installment Amount
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={installmentAmount}
                      onChange={e => setInstallmentAmount(e.target.value)}
                      required
                      className="w-full px-3 sm:px-4 py-1.5 sm:py-2 text-xs sm:text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      placeholder="0.00"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={loading || !selectedInvestment}
                    className="w-full flex items-center justify-center gap-1.5 sm:gap-2 py-2 sm:py-2.5 lg:py-3 bg-emerald-500 text-white text-xs sm:text-sm font-medium rounded-lg hover:bg-emerald-600 transition-colors disabled:opacity-50"
                  >
                    <Plus className="w-4 h-4 sm:w-5 sm:h-5" />
                    Add Installment
                  </button>
                </form>
              )}
            </div>

            <div className="bg-white rounded-lg lg:rounded-xl p-4 sm:p-5 lg:p-6 border border-gray-200">
              <h3 className="text-sm sm:text-base lg:text-lg font-semibold text-gray-800 mb-3 sm:mb-4">Investment Portfolio</h3>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-gray-200">
                      <th className="text-left py-2 sm:py-3 px-2 sm:px-4 text-xs sm:text-sm font-semibold text-gray-700">
                        Company
                      </th>
                      <th className="text-right py-2 sm:py-3 px-2 sm:px-4 text-xs sm:text-sm font-semibold text-gray-700">
                        Total Invested
                      </th>
                      <th className="text-center py-2 sm:py-3 px-2 sm:px-4 text-xs sm:text-sm font-semibold text-gray-700">
                        Installments
                      </th>
                      <th className="text-center py-2 sm:py-3 px-2 sm:px-4 text-xs sm:text-sm font-semibold text-gray-700">
                        Action
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {investments.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="text-center py-6 sm:py-8 text-xs sm:text-sm text-gray-500">
                          No investments yet
                        </td>
                      </tr>
                    ) : (
                      investments.map(inv => (
                        <tr key={inv.id} className="border-b border-gray-100 hover:bg-gray-50">
                          <td className="py-2 sm:py-3 px-2 sm:px-4 text-xs sm:text-sm font-medium text-gray-800">
                            {inv.company_name}
                          </td>
                          <td className="py-2 sm:py-3 px-2 sm:px-4 text-xs sm:text-sm font-semibold text-gray-800 text-right">
                            ₹{inv.totalInvested.toFixed(2)}
                          </td>
                          <td className="py-2 sm:py-3 px-2 sm:px-4 text-xs sm:text-sm text-gray-600 text-center">
                            {inv.installmentCount}
                          </td>
                          <td className="py-2 sm:py-3 px-2 sm:px-4 text-center">
                            <button
                              onClick={() => setViewingInvestment(inv.id)}
                              className="inline-flex items-center gap-1 px-2 sm:px-3 py-1 text-xs sm:text-sm font-medium text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors"
                            >
                              <Eye className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                              View
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          <div className="space-y-4 sm:space-y-6">
            <div className="bg-white rounded-lg lg:rounded-xl p-4 sm:p-5 lg:p-6 border border-gray-200">
              <h3 className="text-sm sm:text-base lg:text-lg font-semibold text-gray-800 mb-3 sm:mb-4">Actions</h3>
              <div className="space-y-2 sm:space-y-3">
                <button
                  onClick={handleExport}
                  className="w-full flex items-center justify-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 sm:py-3 bg-blue-50 text-blue-600 text-xs sm:text-sm font-medium rounded-lg hover:bg-blue-100 transition-colors"
                >
                  <Download className="w-4 h-4 sm:w-5 sm:h-5" />
                  Export Data
                </button>
                <button
                  onClick={loadInvestments}
                  className="w-full flex items-center justify-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 sm:py-3 bg-gray-50 text-gray-600 text-xs sm:text-sm font-medium rounded-lg hover:bg-gray-100 transition-colors"
                >
                  <RefreshCw className="w-4 h-4 sm:w-5 sm:h-5" />
                  Sync
                </button>
              </div>
            </div>

            {viewedInvestment && (
              <div className="bg-white rounded-lg lg:rounded-xl p-4 sm:p-5 lg:p-6 border border-gray-200">
                <div className="flex items-center justify-between mb-3 sm:mb-4">
                  <h3 className="text-sm sm:text-base lg:text-lg font-semibold text-gray-800">Installment History</h3>
                  <button
                    onClick={() => setViewingInvestment(null)}
                    className="text-xs sm:text-sm text-gray-500 hover:text-gray-700"
                  >
                    Close
                  </button>
                </div>
                <div className="mb-3 sm:mb-4 pb-3 sm:pb-4 border-b border-gray-200">
                  <div className="text-xs sm:text-sm font-semibold text-gray-800">{viewedInvestment.company_name}</div>
                  <div className="text-xs sm:text-sm text-gray-500">
                    Total: ₹{viewedInvestment.totalInvested.toFixed(2)}
                  </div>
                </div>
                <div className="space-y-1.5 sm:space-y-2 max-h-48 sm:max-h-64 overflow-y-auto">
                  {viewedInvestment.installments.map((inst, index) => (
                    <div
                      key={inst.id}
                      className="flex items-center justify-between p-2 sm:p-3 bg-gray-50 rounded-lg"
                    >
                      <div>
                        <div className="text-xs sm:text-sm font-medium text-gray-800">
                          Installment #{viewedInvestment.installments.length - index}
                        </div>
                        <div className="text-[10px] sm:text-xs text-gray-500">
                          {inst.date ? new Date(inst.date).toLocaleDateString() : new Date(inst.created).toLocaleDateString()}
                        </div>
                      </div>
                      <div className="text-xs sm:text-sm font-semibold text-gray-800">
                        ₹{parseFloat(inst.amount.toString()).toFixed(2)}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}