import React from 'react';
import {
  Trash2, Edit2, CheckCircle, Circle, AlertCircle, Flag,
  Calendar, Clock, Tag, Star
} from 'lucide-react';

interface TaskCardProps {
  task: any;
  onEdit: (task: any) => void;
  onDelete: (taskId: number) => void;
  onStatusChange: (taskId: number, status: string) => void;
  onFavorite?: (taskId: number) => void;
  isFavorite?: boolean;
  compact?: boolean;
}

export const TaskCard: React.FC<TaskCardProps> = ({
  task,
  onEdit,
  onDelete,
  onStatusChange,
  onFavorite,
  isFavorite = false,
  compact = false
}) => {
  const priorityConfig: any = {
    high: { color: 'text-red-600', bg: 'bg-red-50', border: 'border-red-200' },
    medium: { color: 'text-yellow-600', bg: 'bg-yellow-50', border: 'border-yellow-200' },
    low: { color: 'text-green-600', bg: 'bg-green-50', border: 'border-green-200' }
  };

  const statusConfig: any = {
    planned: { icon: Circle, color: 'text-gray-400', label: 'Planned' },
    in_progress: { icon: Clock, color: 'text-blue-500', label: 'In Progress' },
    completed: { icon: CheckCircle, color: 'text-green-500', label: 'Completed' },
    pending: { icon: AlertCircle, color: 'text-orange-500', label: 'Pending' }
  };

  const priority = priorityConfig[task.priority] || priorityConfig.medium;
  const statusCfg = statusConfig[task.status] || statusConfig.planned;
  const StatusIcon = statusCfg.icon;

  const formatDate = (dateStr: string) => {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    if (date.toDateString() === today.toDateString()) {
      return 'Today';
    } else if (date.toDateString() === tomorrow.toDateString()) {
      return 'Tomorrow';
    }
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  const isDueSoon = () => {
    if (!task.due_date) return false;
    const dueDate = new Date(task.due_date);
    const today = new Date();
    const daysUntilDue = Math.floor((dueDate.getTime() - today.getTime()) / (1000 * 3600 * 24));
    return daysUntilDue <= 3 && daysUntilDue >= 0;
  };

  const isOverdue = () => {
    if (!task.due_date) return false;
    return new Date(task.due_date) < new Date() && task.status !== 'completed';
  };

  if (compact) {
    return (
      <div className="p-3 bg-white border border-gray-200 rounded-lg hover:shadow-md transition-shadow group">
        <div className="flex items-start justify-between gap-2">
          <button
            onClick={() => onStatusChange(task.id, task.status === 'completed' ? 'planned' : 'completed')}
            className="mt-1 flex-shrink-0"
          >
            {task.status === 'completed' ? (
              <CheckCircle size={20} className="text-green-500" />
            ) : (
              <Circle size={20} className="text-gray-300 hover:text-blue-500" />
            )}
          </button>

          <div className="flex-1 min-w-0">
            <p className={`text-sm font-medium ${task.status === 'completed' ? 'line-through text-gray-400' : 'text-gray-900'}`}>
              {task.title}
            </p>
            <div className="mt-1 flex items-center gap-2 text-xs text-gray-500">
              {task.due_date && (
                <>
                  <Calendar size={14} />
                  <span className={isOverdue() ? 'text-red-600 font-semibold' : isDueSoon() ? 'text-orange-600' : ''}>
                    {formatDate(task.due_date)}
                  </span>
                </>
              )}
            </div>
          </div>

          <div className="flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity flex gap-1">
            <button
              onClick={() => onEdit(task)}
              className="p-1 hover:bg-blue-50 rounded transition-colors"
            >
              <Edit2 size={16} className="text-blue-600" />
            </button>
            <button
              onClick={() => onDelete(task.id)}
              className="p-1 hover:bg-red-50 rounded transition-colors"
            >
              <Trash2 size={16} className="text-red-600" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`
      p-4 bg-white border-2 rounded-lg transition-all duration-200
      hover:shadow-lg hover:border-blue-200 group
      ${isOverdue() ? 'border-red-200 bg-red-50/30' : isDueSoon() ? 'border-yellow-200' : 'border-gray-200'}
    `}>
      {/* Header with checkbox and favorite */}
      <div className="flex items-start justify-between mb-3">
        <button
          onClick={() => onStatusChange(task.id, task.status === 'completed' ? 'planned' : 'completed')}
          className="flex-shrink-0 mt-1 transition-colors"
        >
          {task.status === 'completed' ? (
            <CheckCircle size={24} className="text-green-500" />
          ) : (
            <Circle size={24} className="text-gray-300 hover:text-blue-500" />
          )}
        </button>

        <div className="flex-1 ml-3">
          <h3 className={`font-semibold text-base ${task.status === 'completed' ? 'line-through text-gray-400' : 'text-gray-900'}`}>
            {task.title}
          </h3>
        </div>

        <button
          onClick={() => onFavorite?.(task.id)}
          className="flex-shrink-0 p-1.5 rounded-lg hover:bg-yellow-50 transition-colors"
        >
          <Star
            size={20}
            className={isFavorite ? 'fill-yellow-400 text-yellow-400' : 'text-gray-300 hover:text-yellow-400'}
          />
        </button>
      </div>

      {/* Description */}
      {task.description && (
        <p className="text-sm text-gray-600 mb-3 line-clamp-2">
          {task.description}
        </p>
      )}

      {/* Tags and Category */}
      <div className="flex flex-wrap gap-2 mb-3">
        {task.category && (
          <div className="flex items-center gap-1 px-2 py-1 bg-blue-100 text-blue-700 rounded-full text-xs font-medium">
            <Tag size={12} />
            {task.category}
          </div>
        )}
      </div>

      {/* Meta info */}
      <div className="flex items-center justify-between flex-wrap gap-2 mb-3 pb-3 border-t border-gray-100">
        {/* Status */}
        <div className="flex items-center gap-1 text-xs">
          <StatusIcon size={16} className={statusCfg.color} />
          <span className="text-gray-600">{statusCfg.label}</span>
        </div>

        {/* Priority */}
        <div className={`flex items-center gap-1 px-2 py-1 rounded-full ${priority.bg} ${priority.color} text-xs font-medium`}>
          <Flag size={12} />
          {task.priority.charAt(0).toUpperCase() + task.priority.slice(1)}
        </div>

        {/* Due Date */}
        {task.due_date && (
          <div className={`flex items-center gap-1 text-xs ${isOverdue() ? 'text-red-600 font-semibold' : isDueSoon() ? 'text-orange-600' : 'text-gray-600'}`}>
            <Calendar size={14} />
            {formatDate(task.due_date)}
          </div>
        )}
      </div>

      {/* Actions */}
      <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
        <button
          onClick={() => onEdit(task)}
          className="flex-1 flex items-center justify-center gap-2 px-3 py-2 bg-blue-50 hover:bg-blue-100 text-blue-600 rounded-lg font-medium transition-colors text-sm"
        >
          <Edit2 size={16} />
          Edit
        </button>
        <button
          onClick={() => onDelete(task.id)}
          className="flex-1 flex items-center justify-center gap-2 px-3 py-2 bg-red-50 hover:bg-red-100 text-red-600 rounded-lg font-medium transition-colors text-sm"
        >
          <Trash2 size={16} />
          Delete
        </button>
      </div>
    </div>
  );
};

export default TaskCard;
