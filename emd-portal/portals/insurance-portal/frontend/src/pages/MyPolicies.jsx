import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { policyService } from '../services/policy.service';
import { formatCurrency, formatDate, formatPolicyNumberWithVehicle, formatUserDisplayName } from '../utils/helpers';
import { useAuth } from '../context/AuthContext';
import { 
  FaArrowLeft, FaFileAlt, FaShieldAlt, FaRupeeSign, FaCalendarAlt, 
  FaBuilding, FaUser, FaCar, FaChartBar 
} from 'react-icons/fa';

const MyPolicies = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  
  const [policies, setPolicies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [summary, setSummary] = useState({
    totalPolicies: 0,
    totalCoverage: 0,
    totalAnnualPremium: 0,
    refundableAnnualPremium: 0,
    nonRefundableAnnualPremium: 0
  });

  useEffect(() => {
    fetchMyPolicies();
  }, []);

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

  const fetchMyPolicies = async () => {
    try {
      setLoading(true);
      
      // Fetch regular policies - this will automatically filter to only the current user's policies
      const regularData = await policyService.getAllPolicies();
      
      // Filter to only current user's policies if admin
      const myPolicies = regularData.filter(p => p.user_id === user?.id);
      
      setPolicies(myPolicies);

      const normalizeRefundability = (value) => {
        const normalized = (value || '').toString().trim().toLowerCase();
        return normalized === 'refundable' ? 'Refundable' : 'Non-Refundable';
      };
      
      // Calculate summary from only current user's refundable policies for Total Sum Insured
      const regularCoverage = myPolicies.reduce((sum, p) => {
        const refundability = normalizeRefundability(p.refundability_type);
        if (refundability !== 'Refundable') return sum;
        return sum + parseFloat(p.sum_insured || 0);
      }, 0);
      
      // Calculate refundable and non-refundable premiums
      let refundablePremium = 0;
      let nonRefundablePremium = 0;
      
      myPolicies.forEach(p => {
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
        totalPolicies: myPolicies.length,
        totalCoverage: regularCoverage,
        totalAnnualPremium: totalAnnualPremium,
        refundableAnnualPremium: refundablePremium,
        nonRefundableAnnualPremium: nonRefundablePremium
      });
    } catch (error) {
      console.error('Error fetching policies:', error);
    } finally {
      setLoading(false);
    }
  };

  const allPolicies = policies.map(p => ({ ...p, source: 'regular' }));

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
        {/* Header */}
        <div className="animate-slideDown">
          <button
            onClick={() => navigate('/dashboard')}
            className="flex items-center text-blue-600 hover:text-blue-700 mb-4 font-semibold transition-colors"
          >
            <FaArrowLeft className="mr-2" />
            Back to Dashboard
          </button>
          
          <div className="flex items-center mb-2">
            <div className="w-16 h-16 rounded-full bg-gradient-to-r from-blue-500 to-purple-600 flex items-center justify-center text-white font-bold text-2xl mr-4">
              {formatUserDisplayName(`${user?.firstName || ''} ${user?.lastName || ''}`).charAt(0)}
            </div>
            <div>
              <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                My Policies
              </h1>
              <p className="text-gray-600 mt-1 text-lg">Complete policy portfolio</p>
            </div>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="card bg-gradient-to-br from-blue-500 to-blue-600 text-white animate-slideUp" style={{ animationDelay: '0s' }}>
            <FaFileAlt className="text-4xl mb-3 opacity-80" />
            <p className="text-blue-100 text-sm mb-1">Total Policies</p>
            <p className="text-3xl font-bold">{summary.totalPolicies}</p>
          </div>
          
          <div className="card bg-gradient-to-br from-green-500 to-green-600 text-white animate-slideUp" style={{ animationDelay: '0.1s' }}>
            <FaShieldAlt className="text-4xl mb-3 opacity-80" />
            <p className="text-green-100 text-sm mb-1">Total Sum Insured</p>
            <p className="text-3xl font-bold">{formatCurrency(summary.totalCoverage)}</p>
          </div>
          
          <div className="card bg-gradient-to-br from-purple-500 to-purple-600 text-white animate-slideUp" style={{ animationDelay: '0.2s' }}>
            <FaRupeeSign className="text-4xl mb-3 opacity-80" />
            <p className="text-purple-100 text-sm mb-1">Annual Premium (Total)</p>
            <p className="text-3xl font-bold">{formatCurrency(summary.totalAnnualPremium)}</p>
          </div>
        </div>

        {/* Premium Breakdown Section */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="card bg-gradient-to-br from-cyan-500 to-cyan-600 text-white animate-slideUp" style={{ animationDelay: '0.3s' }}>
            <div className="flex items-center mb-3">
              <FaRupeeSign className="text-4xl opacity-80" />
              <div className="ml-3">
                <p className="text-cyan-100 text-sm">Refundable Premium</p>
                <p className="text-3xl font-bold">{formatCurrency(summary.refundableAnnualPremium)}</p>
              </div>
            </div>
            <p className="text-cyan-100 text-xs mt-2">Premiums for refundable policies</p>
          </div>
          
          <div className="card bg-gradient-to-br from-orange-500 to-orange-600 text-white animate-slideUp" style={{ animationDelay: '0.4s' }}>
            <div className="flex items-center mb-3">
              <FaRupeeSign className="text-4xl opacity-80" />
              <div className="ml-3">
                <p className="text-orange-100 text-sm">Non-Refundable Premium</p>
                <p className="text-3xl font-bold">{formatCurrency(summary.nonRefundableAnnualPremium)}</p>
              </div>
            </div>
            <p className="text-orange-100 text-xs mt-2">Premiums for non-refundable policies</p>
          </div>
        </div>

        {/* Policies Table */}
        <div className="card animate-slideUp" style={{ animationDelay: '0.5s' }}>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-2xl font-bold text-gray-800 flex items-center">
              <FaChartBar className="mr-3 text-blue-600" />
              Policy Details
            </h2>
            <span className="px-4 py-2 bg-blue-100 text-blue-700 rounded-full font-semibold">
              {summary.totalPolicies} {summary.totalPolicies === 1 ? 'Policy' : 'Policies'}
            </span>
          </div>

          {allPolicies.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gradient-to-r from-gray-50 to-gray-100">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Type</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Policy Number</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Sub-Category</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Insurer</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Coverage</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Premium</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Frequency</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Expiry</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {allPolicies.map((policy, index) => {
                    const coverageAmount = policy.sum_insured;
                    const expiryDate = policy.expiry_date;
                    const isExpired = new Date(expiryDate) < new Date();
                    const isExpiringSoon = !isExpired && 
                      new Date(expiryDate) <= new Date(Date.now() + 60 * 24 * 60 * 60 * 1000);

                    return (
                      <tr key={`${policy.source}-${policy.id}`} className="hover:bg-blue-50 transition-colors">
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center">
                            <FaShieldAlt className="text-green-600 mr-2" />
                            <span className="text-sm font-medium text-gray-900">
                              {policy.policy_type || '-'}
                            </span>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-semibold text-gray-900">
                          {formatPolicyNumberWithVehicle(policy)}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                          {policy.sub_category || policy.subCategory || '-'}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center text-sm text-gray-900">
                            <FaBuilding className="text-gray-400 mr-2" />
                            {policy.insurer_name || '-'}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-semibold text-green-600">
                          {formatCurrency(coverageAmount)}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-semibold text-purple-600">
                          {formatCurrency(policy.premium_amount)}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className="px-2 py-1 text-xs font-medium bg-blue-100 text-blue-700 rounded-full">
                            {(policy.premium_frequency || 'yearly').charAt(0).toUpperCase() + 
                             (policy.premium_frequency || 'yearly').slice(1)}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center text-sm text-gray-900">
                            <FaCalendarAlt className="text-gray-400 mr-2" />
                            {formatDate(expiryDate)}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          {isExpired ? (
                            <span className="px-3 py-1 text-xs font-bold bg-red-100 text-red-700 rounded-full">
                              Expired
                            </span>
                          ) : isExpiringSoon ? (
                            <span className="px-3 py-1 text-xs font-bold bg-yellow-100 text-yellow-700 rounded-full">
                              Expiring Soon
                            </span>
                          ) : (
                            <span className="px-3 py-1 text-xs font-bold bg-green-100 text-green-700 rounded-full">
                              Active
                            </span>
                          )}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-right text-sm">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              onClick={() => navigate('/policies', { state: { policyId: policy.id, policyNumber: policy.policy_number } })}
                              className="inline-flex items-center gap-1 px-3 py-1.5 bg-gradient-to-r from-blue-500 to-purple-600 text-white rounded-lg hover:from-blue-600 hover:to-purple-700 transition-all font-medium text-xs shadow-md hover:shadow-lg"
                            >
                              <FaUser className="w-3 h-3" /> View
                            </button>
                            <button
                              onClick={() => navigate('/payments', { state: { policyNumber: policy.policy_number } })}
                              className="inline-flex items-center gap-1 px-3 py-1.5 bg-gradient-to-r from-green-500 to-emerald-600 text-white rounded-lg hover:from-green-600 hover:to-emerald-700 transition-all font-medium text-xs shadow-md hover:shadow-lg"
                            >
                              <FaRupeeSign className="w-3 h-3" /> Payment
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="text-center py-12">
              <FaFileAlt className="mx-auto text-6xl text-gray-300 mb-4" />
              <p className="text-gray-500 text-lg">No policies found</p>
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
};

export default MyPolicies;
