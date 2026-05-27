import React, { useEffect, useState } from 'react';
import api from '../api';

type NotificationItem = {
  id: number;
  recipient_user_id: number;
  actor_user_id?: number | null;
  actor_name?: string | null;
  actor_email?: string | null;
  portal?: string;
  entity_type?: string;
  entity_id?: number | null;
  message?: string;
  link?: string | null;
  read_at?: string | null;
  created_at?: string;
};

export const Notifications: React.FC = () => {
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [visibleCount, setVisibleCount] = useState<number>(10);
  const pageSize = 10;

  const load = async () => {
    try {
      const raw = localStorage.getItem('tt_user');
      if (!raw) {
        window.location.href = '/tasktracker/login';
        return;
      }
      const user = JSON.parse(raw);
      const res = await api.getNotifications(user.id);
      setItems(res || []);
    } catch (err) {
      setItems([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const markRead = async (id: number) => {
    try {
      await api.markNotificationRead(id);
      // refresh list
      await load();
      // notify App to refresh unread count
      window.dispatchEvent(new Event('notifications-updated'));
    } catch (err) {
      // ignore
    }
  };

  const markAllRead = async () => {
    try {
      const unread = items.filter(i => !i.read_at).map(i => i.id);
      for (const id of unread) {
        await api.markNotificationRead(id);
      }
      await load();
      window.dispatchEvent(new Event('notifications-updated'));
    } catch (err) {
      // ignore
    }
  };

  if (loading) return <div className="p-6">Loading notifications...</div>;

  if (!items.length) return <div className="p-6">No notifications</div>;

  return (
    <div className="p-6">
      <h2 className="text-xl font-semibold mb-4">Notifications</h2>
      <div className="space-y-3">
        <div className="flex justify-between items-center mb-3">
          <div className="text-sm text-gray-600">Showing {Math.min(items.length, visibleCount)} of {items.length}</div>
          <div className="flex gap-2">
            <button onClick={markAllRead} className="text-sm px-2 py-1 bg-gray-200 rounded">Mark all read</button>
          </div>
        </div>

        {items.slice(0, visibleCount).map((n) => (
          <div key={n.id} className={`p-3 border rounded ${n.read_at ? 'bg-white' : 'bg-blue-50'}`}>
            <div className="flex justify-between items-start">
              <div>
                <div className="text-sm text-gray-700">{n.message}</div>
                <div className="text-xs text-gray-500 mt-1">From: {n.actor_name || n.actor_email || 'System'}</div>
                <div className="text-xs text-gray-400 mt-1">{n.created_at ? new Date(n.created_at).toLocaleString() : ''}</div>
              </div>
              <div className="flex flex-col items-end gap-2">
                {n.link && (
                  <a href={n.link} className="text-blue-600 text-sm">Open</a>
                )}
                {!n.read_at && (
                  <button onClick={() => markRead(n.id)} className="text-sm px-2 py-1 bg-blue-600 text-white rounded">Mark read</button>
                )}
              </div>
            </div>
          </div>
        ))}

        {items.length > visibleCount && (
          <div className="text-center mt-4">
            <button onClick={() => setVisibleCount(c => c + pageSize)} className="px-3 py-2 bg-blue-600 text-white rounded">Load more</button>
          </div>
        )}
      </div>
    </div>
  );
};

export default Notifications;
