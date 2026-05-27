import React, { useEffect, useState } from 'react';
import api from '../api';
import { BarChart3, Calendar, CheckCircle, Clock, AlertCircle, TrendingUp } from 'lucide-react';
import { AdminOrganization } from './admin/AdminOrganization';
import { Admin } from './admin/Admin';

interface DashboardMetrics {
  today_tasks_count: number;
  completed_today: number;
  pending_tasks_count: number;
  upcoming_meetings_count: number;
  pending_followups_count: number;
  recent_tasks: any[];
  recent_meetings: any[];
}

interface DashboardProps {
  showAdmin?: boolean;
  showOrganisation?: boolean;
}

export const Dashboard: React.FC<DashboardProps> = ({ showAdmin = false, showOrganisation = false }) => {
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!showAdmin && !showOrganisation) {
      fetchDashboard();
    }
  }, [showAdmin, showOrganisation]);

  const fetchDashboard = async () => {
    try {
      setLoading(true);
      const data = await api.getDashboard();
      setMetrics(data);
      setError(null);
    } catch (err) {
      setError('Failed to load dashboard');
    } finally {
      setLoading(false);
    }
  };

  // Show Organisation panel if requested
  if (showOrganisation) {
    return <AdminOrganization />;
  }

  // Show Admin panel if requested
  if (showAdmin) {
    return <Admin />;
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-gray-500">Loading dashboard...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-red-500">{error}</div>
      </div>
    );
  }

  if (!metrics) {
    return null;
  }

  const statCards = [
    {
      title: 'Today\'s Tasks',
      value: metrics.today_tasks_count,
      icon: <Clock className="w-6 h-6" />,
      bgColor: 'bg-blue-50',
      textColor: 'text-blue-600',
      borderColor: 'border-blue-200'
    },
    {
      title: 'Completed Today',
      value: metrics.completed_today,
      icon: <CheckCircle className="w-6 h-6" />,
      bgColor: 'bg-green-50',
      textColor: 'text-green-600',
      borderColor: 'border-green-200'
    },
    {
      title: 'Pending Tasks',
      value: metrics.pending_tasks_count,
      icon: <AlertCircle className="w-6 h-6" />,
      bgColor: 'bg-orange-50',
      textColor: 'text-orange-600',
      borderColor: 'border-orange-200'
    },
    {
      title: 'Upcoming Meetings',
      value: metrics.upcoming_meetings_count,
      icon: <Calendar className="w-6 h-6" />,
      bgColor: 'bg-purple-50',
      textColor: 'text-purple-600',
      borderColor: 'border-purple-200'
    },
    {
      title: 'Follow-ups Pending',
      value: metrics.pending_followups_count,
      icon: <TrendingUp className="w-6 h-6" />,
      bgColor: 'bg-red-50',
      textColor: 'text-red-600',
      borderColor: 'border-red-200'
    }
  ];

  return (
    <div className="p-6 bg-gray-50 min-h-screen">
      <div className="max-w-7xl mx-auto">
        <div className="flex items-center gap-3 mb-8">
          <BarChart3 className="w-8 h-8 text-blue-600" />
          <h1 className="text-3xl font-bold text-gray-800">Dashboard</h1>
        </div>

        {/* Stat Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
          {statCards.map((card, idx) => (
            <div
              key={idx}
              className={`${card.bgColor} border ${card.borderColor} rounded-lg p-6 shadow-sm hover:shadow-md transition`}
            >
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-gray-600 text-sm font-medium">{card.title}</p>
                  <p className={`${card.textColor} text-3xl font-bold mt-2`}>{card.value}</p>
                </div>
                <div className={`${card.textColor}`}>{card.icon}</div>
              </div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Recent Tasks */}
          <div className="bg-white rounded-lg shadow-sm p-6">
            <h2 className="text-lg font-semibold text-gray-800 mb-4">Recent Tasks</h2>
            <div className="space-y-3">
              {metrics.recent_tasks && metrics.recent_tasks.length > 0 ? (
                metrics.recent_tasks.map((task, idx) => (
                  <div
                    key={idx}
                    className="flex items-start gap-3 p-3 bg-gray-50 rounded border border-gray-200"
                  >
                    <div className="flex-1">
                      <p className="font-medium text-gray-800">{task.title}</p>
                      <p className="text-sm text-gray-600 mt-1">{task.description}</p>
                      <div className="flex gap-2 mt-2">
                        <span
                          className={`text-xs font-semibold px-2 py-1 rounded ${
                            task.status === 'completed'
                              ? 'bg-green-100 text-green-700'
                              : task.status === 'in_progress'
                              ? 'bg-blue-100 text-blue-700'
                              : 'bg-gray-100 text-gray-700'
                          }`}
                        >
                          {task.status}
                        </span>
                        <span
                          className={`text-xs font-semibold px-2 py-1 rounded ${
                            task.priority === 'high'
                              ? 'bg-red-100 text-red-700'
                              : task.priority === 'medium'
                              ? 'bg-orange-100 text-orange-700'
                              : 'bg-green-100 text-green-700'
                          }`}
                        >
                          {task.priority}
                        </span>
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-gray-500 text-center py-4">No recent tasks</p>
              )}
            </div>
          </div>

          {/* Recent Meetings */}
          <div className="bg-white rounded-lg shadow-sm p-6">
            <h2 className="text-lg font-semibold text-gray-800 mb-4">Recent Meetings</h2>
            <div className="space-y-3">
              {metrics.recent_meetings && metrics.recent_meetings.length > 0 ? (
                metrics.recent_meetings.map((meeting, idx) => (
                  <div
                    key={idx}
                    className="flex items-start gap-3 p-3 bg-gray-50 rounded border border-gray-200"
                  >
                    <div className="flex-1">
                      <p className="font-medium text-gray-800">{meeting.client_name}</p>
                      <p className="text-sm text-gray-600 mt-1">{meeting.agenda}</p>
                      <div className="flex gap-2 mt-2">
                        <span className="text-xs text-gray-500">
                          📧 {meeting.client_email}
                        </span>
                        <span
                          className={`text-xs font-semibold px-2 py-1 rounded ${
                            meeting.status === 'completed'
                              ? 'bg-green-100 text-green-700'
                              : meeting.status === 'scheduled'
                              ? 'bg-blue-100 text-blue-700'
                              : 'bg-gray-100 text-gray-700'
                          }`}
                        >
                          {meeting.status}
                        </span>
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-gray-500 text-center py-4">No recent meetings</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
