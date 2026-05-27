import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell } from 'lucide-react';
import { notificationsApi } from '../services/api';

interface NotificationBadgeProps {
  onPageChange?: (page: string) => void;
}

export const NotificationBadge: React.FC<NotificationBadgeProps> = ({ onPageChange }) => {
  const navigate = useNavigate();
  const [unseenCount, setUnseenCount] = useState(0);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchUnseenCount();
    // Poll for new notifications every 30 seconds
    const interval = setInterval(fetchUnseenCount, 30000);
    return () => clearInterval(interval);
  }, []);

  const fetchUnseenCount = async () => {
    try {
      setLoading(true);
      const response = await notificationsApi.getUnseenCount();
      setUnseenCount(response.data.unseen || 0);
    } catch (err) {
      console.error('Error fetching unseen count:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleClick = () => {
    if (onPageChange) {
      onPageChange('notifications');
    } else {
      navigate('/notifications');
    }
  };

  return (
    <button
      onClick={handleClick}
      className="relative p-2 hover:bg-blue-500 rounded-lg transition"
    >
      <Bell className="w-6 h-6 text-white" />
      {unseenCount > 0 && (
        <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center">
          {unseenCount > 9 ? '9+' : unseenCount}
        </span>
      )}
    </button>
  );
};
