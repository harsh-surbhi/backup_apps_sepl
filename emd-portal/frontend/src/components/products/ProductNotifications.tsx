import React, { useEffect, useState } from 'react';
import { Bell, CheckCircle, Trash2, Package } from 'lucide-react';
import { notificationsApi } from '../../services/api';

interface Notification {
  id: number;
  item_id: number;
  type: 'task' | 'product';
  item_title: string;
  description?: string;
  vendor?: string;
  due_at?: string;
  expiry_date?: string;
  purchase_date?: string;
  status?: string;
  is_read: boolean;
  created_at: string;
  created_by_name: string;
  created_by_email: string;
}

interface ProductNotificationsProps {
  onNavigateToProduct?: (productId: number) => void;
}

export const ProductNotifications: React.FC<ProductNotificationsProps> = ({ onNavigateToProduct }) => {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>('');

  useEffect(() => {
    fetchNotifications();
  }, []);

  const fetchNotifications = async () => {
    try {
      setLoading(true);
      const response = await notificationsApi.getAll();
      // Filter to only show product notifications
      const productNotifications = response.data.filter((n: Notification) => n.type === 'product');
      setNotifications(productNotifications);
      setError('');
    } catch (err) {
      console.error('Error fetching notifications:', err);
      setError('Failed to load notifications');
    } finally {
      setLoading(false);
    }
  };

  const handleNotificationClick = async (notification: Notification) => {
    try {
      // Mark as read
      if (!notification.is_read) {
        await notificationsApi.markAsRead(notification.id, notification.type);
        // Update local state
        setNotifications(notifications.map(n =>
          n.id === notification.id && n.type === notification.type
            ? { ...n, is_read: true }
            : n
        ));
      }

      // Navigate to product within the portal
      if (onNavigateToProduct) {
        onNavigateToProduct(notification.item_id);
      }
    } catch (err) {
      console.error('Error handling notification click:', err);
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      await notificationsApi.markAllAsRead();
      fetchNotifications();
    } catch (err) {
      console.error('Error marking all as read:', err);
    }
  };

  const handleDeleteNotification = async (e: React.MouseEvent, notification: Notification) => {
    e.stopPropagation(); // Prevent navigation when clicking delete
    
    if (!window.confirm('Are you sure you want to delete this notification?')) {
      return;
    }

    try {
      await notificationsApi.deleteNotification(notification.id, notification.type);
      // Remove from local state immediately
      setNotifications(notifications.filter(n => 
        !(n.id === notification.id && n.type === notification.type)
      ));
    } catch (err) {
      console.error('Error deleting notification:', err);
      setError('Failed to delete notification');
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
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="container mx-auto px-6 py-8 max-w-7xl">
          <div className="flex items-center justify-center h-64">
            <div className="text-gray-600">Loading notifications...</div>
          </div>
        </div>
      </div>
    );
  }

  const unreadCount = notifications.filter(n => !n.is_read).length;

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-6 py-8 max-w-7xl">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <Bell className="w-8 h-8 text-blue-600" />
            <h1 className="text-3xl font-bold text-gray-800">Product Notifications</h1>
            {unreadCount > 0 && (
              <span className="bg-red-500 text-white rounded-full px-3 py-1 text-sm font-semibold">
                {unreadCount} unread
              </span>
            )}
          </div>
          {unreadCount > 0 && (
            <button
              onClick={handleMarkAllAsRead}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
            >
              <CheckCircle className="w-4 h-4" />
              Mark all as read
            </button>
          )}
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-lg mb-4">
            {error}
          </div>
        )}

        {notifications.length === 0 ? (
          <div className="bg-white border-2 border-gray-200 rounded-lg p-12 text-center">
            <Package className="w-16 h-16 mx-auto text-gray-300 mb-4" />
            <p className="text-gray-500 text-lg">No product notifications</p>
            <p className="text-gray-400 text-sm mt-2">You're all caught up!</p>
          </div>
        ) : (
          <div className="space-y-3">
            {notifications.map((notification) => (
              <div
                key={`${notification.type}-${notification.id}`}
                onClick={() => handleNotificationClick(notification)}
                className={`bg-white border rounded-lg p-4 cursor-pointer transition hover:shadow-md ${
                  notification.is_read ? 'border-gray-200' : 'border-blue-300 bg-blue-50'
                }`}
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <Package className="w-5 h-5 text-blue-600" />
                      <h3 className="font-semibold text-gray-900">{notification.item_title}</h3>
                      {!notification.is_read && (
                        <span className="bg-blue-500 text-white text-xs px-2 py-0.5 rounded-full">
                          New
                        </span>
                      )}
                    </div>
                    {notification.vendor && (
                      <p className="text-sm text-gray-600 mb-1">Vendor: {notification.vendor}</p>
                    )}
                    {notification.expiry_date && (
                      <p className="text-sm text-gray-600 mb-1">
                        Expires: {formatDate(notification.expiry_date)}
                      </p>
                    )}
                    {notification.description && (
                      <p className="text-sm text-gray-700 mt-2">{notification.description}</p>
                    )}
                    <div className="flex items-center gap-4 mt-3 text-xs text-gray-500">
                      <span>{formatDate(notification.created_at)}</span>
                      <span>{formatTime(notification.created_at)}</span>
                      {notification.created_by_name && (
                        <span>by {notification.created_by_name}</span>
                      )}
                    </div>
                  </div>
                  <button
                    onClick={(e) => handleDeleteNotification(e, notification)}
                    className="ml-4 p-2 text-red-600 hover:bg-red-50 rounded-lg transition"
                    title="Delete notification"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
