import React from 'react';
import TaskTrackerDashboard from './TaskTrackerDashboard';

interface TaskTrackerModuleProps {
  page?: string;
}

export function TaskTrackerModule({ page = 'dashboard' }: TaskTrackerModuleProps) {
  return <TaskTrackerDashboard page={page} />;
}
