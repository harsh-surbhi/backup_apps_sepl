import { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import Layout from '../components/Layout';
import { policyService } from '../services/policy.service';
import paymentService from '../services/payment.service';
import { getDashboardFilterParams, isDateWithinDashboardFilter } from '../utils/dashboardFilter';
import { formatCurrency, formatDate, formatPolicyNumberWithVehicle, formatUserDisplayName } from '../utils/helpers';
import { FaArrowLeft, FaChartBar, FaFileAlt, FaRupeeSign, FaShieldAlt, FaCreditCard, FaUser } from 'react-icons/fa';

const UserPolicyTypeDetails = () => {
  const { userId, section, policyType } = useParams();
  const location = useLocation();
  const navigate = useNavigate();

  const userName = formatUserDisplayName(location.state?.userName || 'User');
  const dashboardFilter = getDashboardFilterParams(location.state?.dashboardFilter || {});
  const decodedPolicyType = decodeURIComponent(policyType || 'Others');

  const [policies, setPolicies] = useState([]);
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);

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

  const normalizeRefundability = (value) => {
    const normalized = (value || '').toString().trim().toLowerCase();
    return normalized === 'refundable' ? 'Refundable' : 'Non-Refundable';
  };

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

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      try {
        const [allPolicies, allPayments] = await Promise.all([
          policyService.getAllPolicies(),
          paymentService.getAllPayments(dashboardFilter),
        ]);

        const userPolicies = allPolicies.filter((p) => {
          const userMatch = p.user_id === parseInt(userId, 10);
          const dateMatch = isDateWithinDashboardFilter(p.created_at, dashboardFilter);
          // If policyType is provided, filter by it; otherwise show all types
          const typeMatch = !policyType || (p.policy_type || 'Others') === decodedPolicyType;
          return userMatch && dateMatch && typeMatch;
        }).map((p) => ({
          ...p,
          refundabilityGroup: normalizeRefundability(p.refundability_type),
          expired: isPolicyExpired(p),
          annualPremium: calculateAnnualPremium(parseFloat(p.premium_amount || 0), p.premium_frequency),
          policyAmount: getPolicyAmount(p),
        }));

        const sectionFiltered = userPolicies.filter((p) => {
          // First check: exclude inactive policies (marked by backend)
          const isActive = p.continue_status !== 'Inactive';
          
          if (section === 'expired') return p.expired;
          if (section === 'refundable') return isActive && !p.expired && p.refundabilityGroup === 'Refundable';
          if (section === 'non-refundable') return isActive && !p.expired && p.refundabilityGroup === 'Non-Refundable';
          // Default: show only active, non-expired policies
          return isActive && !p.expired;
        });

        const policyIds = new Set(sectionFiltered.map((p) => p.id));
        const relatedPayments = allPayments.filter((pm) => policyIds.has(pm.policy_id));

        setPolicies(sectionFiltered);
        setPayments(relatedPayments);
      } catch (error) {
        console.error('Error loading policy type details:', error);
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [userId, section, decodedPolicyType, dashboardFilter.filter, dashboardFilter.fromDate, dashboardFilter.toDate]);

  const summary = useMemo(() => {
    const totalPolicies = policies.length;
    const totalPolicyAmount = policies.reduce((sum, p) => sum + (parseFloat(p.policyAmount) || 0), 0);
    const totalAnnualPremium = policies.reduce((sum, p) => sum + (parseFloat(p.annualPremium) || 0), 0);

    const paidPayments = payments.filter((p) => {
      const type = String(p.payment_type || 'pay').toLowerCase();
      return type !== 'received' && type !== 'bonus';
    });

    const paidAmount = paidPayments.reduce((sum, p) => sum + (parseFloat(p.amount) || 0), 0);

    return {
      totalPolicies,
      totalPolicyAmount,
      totalAnnualPremium,
      paymentCount: paidPayments.length,
      paidAmount,
    };
  }, [policies, payments]);

  const sectionTitle = useMemo(() => {
    if (section === 'expired') return 'Expired Policies';
    if (section === 'refundable') return 'Refundable Policies';
    if (section === 'non-refundable') return 'Non-Refundable Policies';
    return 'Policies';
  }, [section]);

  if (loading) {
    return (
      <Layout>
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="space-y-6">
        <div>
          <button
            onClick={() => navigate(`/user-policy-details/${userId}`, { state: { userName, dashboardFilter } })}
            className="flex items-center text-blue-600 hover:text-blue-700 mb-4 font-semibold transition-colors"
          >
            <FaArrowLeft className="mr-2" />
            Back to Policy Sections
          </button>
          <h1 className="text-3xl font-bold text-gray-900">{decodedPolicyType}</h1>
          <p className="text-gray-600 mt-1">{userName} · {sectionTitle}</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="card rounded-xl border-2 border-blue-200 bg-blue-50">
            <FaFileAlt className="text-3xl text-blue-600 mb-2" />
            <p className="text-sm text-gray-600">Total Policies</p>
            <p className="text-2xl font-bold text-gray-900">{summary.totalPolicies}</p>
          </div>
          <div className="card rounded-xl border-2 border-green-200 bg-green-50">
            <FaShieldAlt className="text-3xl text-green-600 mb-2" />
            <p className="text-sm text-gray-600">Total Sum Insured</p>
            <p className="text-2xl font-bold text-gray-900">{formatCurrency(summary.totalPolicyAmount)}</p>
          </div>
          <div className="card rounded-xl border-2 border-purple-200 bg-purple-50">
            <FaRupeeSign className="text-3xl text-purple-600 mb-2" />
            <p className="text-sm text-gray-600">Annual Premium</p>
            <p className="text-2xl font-bold text-gray-900">{formatCurrency(summary.totalAnnualPremium)}</p>
          </div>
          <div className="card rounded-xl border-2 border-indigo-200 bg-indigo-50">
            <FaCreditCard className="text-3xl text-indigo-600 mb-2" />
            <p className="text-sm text-gray-600">Paid Amount</p>
            <p className="text-2xl font-bold text-gray-900">{formatCurrency(summary.paidAmount)}</p>
            <p className="text-xs text-gray-500 mt-1">{summary.paymentCount} payment(s)</p>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold text-gray-800 flex items-center">
              <FaChartBar className="mr-2 text-blue-600" />
              Policy Details
            </h2>
            <span className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm font-semibold">
              {policies.length} {policies.length === 1 ? 'Policy' : 'Policies'}
            </span>
          </div>

          {policies.length === 0 ? (
            <div className="text-center py-10">
              <FaFileAlt className="mx-auto text-5xl text-gray-300 mb-3" />
              <p className="text-gray-500">No policies found in this category.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Policy Number</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Insurer</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Sum Insured</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Premium</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Expiry</th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Actions</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {policies.map((policy) => (
                    <tr key={policy.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{formatPolicyNumberWithVehicle(policy)}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">{policy.insurer_name || '-'}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-semibold text-gray-900">{formatCurrency(policy.policyAmount)}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">{formatCurrency(policy.premium_amount)}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">{formatDate(policy.expiry_date || policy.end_date)}</td>
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm">
                        <button
                          onClick={() => navigate('/policies', { state: { policyId: policy.id, policyNumber: policy.policy_number } })}
                          className="inline-flex items-center gap-1 px-3 py-1.5 bg-gradient-to-r from-blue-500 to-purple-600 text-white rounded-lg hover:from-blue-600 hover:to-purple-700 transition-all font-medium text-xs shadow-md hover:shadow-lg"
                        >
                          <FaUser className="w-3 h-3" /> View
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
};

export default UserPolicyTypeDetails;
