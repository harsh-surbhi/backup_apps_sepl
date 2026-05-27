import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Chart as ChartJS, ArcElement, CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend } from 'chart.js';
import { Pie, Bar } from 'react-chartjs-2';
import Layout from '../components/Layout';
import StatsCard from '../components/StatsCard';
import { analyticsService } from '../services/analytics.service';
import paymentService from '../services/payment.service';
import { useAuth } from '../context/AuthContext';
import { formatCurrency, formatDate, formatPolicyNumberWithVehicle, formatUserDisplayName } from '../utils/helpers';
import { FaFileAlt, FaShieldAlt, FaRupeeSign, FaExclamationTriangle, FaCreditCard } from 'react-icons/fa';

ChartJS.register(ArcElement, CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);

const FILTER_OPTIONS = [
  { value: 'ALL', label: 'All' },
  { value: '7_DAYS', label: 'Last 7 Days' },
  { value: 'LAST_MONTH', label: 'Last Month' },
  { value: 'CUSTOM', label: 'Custom Date Range' }
];

const Dashboard = () => {
  const [analytics, setAnalytics] = useState(null);
  const [paymentAnalytics, setPaymentAnalytics] = useState(null);
  const [userStats, setUserStats] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dateFilter, setDateFilter] = useState('ALL');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [policyHolders, setPolicyHolders] = useState([]);
  const [selectedPolicyHolder, setSelectedPolicyHolder] = useState('');
  const { user, isAdmin } = useAuth();
  const navigate = useNavigate();

  const getFilterParams = () => {
    const params = {};

    if (dateFilter !== 'ALL') {
      params.filter = dateFilter;

      if (dateFilter === 'CUSTOM') {
        params.fromDate = fromDate;
        params.toDate = toDate;
      }
    }

    if (selectedPolicyHolder) {
      params.policy_holder_id = selectedPolicyHolder;
    }

    return params;
  };

  const getDashboardRouteState = (extraState = {}) => ({
    ...extraState,
    dashboardFilter: getFilterParams(),
    selectedPolicyHolder: selectedPolicyHolder
  });

  const isCustomDatePending = dateFilter === 'CUSTOM' && (!fromDate || !toDate);

  const getPolicyHolderFullName = (person = {}) => {
    const full = String(person.full_name || person.fullName || '').trim();
    if (full) return full;
    const first = String(person.first_name || person.firstName || '').trim();
    const last = String(person.last_name || person.lastName || '').trim();
    const combined = `${first} ${last}`.trim();
    if (combined) return combined;
    return String(person.email || 'User').trim();
  };

  useEffect(() => {
    loadPolicyHolders();
  }, []);

  useEffect(() => {
    if (isCustomDatePending) {
      setAnalytics(null);
      setPaymentAnalytics(null);
      setUserStats([]);
      setLoading(false);
      return;
    }

    refreshAll();
  }, [dateFilter, fromDate, toDate, selectedPolicyHolder]);

  // Auto-refresh removed per request to avoid refresh on tab switch

  // Refresh dashboard when a policy was deleted from the Policies page
  useEffect(() => {
    const handleStorageChange = (e) => {
      if (e.key === 'dashboardRefreshAt') {
        refreshAll();
      }
    };
    window.addEventListener('storage', handleStorageChange);

    // Also check on mount in case we navigated back after a delete in the same tab
    const lastRefresh = localStorage.getItem('dashboardRefreshAt');
    const lastSeen = sessionStorage.getItem('dashboardLastSeenRefresh');
    if (lastRefresh && lastRefresh !== lastSeen) {
      sessionStorage.setItem('dashboardLastSeenRefresh', lastRefresh);
      refreshAll();
    }

    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  const loadPolicyHolders = async () => {
    try {
      const data = await analyticsService.getPolicyHolders();
      setPolicyHolders(data || []);
    } catch (error) {
      console.error('Error loading policy holders:', error);
    }
  };

  const refreshAll = async () => {
    if (isCustomDatePending) return;

    setLoading(true);
    const filterParams = getFilterParams();

    await Promise.all([
      loadAnalytics(filterParams),
      loadPaymentAnalytics(filterParams),
      isAdmin() ? loadUserStats(filterParams) : Promise.resolve()
    ]);
    setLoading(false);
  };

  const loadAnalytics = async (filterParams) => {
    try {
      console.log('[Dashboard] Loading analytics...');
      const data = await analyticsService.getDashboardAnalytics(filterParams);
      console.log('[Dashboard] Analytics data received:', data);
      setAnalytics(data);
    } catch (error) {
      console.error('Error loading analytics:', error);
    }
  };

  const renewalCount = (analytics?.renewalDues?.length || 0);
  const renewalSubtitle = dateFilter === 'ALL'
    ? 'All time'
    : dateFilter === 'CUSTOM'
    ? (fromDate && toDate ? `${fromDate} to ${toDate}` : 'Select date range')
    : FILTER_OPTIONS.find((option) => option.value === dateFilter)?.label || 'Selected range';

  const goToPolicy = (policy) => {
    navigate('/policies', {
      state: getDashboardRouteState({ policyNumber: policy.policy_number, policyId: policy.id })
    });
  };

  const goToPayments = (policy) => {
    navigate('/payments', {
      state: getDashboardRouteState({ policyNumber: policy.policy_number, policyId: policy.id })
    });
  };

  const loadPaymentAnalytics = async (filterParams) => {
    try {
      const data = await paymentService.getPaymentAnalytics(filterParams);
      setPaymentAnalytics({
        ...data,
        totalAmount: Number(data?.totalAmount || 0),
        totalPayments: Number(data?.totalPayments || 0),
        totalBonusAmount: Number(data?.totalBonusAmount || 0),
        totalBonusPayments: Number(data?.totalBonusPayments || 0)
      });
    } catch (error) {
      console.error('Error loading payment analytics:', error);
    }
  };

  const loadUserStats = async (filterParams) => {
    try {
      const data = await analyticsService.getUserStats(filterParams);
      setUserStats(data);
    } catch (error) {
      console.error('Error loading user stats:', error);
    }
  };

  if (loading) {
    return (
      <Layout>
        <div className="flex items-center justify-center h-64">
          <div className="flex flex-col items-center space-y-4">
            <div className="relative">
              <div className="w-16 h-16 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin"></div>
              <div className="absolute top-0 left-0 w-16 h-16 border-4 border-transparent border-t-purple-600 rounded-full animate-spin" style={{animationDirection: 'reverse', animationDuration: '1s'}}></div>
            </div>
            <p className="text-xl font-semibold text-gray-700 animate-pulse">Loading your dashboard...</p>
          </div>
        </div>
      </Layout>
    );
  }

  // Policy type chart with enhanced tooltips
  const policyTypeData = {
    labels: (analytics?.policyDistribution || []).map(p => p.policy_type),
    datasets: [
      {
        data: (analytics?.policyDistribution || []).map(p => p.count),
        backgroundColor: [
          '#3b82f6',
          '#10b981',
          '#f59e0b',
          '#ef4444',
          '#8b5cf6',
          '#ec4899',
        ],
      },
    ],
  };

  const policyTypeOptions = {
    maintainAspectRatio: false,
    plugins: {
      tooltip: {
        callbacks: {
          label: function(context) {
            const distribution = analytics?.policyDistribution[context.dataIndex];
            return [
              `Policies: ${distribution.count}`,
              `Coverage: ${formatCurrency(distribution.total_coverage)}`,
              `Premium: ${formatCurrency(distribution.total_premium)}/year`
            ];
          }
        }
      }
    }
  };

  // Coverage and premium comparison chart
  const coverageData = {
    labels: (analytics?.policyDistribution || []).map(p => p.policy_type),
    datasets: [
      {
        label: 'Coverage Amount',
        data: (analytics?.policyDistribution || []).map(p => p.total_coverage),
        backgroundColor: '#3b82f6',
      },
      {
        label: 'Annual Premium',
        data: (analytics?.policyDistribution || []).map(p => p.total_premium),
        backgroundColor: '#10b981',
      },
    ],
  };

  const coverageOptions = {
    maintainAspectRatio: false,
    scales: {
      y: {
        beginAtZero: true,
        ticks: {
          callback: (value) => formatCurrency(value),
        },
      },
    },
    plugins: {
      tooltip: {
        callbacks: {
          label: function(context) {
            return `${context.dataset.label}: ${formatCurrency(context.parsed.y)}`;
          }
        }
      }
    }
  };

  // Payment by mode chart
  // Payment charts removed per request

  return (
    <Layout>
      <div className="space-y-6">
        {/* Header */}
        <div className="animate-slideDown flex items-start justify-between">
          <div>
            <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-600 via-purple-600 to-indigo-600 bg-clip-text text-transparent mb-2">
              Welcome back, {formatUserDisplayName(`${user?.firstName || ''} ${user?.lastName || ''}`)}! 👋
            </h1>
            <p className="text-gray-600 mt-1 text-lg">
              {isAdmin() ? 'Overview of your family insurance portfolio' : 'Your insurance portfolio overview'}
            </p>
          </div>
          <button className="btn btn-secondary" onClick={refreshAll} disabled={isCustomDatePending}>
            Refresh
          </button>
        </div>

        {/* Dashboard Date Filter */}
        <div className="card animate-slideUp" style={{ animationDelay: '0.05s' }}>
          <div className="flex flex-col md:flex-row md:items-end gap-4">
            <div className="w-full md:w-56">
              <label className="block text-sm font-medium text-gray-700 mb-1">Filter</label>
              <select
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {FILTER_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            {isAdmin() && policyHolders.length > 1 && (
              <div className="w-full md:w-56">
                <label className="block text-sm font-medium text-gray-700 mb-1">Policy Holder</label>
                <select
                  value={selectedPolicyHolder}
                  onChange={(e) => setSelectedPolicyHolder(e.target.value)}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">All Policy Holders</option>
                  {policyHolders.map((holder) => (
                    <option key={holder.id} value={holder.id}>
                      {getPolicyHolderFullName(holder)}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {dateFilter === 'CUSTOM' && (
              <>
                <div className="w-full md:w-56">
                  <label className="block text-sm font-medium text-gray-700 mb-1">From Date</label>
                  <input
                    type="date"
                    value={fromDate}
                    onChange={(e) => setFromDate(e.target.value)}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div className="w-full md:w-56">
                  <label className="block text-sm font-medium text-gray-700 mb-1">To Date</label>
                  <input
                    type="date"
                    value={toDate}
                    onChange={(e) => setToDate(e.target.value)}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </>
            )}
          </div>
          {isCustomDatePending && (
            <p className="text-sm text-amber-600 mt-3">Select both From Date and To Date to load dashboard data.</p>
          )}
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-7 gap-4 md:gap-5 lg:gap-6">
          {/* Card 1: Total Policies */}
          <div
            className="animate-slideUp cursor-pointer hover:shadow-lg transition-shadow duration-300"
            style={{animationDelay: '0s'}}
            onClick={() => navigate('/policies', { state: getDashboardRouteState() })}
          >
            <StatsCard
              title="Total Policies"
              value={analytics?.totalPolicies || 0}
              icon={FaFileAlt}
              color="blue"
            />
          </div>

          {/* Card 2: Total Sum Insured */}
          <div
            className="animate-slideUp cursor-pointer hover:shadow-lg transition-shadow duration-300"
            style={{animationDelay: '0.1s'}}
            onClick={() => navigate('/policy-categories', { state: getDashboardRouteState() })}
          >
            <StatsCard
              title="Total Sum Insured"
              value={analytics?.totalCoverage || 0}
              icon={FaShieldAlt}
              color="green"
            />
          </div>

          {/* Card 3: Total Annual Premium */}
          <div
            className="animate-slideUp cursor-pointer hover:shadow-lg transition-shadow duration-300"
            style={{animationDelay: '0.2s'}}
            onClick={() => navigate(
              isAdmin() ? '/annual-premium-breakdown' : '/my-policies',
              { state: getDashboardRouteState() }
            )}
          >
            <StatsCard
              title="Total Annual Premium"
              value={analytics?.totalAnnualPremium || 0}
              icon={FaRupeeSign}
              color="orange"
            />
          </div>

          {/* Card 4: Total Paid */}
          <div
            className="animate-slideUp cursor-pointer hover:shadow-lg transition-shadow duration-300"
            style={{animationDelay: '0.3s'}}
            onClick={() => navigate('/payment-category-summary', { state: getDashboardRouteState() })}
          >
            <StatsCard
              title="Total Paid"
              value={paymentAnalytics?.totalAmount || 0}
              icon={FaCreditCard}
              color="purple"
            />
          </div>

          {/* Card 5: Received Bonus */}
          <div
            className="animate-slideUp cursor-pointer hover:shadow-lg transition-shadow duration-300"
            style={{animationDelay: '0.35s'}}
            onClick={() => navigate('/payments', { state: getDashboardRouteState({ paymentType: 'bonus' }) })}
          >
            <StatsCard
              title="Received Bonus"
              value={paymentAnalytics?.totalBonusAmount || 0}
              icon={FaRupeeSign}
              color="green"
            />
          </div>

          {/* Card 6: Renewals Due */}
          <div
            className="animate-slideUp cursor-pointer hover:shadow-lg transition-shadow duration-300"
            style={{animationDelay: '0.4s'}}
            onClick={() => navigate('/upcoming-renewals', { state: getDashboardRouteState() })}
          >
            <StatsCard
              title="Renewals Due"
              value={renewalCount}
              icon={FaExclamationTriangle}
              color="primary"
            />
          </div>

          {/* Card 7: Inactive/Expired Policies */}
          <div
            className="animate-slideUp cursor-pointer hover:shadow-lg transition-shadow duration-300"
            style={{animationDelay: '0.45s'}}
            onClick={() => navigate('/inactive-expired-policies', { state: getDashboardRouteState({ showInactive: true }) })}
          >
            <StatsCard
              title="Inactive / Expired"
              value={analytics?.inactivePolicies || 0}
              icon={FaExclamationTriangle}
              color="red"
            />
          </div>
        </div>

        {/* User Stats Tiles (Admin Only) */}
        {isAdmin() && userStats.length > 0 && !selectedPolicyHolder && (
          <div className="space-y-4 animate-fadeIn">
            <h2 className="text-2xl font-bold bg-gradient-to-r from-gray-800 to-gray-600 bg-clip-text text-transparent">Policy Holders Overview</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
              {userStats.map((userStat, idx) => (
                <div
                  key={userStat.id}
                  className="card bg-gradient-to-br from-white to-gray-50 border-2 border-gray-200 hover:border-blue-400 hover:shadow-xl transition-all duration-300 cursor-pointer transform hover:-translate-y-1 animate-slideUp"
                  style={{
                    animationDelay: `${idx * 0.1}s`
                  }}
                  onClick={() => navigate(`/user-policy-details/${userStat.id}`, { 
                    state: getDashboardRouteState({ userName: getPolicyHolderFullName(userStat) })
                  })}
                >
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex-1">
                      <h3 className="text-lg font-bold text-gray-900 mb-1">
                        {getPolicyHolderFullName(userStat)}
                      </h3>
                      <p className="text-xs text-gray-500">{userStat.email}</p>
                    </div>
                    <div className="bg-blue-100 text-blue-600 rounded-full w-10 h-10 flex items-center justify-center font-bold text-lg">
                      {getPolicyHolderFullName(userStat).charAt(0)}
                    </div>
                  </div>
                  
                  <div className="space-y-3 mt-4">
                    <div className="flex items-center justify-between p-2 bg-blue-50 rounded-lg">
                      <span className="text-sm font-medium text-gray-700">Policies</span>
                      <span className="text-lg font-bold text-blue-600">{userStat.total_policies}</span>
                    </div>
                    
                    <div className="flex items-center justify-between p-2 bg-green-50 rounded-lg">
                      <span className="text-sm font-medium text-gray-700">Total Sum Insured</span>
                      <span className="text-sm font-bold text-green-600">{formatCurrency(userStat.total_coverage)}</span>
                    </div>
                    
                    <div className="flex items-center justify-between p-2 bg-orange-50 rounded-lg">
                      <span className="text-sm font-medium text-gray-700">Premium/Year</span>
                      <span className="text-sm font-bold text-orange-600">{formatCurrency(userStat.total_annual_premium)}</span>
                    </div>
                    
                    <div className="flex items-center justify-between p-2 bg-purple-50 rounded-lg">
                      <span className="text-sm font-medium text-gray-700">Paid</span>
                      <span className="text-sm font-bold text-purple-600">{formatCurrency(userStat.total_paid_amount || 0)}</span>
                    </div>
                    
                    <div className="flex items-center justify-between p-2 bg-pink-50 rounded-lg">
                      <span className="text-sm font-medium text-gray-700">Bonus</span>
                      <span className="text-sm font-bold text-pink-600">{formatCurrency(userStat.total_bonus_amount || 0)}</span>
                    </div>

                    {userStat.notes && (
                      <div className="p-2 bg-yellow-50 rounded-lg border-l-4 border-yellow-400">
                        <span className="text-sm font-medium text-gray-700 block mb-1">Notes</span>
                        <p className="text-sm text-gray-700 line-clamp-2">{userStat.notes}</p>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Policy Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="card animate-slideUp" style={{animationDelay: '0.5s'}}>
            <h3 className="text-lg font-semibold mb-4 text-gray-800">Policy Distribution</h3>
            <p className="text-sm text-gray-600 mb-4">Hover to see coverage & premium details</p>
            {analytics?.policyDistribution?.length > 0 ? (
              <div className="h-64 flex items-center justify-center">
                <Pie data={policyTypeData} options={policyTypeOptions} />
              </div>
            ) : (
              <p className="text-gray-500 text-center py-8">No policies yet</p>
            )}
          </div>

          <div className="card animate-slideUp" style={{animationDelay: '0.6s'}}>
            <h3 className="text-lg font-semibold mb-4 text-gray-800">Coverage & Premium by Type</h3>
            <p className="text-sm text-gray-600 mb-4">Compare coverage amount vs annual premium</p>
            {analytics?.policyDistribution?.length > 0 ? (
              <div className="h-64">
                <Bar data={coverageData} options={coverageOptions} />
              </div>
            ) : (
              <p className="text-gray-500 text-center py-8">No policies yet</p>
            )}
          </div>
        </div>

        {/* Payment charts removed */}

        {/* New to Expiry - always next 30 days */}
        <div className="card animate-slideUp" style={{animationDelay: '0.7s'}}>
          <h3 className="text-lg font-semibold mb-1 text-gray-800">New to Expiry</h3>
          <p className="text-sm text-gray-500 mb-4">Policies expiring within the next 30 days</p>
          {analytics?.newToExpiry && analytics.newToExpiry.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Policy</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Type</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Insurer</th>
                    {isAdmin() && (
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Member</th>
                    )}
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Expiry Date</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {analytics.newToExpiry.map((renewal) => (
                    <tr key={renewal.id}>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                        {formatPolicyNumberWithVehicle(renewal)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {renewal.policy_type}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {renewal.insurer_name}
                      </td>
                      {isAdmin() && (
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {formatUserDisplayName(`${renewal.first_name || ''} ${renewal.last_name || ''}`)}
                        </td>
                      )}
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {formatDate(renewal.expiry_date)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm">
                        <div className="flex items-center gap-2">
                          <button 
                            className="inline-flex items-center gap-1 px-3 py-1.5 bg-gradient-to-r from-blue-500 to-purple-600 text-white rounded-lg hover:from-blue-600 hover:to-purple-700 transition-all font-medium text-xs shadow-md hover:shadow-lg" 
                            onClick={() => goToPolicy(renewal)}
                          >
                            <FaFileAlt className="w-3 h-3" /> View
                          </button>
                          <button 
                            className="inline-flex items-center gap-1 px-3 py-1.5 bg-gradient-to-r from-green-500 to-emerald-600 text-white rounded-lg hover:from-green-600 hover:to-emerald-700 transition-all font-medium text-xs shadow-md hover:shadow-lg" 
                            onClick={() => goToPayments(renewal)}
                          >
                            <FaCreditCard className="w-3 h-3" /> Payment
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-gray-500 text-center py-8">No policies expiring in the next 30 days</p>
          )}
        </div>
      </div>
    </Layout>
  );
};

export default Dashboard;
