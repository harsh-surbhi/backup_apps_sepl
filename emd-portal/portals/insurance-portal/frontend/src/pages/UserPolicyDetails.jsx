import { useState, useEffect } from 'react';
import { useParams, useLocation, useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { policyService } from '../services/policy.service';
import paymentService from '../services/payment.service';
import { getDashboardFilterParams, isDateWithinDashboardFilter } from '../utils/dashboardFilter';
import { formatCurrency, formatDate, formatPolicyNumberWithVehicle, formatUserDisplayName } from '../utils/helpers';
import { 
  FaArrowLeft, FaFileAlt, FaShieldAlt, FaRupeeSign, FaCalendarAlt, 
  FaBuilding, FaUser, FaCar, FaChartBar, FaEdit, FaTrash
} from 'react-icons/fa';

const UserPolicyDetails = () => {
  const { userId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const userName = formatUserDisplayName(location.state?.userName || 'User');
  const dashboardFilter = getDashboardFilterParams(location.state?.dashboardFilter || {});
  const filterByPaymentType = location.state?.filterByPaymentType || null;
  
  const [policies, setPolicies] = useState([]);
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [paymentsLoading, setPaymentsLoading] = useState(false);
  const [summary, setSummary] = useState({
    totalPolicies: 0,
    activePolicies: 0,
    expiredPolicies: 0,
    totalCoverage: 0,
    totalAnnualPremium: 0,
    refundableAnnualPremium: 0,
    nonRefundableAnnualPremium: 0
  });
  const [paymentSummary, setPaymentSummary] = useState({
    totalPayments: 0,
    paidAmount: 0,
    receivedAmount: 0,
    paidCount: 0,
    receivedCount: 0
  });
  const [selectedPaymentTypeFilter, setSelectedPaymentTypeFilter] = useState(filterByPaymentType);
  const [activeSection, setActiveSection] = useState(filterByPaymentType ? 'payments' : 'policies'); // 'policies' or 'payments'

  const parseDateValue = (value) => {
    if (!value) return null;
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  };

  const isPolicyExpired = (policy) => {
    const expiry = parseDateValue(policy.expiry_date || policy.end_date);
    if (!expiry) return false;
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    return expiry < todayStart;
  };

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      try {
        await Promise.all([fetchUserPolicies(), fetchUserPayments()]);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, [userId, dashboardFilter.filter, dashboardFilter.fromDate, dashboardFilter.toDate]);

  const calculateAnnualPremium = (amount, frequency) => {
    const freq = (frequency || 'yearly').toLowerCase();
    switch (freq) {
      case 'monthly': return amount * 12;
      case 'quarterly': return amount * 4;
      case 'yearly':
      case 'annual': return amount;
      default: return amount;
    }
  };

  const getPolicyAmount = (policy) => {
    const sumInsured = parseFloat(policy.sum_insured || 0);
    if (sumInsured > 0) return sumInsured;

    const insurableValue = parseFloat(policy.insurable_value || 0);
    if (insurableValue > 0) return insurableValue;

    const building = parseFloat(policy.building_sum_insured || 0);
    const contents = parseFloat(policy.contents_sum_insured || 0);
    if (building + contents > 0) return building + contents;

    return parseFloat(policy.premium_amount || 0);
  };

  const fetchUserPolicies = async () => {
    try {
      // Fetch regular policies
      const regularData = await policyService.getAllPolicies();
      const userRegularPolicies = regularData.filter((p) => (
        p.user_id === parseInt(userId)
        && isDateWithinDashboardFilter(p.created_at, dashboardFilter)
      ));
      
      setPolicies(userRegularPolicies);

      const normalizeRefundability = (value) => {
        const normalized = (value || '').toString().trim().toLowerCase();
        return normalized === 'refundable' ? 'Refundable' : 'Non-Refundable';
      };
      
      const nonExpiredPolicies = userRegularPolicies.filter((p) => !isPolicyExpired(p));
      const expiredPolicies = userRegularPolicies.filter((p) => isPolicyExpired(p));

      // Calculate summary: Total Sum Insured should include only active refundable policies
      const regularCoverage = nonExpiredPolicies.reduce((sum, p) => {
        const refundability = normalizeRefundability(p.refundability_type);
        if (refundability !== 'Refundable') return sum;
        return sum + parseFloat(p.sum_insured || 0);
      }, 0);
      
      // Calculate refundable and non-refundable premiums
      let refundablePremium = 0;
      let nonRefundablePremium = 0;
      
      nonExpiredPolicies.forEach(p => {
        const annualPremium = calculateAnnualPremium(parseFloat(p.premium_amount || 0), p.premium_frequency);
        const refundability = normalizeRefundability(p.refundability_type);
        if (refundability === 'Refundable') {
          refundablePremium += annualPremium;
        } else {
          // Non-refundable and unspecified both roll into non-refundable
          nonRefundablePremium += annualPremium;
        }
      });
      
      const totalAnnualPremium = refundablePremium + nonRefundablePremium;
      
      setSummary({
        totalPolicies: nonExpiredPolicies.length,
        activePolicies: nonExpiredPolicies.length,
        expiredPolicies: expiredPolicies.length,
        totalCoverage: regularCoverage,
        totalAnnualPremium: totalAnnualPremium,
        refundableAnnualPremium: refundablePremium,
        nonRefundableAnnualPremium: nonRefundablePremium
      });
    } catch (error) {
      console.error('Error fetching user policies:', error);
    }
  };

  const fetchUserPayments = async () => {
    try {
      const allPayments = await paymentService.getAllPayments(dashboardFilter);
      console.log('[UserPolicyDetails] All payments from API:', allPayments);
      console.log('[UserPolicyDetails] Looking for userId:', parseInt(userId));
      // Filter payments for this user
      const userPayments = allPayments.filter(p => {
        const matches = p.user_id === parseInt(userId);
        console.log(`[UserPolicyDetails] Payment ID: ${p.id}, user_id: ${p.user_id}, matches: ${matches}`);
        return matches;
      });
      console.log('[UserPolicyDetails] Filtered user payments:', userPayments);
      setPayments(userPayments);

      // Calculate payment summary
      let paidCount = 0;
      let receivedCount = 0;
      let paidAmount = 0;
      let receivedAmount = 0;

      userPayments.forEach(payment => {
        const amount = parseFloat(payment.amount) || 0;
        const type = String(payment.payment_type || 'pay').toLowerCase();
        if (type === 'received' || type === 'bonus') {
          receivedCount += 1;
          receivedAmount += amount;
        } else {
          paidCount += 1;
          paidAmount += amount;
        }
      });

      setPaymentSummary({
        totalPayments: userPayments.length,
        paidAmount,
        receivedAmount,
        paidCount,
        receivedCount
      });
      console.log('[UserPolicyDetails] Payment summary calculated:', {
        totalPayments: userPayments.length,
        paidAmount,
        receivedAmount,
        paidCount,
        receivedCount
      });
    } catch (error) {
      console.error('Error fetching user payments:', error);
    }
  };

  const allPolicies = policies.map(p => ({ ...p, source: 'regular' }));

  const normalizeRefundability = (value) => {
    const normalized = (value || '').toString().trim().toLowerCase();
    return normalized === 'refundable' ? 'Refundable' : 'Non-Refundable';
  };

  const policyContributors = allPolicies.map((policy) => ({
    ...policy,
    annualPremium: calculateAnnualPremium(parseFloat(policy.premium_amount || 0), policy.premium_frequency),
    refundabilityGroup: normalizeRefundability(policy.refundability_type),
    expired: isPolicyExpired(policy),
    policyAmount: getPolicyAmount(policy)
  }));

  const refundablePolicies = policyContributors.filter((policy) => !policy.expired && policy.refundabilityGroup === 'Refundable');
  const nonRefundablePolicies = policyContributors.filter((policy) => !policy.expired && policy.refundabilityGroup === 'Non-Refundable');
  const expiredPolicies = policyContributors.filter((policy) => policy.expired);

  const groupPoliciesByType = (rows) => {
    const map = {};
    rows.forEach((policy) => {
      const type = (policy.policy_type || 'Others').toString();
      if (!map[type]) {
        map[type] = {
          type,
          policyCount: 0,
          totalPolicyAmount: 0,
          totalAnnualPremium: 0,
        };
      }
      map[type].policyCount += 1;
      map[type].totalPolicyAmount += parseFloat(policy.policyAmount || 0);
      map[type].totalAnnualPremium += parseFloat(policy.annualPremium || 0);
    });

    return Object.values(map).sort((a, b) => b.totalPolicyAmount - a.totalPolicyAmount);
  };

  const refundableTypeGroups = groupPoliciesByType(refundablePolicies);
  const nonRefundableTypeGroups = groupPoliciesByType(nonRefundablePolicies);
  const expiredTypeGroups = groupPoliciesByType(expiredPolicies);

  const renderPolicyTypeBoxes = (groups, emptyText, accent = 'blue', sectionKey = 'all') => {
    if (groups.length === 0) {
      return (
        <div className="text-center py-10">
          <FaFileAlt className="mx-auto text-5xl text-gray-300 mb-3" />
          <p className="text-gray-500">{emptyText}</p>
        </div>
      );
    }

    const colorMap = {
      cyan: {
        card: 'border-cyan-200 bg-cyan-50',
        title: 'text-cyan-900',
        stat: 'text-cyan-700',
      },
      orange: {
        card: 'border-orange-200 bg-orange-50',
        title: 'text-orange-900',
        stat: 'text-orange-700',
      },
      red: {
        card: 'border-red-200 bg-red-50',
        title: 'text-red-900',
        stat: 'text-red-700',
      },
      blue: {
        card: 'border-blue-200 bg-blue-50',
        title: 'text-blue-900',
        stat: 'text-blue-700',
      },
    };

    const palette = colorMap[accent] || colorMap.blue;

    return (
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 p-4">
        {groups.map((group) => (
          <button
            type="button"
            key={group.type}
            onClick={() => navigate(`/user-policy-details/${userId}/type/${sectionKey}/${encodeURIComponent(group.type)}`, { state: { userName, dashboardFilter } })}
            className={`rounded-xl border p-4 shadow-sm text-left transition-all hover:shadow-md hover:-translate-y-0.5 ${palette.card}`}
            title="Open policy type details"
          >
            <div className="flex items-start justify-between mb-3">
              <h4 className={`text-base font-bold ${palette.title}`}>{group.type}</h4>
              <span className={`text-xs px-2 py-1 rounded-full bg-white border ${palette.stat}`}>
                {group.policyCount} {group.policyCount === 1 ? 'policy' : 'policies'}
              </span>
            </div>

            <div className="space-y-2 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-gray-600">Policy count</span>
                <span className={`font-bold ${palette.stat}`}>{group.policyCount}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-600">Total sum insured</span>
                <span className={`font-bold ${palette.stat}`}>{formatCurrency(group.totalPolicyAmount)}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-600">Annual premium</span>
                <span className={`font-bold ${palette.stat}`}>{formatCurrency(group.totalAnnualPremium)}</span>
              </div>
            </div>
          </button>
        ))}
      </div>
    );
  };

  // Build policy → refundability lookup
  const policyRefundabilityMap = {};
  const policyExpiryMap = {};
  policies.forEach(p => {
    const normalized = (p.refundability_type || '').toString().trim().toLowerCase();
    policyRefundabilityMap[p.id] = normalized === 'refundable' ? 'Refundable' : 'Non-Refundable';
    policyExpiryMap[p.id] = isPolicyExpired(p);
  });

  // Only keep paid payments (exclude bonus / received) and exclude expired-policy payments from summary cards
  const paidPayments = payments.filter(p => {
    const type = String(p.payment_type || 'pay').toLowerCase();
    return type !== 'received' && type !== 'bonus' && !policyExpiryMap[p.policy_id];
  });

  const refundablePaidPayments = paidPayments.filter(p => policyRefundabilityMap[p.policy_id] === 'Refundable');
  const nonRefundablePaidPayments = paidPayments.filter(p => policyRefundabilityMap[p.policy_id] !== 'Refundable');

  const refundablePaidAmount = refundablePaidPayments.reduce((sum, p) => sum + (parseFloat(p.amount) || 0), 0);
  const nonRefundablePaidAmount = nonRefundablePaidPayments.reduce((sum, p) => sum + (parseFloat(p.amount) || 0), 0);
  const totalPaidAmount = refundablePaidAmount + nonRefundablePaidAmount;

  const filteredPayments = paidPayments.filter(p => {
    if (!selectedPaymentTypeFilter) return true;
    if (selectedPaymentTypeFilter === 'refundable') return policyRefundabilityMap[p.policy_id] === 'Refundable';
    if (selectedPaymentTypeFilter === 'non-refundable') return policyRefundabilityMap[p.policy_id] !== 'Refundable';
    return true;
  });

  if (loading) {
    return (
      <Layout>
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      </Layout>
    );
  }

  console.log('[UserPolicyDetails] Rendering page. Payments length:', payments.length, 'Payment summary:', paymentSummary);

  return (
    <Layout>
      <div className="space-y-6">
        {/* Header */}
        <div className="animate-slideDown">
          <button
            onClick={() => navigate('/annual-premium-breakdown', { state: { dashboardFilter } })}
            className="flex items-center text-blue-600 hover:text-blue-700 mb-4 font-semibold transition-colors"
          >
            <FaArrowLeft className="mr-2" />
            Back to Premium Breakdown
          </button>
          
          <div className="flex items-center mb-2">
            <div className="w-16 h-16 rounded-full bg-gradient-to-r from-blue-500 to-purple-600 flex items-center justify-center text-white font-bold text-2xl mr-4">
              {userName.split(' ').map(n => n.charAt(0)).join('')}
            </div>
            <div>
              <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                {userName}'s Policies
              </h1>
              <p className="text-gray-600 mt-1 text-lg">Complete policy portfolio</p>
            </div>
          </div>
        </div>

        {/* Summary Cards - Policies and Payments */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          {/* Policy Cards - Clickable */}
          <button
            onClick={() => setActiveSection('policies')}
            className={`card rounded-xl border-2 transition-all duration-300 transform hover:scale-105 animate-slideUp cursor-pointer ${
              activeSection === 'policies'
                ? 'border-blue-500 bg-gradient-to-br from-blue-500 to-blue-600 text-white shadow-lg'
                : 'border-blue-200 bg-gradient-to-br from-blue-50 to-blue-100 text-gray-800 hover:border-blue-400'
            }`}
            style={{ animationDelay: '0s' }}
          >
            <FaFileAlt className={`text-4xl mb-3 ${activeSection === 'policies' ? 'opacity-80' : 'text-blue-600'}`} />
            <p className={`text-sm mb-1 ${activeSection === 'policies' ? 'text-blue-100' : 'text-gray-600'}`}>Total Policies</p>
            <p className={`text-3xl font-bold ${activeSection === 'policies' ? 'text-white' : 'text-gray-800'}`}>{summary.totalPolicies}</p>
          </button>
          
          <button
            onClick={() => setActiveSection('policies')}
            className={`card rounded-xl border-2 transition-all duration-300 transform hover:scale-105 animate-slideUp cursor-pointer ${
              activeSection === 'policies'
                ? 'border-green-500 bg-gradient-to-br from-green-500 to-green-600 text-white shadow-lg'
                : 'border-green-200 bg-gradient-to-br from-green-50 to-green-100 text-gray-800 hover:border-green-400'
            }`}
            style={{ animationDelay: '0.1s' }}
          >
            <FaShieldAlt className={`text-4xl mb-3 ${activeSection === 'policies' ? 'opacity-80' : 'text-green-600'}`} />
            <p className={`text-sm mb-1 ${activeSection === 'policies' ? 'text-green-100' : 'text-gray-600'}`}>Total Sum Insured</p>
            <p className={`text-3xl font-bold ${activeSection === 'policies' ? 'text-white' : 'text-gray-800'}`}>{formatCurrency(summary.totalCoverage)}</p>
          </button>
          
          <button
            onClick={() => setActiveSection('policies')}
            className={`card rounded-xl border-2 transition-all duration-300 transform hover:scale-105 animate-slideUp cursor-pointer ${
              activeSection === 'policies'
                ? 'border-purple-500 bg-gradient-to-br from-purple-500 to-purple-600 text-white shadow-lg'
                : 'border-purple-200 bg-gradient-to-br from-purple-50 to-purple-100 text-gray-800 hover:border-purple-400'
            }`}
            style={{ animationDelay: '0.2s' }}
          >
            <FaRupeeSign className={`text-4xl mb-3 ${activeSection === 'policies' ? 'opacity-80' : 'text-purple-600'}`} />
            <p className={`text-sm mb-2 font-semibold ${activeSection === 'policies' ? 'text-purple-100' : 'text-gray-600'}`}>Annual Premium</p>
            <div className={`text-sm mb-3 space-y-2 ${activeSection === 'policies' ? 'text-purple-100' : 'text-gray-600'}`}>
              <div>🔵 Refundable: <span className="text-lg font-bold">{formatCurrency(summary.refundableAnnualPremium)}</span></div>
              <div>🔴 Non-Refundable: <span className="text-lg font-bold">{formatCurrency(summary.nonRefundableAnnualPremium)}</span></div>
            </div>
            <p className={`text-3xl font-bold ${activeSection === 'policies' ? 'text-white' : 'text-gray-800'}`}>{formatCurrency(summary.totalAnnualPremium)}</p>
          </button>

          {/* Single Payment Card - Clickable */}
          {paidPayments.length > 0 && (
            <button
              onClick={() => setActiveSection('payments')}
              className={`card rounded-xl border-2 transition-all duration-300 transform hover:scale-105 animate-slideUp cursor-pointer ${
                activeSection === 'payments'
                  ? 'border-indigo-500 bg-gradient-to-br from-indigo-500 to-indigo-600 text-white shadow-lg'
                  : 'border-indigo-200 bg-gradient-to-br from-indigo-50 to-indigo-100 text-gray-800 hover:border-indigo-400'
              }`}
              style={{ animationDelay: '0.3s' }}
            >
              <FaRupeeSign className={`text-4xl mb-3 ${activeSection === 'payments' ? 'opacity-80' : 'text-indigo-600'}`} />
              <p className={`text-sm mb-2 ${activeSection === 'payments' ? 'text-indigo-100' : 'text-gray-600'}`}>Payment Summary</p>
              <div className={`text-xs mb-2 space-y-1 ${activeSection === 'payments' ? 'text-indigo-100' : 'text-gray-600'}`}>
                <div>🔵 Refundable: <span className="font-bold">{formatCurrency(refundablePaidAmount)}</span></div>
                <div>🔴 Non-Refundable: <span className="font-bold">{formatCurrency(nonRefundablePaidAmount)}</span></div>
              </div>
              <p className={`text-2xl font-bold ${activeSection === 'payments' ? 'text-white' : 'text-gray-800'}`}>
                {formatCurrency(totalPaidAmount)}
              </p>
            </button>
          )}
        </div>

        {/* Policies Table */}
        {activeSection === 'policies' && (
        <div className="card animate-slideUp" style={{ animationDelay: '0.3s' }}>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-2xl font-bold text-gray-800 flex items-center">
              <FaChartBar className="mr-3 text-blue-600" />
              Policy Details
            </h2>
            <span className="px-4 py-2 bg-blue-100 text-blue-700 rounded-full font-semibold">
              {summary.totalPolicies} Total · {summary.activePolicies} Active · {summary.expiredPolicies} Expired
            </span>
          </div>

          <div className="space-y-6">
            <div className="rounded-xl border border-cyan-200 bg-cyan-50/60">
              <div className="px-5 py-3 border-b border-cyan-200 flex items-center justify-between">
                <h3 className="text-lg font-semibold text-cyan-800">Refundable Policies</h3>
                <span className="text-sm font-bold text-cyan-700">{formatCurrency(summary.refundableAnnualPremium)}</span>
              </div>
              {renderPolicyTypeBoxes(refundableTypeGroups, 'No refundable policies for this user.', 'cyan', 'refundable')}
            </div>

            <div className="rounded-xl border border-orange-200 bg-orange-50/60">
              <div className="px-5 py-3 border-b border-orange-200 flex items-center justify-between">
                <h3 className="text-lg font-semibold text-orange-800">Non-Refundable Policies</h3>
                <span className="text-sm font-bold text-orange-700">{formatCurrency(summary.nonRefundableAnnualPremium)}</span>
              </div>
              {renderPolicyTypeBoxes(nonRefundableTypeGroups, 'No non-refundable policies for this user.', 'orange', 'non-refundable')}
            </div>

            <div className="rounded-xl border border-red-200 bg-red-50/60">
              <div className="px-5 py-3 border-b border-red-200 flex items-center justify-between">
                <h3 className="text-lg font-semibold text-red-800">Expired Policies</h3>
                <span className="text-sm font-bold text-red-700">{summary.expiredPolicies} total</span>
              </div>
              {renderPolicyTypeBoxes(expiredTypeGroups, 'No expired policies for this user.', 'red', 'expired')}
            </div>
          </div>
        </div>
        )}

        {/* Payments Table */}
        {activeSection === 'payments' && paidPayments.length > 0 && (
          <div className="card animate-slideUp">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-bold text-gray-800">Payment History</h3>
              {selectedPaymentTypeFilter && (
                <button
                  onClick={() => setSelectedPaymentTypeFilter(null)}
                  className="px-3 py-1 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors text-sm font-medium"
                >
                  Clear Filter
                </button>
              )}
            </div>

            {/* Payment Filter Chips */}
            <div className="flex flex-wrap gap-2 mb-4">
              <button
                onClick={() => setSelectedPaymentTypeFilter(null)}
                className={`px-3 py-1 rounded-full text-sm font-medium transition-all ${
                  selectedPaymentTypeFilter === null
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                }`}
              >
                All ({paidPayments.length})
              </button>
              <button
                onClick={() => setSelectedPaymentTypeFilter('refundable')}
                className={`px-3 py-1 rounded-full text-sm font-medium transition-all ${
                  selectedPaymentTypeFilter === 'refundable'
                    ? 'bg-cyan-600 text-white'
                    : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                }`}
              >
                Refundable ({refundablePaidPayments.length})
              </button>
              <button
                onClick={() => setSelectedPaymentTypeFilter('non-refundable')}
                className={`px-3 py-1 rounded-full text-sm font-medium transition-all ${
                  selectedPaymentTypeFilter === 'non-refundable'
                    ? 'bg-orange-600 text-white'
                    : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                }`}
              >
                Non-Refundable ({nonRefundablePaidPayments.length})
              </button>
            </div>

            {filteredPayments.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Policy</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Type</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Amount</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Mode</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Date</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {filteredPayments.map((payment) => (
                      <tr key={payment.id} className="hover:bg-gray-50 transition-colors">
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                          {formatPolicyNumberWithVehicle(payment)}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`px-2 py-1 text-xs font-bold rounded-full ${
                            policyRefundabilityMap[payment.policy_id] === 'Refundable'
                              ? 'bg-cyan-100 text-cyan-700'
                              : 'bg-orange-100 text-orange-700'
                          }`}>
                            {policyRefundabilityMap[payment.policy_id] === 'Refundable' ? 'Refundable' : 'Non-Refundable'}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-semibold text-gray-900">
                          {formatCurrency(payment.amount)}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                          {payment.payment_type === 'received'
                            ? (payment.payment_mode === 'net_banking' ? 'Account' : payment.payment_mode?.replace('_', ' ') || '-')
                            : payment.payment_mode?.replace('_', ' ') || '-'}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                          {formatDate(payment.payment_date)}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className="px-2 py-1 text-xs font-medium bg-blue-100 text-blue-700 rounded-full">
                            Completed
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="text-center py-8">
                <FaRupeeSign className="mx-auto text-5xl text-gray-300 mb-3" />
                <p className="text-gray-500">No payments found</p>
              </div>
            )}
          </div>
        )}
      </div>
    </Layout>
  );
};

export default UserPolicyDetails;
