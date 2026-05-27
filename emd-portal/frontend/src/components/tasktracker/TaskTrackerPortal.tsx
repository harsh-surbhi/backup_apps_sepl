import React, { useEffect, useState } from 'react';
import { Loader } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

interface TaskTrackerPortalProps {
  onNavigate?: (page: string) => void;
}

export function TaskTrackerPortal({ onNavigate }: TaskTrackerPortalProps) {
  const { user, token } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    // Check if user has permission to access Task Tracker
    if (!user?.permissions?.can_view_tasktracker) {
      setError('You do not have permission to access Task Tracker');
      return;
    }
    setLoading(false);
  }, [user]);

  if (!user?.permissions?.can_view_tasktracker) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-6 text-center">
        <h2 className="text-xl font-semibold text-red-800 mb-2">Access Denied</h2>
        <p className="text-red-600">You don't have permission to access Task Tracker.</p>
        <button
          onClick={() => onNavigate?.('dashboard')}
          className="mt-4 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
        >
          Go to Dashboard
        </button>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <Loader className="w-12 h-12 text-blue-500 animate-spin mx-auto mb-4" />
          <p className="text-gray-600 font-semibold">Loading Task Tracker...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-6 text-center">
        <h2 className="text-xl font-semibold text-red-800 mb-2">Error</h2>
        <p className="text-red-600">{error}</p>
      </div>
    );
  }

  return (
    <div className="w-full h-screen">
      <iframe
        src="/tasktracker/"
        style={{
          width: '100%',
          height: '100%',
          border: 'none',
        }}
        title="Task Tracker"
        sandbox="allow-same-origin allow-scripts allow-popups allow-forms allow-pointer-lock allow-top-navigation"
      />
    </div>
  );
}
