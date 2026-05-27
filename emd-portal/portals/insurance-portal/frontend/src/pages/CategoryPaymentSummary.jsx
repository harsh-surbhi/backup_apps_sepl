import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import paymentService from '../services/payment.service';
import { getDashboardFilterParams } from '../utils/dashboardFilter';
import { formatCurrency, formatUserDisplayName } from '../utils/helpers';
import { FaRupeeSign, FaFileAlt, FaArrowLeft } from 'react-icons/fa';

const CategoryPaymentSummary = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const location = useLocation();
  const navigate = useNavigate();
  const dashboardFilter = getDashboardFilterParams(location.state?.dashboardFilter || {});

  useEffect(() => {
    loadUsers();
  }, [dashboardFilter.filter, dashboardFilter.fromDate, dashboardFilter.toDate]);

  const loadUsers = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await paymentService.getPaymentsByCategory(dashboardFilter);
      console.log('[PaymentSummaryByUser] Users loaded:', data);
      setUsers(data || []);
    } catch (err) {
      console.error('Error loading user payments:', err);
      setError('Failed to load payment summary');
    } finally {
      setLoading(false);
    }
  };

  const handleUserClick = (user) => {
    navigate('/payments', {
      state: {
        dashboardFilter,
        filterByUserName: user.user_name
      }
    });
  };

  if (loading) {
    return (
      <Layout>
        <div className="flex items-center justify-center h-64">
          <div className="flex flex-col items-center space-y-4">
            <div className="relative">
              <div className="w-16 h-16 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin"></div>
            </div>
            <p className="text-lg font-semibold text-gray-600 animate-pulse">Loading payment summary...</p>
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
            onClick={() => navigate('/dashboard', { state: { dashboardFilter } })}
            className="flex items-center text-blue-600 hover:text-blue-700 mb-3 font-semibold transition-colors"
          >
            <FaArrowLeft className="mr-2" />
            Back to Dashboard
          </button>
          <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
            Payment Summary by Member
          </h1>
          <p className="text-gray-600 mt-2 text-lg">Total payments grouped by policy holder</p>
        </div>

        {error && (
          <div className="bg-red-100 border-l-4 border-red-500 text-red-700 p-4 rounded">
            {error}
          </div>
        )}

        {users.length === 0 ? (
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-8 text-center">
            <FaFileAlt className="text-4xl text-yellow-600 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-yellow-800 mb-2">No Payment Data Available</h3>
            <p className="text-yellow-700">No payments recorded yet. Start by adding payment records to see them here.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {users.map((user) => (
              <div
                key={user.user_id}
                onClick={() => handleUserClick(user)}
                className="group cursor-pointer bg-gradient-to-br from-purple-50 to-purple-100 rounded-lg shadow-md hover:shadow-lg transition-all hover:scale-105 p-6 border border-purple-200"
              >
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="bg-purple-200 text-purple-700 rounded-full w-10 h-10 flex items-center justify-center font-bold text-sm flex-shrink-0">
                      {formatUserDisplayName(user.user_name || `${user.first_name || ''} ${user.last_name || ''}`).charAt(0)}
                    </div>
                    <h3 className="text-lg font-bold text-gray-800 group-hover:text-purple-600 transition-colors">
                      {formatUserDisplayName(user.user_name || `${user.first_name || ''} ${user.last_name || ''}`)}
                    </h3>
                  </div>
                  <FaRupeeSign className="text-2xl text-purple-600 opacity-60" />
                </div>

                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600">Policies:</span>
                    <span className="font-semibold text-gray-800">{user.policy_count}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-gray-600">Total Paid:</span>
                    <span className="font-bold text-lg text-purple-600">
                      {formatCurrency(user.total_paid || 0)}
                    </span>
                  </div>
                </div>

                <div className="mt-4 pt-4 border-t border-purple-200">
                  <p className="text-xs text-purple-600 group-hover:text-purple-700 font-semibold">
                    Click to view payments →
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Total Summary Footer */}
        {users.length > 0 && (
          <div className="bg-gradient-to-r from-purple-600 to-purple-700 text-white rounded-lg p-6 mt-8 shadow-lg">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm opacity-90 mb-1">Total Payments (All Members)</p>
                <h3 className="text-2xl font-bold">
                  {formatCurrency(users.reduce((sum, u) => sum + parseFloat(u.total_paid || 0), 0))}
                </h3>
              </div>
              <div className="text-right">
                <p className="text-sm opacity-90 mb-1">Members</p>
                <h3 className="text-2xl font-bold">{users.length}</h3>
              </div>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
};

export default CategoryPaymentSummary;
