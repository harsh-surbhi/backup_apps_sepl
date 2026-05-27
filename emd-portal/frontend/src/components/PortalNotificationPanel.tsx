import React, { useEffect, useState } from 'react';
import { Bell, X, CheckCircle, Trash2 } from 'lucide-react';
import { portalNotificationsApi } from '../services/api';

interface PortalNotification {
  id: number;
  item_id: number;
  portal: string;
  title: string;
  message?: string;
  notification_type: string;
  is_read: boolean;
  created_at: string;
  created_by_name: string;
}

interface PortalNotificationPanelProps {
  portal: string;
  portalLabel: string;
  onNavigate?: (itemId: number) => void;
}

export const PortalNotificationPanel: React.FC<PortalNotificationPanelProps> = ({
  portal,
  portalLabel,
  onNavigate,
}) => {
  const [notifications, setNotifications] = useState<PortalNotification[]>([]);
  const [unseenCount, setUnseenCount] = useState(0);
  const [showPanel, setShowPanel] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchNotifications();
    fetchUnseenCount();
    
    // Refresh every 30 seconds
    const interval = setInterval(() => {
      fetchNotifications();
      fetchUnseenCount();
    }, 30000);

    return () => clearInterval(interval);
  }, [portal]);

  const fetchNotifications = async () => {
    try {
      const response = await portalNotificationsApi.getNotifications(portal);
      setNotifications(response.data);
    } catch (err) {
      console.error(`Error fetching ${portal} notifications:`, err);
    }
  };

  const fetchUnseenCount = async () => {
    try {
      const response = await portalNotificationsApi.getUnseenCount(portal);
      setUnseenCount(response.data.unseen);
    } catch (err) {
      console.error(`Error fetching ${portal} unseen count:`, err);
    }
  };

  const handleNotificationClick = async (notification: PortalNotification) => {
    try {
      if (!notification.is_read) {
        await portalNotificationsApi.markAsRead(portal, notification.id);
      }
      setShowPanel(false);
      if (onNavigate) {
        onNavigate(notification.item_id);
      }
    } catch (err) {
      console.error('Error handling notification click:', err);
    }
  };

  const handleDelete = async (e: React.MouseEvent, notification: PortalNotification) => {
    e.stopPropagation();
    if (!window.confirm('Delete this notification?')) return;

    try {
      await portalNotificationsApi.delete(portal, notification.id);
      setNotifications(notifications.filter((n) => n.id !== notification.id));
      fetchUnseenCount();
    } catch (err) {
      console.error('Error deleting notification:', err);
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      setLoading(true);
      await portalNotificationsApi.markAllAsRead(portal);
      await fetchNotifications();
      await fetchUnseenCount();
    } catch (err) {
      console.error('Error marking all as read:', err);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  return (
    <div className="relative">
      {/* Notification Bell Button */}
      <button
        onClick={() => setShowPanel(!showPanel)}
        className="relative p-2 text-gray-600 hover:text-gray-900 focus:outline-none"
        title={`${portalLabel} Notifications`}
      >
        <Bell className="w-6 h-6" />
        {unseenCount > 0 && (
          <span className="absolute top-0 right-0 inline-flex items-center justify-center px-2 py-1 text-xs font-bold leading-none text-white transform translate-x-1 -translate-y-1 bg-red-600 rounded-full">
            {unseenCount > 99 ? '99+' : unseenCount}
          </span>
        )}
      </button>

      {/* Notification Panel */}
      {showPanel && (
        <div className="absolute right-0 mt-2 w-96 bg-white rounded-lg shadow-2xl z-50 border border-gray-200">
          {/* Header */}
          <div className="bg-gradient-to-r from-blue-600 to-blue-700 px-6 py-4 rounded-t-lg flex justify-between items-center">
            <h3 className="text-white font-semibold">{portalLabel} Notifications</h3>
            <button
              onClick={() => setShowPanel(false)}
              className="text-white hover:bg-blue-800 p-1 rounded"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Notifications List */}
          <div className="max-h-96 overflow-y-auto">
            {notifications.length === 0 ? (
              <div className="p-6 text-center text-gray-500">
                <Bell className="w-12 h-12 mx-auto mb-2 text-gray-300" />
                <p>No notifications yet</p>
              </div>
            ) : (
              <div className="divide-y divide-gray-200">
                {notifications.map((notification) => (
                  <div
                    key={notification.id}
                    onClick={() => handleNotificationClick(notification)}
                    className={`p-4 cursor-pointer transition ${
                      notification.is_read
                        ? 'bg-white hover:bg-gray-50'
                        : 'bg-blue-50 hover:bg-blue-100'
                    }`}
                  >
                    <div className="flex justify-between items-start mb-1">
                      <h4 className={`text-sm font-semibold ${
                        notification.is_read ? 'text-gray-700' : 'text-blue-900'
                      }`}>
                        {notification.title}
                      </h4>
                      <button
                        onClick={(e) => handleDelete(e, notification)}
                        className="text-gray-400 hover:text-red-500 p-1"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    {notification.message && (
                      <p className="text-xs text-gray-600 mb-2 line-clamp-2">
                        {notification.message}
                      </p>
                    )}
                    <div className="flex justify-between items-center">
                      <span className="text-xs text-gray-500">
                        {formatDate(notification.created_at)}
                      </span>
                      <span className="text-xs bg-blue-100 text-blue-800 px-2 py-0.5 rounded">
                        {notification.notification_type}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Footer Actions */}
          {notifications.length > 0 && (
            <div className="border-t border-gray-200 px-6 py-3 bg-gray-50 rounded-b-lg flex justify-end gap-2">
              <button
                onClick={handleMarkAllAsRead}
                disabled={loading}
                className="text-sm text-blue-600 hover:text-blue-800 font-medium disabled:opacity-50"
              >
                <CheckCircle className="w-4 h-4 inline mr-1" />
                Mark all as read
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
