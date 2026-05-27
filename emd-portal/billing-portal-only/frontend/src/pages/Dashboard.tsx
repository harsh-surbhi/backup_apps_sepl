import { useState, useEffect } from 'react';
import { BarChart3, Building2, TrendingUp, TrendingDown, ArrowLeft } from 'lucide-react';
import { dashboardApi } from '../services/api';

interface DashboardStats {
  totalProjects: number;
  totalOEMs: number;
  monthlyPurchasingValue: number;
  monthlySalesValue: number;
}

export function Dashboard() {
  const [stats, setStats] = useState<DashboardStats>({
    totalProjects: 0,
    totalOEMs: 0,
    monthlyPurchasingValue: 0,
    monthlySalesValue: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    try {
      const response = await dashboardApi.getStats();
      setStats(response.data.data);
    } catch (error) {
      console.error('Error loading dashboard stats:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleBackToPortal = () => {
    window.location.href = '/';
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-3">
            <BarChart3 className="w-10 h-10 text-blue-600" />
            <div>
              <h1 className="text-4xl font-bold text-gray-800">Billing Portal Dashboard</h1>
              <p className="text-gray-600 mt-1">Consolidated overview of projects and OEMs</p>
            </div>
          </div>
          <button
            onClick={handleBackToPortal}
            className="flex items-center gap-2 px-6 py-3 bg-white border-2 border-blue-600 text-blue-600 rounded-lg hover:bg-blue-50 transition shadow-md font-semibold"
          >
            <ArrowLeft className="w-5 h-5" />
            Back to Portal
          </button>
        </div>

        {/* Statistics Cards */}
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="text-gray-600 text-lg">Loading statistics...</div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {/* Total Projects */}
            <div className="bg-white rounded-xl shadow-lg p-6 border-l-4 border-blue-500 hover:shadow-xl transition">
              <div className="flex items-center justify-between mb-4">
                <div className="p-3 bg-blue-100 rounded-lg">
                  <BarChart3 className="w-8 h-8 text-blue-600" />
                </div>
              </div>
              <h3 className="text-gray-600 text-sm font-semibold uppercase mb-2">Total Projects</h3>
              <p className="text-4xl font-bold text-gray-800">{stats.totalProjects}</p>
            </div>

            {/* Total OEMs */}
            <div className="bg-white rounded-xl shadow-lg p-6 border-l-4 border-purple-500 hover:shadow-xl transition">
              <div className="flex items-center justify-between mb-4">
                <div className="p-3 bg-purple-100 rounded-lg">
                  <Building2 className="w-8 h-8 text-purple-600" />
                </div>
              </div>
              <h3 className="text-gray-600 text-sm font-semibold uppercase mb-2">Total OEMs</h3>
              <p className="text-4xl font-bold text-gray-800">{stats.totalOEMs}</p>
            </div>

            {/* Monthly Purchasing Value */}
            <div className="bg-white rounded-xl shadow-lg p-6 border-l-4 border-red-500 hover:shadow-xl transition">
              <div className="flex items-center justify-between mb-4">
                <div className="p-3 bg-red-100 rounded-lg">
                  <TrendingDown className="w-8 h-8 text-red-600" />
                </div>
              </div>
              <h3 className="text-gray-600 text-sm font-semibold uppercase mb-2">
                Monthly Purchasing Value
              </h3>
              <p className="text-3xl font-bold text-gray-800">
                ₹{stats.monthlyPurchasingValue.toLocaleString('en-IN')}
              </p>
              <p className="text-xs text-gray-500 mt-1">Aggregate of all projects</p>
            </div>

            {/* Monthly Sales Value */}
            <div className="bg-white rounded-xl shadow-lg p-6 border-l-4 border-green-500 hover:shadow-xl transition">
              <div className="flex items-center justify-between mb-4">
                <div className="p-3 bg-green-100 rounded-lg">
                  <TrendingUp className="w-8 h-8 text-green-600" />
                </div>
              </div>
              <h3 className="text-gray-600 text-sm font-semibold uppercase mb-2">
                Monthly Sales Value
              </h3>
              <p className="text-3xl font-bold text-gray-800">
                ₹{stats.monthlySalesValue.toLocaleString('en-IN')}
              </p>
              <p className="text-xs text-gray-500 mt-1">Aggregate of all projects</p>
            </div>
          </div>
        )}

        {/* Quick Stats Summary */}
        <div className="mt-8 bg-white rounded-xl shadow-lg p-6">
          <h2 className="text-2xl font-bold text-gray-800 mb-4">Summary</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="flex items-center justify-between p-4 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg">
              <div>
                <p className="text-sm text-gray-600 font-semibold">Profit Margin</p>
                <p className="text-2xl font-bold text-gray-800">
                  ₹
                  {(stats.monthlySalesValue - stats.monthlyPurchasingValue).toLocaleString(
                    'en-IN'
                  )}
                </p>
              </div>
              <div className="text-right">
                <span
                  className={`text-sm font-semibold ${
                    stats.monthlySalesValue > stats.monthlyPurchasingValue
                      ? 'text-green-600'
                      : 'text-red-600'
                  }`}
                >
                  {stats.monthlyPurchasingValue > 0
                    ? (
                        ((stats.monthlySalesValue - stats.monthlyPurchasingValue) /
                          stats.monthlyPurchasingValue) *
                        100
                      ).toFixed(2)
                    : '0.00'}
                  %
                </span>
              </div>
            </div>

            <div className="flex items-center justify-between p-4 bg-gradient-to-r from-purple-50 to-pink-50 rounded-lg">
              <div>
                <p className="text-sm text-gray-600 font-semibold">Average Project Value</p>
                <p className="text-2xl font-bold text-gray-800">
                  ₹
                  {stats.totalProjects > 0
                    ? (stats.monthlySalesValue / stats.totalProjects).toLocaleString('en-IN', {
                        maximumFractionDigits: 0,
                      })
                    : '0'}
                </p>
              </div>
              <div className="text-right">
                <span className="text-sm text-gray-500">per project</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
