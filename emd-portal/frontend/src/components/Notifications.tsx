import React, { useEffect, useState } from 'react';
import { Bell, AlertCircle, CheckCircle, Clock, Package } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { productsApi, tasksApi } from '../services/api';

type ReminderFrequency = 'once' | 'hourly' | 'daily' | 'weekly' | 'monthly';

interface TaskNotification {
  id: number;
  taskTitle: string;
  emails: string[];
  scheduledFor: string;
  frequency: ReminderFrequency;
  status: 'scheduled' | 'sent' | 'pending';
}

interface ProductReminder {
  id: number;
  name: string;
  vendor: string;
  expiry_date: string;
  notification_emails?: string[];
}

export function NotificationCenter() {
  const { user } = useAuth();
  const [taskNotifications, setTaskNotifications] = useState<TaskNotification[]>([]);
  const [productReminders, setProductReminders] = useState<ProductReminder[]>([]);
  const [loadingTasks, setLoadingTasks] = useState(false);
  const [loadingProducts, setLoadingProducts] = useState(false);
  const [error, setError] = useState('');
  const userEmail = user?.email?.toLowerCase();

  const formatDate = (date: string) =>
    new Date(date).toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });

  const frequencyLabel = (f: ReminderFrequency) => {
    switch (f) {
      case 'hourly':
        return 'Every hour';
      case 'daily':
        return 'Daily';
      case 'weekly':
        return 'Weekly';
      case 'monthly':
        return 'Monthly';
      default:
        return 'Once';
    }
  };

  useEffect(() => {
    const loadTasks = async () => {
      setLoadingTasks(true);
      try {
        const res = await tasksApi.notifications();
        setTaskNotifications(res.data || []);
      } catch (e) {
        console.error('Failed to load task notifications', e);
        setError('Failed to load task notifications');
        setTaskNotifications([]);
      } finally {
        setLoadingTasks(false);
      }
    };
    loadTasks();
  }, []);

  useEffect(() => {
    const fetchProducts = async () => {
      setLoadingProducts(true);
      try {
        const res = await productsApi.getAll();
        const list: ProductReminder[] = Array.isArray(res.data) ? res.data : [];
        if (userEmail) {
          const filtered = list.filter((p) =>
            (p.notification_emails || []).some((e) => e?.toLowerCase() === userEmail)
          );
          setProductReminders(filtered);
        } else {
          setProductReminders(list);
        }
      } catch (err) {
        console.error('Failed to load product reminders', err);
        setError('Failed to load product reminders');
        setProductReminders([]);
      } finally {
        setLoadingProducts(false);
      }
    };
    fetchProducts();
  }, [userEmail]);

  const statusPill = (status: TaskNotification['status']) => {
    const base = 'inline-flex items-center gap-2 px-2 py-1 rounded-full text-xs font-medium';
    if (status === 'scheduled') return <span className={`${base} bg-blue-100 text-blue-700`}><Clock size={14} /> Scheduled</span>;
    if (status === 'sent') return <span className={`${base} bg-green-100 text-green-700`}><CheckCircle size={14} /> Sent</span>;
    return <span className={`${base} bg-yellow-100 text-yellow-700`}><AlertCircle size={14} /> Pending</span>;
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Notifications</h1>
        <p className="text-gray-600 mt-2">See reminders for your tasks and products.</p>
      </div>

      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <Bell className="text-blue-600" />
          <h2 className="text-xl font-semibold text-gray-900">Task reminders</h2>
        </div>
        {loadingTasks ? (
          <div className="bg-white rounded-lg p-6 text-gray-500 text-sm border border-dashed">Loading task reminders...</div>
        ) : taskNotifications.length === 0 ? (
          <div className="bg-white rounded-lg p-6 text-gray-500 text-sm border border-dashed">
            No task reminders yet.
          </div>
        ) : (
          taskNotifications.map((n) => (
            <div key={n.id} className="bg-white rounded-lg shadow p-4 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
              <div>
                <p className="font-semibold text-gray-900">{n.taskTitle}</p>
                <p className="text-xs text-gray-500">Scheduled for: {formatDate(n.scheduledFor)}</p>
                {n.emails.length > 0 && <p className="text-xs text-gray-500">Emails: {n.emails.join(', ')}</p>}
                <p className="text-xs text-gray-500">Frequency: {frequencyLabel(n.frequency)}</p>
              </div>
              {statusPill(n.status)}
            </div>
          ))
        )}
      </div>

      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <Package className="text-blue-600" />
          <h2 className="text-xl font-semibold text-gray-900">Product reminders for you</h2>
        </div>
        {loadingProducts ? (
          <div className="bg-white rounded-lg p-6 text-gray-500 text-sm border border-dashed">Loading product reminders...</div>
        ) : productReminders.length === 0 ? (
          <div className="bg-white rounded-lg p-6 text-gray-500 text-sm border border-dashed">
            {userEmail ? 'No product reminders target your email yet.' : 'No product reminders found.'}
          </div>
        ) : (
          productReminders.map((p) => (
            <div key={p.id} className="bg-white rounded-lg shadow p-4 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
              <div>
                <p className="font-semibold text-gray-900">{p.name}</p>
                <p className="text-xs text-gray-500">Vendor: {p.vendor || '-'}</p>
                <p className="text-xs text-gray-500">Expiry: {formatDate(p.expiry_date)}</p>
                {p.notification_emails && p.notification_emails.length > 0 && (
                  <p className="text-xs text-gray-500">Emails: {p.notification_emails.join(', ')}</p>
                )}
              </div>
              <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-700">
                Reminder set
              </span>
            </div>
          ))
        )}
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  );
}
