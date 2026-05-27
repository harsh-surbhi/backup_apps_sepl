import React, { useEffect, useState } from 'react';
import { X, AlertCircle, CheckCircle, Clock, Mail, Calendar } from 'lucide-react';
import axios from 'axios';
import { TaskTimeline } from './TaskTimeline';

interface TaskDetail {
  id: number;
  title: string;
  description: string;
  due_at: string;
  status: string;
  notify: boolean;
  frequency: string;
  created_at: string;
  updated_at: string;
  notification_emails: string[];
}

interface TaskDetailModalProps {
  taskId: number | null;
  onClose: () => void;
}

export const TaskDetailModal: React.FC<TaskDetailModalProps> = ({ taskId, onClose }) => {
  const [task, setTask] = useState<TaskDetail | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>('');
  const [activeTab, setActiveTab] = useState<'details' | 'history'>('details');

  useEffect(() => {
    if (taskId) {
      fetchTask();
    }
  }, [taskId]);

  const fetchTask = async () => {
    if (!taskId) return;
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      const response = await axios.get(`/api/tasks/${taskId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setTask(response.data);
      setError('');
    } catch (err) {
      console.error('Error fetching task:', err);
      setError('Failed to load task details');
    } finally {
      setLoading(false);
    }
  };

  if (!taskId) return null;

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
  };

  const isOverdue = task && new Date(task.due_at) < new Date() && task.status !== 'done';
  const isDue = task && new Date(task.due_at).toDateString() === new Date().toDateString() && task.status !== 'done';

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="sticky top-0 bg-gradient-to-r from-blue-600 to-blue-700 text-white px-6 py-4 flex items-center justify-between">
          <h2 className="text-2xl font-bold">Task Details</h2>
          <button
            onClick={onClose}
            className="p-1 hover:bg-blue-500 rounded-lg transition"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Tabs */}
        <div className="border-b flex">
          <button
            onClick={() => setActiveTab('details')}
            className={`flex-1 px-4 py-3 font-medium text-center transition ${
              activeTab === 'details'
                ? 'border-b-2 border-blue-600 text-blue-600'
                : 'text-gray-600 hover:text-gray-800'
            }`}
          >
            Details
          </button>
          <button
            onClick={() => setActiveTab('history')}
            className={`flex-1 px-4 py-3 font-medium text-center transition ${
              activeTab === 'history'
                ? 'border-b-2 border-blue-600 text-blue-600'
                : 'text-gray-600 hover:text-gray-800'
            }`}
          >
            Activity Log
          </button>
        </div>

        {/* Content */}
        <div className="p-6">
          {loading && (
            <div className="flex items-center justify-center py-8">
              <div className="text-gray-600">Loading...</div>
            </div>
          )}

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-lg">
              {error}
            </div>
          )}

          {task && activeTab === 'details' && (
            <div className="space-y-4">
              {/* Status Badge */}
              <div>
                <div className="flex items-center gap-2">
                  {task.status === 'done' ? (
                    <CheckCircle className="w-5 h-5 text-green-600" />
                  ) : isOverdue ? (
                    <AlertCircle className="w-5 h-5 text-red-600" />
                  ) : isDue ? (
                    <Clock className="w-5 h-5 text-yellow-600" />
                  ) : (
                    <Clock className="w-5 h-5 text-blue-600" />
                  )}
                  <span className={`px-3 py-1 rounded-full text-sm font-bold ${
                    task.status === 'done'
                      ? 'bg-gradient-to-r from-green-100 to-emerald-100 text-green-800 border border-green-300'
                      : isOverdue
                      ? 'bg-red-100 text-red-800'
                      : isDue
                      ? 'bg-yellow-100 text-yellow-800'
                      : 'bg-blue-100 text-blue-800'
                  }`}>
                    {task.status === 'done' ? 'Completed' : isOverdue ? 'Overdue' : isDue ? 'Due Today' : 'Pending'}
                  </span>
                </div>
              </div>

              {/* Title */}
              <div>
                <h3 className="text-2xl font-bold text-gray-800 mb-2">{task.title}</h3>
              </div>

              {/* Description */}
              {task.description && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                  <p className="text-gray-600 whitespace-pre-wrap">{task.description}</p>
                </div>
              )}

              {/* Due Date */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Due Date</label>
                <div className="flex items-center gap-2 text-gray-600">
                  <Calendar className="w-4 h-4" />
                  <span>{formatDate(task.due_at)}</span>
                  <span className="text-gray-400">•</span>
                  <span>{formatTime(task.due_at)}</span>
                </div>
              </div>

              {/* Frequency */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Frequency</label>
                <p className="text-gray-600 capitalize">{task.frequency}</p>
              </div>

              {/* Shared With */}
              {task.notification_emails && task.notification_emails.length > 0 && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Shared With</label>
                  <div className="space-y-2">
                    {task.notification_emails.map((email) => (
                      <div key={email} className="flex items-center gap-2 bg-gray-50 p-2 rounded">
                        <Mail className="w-4 h-4 text-gray-500" />
                        <span className="text-gray-700">{email}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Timestamps */}
              <div className="border-t pt-4 mt-4 text-xs text-gray-500 space-y-1">
                <p>Created: {formatDate(task.created_at)} at {formatTime(task.created_at)}</p>
                <p>Last Modified: {formatDate(task.updated_at)} at {formatTime(task.updated_at)}</p>
              </div>
            </div>
          )}

          {activeTab === 'history' && <TaskTimeline taskId={taskId} />}
        </div>
      </div>
    </div>
  );
};
