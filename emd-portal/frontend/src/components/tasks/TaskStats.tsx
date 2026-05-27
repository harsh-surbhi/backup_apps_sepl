import React from 'react';
import { CheckCircle, AlertCircle, Zap } from 'lucide-react';

interface Task {
  id: number;
  status: 'pending' | 'done';
  severity?: 'High' | 'Medium' | 'Low';
}

interface TaskStatsProps {
  tasks: Task[];
}

export function TaskStats({ tasks }: TaskStatsProps) {
  const activeTasks = tasks.filter(t => t.status === 'pending');
  const completedTasks = tasks.filter(t => t.status === 'done');
  
  const severityBreakdown = {
    High: activeTasks.filter(t => t.severity === 'High').length,
    Medium: activeTasks.filter(t => t.severity === 'Medium').length,
    Low: activeTasks.filter(t => t.severity === 'Low').length,
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'High':
        return 'bg-red-50 border-red-200 text-red-700';
      case 'Medium':
        return 'bg-yellow-50 border-yellow-200 text-yellow-700';
      case 'Low':
        return 'bg-green-50 border-green-200 text-green-700';
      default:
        return 'bg-gray-50 border-gray-200 text-gray-700';
    }
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-5 gap-4 mb-6">
      {/* Active Tasks */}
      <div className="bg-gradient-to-br from-blue-50 to-blue-100 border-2 border-blue-300 rounded-xl p-5 shadow-md">
        <div className="flex items-center gap-3 mb-2">
          <Zap className="w-6 h-6 text-blue-600" />
          <h3 className="text-sm font-semibold text-blue-900">Active Tasks</h3>
        </div>
        <p className="text-3xl font-bold text-blue-700">{activeTasks.length}</p>
        <p className="text-xs text-blue-600 mt-1">Pending completion</p>
      </div>

      {/* High Severity */}
      <div className={`border-2 rounded-xl p-5 shadow-md bg-gradient-to-br from-red-50 to-red-100 ${getSeverityColor('High')}`}>
        <div className="flex items-center gap-2 mb-2">
          <AlertCircle className="w-5 h-5 text-red-600" />
          <h3 className="text-sm font-semibold">High Priority</h3>
        </div>
        <p className="text-3xl font-bold text-red-700">{severityBreakdown.High}</p>
        <p className="text-xs mt-1 opacity-75">Urgent tasks</p>
      </div>

      {/* Medium Severity */}
      <div className={`border-2 rounded-xl p-5 shadow-md bg-gradient-to-br from-yellow-50 to-yellow-100 ${getSeverityColor('Medium')}`}>
        <div className="flex items-center gap-2 mb-2">
          <AlertCircle className="w-5 h-5 text-yellow-600" />
          <h3 className="text-sm font-semibold">Moderate</h3>
        </div>
        <p className="text-3xl font-bold text-yellow-700">{severityBreakdown.Medium}</p>
        <p className="text-xs mt-1 opacity-75">Important tasks</p>
      </div>

      {/* Low Severity */}
      <div className={`border-2 rounded-xl p-5 shadow-md bg-gradient-to-br from-green-50 to-green-100 ${getSeverityColor('Low')}`}>
        <div className="flex items-center gap-2 mb-2">
          <AlertCircle className="w-5 h-5 text-green-600" />
          <h3 className="text-sm font-semibold">Low Priority</h3>
        </div>
        <p className="text-3xl font-bold text-green-700">{severityBreakdown.Low}</p>
        <p className="text-xs mt-1 opacity-75">Non-urgent</p>
      </div>

      {/* Completed Tasks */}
      <div className="bg-gradient-to-br from-purple-50 to-purple-100 border-2 border-purple-300 rounded-xl p-5 shadow-md">
        <div className="flex items-center gap-3 mb-2">
          <CheckCircle className="w-6 h-6 text-purple-600" />
          <h3 className="text-sm font-semibold text-purple-900">Completed</h3>
        </div>
        <p className="text-3xl font-bold text-purple-700">{completedTasks.length}</p>
        <p className="text-xs text-purple-600 mt-1">Done tasks</p>
      </div>
    </div>
  );
}
