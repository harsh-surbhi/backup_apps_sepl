import { useEffect, useState } from 'react';
import { Bell, Trash2, CheckCircle, Inbox } from 'lucide-react';
import { portalNotificationsApi } from '../../services/api';

interface NotificationItem {
  id: number;
  title: string;
  message: string;
  created_at: string;
  seen: boolean;
}

export function EMDNotifications() {
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const portal = 'emd';

  const loadNotifications = async () => {
    try {
      setError(null);
      const res = await portalNotificationsApi.getNotifications(portal);
      setNotifications(res.data?.data || []);
    } catch (err: any) {
      console.error('Error loading notifications:', err);
      setError(err.response?.data?.message || 'Failed to load notifications.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadNotifications();
  }, []);

  const handleMarkAsRead = async (id: number) => {
    try {
      await portalNotificationsApi.markAsRead(portal, id);
      setNotifications((prev) => prev.map(n => n.id === id ? { ...n, seen: true } : n));
    } catch (err) {
      console.error('Failed to mark as read:', err);
    }
  };

  const handleMarkAll = async () => {
    try {
      await portalNotificationsApi.markAllAsRead(portal);
      setNotifications((prev) => prev.map(n => ({ ...n, seen: true })));
    } catch (err) {
      console.error('Failed to mark all as read:', err);
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await portalNotificationsApi.delete(portal, id);
      setNotifications((prev) => prev.filter(n => n.id !== id));
    } catch (err) {
      console.error('Failed to delete notification:', err);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600"></div>
      </div>
    );
  }

  return (
    <div className="p-8 max-w-7xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-gradient-to-br from-purple-500 to-indigo-600 rounded-xl shadow-lg">
            <Bell className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">EMD / ePBG Notifications</h1>
            <p className="text-sm text-gray-500">Events and alerts related to your EMD and ePBG records</p>
          </div>
        </div>
        <button
          onClick={handleMarkAll}
          className="flex items-center gap-2 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition shadow-md"
        >
          <CheckCircle className="w-4 h-4" />
          Mark All as Read
        </button>
      </div>

      {error && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700">
          {error}
        </div>
      )}

      {notifications.length === 0 ? (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-12 text-center">
          <Inbox className="w-12 h-12 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-500">No notifications right now.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {notifications.map((n) => (
            <div key={n.id} className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 flex items-start justify-between">
              <div className="flex items-start gap-3">
                <div className={`mt-1 w-2 h-2 rounded-full ${n.seen ? 'bg-gray-300' : 'bg-purple-600'}`}></div>
                <div>
                  <h3 className="text-sm font-semibold text-gray-900">{n.title || 'Notification'}</h3>
                  <p className="text-sm text-gray-600">{n.message}</p>
                  <p className="text-xs text-gray-400 mt-1">{new Date(n.created_at).toLocaleString('en-IN')}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {!n.seen && (
                  <button
                    onClick={() => handleMarkAsRead(n.id)}
                    className="px-3 py-2 text-purple-600 hover:bg-purple-50 rounded-lg transition text-sm"
                  >
                    Mark Read
                  </button>
                )}
                <button
                  onClick={() => handleDelete(n.id)}
                  className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition"
                  title="Delete"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
