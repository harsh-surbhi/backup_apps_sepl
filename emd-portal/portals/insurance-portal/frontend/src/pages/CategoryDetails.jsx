import React, { useState, useEffect } from 'react';
import { useLocation, useParams, useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { analyticsService } from '../services/analytics.service';
import { getDashboardFilterParams } from '../utils/dashboardFilter';
import { formatCurrency, formatDate, formatPolicyNumberWithVehicle, formatUserDisplayName } from '../utils/helpers';
import { FaArrowLeft, FaFileAlt, FaEye, FaFolder, FaShieldAlt, FaRupeeSign, FaBuilding, FaCalendarAlt } from 'react-icons/fa';

const CategoryDetails = () => {
  const { category } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const [policies, setPolicies] = useState([]);
  const [loading, setLoading] = useState(true);
  const dashboardFilter = getDashboardFilterParams(location.state?.dashboardFilter || {});

  useEffect(() => {
    loadCategoryDetails();
  }, [category, dashboardFilter.filter, dashboardFilter.fromDate, dashboardFilter.toDate]);

  const loadCategoryDetails = async () => {
    try {
      const data = await analyticsService.getCategoryDetails(category, dashboardFilter);
      setPolicies(data);
    } catch (error) {
      console.error('Error loading category details:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleViewPolicy = (policy) => {
    navigate('/policies', { state: { policyNumber: policy.policy_number, policyId: policy.id, dashboardFilter } });
  };

  if (loading) {
    return (
      <Layout>
        <div className="flex items-center justify-center h-64">
          <div className="flex flex-col items-center space-y-4">
            <div className="w-16 h-16 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin"></div>
            <p className="text-xl font-semibold text-gray-700 animate-pulse">Loading category details...</p>
          </div>
        </div>
      </Layout>
    );
  }

  const totalValue = policies.reduce((sum, p) => sum + (parseFloat(p.sum_insured) || 0), 0);
  const totalPremium = policies.reduce((sum, p) => {
    const amount = parseFloat(p.premium_amount) || 0;
    switch (p.premium_frequency?.toLowerCase()) {
      case 'monthly':
        return sum + (amount * 12);
      case 'quarterly':
        return sum + (amount * 4);
      case 'yearly':
      default:
        return sum + amount;
    }
  }, 0);

  return (
    <Layout>
      <div className="space-y-6">
        {/* Header */}
        <div className="animate-slideDown">
          <button
            onClick={() => navigate('/policy-categories', { state: { dashboardFilter } })}
            className="flex items-center text-blue-600 hover:text-blue-700 mb-4 font-semibold transition-colors"
          >
            <FaArrowLeft className="mr-2" />
            Back to Categories
          </button>
          <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent mb-2">
            {decodeURIComponent(category)}
          </h1>
          <p className="text-gray-600 mt-1 text-lg">Detailed view of all related policies</p>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="card bg-gradient-to-br from-blue-500 to-blue-600 text-white animate-slideUp" style={{ animationDelay: '0s' }}>
            <FaFolder className="text-4xl mb-3 opacity-80" />
            <p className="text-blue-100 text-sm mb-1">Total Policies</p>
            <p className="text-3xl font-bold">{policies.length}</p>
          </div>
          <div className="card bg-gradient-to-br from-green-500 to-green-600 text-white animate-slideUp" style={{ animationDelay: '0.1s' }}>
            <FaShieldAlt className="text-4xl mb-3 opacity-80" />
            <p className="text-green-100 text-sm mb-1">Total Policy Amount</p>
            <p className="text-3xl font-bold">{formatCurrency(totalValue)}</p>
          </div>
          <div className="card bg-gradient-to-br from-purple-500 to-purple-600 text-white animate-slideUp" style={{ animationDelay: '0.2s' }}>
            <FaRupeeSign className="text-4xl mb-3 opacity-80" />
            <p className="text-purple-100 text-sm mb-1">Total Annual Premium</p>
            <p className="text-3xl font-bold">{formatCurrency(totalPremium)}</p>
          </div>
        </div>

        {/* Policies Table */}
        <div className="card animate-slideUp" style={{ animationDelay: '0.3s' }}>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gradient-to-r from-gray-50 to-gray-100">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Policy Number</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Sub-Category</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Vehicle Model</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Insurer</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Member</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Policy Amount</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Premium</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Start Date</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Expiry Date</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {policies.map((policy) => (
                  <tr key={policy.id} className="hover:bg-blue-50 transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-semibold text-gray-900">
                      {formatPolicyNumberWithVehicle(policy)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                      {policy.sub_category || '-'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                      {policy.vehicle_model || '-'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center text-sm text-gray-900">
                        <FaBuilding className="text-gray-400 mr-2" />
                        {policy.insurer_name || '-'}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                      {formatUserDisplayName(`${policy.first_name || ''} ${policy.last_name || ''}`)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-semibold text-green-600">
                      {formatCurrency(policy.sum_insured || policy.insurable_value)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex flex-col">
                        <span className="text-sm font-semibold text-purple-600">{formatCurrency(policy.premium_amount)}</span>
                        <span className="text-xs text-gray-500">{policy.premium_frequency || 'yearly'}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center text-sm text-gray-900">
                        <FaCalendarAlt className="text-gray-400 mr-2" />
                        {formatDate(policy.start_date)}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center text-sm text-gray-900">
                        <FaCalendarAlt className="text-gray-400 mr-2" />
                        {formatDate(policy.expiry_date)}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm">
                      <button
                        onClick={() => handleViewPolicy(policy)}
                        className="inline-flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-blue-500 to-purple-600 text-white rounded-lg hover:from-blue-600 hover:to-purple-700 transition-all font-medium text-xs shadow-md hover:shadow-lg"
                      >
                        <FaEye className="w-3 h-3" /> View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {policies.length === 0 && (
          <div className="card text-center py-12">
            <FaFileAlt className="mx-auto text-4xl text-gray-300 mb-4" />
            <p className="text-gray-500 text-lg">No policies found in this category</p>
          </div>
        )}
      </div>
    </Layout>
  );
};

export default CategoryDetails;
