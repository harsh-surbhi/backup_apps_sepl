import React, { useState, useEffect } from 'react';
import { useNavigate, useParams, useLocation } from 'react-router-dom';
import Layout from '../components/Layout';
import paymentService from '../services/payment.service';
import { getDashboardFilterParams } from '../utils/dashboardFilter';
import { formatCurrency, formatDate, formatPolicyNumberWithVehicle } from '../utils/helpers';
import { FaArrowLeft, FaRupeeSign, FaFileAlt, FaChevronDown, FaChevronUp } from 'react-icons/fa';

const CategoryPaymentDetails = () => {
  const { categoryId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const categoryName = location.state?.categoryName || decodeURIComponent(categoryId) || 'Payment Details';
  const dashboardFilter = getDashboardFilterParams(location.state?.dashboardFilter || {});

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [expandedPolicy, setExpandedPolicy] = useState(null);

  useEffect(() => {
    loadDetails();
  }, [categoryId, dashboardFilter.filter, dashboardFilter.fromDate, dashboardFilter.toDate]);

  const loadDetails = async () => {
    try {
      setLoading(true);
      setError(null);
      const decodedCategoryId = decodeURIComponent(categoryId);
      console.log('[CategoryPaymentDetails] Loading category:', decodedCategoryId);
      const response = await paymentService.getPaymentsByCategoryDetail(decodedCategoryId, dashboardFilter);
      console.log('[CategoryPaymentDetails] Data loaded:', response);
      
      // Handle empty response or missing policies array
      if (!response || !response.policies) {
        setData({ policies: [], categoryTotal: 0 });
      } else {
        setData(response);
      }
    } catch (err) {
      console.error('Error loading details:', err);
      console.error('Error response:', err.response?.data);
      setError(err.response?.data?.error || err.message || 'Failed to load category details');
    } finally {
      setLoading(false);
    }
  };

  const togglePolicy = (policyId) => {
    setExpandedPolicy(expandedPolicy === policyId ? null : policyId);
  };

  // Calculate total from all policies
  const calculateCategoryTotal = () => {
    if (!data?.policies || data.policies.length === 0) return 0;
    return data.policies.reduce((sum, policy) => {
      const policyTotal = parseFloat(policy.totalPaid) || 0;
      return sum + policyTotal;
    }, 0);
  };

  if (loading) {
    return (
      <Layout>
        <div className="flex items-center justify-center h-64">
          <div className="flex flex-col items-center space-y-4">
            <div className="relative">
              <div className="w-16 h-16 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin"></div>
            </div>
            <p className="text-lg font-semibold text-gray-600 animate-pulse">Loading payment details...</p>
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="space-y-6">
        {/* Header */}
        <div className="mb-6">
          <button
            onClick={() => navigate('/payment-category-summary', { state: { dashboardFilter } })}
            className="flex items-center text-blue-600 hover:text-blue-700 mb-3 font-semibold transition-colors"
          >
            <FaArrowLeft className="mr-2" />
            Back
          </button>
          <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
            {categoryName}
          </h1>
          <p className="text-gray-600 mt-2 text-lg">Policies & Payment History</p>
        </div>

        {error && (
          <div className="bg-red-100 border-l-4 border-red-500 text-red-700 p-4 rounded">
            {error}
          </div>
        )}

        {data?.policies && data.policies.length > 0 ? (
          <div className="space-y-4">
            {/* Policies List */}
            {data.policies.map((policy) => (
              <div
                key={policy.id}
                className="bg-white rounded-lg shadow hover:shadow-lg transition-shadow border border-gray-200"
              >
                {/* Policy Header */}
                <button
                  onClick={() => togglePolicy(policy.id)}
                  className="w-full text-left p-5 hover:bg-gray-50 transition-colors flex items-center justify-between"
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <FaFileAlt className="text-blue-600" />
                      <h3 className="font-bold text-lg text-gray-800">
                        {formatPolicyNumberWithVehicle(policy)}
                      </h3>
                      <span className="px-3 py-1 bg-blue-100 text-blue-800 text-xs font-semibold rounded-full">
                        {policy.policy_type}
                      </span>
                    </div>
                    <p className="text-sm text-gray-600 ml-7">
                      <strong>{policy.insurer_name}</strong>
                      {policy.subcategory && ` • ${policy.subcategory}`}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm text-gray-600 mb-1">Total Paid</p>
                    <p className="text-lg font-bold text-purple-600">
                      {formatCurrency(policy.totalPaid)}
                    </p>
                  </div>
                  <div className="ml-4 text-gray-400">
                    {expandedPolicy === policy.id ? <FaChevronUp /> : <FaChevronDown />}
                  </div>
                </button>

                {/* Payment Details (Expanded) */}
                {expandedPolicy === policy.id && (
                  <div className="border-t border-gray-200 bg-gray-50 p-5">
                    {/* Policy Summary */}
                    <div className="bg-white rounded p-4 mb-4 border border-gray-200">
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        <div>
                          <p className="text-xs text-gray-600 uppercase">Premium Amount</p>
                          <p className="font-bold text-gray-800">
                            {formatCurrency(policy.premium_amount)}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-gray-600 uppercase">Frequency</p>
                          <p className="font-bold text-gray-800 capitalize">
                            {policy.premium_frequency}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-gray-600 uppercase">Holder</p>
                          <p className="font-bold text-gray-800">
                            {policy.user_name}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-gray-600 uppercase">Total Paid</p>
                          <p className="font-bold text-purple-600">
                            {formatCurrency(policy.totalPaid)}
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Payment History */}
                    <h4 className="font-bold text-gray-800 mb-3">Payment History</h4>
                    {policy.payments && policy.payments.length > 0 ? (
                      <div className="space-y-2">
                        {policy.payments.map((payment) => (
                          <div
                            key={payment.id}
                            className="bg-white p-3 rounded border border-gray-200 flex items-center justify-between hover:bg-blue-50 transition-colors"
                          >
                            <div>
                              <p className="text-sm font-semibold text-gray-800">
                                {formatDate(payment.payment_date)}
                              </p>
                              <p className="text-xs text-gray-600">
                                Mode: <span className="capitalize">{payment.payment_mode}</span>
                                {payment.transaction_id && ` • Ref: ${payment.transaction_id}`}
                              </p>
                              {payment.notes && (
                                <p className="text-xs text-gray-600 italic mt-1">
                                  {payment.notes}
                                </p>
                              )}
                            </div>
                            <div className="text-right">
                              <p className="font-bold text-purple-600">
                                {formatCurrency(payment.amount)}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="bg-yellow-50 border border-yellow-200 rounded p-3 text-sm text-yellow-700">
                        No payment history recorded for this policy.
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}

            {/* Category Total Footer */}
            <div className="bg-gradient-to-r from-purple-600 to-purple-700 text-white rounded-lg p-6 shadow-lg sticky bottom-0 mt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm opacity-90 mb-1">Category Total Paid</p>
                  <h3 className="text-2xl font-bold">
                    {formatCurrency(calculateCategoryTotal())}
                  </h3>
                </div>
                <div className="text-right">
                  <p className="text-sm opacity-90 mb-1">Policies in Category</p>
                  <h3 className="text-2xl font-bold">{data.policies.length}</h3>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-8 text-center">
            <FaFileAlt className="text-4xl text-yellow-600 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-yellow-800 mb-2">No Policies Found</h3>
            <p className="text-yellow-700">No policies found in this category or no payment records available.</p>
          </div>
        )}
      </div>
    </Layout>
  );
};

export default CategoryPaymentDetails;
