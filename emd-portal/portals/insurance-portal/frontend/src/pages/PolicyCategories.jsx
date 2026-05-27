import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { analyticsService } from '../services/analytics.service';
import { getDashboardFilterParams } from '../utils/dashboardFilter';
import { formatCurrency } from '../utils/helpers';
import { FaArrowLeft, FaFolder } from 'react-icons/fa';

const PolicyCategories = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const dashboardFilter = getDashboardFilterParams(location.state?.dashboardFilter || {});

  useEffect(() => {
    loadCategories();
  }, [dashboardFilter.filter, dashboardFilter.fromDate, dashboardFilter.toDate]);

  const loadCategories = async () => {
    try {
      const data = await analyticsService.getPoliciesByCategory(dashboardFilter);
      setCategories(data);
    } catch (error) {
      console.error('Error loading policy categories:', error);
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
            <p className="text-xl font-semibold text-gray-700 animate-pulse">Loading policy categories...</p>
          </div>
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
            className="flex items-center text-blue-600 hover:text-blue-700 mb-4 font-semibold transition-colors"
          >
            <FaArrowLeft className="mr-2" />
            Back to Dashboard
          </button>
          <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent mb-2">
            Policy Categories Breakdown
          </h1>
          <p className="text-gray-600 mt-1 text-lg">Total Policy Amount by Category</p>
        </div>

        {/* Categories Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {categories.map((category, idx) => (
            <div
              key={category.policy_type}
              className="card cursor-pointer hover:shadow-2xl hover:scale-105 transition-all duration-300 animate-slideUp border-l-4 border-blue-500"
              style={{ animationDelay: `${idx * 0.1}s` }}
              onClick={() => navigate(`/category-details/${encodeURIComponent(category.policy_type)}`, { state: { dashboardFilter } })}
            >
              <div className="flex items-start justify-between mb-4">
                <div className="bg-gradient-to-br from-blue-500 to-purple-600 text-white rounded-full p-3">
                  <FaFolder className="text-2xl" />
                </div>
                <span className="bg-blue-100 text-blue-800 text-xs font-bold px-3 py-1 rounded-full">
                  {category.policy_count} {category.policy_count === 1 ? 'Policy' : 'Policies'}
                </span>
              </div>

              <h3 className="text-xl font-bold text-gray-900 mb-4">{category.policy_type}</h3>

              <div className="space-y-3">
                <div className="flex justify-between items-center p-3 bg-green-50 rounded-lg">
                  <span className="text-sm font-medium text-gray-700">Total Policy Amount</span>
                  <span className="text-lg font-bold text-green-600">
                    {formatCurrency(category.total_value)}
                  </span>
                </div>

                <div className="flex justify-between items-center p-3 bg-purple-50 rounded-lg">
                  <span className="text-sm font-medium text-gray-700">Annual Premium</span>
                  <span className="text-lg font-bold text-purple-600">
                    {formatCurrency(category.total_premium)}
                  </span>
                </div>
              </div>

              <div className="mt-4 pt-4 border-t border-gray-200">
                <p className="text-center text-sm text-blue-600 font-semibold flex items-center justify-center gap-2">
                  View Details →
                </p>
              </div>
            </div>
          ))}
        </div>

        {categories.length === 0 && (
          <div className="card text-center py-12">
            <p className="text-gray-500 text-lg">No policy categories found</p>
          </div>
        )}
      </div>
    </Layout>
  );
};

export default PolicyCategories;
