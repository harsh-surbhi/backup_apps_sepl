import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { analyticsService } from '../services/analytics.service';
import { getDashboardFilterParams } from '../utils/dashboardFilter';
import { FaArrowLeft, FaExclamationTriangle, FaShieldAlt, FaFolder } from 'react-icons/fa';

const UpcomingRenewals = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [renewals, setRenewals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedRenewalFilter, setSelectedRenewalFilter] = useState('ALL');
  const dashboardFilter = getDashboardFilterParams(location.state?.dashboardFilter || {});

  useEffect(() => {
    loadRenewals();
  }, [dashboardFilter.filter, dashboardFilter.fromDate, dashboardFilter.toDate]);

  const loadRenewals = async () => {
    try {
      const data = await analyticsService.getUpcomingRenewalsByCategory(dashboardFilter);
      setRenewals(data);
    } catch (error) {
      console.error('Error loading upcoming renewals:', error);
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
            <p className="text-xl font-semibold text-gray-700 animate-pulse">Loading upcoming renewals...</p>
          </div>
        </div>
      </Layout>
    );
  }

  const totalRenewals = renewals.reduce((sum, r) => sum + r.renewal_count, 0);
  const totalUpcoming = renewals.reduce((sum, r) => sum + Number(r.upcoming_count || 0), 0);
  const totalExpired = renewals.reduce((sum, r) => sum + Number(r.expired_count || 0), 0);

  const getCategoryCountForFilter = (renewal) => {
    if (selectedRenewalFilter === 'UPCOMING') return Number(renewal.upcoming_count || 0);
    if (selectedRenewalFilter === 'EXPIRED') return Number(renewal.expired_count || 0);
    return Number(renewal.renewal_count || 0);
  };

  const filteredRenewals = renewals.filter((renewal) => getCategoryCountForFilter(renewal) > 0);

  const summaryCardClass = (filterKey, baseClasses) => {
    const isActive = selectedRenewalFilter === filterKey;
    return `${baseClasses} cursor-pointer transition-all duration-300 hover:scale-105 ${isActive ? 'ring-4 ring-offset-2 ring-blue-300 scale-[1.02]' : ''}`;
  };

  return (
    <Layout>
      <div className="space-y-6">
        {/* Header */}
        <div className="animate-slideDown">
          <button
            onClick={() => navigate('/dashboard', { state: { dashboardFilter } })}
            className="flex items-center text-blue-600 hover:text-blue-700 mb-4 font-semibold transition-colors"
          >
            <FaArrowLeft className="mr-2" />
            Back to Dashboard
          </button>
          <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent mb-2">
            Renewals & Expired Policies
          </h1>
          <p className="text-gray-600 mt-1 text-lg">Renewals grouped by category with expired policy visibility</p>
        </div>

        {/* Summary */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <button
            type="button"
            onClick={() => setSelectedRenewalFilter('ALL')}
            className={summaryCardClass('ALL', 'card bg-gradient-to-br from-red-500 to-red-600 text-white animate-slideUp text-left')}
            style={{ animationDelay: '0s' }}
          >
            <FaExclamationTriangle className="text-4xl mb-3 opacity-80" />
            <p className="text-red-100 text-sm mb-1">Total Renewals Due</p>
            <p className="text-3xl font-bold">{totalRenewals}</p>
          </button>
          <button
            type="button"
            onClick={() => setSelectedRenewalFilter('UPCOMING')}
            className={summaryCardClass('UPCOMING', 'card bg-gradient-to-br from-orange-500 to-orange-600 text-white animate-slideUp text-left')}
            style={{ animationDelay: '0.1s' }}
          >
            <FaShieldAlt className="text-4xl mb-3 opacity-80" />
            <p className="text-orange-100 text-sm mb-1">near to expired</p>
            <p className="text-3xl font-bold">{totalUpcoming}</p>
          </button>
          <button
            type="button"
            onClick={() => setSelectedRenewalFilter('EXPIRED')}
            className={summaryCardClass('EXPIRED', 'card bg-gradient-to-br from-yellow-500 to-yellow-600 text-white animate-slideUp text-left')}
            style={{ animationDelay: '0.2s' }}
          >
            <FaFolder className="text-4xl mb-3 opacity-80" />
            <p className="text-yellow-100 text-sm mb-1">Already Expired Policies</p>
            <p className="text-3xl font-bold">
              {totalExpired}
            </p>
          </button>
        </div>

        {/* Renewal Categories Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredRenewals.map((renewal, idx) => (
            <div
              key={renewal.policy_type}
              className="card cursor-pointer hover:shadow-2xl hover:scale-105 transition-all duration-300 animate-slideUp border-l-4 border-red-500"
              style={{ animationDelay: `${idx * 0.1}s` }}
              onClick={() => navigate(`/renewal-details/${encodeURIComponent(renewal.policy_type)}`, {
                state: { dashboardFilter, renewalStatusFilter: selectedRenewalFilter }
              })}
            >
              <div className="flex items-start justify-between mb-4">
                <div className="bg-gradient-to-br from-red-500 to-orange-600 text-white rounded-full p-3">
                  <FaExclamationTriangle className="text-2xl" />
                </div>
                <span className="bg-red-100 text-red-800 text-xs font-bold px-3 py-1 rounded-full animate-pulse">
                  {getCategoryCountForFilter(renewal)} {getCategoryCountForFilter(renewal) === 1 ? 'Policy' : 'Policies'}
                </span>
              </div>

              <h3 className="text-xl font-bold text-gray-900 mb-4">{renewal.policy_type}</h3>

              <div className="space-y-3">
                <div className="flex justify-between items-center p-3 bg-orange-50 rounded-lg">
                  <span className="text-sm font-medium text-gray-700">near to expired</span>
                  <span className="text-lg font-bold text-orange-600">
                    {renewal.upcoming_count || 0}
                  </span>
                </div>

                <div className="flex justify-between items-center p-3 bg-red-50 rounded-lg">
                  <span className="text-sm font-medium text-gray-700">Already Expired</span>
                  <span className="text-lg font-bold text-red-600">
                    {renewal.expired_count || 0}
                  </span>
                </div>
              </div>

              <div className="mt-4 pt-4 border-t border-gray-200">
                <p className="text-center text-xs text-gray-600 mb-2">
                  Expired: <span className="font-bold text-red-600">{renewal.expired_count || 0}</span>
                </p>
                <p className="text-center text-sm text-red-600 font-semibold flex items-center justify-center gap-2">
                  View Renewal Details →
                </p>
              </div>
            </div>
          ))}
        </div>

        {renewals.length === 0 && (
          <div className="card text-center py-12 bg-gradient-to-br from-green-50 to-emerald-50">
            <FaExclamationTriangle className="mx-auto text-4xl text-green-300 mb-4" />
            <p className="text-green-600 text-lg font-semibold">No upcoming renewals!</p>
            <p className="text-gray-500 mt-2">All your policies are current and not expiring within the next 60 days.</p>
          </div>
        )}

        {renewals.length > 0 && filteredRenewals.length === 0 && (
          <div className="card text-center py-12 bg-gradient-to-br from-yellow-50 to-orange-50">
            <FaExclamationTriangle className="mx-auto text-4xl text-orange-300 mb-4" />
            <p className="text-orange-600 text-lg font-semibold">No matching categories</p>
            <p className="text-gray-500 mt-2">This renewal filter has no categories in the selected date range.</p>
          </div>
        )}
      </div>
    </Layout>
  );
};

export default UpcomingRenewals;
