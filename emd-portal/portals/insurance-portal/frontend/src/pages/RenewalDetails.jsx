import React, { useState, useEffect } from 'react';
import { useLocation, useParams, useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { analyticsService } from '../services/analytics.service';
import { getDashboardFilterParams, resolveDashboardDateRange } from '../utils/dashboardFilter';
import { formatDate, getDaysUntilExpiry, formatPolicyNumberWithVehicle, formatUserDisplayName } from '../utils/helpers';
import { FaArrowLeft, FaFileAlt, FaCalendarAlt, FaRupeeSign } from 'react-icons/fa';

const RenewalDetails = () => {
  const { category } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const [policies, setPolicies] = useState([]);
  const [loading, setLoading] = useState(true);
  const dashboardFilter = getDashboardFilterParams(location.state?.dashboardFilter || {});
  const renewalStatusFilter = location.state?.renewalStatusFilter || 'ALL';

  useEffect(() => {
    loadRenewalDetails();
  }, [category, dashboardFilter.filter, dashboardFilter.fromDate, dashboardFilter.toDate]);

  const loadRenewalDetails = async () => {
    try {
      const data = await analyticsService.getCategoryDetails(category);
      const activeRange = resolveDashboardDateRange(dashboardFilter);

      const scopedPolicies = data.filter((p) => {
        const expiry = p?.expiry_date ? new Date(p.expiry_date) : null;
        if (!expiry || Number.isNaN(expiry.getTime())) return false;

        if (activeRange) {
          return expiry >= activeRange.fromDate && expiry <= activeRange.toDate;
        }

        const daysUntil = getDaysUntilExpiry(p.expiry_date);
        return daysUntil !== null && daysUntil <= 60;
      });

      setPolicies(scopedPolicies);
    } catch (error) {
      console.error('Error loading renewal details:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <Layout>
        <div className="flex items-center justify-center h-64">
          <div className="flex flex-col items-center space-y-4">
            <div className="w-16 h-16 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin"></div>
            <p className="text-xl font-semibold text-gray-700 animate-pulse">Loading renewal details...</p>
          </div>
        </div>
      </Layout>
    );
  }

  const totalUpcoming = policies.filter((policy) => {
    const daysRemaining = getDaysUntilExpiry(policy.expiry_date);
    return daysRemaining !== null && daysRemaining >= 0;
  }).length;
  const totalExpired = policies.filter((policy) => {
    const daysRemaining = getDaysUntilExpiry(policy.expiry_date);
    return daysRemaining !== null && daysRemaining < 0;
  }).length;

  const visiblePolicies = policies.filter((policy) => {
    const daysRemaining = getDaysUntilExpiry(policy.expiry_date);
    if (renewalStatusFilter === 'UPCOMING') {
      return daysRemaining !== null && daysRemaining >= 0;
    }
    if (renewalStatusFilter === 'EXPIRED') {
      return daysRemaining !== null && daysRemaining < 0;
    }
    return true;
  });

  return (
    <Layout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center gap-4 animate-slideDown">
          <button
            onClick={() => navigate('/upcoming-renewals', { state: { dashboardFilter } })}
            className="btn btn-secondary flex items-center gap-2 hover:scale-105 transition-transform"
          >
            <FaArrowLeft /> Back
          </button>
          <div className="flex-1">
            <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
              {decodeURIComponent(category)} - Renewal Details
            </h1>
            <p className="text-gray-600 mt-2 text-lg">
              {renewalStatusFilter === 'UPCOMING'
                ? 'Showing near to expired policies'
                : renewalStatusFilter === 'EXPIRED'
                  ? 'Showing already expired policies'
                  : 'Includes due and expired policies'}
            </p>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="card bg-gradient-to-br from-red-50 to-orange-50">
            <p className="text-sm text-gray-600 mb-1">Visible Policies</p>
            <h3 className="text-3xl font-bold text-red-600">{visiblePolicies.length}</h3>
          </div>
          <div className="card bg-gradient-to-br from-orange-50 to-yellow-50">
            <p className="text-sm text-gray-600 mb-1">near to expired</p>
            <h3 className="text-2xl font-bold text-orange-600">{totalUpcoming}</h3>
          </div>
          <div className="card bg-gradient-to-br from-yellow-50 to-amber-50">
            <p className="text-sm text-gray-600 mb-1">Already Expired Policies</p>
            <h3 className="text-2xl font-bold text-yellow-600">{totalExpired}</h3>
          </div>
        </div>

        {/* Policies Table with Renewal Status */}
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Policy Number</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Sub-Category</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Insurer</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Member</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Expiry Date</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Days Remaining</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {visiblePolicies.map((policy) => {
                  const daysRemaining = getDaysUntilExpiry(policy.expiry_date);
                  const isExpired = daysRemaining !== null && daysRemaining < 0;
                  const isUrgent = daysRemaining !== null && daysRemaining >= 0 && daysRemaining <= 30;
                  
                  return (
                    <tr key={policy.id} className={`hover:bg-gray-50 transition-colors ${isExpired || isUrgent ? 'bg-red-50' : ''}`}>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                        {formatPolicyNumberWithVehicle(policy)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {policy.sub_category || '-'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {policy.insurer_name || '-'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {formatUserDisplayName(`${policy.first_name || ''} ${policy.last_name || ''}`)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {formatDate(policy.expiry_date)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-semibold">
                        <span className={`inline-flex items-center gap-1 ${isExpired || isUrgent ? 'text-red-600' : 'text-orange-600'}`}>
                          <FaCalendarAlt className="text-xs" />
                          {isExpired ? `${Math.abs(daysRemaining)} days ago` : `${daysRemaining} days`}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`px-3 py-1 text-xs font-bold rounded-full ${
                          isExpired
                            ? 'bg-red-100 text-red-800'
                            : isUrgent
                              ? 'bg-red-100 text-red-800'
                              : 'bg-orange-100 text-orange-800'
                        }`}>
                          {isExpired ? 'EXPIRED' : isUrgent ? 'URGENT' : 'RENEW SOON'}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => navigate('/policies', { state: { policyId: policy.id, policyNumber: policy.policy_number, dashboardFilter } })}
                            className="inline-flex items-center gap-1 px-3 py-1.5 bg-gradient-to-r from-blue-500 to-purple-600 text-white rounded-lg hover:from-blue-600 hover:to-purple-700 transition-all font-medium text-xs shadow-md hover:shadow-lg"
                          >
                            <FaFileAlt className="w-3 h-3" /> View
                          </button>
                          <button
                            onClick={() => navigate('/payments', { state: { policyNumber: policy.policy_number, dashboardFilter } })}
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
        </div>

        {visiblePolicies.length === 0 && (
          <div className="card text-center py-12">
            <FaFileAlt className="mx-auto text-4xl text-gray-300 mb-4" />
            <p className="text-gray-500 text-lg">No policies match this renewal filter for this category</p>
          </div>
        )}
      </div>
    </Layout>
  );
};

export default RenewalDetails;
