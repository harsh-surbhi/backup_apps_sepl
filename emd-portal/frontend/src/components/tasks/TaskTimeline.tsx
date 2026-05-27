import React, { useEffect, useState } from 'react';
import { History, User, Calendar, Edit3, CheckCircle, AlertCircle, Send } from 'lucide-react';
import axios from 'axios';

interface HistoryEntry {
  id: number;
  task_id: number;
  user_id: number;
  action: string;
  changed_fields?: Record<string, any>;
  comment?: string;
  created_at: string;
  email: string;
  name: string;
}

interface TaskTimelineProps {
  taskId: number;
}

export const TaskTimeline: React.FC<TaskTimelineProps> = ({ taskId }) => {
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>('');
  const [newComment, setNewComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [taskStatus, setTaskStatus] = useState<'pending' | 'done'>('pending');

  useEffect(() => {
    fetchHistory();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [taskId]);

  const fetchHistory = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      const response = await axios.get(`/api/tasks/${taskId}/history`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setHistory(response.data);
      
      // Extract task status from history (check if any status change to done)
      const statusEntries = response.data.filter((entry: any) => 
        entry.action === 'updated' && entry.changed_fields && entry.changed_fields.status
      );
      if (statusEntries.length > 0) {
        const latestStatusChange = statusEntries[0];
        if (latestStatusChange.changed_fields.status.to === 'done') {
          setTaskStatus('done');
        }
      }
      
      setError('');
    } catch (err) {
      console.error('Error fetching task history:', err);
      setError('Failed to load task history');
    } finally {
      setLoading(false);
    }
  };

  const handleAddUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim() || submitting) return;

    try {
      setSubmitting(true);
      const token = localStorage.getItem('token');
      await axios.post(
        `/api/tasks/${taskId}/update`,
        { comment: newComment.trim(), action: 'progress_update' },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setNewComment('');
      await fetchHistory();
    } catch (err: any) {
      console.error('Error adding update:', err);
      const errorMsg = err.response?.data?.error || 'Failed to add update';
      setError(errorMsg);
    } finally {
      setSubmitting(false);
    }
  };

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

  const getChangeIcon = (action: string) => {
    if (action === 'created') return <Edit3 className="w-4 h-4 text-blue-600" />;
    if (action === 'updated') return <Edit3 className="w-4 h-4 text-yellow-600" />;
    if (action === 'deleted') return <AlertCircle className="w-4 h-4 text-red-600" />;
    return <CheckCircle className="w-4 h-4 text-green-600" />;
  };

  const getActionLabel = (action: string) => {
    if (action === 'created') return 'Created';
    if (action === 'updated') return 'Updated';
    if (action === 'deleted') return 'Deleted';
    if (action === 'progress_update') return 'Progress Update';
    if (action === 'collaborators_updated') return 'Collaborators Updated';
    return 'Modified';
  };

  const formatFieldValue = (field: string, value: any): string => {
    if (!value) return 'empty';
    
    // Format dates nicely
    if (field === 'due_at' || field === 'created_at') {
      const date = new Date(value);
      return date.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    }
    
    // Format status nicely
    if (field === 'status') {
      return value === 'done' ? 'Completed' : 'Pending';
    }
    
    // Format frequency
    if (field === 'frequency') {
      const freq = String(value).toLowerCase();
      return freq.charAt(0).toUpperCase() + freq.slice(1);
    }
    
    return String(value);
  };

  const getFieldLabel = (field: string): string => {
    const labels: Record<string, string> = {
      title: 'Title',
      description: 'Description',
      due_at: 'Due Date',
      status: 'Status',
      notify: 'Notifications',
      frequency: 'Frequency',
    };
    return labels[field] || field;
  };

  const renderChanges = (changes: Record<string, any>, action: string) => {
    if (!changes || Object.keys(changes).length === 0) {
      return null;
    }

    // Special handling for status changes - both done and pending
    if (changes.status && typeof changes.status === 'object') {
      const { from, to, updated_by } = changes.status;
      const actor = updated_by || 'a team member';
      
      if (to === 'done') {
        return (
          <div className="mt-3 bg-green-50 border border-green-300 rounded-lg p-3 flex items-start gap-2">
            <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-green-800 font-semibold text-sm">✓ Task Completed</p>
              <p className="text-green-700 text-xs mt-1">Status changed from {from === 'pending' ? 'Pending' : 'Done'} to Completed by {actor}</p>
            </div>
          </div>
        );
      }
      
      if (to === 'pending') {
        return (
          <div className="mt-3 bg-blue-50 border border-blue-300 rounded-lg p-3 flex items-start gap-2">
            <AlertCircle className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-blue-800 font-semibold text-sm">↻ Task Re-opened</p>
              <p className="text-blue-700 text-xs mt-1">Status changed from {from === 'done' ? 'Completed' : 'Pending'} to Pending by {actor}</p>
            </div>
          </div>
        );
      }
    }

    // Special handling for collaborator updates
    if (action === 'collaborators_updated') {
      return (
        <div className="mt-3 space-y-2">
          {changes.added_users && (
            <div className="bg-blue-50 p-3 rounded-lg border-l-4 border-blue-500">
              <p className="text-blue-700 text-sm flex items-center gap-2">
                <span className="font-semibold">👤 Added collaborators:</span>
                <span className="text-blue-600">{changes.added_users}</span>
              </p>
            </div>
          )}
          {changes.removed_users && (
            <div className="bg-red-50 p-3 rounded-lg border-l-4 border-red-500">
              <p className="text-red-700 text-sm flex items-center gap-2">
                <span className="font-semibold">👤 Removed collaborators:</span>
                <span className="text-red-600">{changes.removed_users}</span>
              </p>
            </div>
          )}
        </div>
      );
    }

    return (
      <div className="mt-3 space-y-2">
        {Object.entries(changes).map(([field, change]) => (
          <div key={field} className="bg-gray-50 p-2 rounded border-l-3 border-blue-400">
            <p className="text-gray-700 text-sm">
              <span className="font-semibold">{getFieldLabel(field)}</span>
              {typeof change === 'object' && change.from !== undefined && change.to !== undefined ? (
                <>
                  <span className="text-gray-500"> changed from </span>
                  <span className="text-red-600 font-medium">{formatFieldValue(field, change.from)}</span>
                  <span className="text-gray-500"> to </span>
                  <span className="text-green-600 font-medium">{formatFieldValue(field, change.to)}</span>
                </>
              ) : (
                <>
                  <span className="text-gray-500"> set to </span>
                  <span className="text-blue-600 font-medium">{formatFieldValue(field, change)}</span>
                </>
              )}
            </p>
          </div>
        ))}
      </div>
    );
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="text-gray-600">Loading activity log...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-lg">
        {error}
      </div>
    );
  }

  if (history.length === 0) {
    return (
      <div className="bg-gray-50 border-2 border-gray-200 rounded-lg p-8 text-center">
        <History className="w-10 h-10 text-gray-400 mx-auto mb-2" />
        <p className="text-gray-600">No activity yet</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Add Update Form - Only show if task is not done */}
      {taskStatus !== 'done' && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <h4 className="text-sm font-semibold text-blue-900 mb-3">Add Progress Update</h4>
          <form onSubmit={handleAddUpdate} className="space-y-3">
            <textarea
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              placeholder="Describe what you've completed or any updates on this task..."
              className="w-full px-3 py-2 border border-blue-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
              rows={3}
              disabled={submitting}
            />
            <button
              type="submit"
              disabled={!newComment.trim() || submitting}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition"
            >
              <Send className="w-4 h-4" />
              {submitting ? 'Adding...' : 'Add Update'}
            </button>
          </form>
          {error && <p className="text-red-600 text-sm mt-2 font-medium">{error}</p>}
        </div>
      )}

      {/* Task Completed Banner */}
      {taskStatus === 'done' && (
        <div className="bg-gradient-to-r from-green-50 to-emerald-50 border-2 border-green-300 rounded-lg p-5 flex items-center gap-4">
          <div className="flex-shrink-0">
            <CheckCircle className="w-8 h-8 text-green-600" />
          </div>
          <div className="flex-1">
            <h4 className="font-bold text-green-900 text-base">✓ Task Completed</h4>
            <p className="text-sm text-green-700 mt-1">This task has been marked as completed. View the timeline below to see all updates and collaborations.</p>
          </div>
        </div>
      )}

      <div className="flex items-center gap-2 mb-4">
        <History className="w-5 h-5 text-blue-600" />
        <h3 className="text-lg font-semibold text-gray-800">Activity Timeline</h3>
        <span className="text-sm text-gray-500">({history.length} {history.length === 1 ? 'entry' : 'entries'})</span>
      </div>

      <div className="relative">
        {/* Timeline line */}
        <div className="absolute left-4 top-0 bottom-0 w-0.5 bg-gray-200"></div>

        {/* Timeline entries */}
        <div className="space-y-6 ml-16">
          {history.map((entry, index) => (
            <div key={entry.id} className="relative">
              {/* Timeline dot */}
              <div className="absolute -left-12 top-1 w-6 h-6 rounded-full bg-white border-2 border-gray-300 flex items-center justify-center">
                {getChangeIcon(entry.action)}
              </div>

              {/* Content card */}
              <div className="bg-white border border-gray-200 rounded-lg p-4 shadow-sm hover:shadow-md hover:border-gray-300 transition-all">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className={`inline-block px-3 py-1 text-xs font-bold rounded-full transition ${
                      entry.action === 'created'
                        ? 'bg-blue-100 text-blue-700'
                        : entry.action === 'progress_update'
                        ? 'bg-purple-100 text-purple-700'
                        : entry.action === 'updated'
                        ? 'bg-yellow-100 text-yellow-700'
                        : entry.action === 'collaborators_updated'
                        ? 'bg-cyan-100 text-cyan-700'
                        : 'bg-gray-100 text-gray-700'
                    }`}>
                      {getActionLabel(entry.action)}
                    </span>
                  </div>
                  <div className="flex items-center gap-1 text-xs text-gray-500 whitespace-nowrap ml-2">
                    <Calendar className="w-3 h-3" />
                    {formatDate(entry.created_at)} · {formatTime(entry.created_at)}
                  </div>
                </div>

                <div className="flex items-center gap-2 mb-3 pb-3 border-b border-gray-100">
                  <User className="w-4 h-4 text-gray-400 flex-shrink-0" />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-gray-800">{entry.name || 'Unknown User'}</p>
                    <p className="text-xs text-gray-500 truncate">{entry.email}</p>
                  </div>
                </div>

                {entry.comment && (
                  <div className="bg-gray-50 border-l-4 border-blue-400 rounded p-3 mb-3 text-sm text-gray-700 whitespace-pre-wrap break-words">
                    {entry.comment}
                  </div>
                )}

                {entry.changed_fields && renderChanges(entry.changed_fields, entry.action)}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
