import React, { useEffect, useState } from 'react';
import { Check, AlertCircle, Clock, Edit3 } from 'lucide-react';
import axios from 'axios';

interface Task {
  id: number;
  title: string;
  description?: string;
  due_at: string;
  status: string;
  frequency: string;
  notification_emails?: string[];
}

interface TaskListItemProps {
  task: Task;
  onTaskClick: (taskId: number) => void;
  onToggleStatus?: (taskId: number, newStatus: string) => void;
}

export const TaskListItem: React.FC<TaskListItemProps> = ({
  task,
  onTaskClick,
  onToggleStatus,
}) => {
  const [hasChanges, setHasChanges] = useState(false);
  const [lastChangedBy, setLastChangedBy] = useState<string | null>(null);
  const [lastChangeTime, setLastChangeTime] = useState<string | null>(null);

  useEffect(() => {
    fetchTaskChanges();
  }, [task.id]);

  const fetchTaskChanges = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`/api/tasks/${task.id}/history`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      // Check if there are any updates (not just creation)
      const updates = response.data.filter((entry: any) => entry.action === 'updated');
      if (updates.length > 0) {
        setHasChanges(true);
        const latestUpdate = updates[0];
        setLastChangedBy(latestUpdate.name || latestUpdate.email);
        setLastChangeTime(latestUpdate.created_at);
      }
    } catch (err) {
      console.error('Error fetching task changes:', err);
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    if (date.toDateString() === today.toDateString()) {
      return 'Today';
    } else if (date.toDateString() === tomorrow.toDateString()) {
      return 'Tomorrow';
    }
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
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

  const formatLastChangeTime = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  const isOverdue = new Date(task.due_at) < new Date() && task.status !== 'done';
  const isDue = new Date(task.due_at).toDateString() === new Date().toDateString() && task.status !== 'done';
  const isCompleted = task.status === 'done';

  return (
    <div
      onClick={() => onTaskClick(task.id)}
      className={`p-4 border rounded-lg cursor-pointer transition hover:shadow-md ${
        isCompleted
          ? 'bg-gray-50 border-gray-200'
          : isOverdue
          ? 'bg-red-50 border-red-200 hover:bg-red-100'
          : isDue
          ? 'bg-yellow-50 border-yellow-200 hover:bg-yellow-100'
          : 'bg-white border-gray-200 hover:bg-blue-50'
      }`}
    >
      <div className="flex items-start justify-between gap-4">
        {/* Left side - Content */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-2">
            {/* Status Icon */}
            <div
              onClick={(e) => {
                e.stopPropagation();
                if (onToggleStatus) {
                  onToggleStatus(task.id, isCompleted ? 'pending' : 'done');
                }
              }}
              title={isCompleted ? 'Mark as pending' : 'Mark as completed'}
              className={`flex-shrink-0 w-7 h-7 rounded-full border-2 flex items-center justify-center cursor-pointer transition-all shadow-sm hover:scale-110 ${
                isCompleted
                  ? 'bg-green-500 border-green-600 hover:bg-green-600'
                  : isOverdue
                  ? 'border-red-500 hover:bg-red-50 hover:border-red-600'
                  : isDue
                  ? 'border-yellow-500 hover:bg-yellow-50 hover:border-yellow-600'
                  : 'border-gray-400 hover:border-blue-500 hover:bg-blue-50'
              }`}
            >
              {isCompleted && <Check className="w-4 h-4 text-white" />}
            </div>

            {/* Title */}
            <div className="flex-1 min-w-0">
              <h4
                className={`font-semibold truncate ${
                  isCompleted ? 'line-through text-gray-600' : 'text-gray-800'
                }`}
              >
                {task.title}
              </h4>
            </div>

            {/* Status Badge */}
            {!isCompleted && (
              <div
                className={`flex items-center gap-1 flex-shrink-0 ${
                  isOverdue ? 'text-red-600' : isDue ? 'text-yellow-600' : 'text-blue-600'
                }`}
              >
                {isOverdue && (
                  <>
                    <AlertCircle className="w-4 h-4" />
                    <span className="text-xs font-semibold">OVERDUE</span>
                  </>
                )}
                {isDue && (
                  <>
                    <Clock className="w-4 h-4" />
                    <span className="text-xs font-semibold">DUE TODAY</span>
                  </>
                )}
              </div>
            )}
          </div>

          {/* Description */}
          {task.description && (
            <p className="text-sm text-gray-600 line-clamp-2 mb-2">
              {task.description}
            </p>
          )}

          {/* Metadata */}
          <div className="flex items-center gap-4 text-xs text-gray-500 flex-wrap">
            <div className="flex items-center gap-1">
              <Clock className="w-3 h-3" />
              <span>{formatDate(task.due_at)} at {formatTime(task.due_at)}</span>
            </div>

            {task.notification_emails && task.notification_emails.length > 0 && (
              <div className="flex items-center gap-1">
                <span>👥 {task.notification_emails.length} shared</span>
              </div>
            )}

            {/* Modification Indicator */}
            {hasChanges && lastChangedBy && (
              <div className="flex items-center gap-1 bg-blue-100 text-blue-700 px-2 py-1 rounded">
                <Edit3 className="w-3 h-3" />
                <span className="font-medium">Modified</span>
              </div>
            )}
          </div>

          {/* Last Change Info */}
          {hasChanges && lastChangedBy && lastChangeTime && (
            <div className="mt-2 p-2 bg-white bg-opacity-60 rounded text-xs text-gray-600">
              <span className="font-medium text-blue-700">Last updated by {lastChangedBy}</span>
              <span className="text-gray-500 ml-1">({formatLastChangeTime(lastChangeTime)})</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
