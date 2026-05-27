import { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { analyticsService } from '../services/analytics.service';
import { getDashboardFilterParams } from '../utils/dashboardFilter';
import { formatCurrency, formatUserDisplayName } from '../utils/helpers';
import { FaUser, FaFileAlt, FaRupeeSign, FaChartLine, FaArrowLeft } from 'react-icons/fa';

const UserPolicyBreakdown = () => {
  const [userStats, setUserStats] = useState([]);
  const [loading, setLoading] = useState(true);
  const location = useLocation();
  const navigate = useNavigate();
  const dashboardFilter = getDashboardFilterParams(location.state?.dashboardFilter || {});

  useEffect(() => {
    fetchUserStats();
  }, [dashboardFilter.filter, dashboardFilter.fromDate, dashboardFilter.toDate]);

  const fetchUserStats = async () => {
    try {
      setLoading(true);
      const data = await analyticsService.getUserStats(dashboardFilter);
      setUserStats(data);
    } catch (error) {
      console.error('Error fetching user stats:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleUserClick = (userId, userName) => {
    navigate(`/user-policy-details/${userId}`, { state: { userName, dashboardFilter } });
  };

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
            onClick={() => navigate('/dashboard', { state: { dashboardFilter } })}
            className="flex items-center text-blue-600 hover:text-blue-700 mb-3 font-semibold transition-colors"
          >
            <FaArrowLeft className="mr-2" />
            Back to Dashboard
          </button>
          <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-600 via-purple-600 to-indigo-600 bg-clip-text text-transparent mb-2">
            User Policy Breakdown
          </h1>
          <p className="text-gray-600 mt-1 text-lg">
            Click any user to open refundable/non-refundable policy contributors
          </p>
        </div>

        {/* User Tiles Grid */}
        {userStats.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {userStats.map((user, index) => (
              <div
                key={user.id}
                className="card cursor-pointer hover:shadow-xl hover:scale-[1.02] transition-all duration-300 animate-slideUp border-l-4 border-blue-500 p-4"
                style={{ animationDelay: `${index * 0.1}s` }}
                onClick={() => handleUserClick(user.id, formatUserDisplayName(`${user.first_name || ''} ${user.last_name || ''}`))}
              >
                {/* User Header */}
                <div className="flex items-center mb-3 pb-3 border-b border-gray-200">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-r from-blue-500 to-purple-600 flex items-center justify-center text-white font-bold text-sm">
                    {formatUserDisplayName(`${user.first_name || ''} ${user.last_name || ''}`).charAt(0)}
                  </div>
                  <div className="ml-3">
                    <h3 className="text-base font-bold text-gray-800">
                      {formatUserDisplayName(`${user.first_name || ''} ${user.last_name || ''}`)}
                    </h3>
                    <p className="text-xs text-gray-600">{user.email}</p>
                  </div>
                </div>

                {/* Stats Grid */}
                <div className="space-y-2.5">
                  {/* Total Policies */}
                  <div className="flex items-center justify-between p-2.5 bg-blue-50 rounded-lg">
                    <div className="flex items-center">
                      <FaFileAlt className="text-blue-600 mr-3" />
                      <span className="text-xs font-medium text-gray-700">Total Policies</span>
                    </div>
                    <span className="text-lg font-bold text-blue-600">
                      {user.total_policies}
                    </span>
                  </div>

                  {/* Total Premium */}
                  <div className="flex items-center justify-between p-2.5 bg-purple-50 rounded-lg">
                    <div className="flex items-center">
                      <FaRupeeSign className="text-purple-600 mr-3" />
                      <span className="text-xs font-medium text-gray-700">Annual Premium (Total)</span>
                    </div>
                    <span className="text-base font-bold text-purple-600">
                      {formatCurrency(user.total_annual_premium)}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="p-3 bg-cyan-50 rounded-lg border border-cyan-100">
                      <p className="text-xs text-cyan-700 font-semibold">Refundable</p>
                      <p className="text-xs font-bold text-cyan-800 mt-1">
                        {formatCurrency(user.refundable_annual_premium || 0)}
                      </p>
                    </div>
                    <div className="p-3 bg-orange-50 rounded-lg border border-orange-100">
                      <p className="text-xs text-orange-700 font-semibold">Non-Refundable</p>
                      <p className="text-xs font-bold text-orange-800 mt-1">
                        {formatCurrency(user.non_refundable_annual_premium || 0)}
                      </p>
                    </div>
                  </div>
                </div>

                {/* View Details Button */}
                <div className="mt-3 pt-3 border-t border-gray-200">
                  <button className="w-full btn btn-primary flex items-center justify-center text-sm py-2">
                    <FaChartLine className="mr-2 text-xs" />
                    View Policy Details
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="card text-center py-12">
            <FaUser className="mx-auto text-6xl text-gray-300 mb-4" />
            <p className="text-gray-500 text-lg">No users found</p>
          </div>
        )}
      </div>
    </Layout>
  );
};

export default UserPolicyBreakdown;
