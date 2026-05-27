import React, { useEffect, useState } from 'react';
import { Plus, Bell, Clock, CheckCircle, AlertCircle, Trash2, Pencil, Eye, X, Calendar as CalendarIcon } from 'lucide-react';
import { tasksApi, usersApi } from '../../services/api';
import { TaskListItem } from './TaskListItem';
import { TaskDetailModal } from './TaskDetailModal';
import { TaskStats } from './TaskStats';

type ReminderFrequency = 'once' | 'hourly' | 'daily' | 'weekly' | 'monthly';

type TaskStatus = 'pending' | 'done';

type TaskSeverity = 'High' | 'Medium' | 'Low';

interface Task {
  id: number;
  title: string;
  description?: string;
  dueDate?: string;
  due_at?: string;
  dueAt?: string;
  notify: boolean;
  frequency: ReminderFrequency;
  status: TaskStatus;
  notificationEmails?: string[];
  notification_emails?: string[];
  notification_email?: string | null;
  assigneeEmail?: string;
  assigneeName?: string;
  severity?: TaskSeverity;
}

interface TaskNotification {
  id: number;
  taskTitle: string;
  emails: string[];
  scheduledFor: string;
  frequency: ReminderFrequency;
  status: 'scheduled' | 'sent' | 'pending';
}

export function TaskReminder() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [notifications, setNotifications] = useState<TaskNotification[]>([]);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [notify, setNotify] = useState(true);
  const [notificationEmails, setNotificationEmails] = useState('');
  const [notificationEmail, setNotificationEmail] = useState('');
  const [assigneeEmail, setAssigneeEmail] = useState('');
  const [assigneeName, setAssigneeName] = useState('');
  const [severity, setSeverity] = useState<TaskSeverity>('Medium');
  const [frequency, setFrequency] = useState<ReminderFrequency>('once');
  const [assigneeSuggestions, setAssigneeSuggestions] = useState<Array<{ email: string; name: string }>>([]);
  const [showAssigneeSuggestions, setShowAssigneeSuggestions] = useState(false);
  const [multiEmailSuggestions, setMultiEmailSuggestions] = useState<Array<{ email: string; name: string }>>([]);
  const [showMultiSuggestions, setShowMultiSuggestions] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [selectedTaskId, setSelectedTaskId] = useState<number | null>(null);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const visibleTasks = tasks;

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setLoadError('');
      try {
        const [tasksRes, notifRes] = await Promise.all([tasksApi.list(), tasksApi.notifications()]);
        setTasks(tasksRes.data || []);
        setNotifications(notifRes.data || []);

        const params = new URLSearchParams(window.location.search);
        const taskId = params.get('taskId');
        if (taskId) {
          setSelectedTaskId(parseInt(taskId, 10));
        }
      } catch (e: any) {
        console.error('Failed to load tasks', e);
        setLoadError(e.response?.data?.error || 'Could not load tasks');
      } finally {
        setLoading(false);
      }
    };

    load();
  }, []);

  const resetForm = () => {
    setTitle('');
    setDescription('');
    setDueDate('');
    setNotify(true);
    setNotificationEmails('');
    setNotificationEmail('');
    setAssigneeEmail('');
    setAssigneeName('');
    setSeverity('Medium');
    setFrequency('once');
    setAssigneeSuggestions([]);
    setShowAssigneeSuggestions(false);
    setMultiEmailSuggestions([]);
    setShowMultiSuggestions(false);
  };

  const closeTaskDetail = () => {
    setSelectedTaskId(null);
    window.history.replaceState({}, document.title, window.location.pathname);
  };

  const closeEditModal = () => {
    setEditingTask(null);
    resetForm();
  };

  const searchAssigneeInAD = async (query: string) => {
    if (!query.trim()) {
      setAssigneeSuggestions([]);
      setShowAssigneeSuggestions(false);
      return;
    }

    try {
      const response = await usersApi.searchAD(query);
      setAssigneeSuggestions(response.data.users || []);
      setShowAssigneeSuggestions(true);
    } catch (error) {
      console.error('Failed to search assignee', error);
      setAssigneeSuggestions([]);
      setShowAssigneeSuggestions(false);
    }
  };

  const handleEmailInputChange = (value: string) => {
    setNotificationEmail(value);
  };

  const selectAssignee = (email: string, name?: string) => {
    setAssigneeEmail(email);
    setAssigneeName(name || '');
    setShowAssigneeSuggestions(false);
    setAssigneeSuggestions([]);
  };

  const searchMultiEmailsInAD = async (query: string) => {
    if (!query.trim()) {
      setMultiEmailSuggestions([]);
      setShowMultiSuggestions(false);
      return;
    }

    try {
      const response = await usersApi.searchAD(query);
      setMultiEmailSuggestions(response.data.users || []);
      setShowMultiSuggestions(true);
    } catch (error) {
      console.error('Failed to search emails', error);
      setMultiEmailSuggestions([]);
      setShowMultiSuggestions(false);
    }
  };

  const handleMultiEmailInputChange = (value: string) => {
    setNotificationEmails(value);
    const lastCommaIndex = value.lastIndexOf(',');
    const searchText = lastCommaIndex >= 0 ? value.substring(lastCommaIndex + 1).trim() : value.trim();
    searchMultiEmailsInAD(searchText);
  };

  const selectMultiEmailSuggestion = (email: string) => {
    const currentValue = notificationEmails;
    const lastCommaIndex = currentValue.lastIndexOf(',');
    const newValue = lastCommaIndex >= 0
      ? `${currentValue.substring(0, lastCommaIndex + 1)} ${email}`
      : email;

    setNotificationEmails(newValue);
    setShowMultiSuggestions(false);
    setMultiEmailSuggestions([]);
  };

  const addTask = async () => {
    if (!title || !dueDate) return;
    setSaving(true);
    const emails = notificationEmails
      .split(',')
      .map((e) => e.trim())
      .filter(Boolean);

    try {
      await tasksApi.create({
        title,
        description,
        due_at: dueDate,
        notify,
        frequency,
        notification_emails: emails,
        notification_email: assigneeEmail.trim() || null,
        severity,
      });

      const [tasksRes, notifRes] = await Promise.all([tasksApi.list(), tasksApi.notifications()]);
      setTasks(tasksRes.data || []);
      setNotifications(notifRes.data || []);
      resetForm();
      setShowCreateForm(false);
      setSuccessMessage('Task created successfully');
    } catch (e: any) {
      console.error('Failed to save task', e);
      setLoadError(e.response?.data?.error || 'Failed to save task');
    } finally {
      setSaving(false);
    }
  };

  const updateTask = async () => {
    if (!title || !dueDate || !editingTask) return;
    setSaving(true);
    const emails = notificationEmails
      .split(',')
      .map((e) => e.trim())
      .filter(Boolean);

    try {
      await tasksApi.update(editingTask.id, {
        title,
        description,
        due_at: dueDate,
        notify,
        frequency,
        status: editingTask.status,
        notification_emails: emails,
        notification_email: assigneeEmail.trim() || null,
        severity,
      });

      const [tasksRes, notifRes] = await Promise.all([tasksApi.list(), tasksApi.notifications()]);
      setTasks(tasksRes.data || []);
      setNotifications(notifRes.data || []);
      closeEditModal();
      setSuccessMessage('Task updated successfully');
    } catch (e: any) {
      console.error('Failed to update task', e);
      setLoadError(e.response?.data?.error || 'Failed to update task');
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (task: Task) => {
    setEditingTask(task);
    setTitle(task.title || '');
    setDescription(task.description || '');
    const dt = (task.dueDate as any) || task.due_at || task.dueAt || '';
    const toLocalInput = (d: string) => {
      try {
        const src = typeof d === 'string' ? d.replace(' ', 'T') : d;
        const date = new Date(src);
        const pad = (n: number) => String(n).padStart(2, '0');
        return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
      } catch {
        return '';
      }
    };
    const local = dt ? toLocalInput(dt) : '';
    setDueDate(local);
    setNotify(!!task.notify);
    setFrequency(task.frequency || 'once');
    const emails = (task.notificationEmails || task.notification_emails || []).join(', ');
    setNotificationEmails(emails);
    setAssigneeEmail(task.notification_email || task.assigneeEmail || '');
    setAssigneeName(task.assigneeName || '');
    setNotificationEmail('');
    setSeverity(task.severity || 'Medium');
    setShowCreateForm(false);
  };

  const toggleStatus = async (id: number, current: Task, desiredStatus?: TaskStatus) => {
    try {
      setSaving(true);
      setLoadError('');
      setSuccessMessage('');
      const newStatusValue = desiredStatus || (current.status === 'pending' ? 'done' : 'pending');

      await tasksApi.update(id, {
        title: current.title,
        description: current.description,
        due_at: current.dueDate || current.due_at,
        notify: current.notify,
        frequency: current.frequency,
        status: newStatusValue,
      });

      const refreshed = await tasksApi.list();
      setTasks(refreshed.data || []);
      const displayStatus = newStatusValue === 'done' ? 'Completed' : 'Pending';
      setSuccessMessage(`Task marked as ${displayStatus}`);
      setTimeout(() => setSuccessMessage(''), 3000);
    } catch (e: any) {
      console.error('Failed to update task status', e);
      setLoadError(e.response?.data?.error || 'Failed to update task status');
    } finally {
      setSaving(false);
    }
  };

  const removeTask = async (id: number) => {
    try {
      await tasksApi.delete(id);
      const [tasksRes, notifRes] = await Promise.all([tasksApi.list(), tasksApi.notifications()]);
      setTasks(tasksRes.data || []);
      setNotifications(notifRes.data || []);
    } catch (e) {
      console.error('Failed to delete task', e);
      setLoadError('Failed to delete task');
    }
  };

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

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-gray-100">
      <div className="container mx-auto px-6 py-8 max-w-7xl">
        <div className="space-y-8">
          {/* Header Section */}
          <div className="flex items-center justify-between">
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <div className="bg-gradient-to-br from-blue-500 to-blue-600 p-3 rounded-lg shadow-md">
                  <Clock className="w-7 h-7 text-white" />
                </div>
                <div>
                  <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-600 via-blue-500 to-blue-700 bg-clip-text text-transparent tracking-tight">Task Reminders</h1>
                  <p className="text-sm text-gray-500 mt-0.5">Organize your workflow efficiently</p>
                </div>
              </div>
              {loadError && (
                <div className="mt-3 px-4 py-2 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm font-medium flex items-center gap-2">
                  <AlertCircle size={18} /> {loadError}
                </div>
              )}
              {successMessage && (
                <div className="mt-3 px-4 py-2 bg-green-50 border border-green-200 text-green-700 rounded-lg text-sm font-medium flex items-center gap-2">
                  <CheckCircle size={18} /> {successMessage}
                </div>
              )}
            </div>
            <button
              onClick={() => setShowCreateForm(true)}
              className="inline-flex items-center gap-3 px-6 py-3 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-lg hover:from-blue-700 hover:to-blue-800 transition shadow-lg hover:shadow-xl font-semibold hover:scale-105 transform duration-200"
            >
              <Plus size={20} /> Create Task
            </button>
          </div>

      {showCreateForm && (
        <div className="fixed inset-0 bg-black bg-opacity-40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto border border-gray-100">
            <div className="sticky top-0 bg-gradient-to-r from-blue-600 via-blue-500 to-blue-700 text-white px-6 py-5 flex items-center justify-between rounded-t-2xl shadow-md">
              <div className="flex items-center gap-3">
                <Plus className="w-6 h-6" />
                <h2 className="text-2xl font-bold">Create New Task</h2>
              </div>
              <button
                onClick={() => {
                  setShowCreateForm(false);
                  resetForm();
                }}
                className="p-2 hover:bg-blue-500 rounded-lg transition duration-200"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="p-7 space-y-6">
              <div>
                <label className="block text-sm font-bold text-gray-800 mb-2.5">Task Title *</label>
                <input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-4 py-3 rounded-lg border-2 border-gray-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 transition font-medium bg-gray-50 focus:bg-white"
                  placeholder="e.g. Renew SSL certificate"
                />
              </div>

              <div>
                <label className="block text-sm font-bold text-gray-800 mb-2.5">Description</label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={3}
                  className="w-full px-4 py-3 rounded-lg border-2 border-gray-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 transition resize-none bg-gray-50 focus:bg-white"
                  placeholder="Add notes or details about this task..."
                />
              </div>

              <div className="relative">
                <label className="block text-sm font-bold text-gray-800 mb-2.5">Assign to AD user</label>
                <input
                  value={assigneeEmail}
                  onChange={(e) => {
                    const value = e.target.value;
                    setAssigneeEmail(value);
                    setAssigneeName('');
                    searchAssigneeInAD(value);
                  }}
                  onBlur={() => setTimeout(() => setShowAssigneeSuggestions(false), 300)}
                  onFocus={() => assigneeEmail && setShowAssigneeSuggestions(assigneeSuggestions.length > 0)}
                  className="w-full px-4 py-3 rounded-lg border-2 border-gray-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 transition bg-gray-50 focus:bg-white"
                  placeholder="Start typing name or email"
                />
                {showAssigneeSuggestions && assigneeSuggestions.length > 0 && (
                  <div className="absolute z-50 w-full mt-1 bg-white border-2 border-blue-200 rounded-lg shadow-xl max-h-60 overflow-y-auto">
                    {assigneeSuggestions.map((suggestion, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onMouseDown={(e) => {
                          e.preventDefault();
                          selectAssignee(suggestion.email, suggestion.name);
                        }}
                        className="w-full px-4 py-2.5 text-left hover:bg-blue-50 transition flex flex-col border-b border-gray-100 last:border-b-0"
                      >
                        <span className="font-semibold text-gray-900">{suggestion.name}</span>
                        <span className="text-sm text-gray-600">{suggestion.email}</span>
                      </button>
                    ))}
                  </div>
                )}
                <p className="text-xs text-gray-500 mt-1.5 flex items-center gap-1"><Bell size={12} /> Search Active Directory to assign this task</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-bold text-gray-800 mb-2.5">Due Date &amp; Time *</label>
                  <input
                    type="datetime-local"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full px-4 py-3 rounded-lg border-2 border-gray-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 transition font-medium bg-gray-50 focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block text-sm font-bold text-gray-800 mb-2.5">Reminder Frequency</label>
                  <select
                    value={frequency}
                    onChange={(e) => setFrequency(e.target.value as ReminderFrequency)}
                    className="w-full px-4 py-3 rounded-lg border-2 border-gray-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 transition font-medium bg-gray-50 focus:bg-white"
                  >
                    <option value="once">Once</option>
                    <option value="hourly">Every Hour</option>
                    <option value="daily">Daily</option>
                    <option value="weekly">Weekly</option>
                    <option value="monthly">Monthly</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-bold text-gray-800 mb-2.5">Optional Notification Email</label>
                  <input
                    value={notificationEmail}
                    onChange={(e) => handleEmailInputChange(e.target.value)}
                    className="w-full px-4 py-3 rounded-lg border-2 border-gray-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 transition bg-gray-50 focus:bg-white"
                    placeholder="Enter email manually (no AD lookup)"
                  />
                  <p className="text-xs text-gray-500 mt-1.5">Manual entry only</p>
                </div>

                <div>
                  <label className="block text-sm font-bold text-gray-800 mb-2.5">Task Severity</label>
                  <select
                    value={severity}
                    onChange={(e) => setSeverity(e.target.value as TaskSeverity)}
                    className="w-full px-4 py-3 rounded-lg border-2 border-gray-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 transition font-medium bg-gray-50 focus:bg-white"
                  >
                    <option value="High">🔴 High</option>
                    <option value="Medium">🟡 Medium</option>
                    <option value="Low">🟢 Low</option>
                  </select>
                </div>
              </div>

              <div className="relative">
                <label className="block text-sm font-bold text-gray-800 mb-2.5">Notification Emails</label>
                <input
                  value={notificationEmails}
                  onChange={(e) => handleMultiEmailInputChange(e.target.value)}
                  onBlur={() => setTimeout(() => setShowMultiSuggestions(false), 300)}
                  onFocus={() => {
                    const lastCommaIndex = notificationEmails.lastIndexOf(',');
                    const searchText = lastCommaIndex >= 0 ? notificationEmails.substring(lastCommaIndex + 1).trim() : notificationEmails.trim();
                    if (searchText) {
                      setShowMultiSuggestions(multiEmailSuggestions.length > 0);
                    }
                  }}
                  className="w-full px-4 py-3 rounded-lg border-2 border-gray-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 transition bg-gray-50 focus:bg-white"
                  placeholder="Type to search Active Directory, separate with commas"
                />
                {showMultiSuggestions && multiEmailSuggestions.length > 0 && (
                  <div className="absolute z-50 w-full mt-1 bg-white border-2 border-blue-200 rounded-lg shadow-xl max-h-60 overflow-y-auto">
                    {multiEmailSuggestions.map((suggestion, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onMouseDown={(e) => {
                          e.preventDefault();
                          selectMultiEmailSuggestion(suggestion.email);
                        }}
                        className="w-full px-4 py-2.5 text-left hover:bg-blue-50 transition flex flex-col border-b border-gray-100 last:border-b-0"
                      >
                        <span className="font-semibold text-gray-900">{suggestion.name}</span>
                        <span className="text-sm text-gray-600">{suggestion.email}</span>
                      </button>
                    ))}
                  </div>
                )}
                <p className="text-xs text-gray-500 mt-1.5">Type to search Active Directory, separate multiple emails with commas</p>
              </div>

              <label className="inline-flex items-center gap-3 text-sm font-semibold text-gray-700 cursor-pointer group">
                <input
                  type="checkbox"
                  checked={notify}
                  onChange={(e) => setNotify(e.target.checked)}
                  className="w-5 h-5 rounded border-2 border-gray-300 text-blue-600 focus:ring-blue-500 accent-blue-600"
                />
                <span className="group-hover:text-blue-600 transition">Enable reminders for this task</span>
              </label>
            </div>

            <div className="px-7 py-5 bg-gray-50 flex justify-end gap-3 rounded-b-2xl border-t border-gray-200">
              <button
                onClick={() => {
                  setShowCreateForm(false);
                  resetForm();
                }}
                className="px-6 py-2.5 rounded-lg border-2 border-gray-300 hover:bg-gray-100 text-gray-700 font-semibold transition shadow-sm hover:shadow-md"
              >
                Cancel
              </button>
              <button
                onClick={addTask}
                disabled={saving || !title || !dueDate}
                className="px-7 py-2.5 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-lg hover:from-blue-700 hover:to-blue-800 transition disabled:opacity-50 disabled:cursor-not-allowed font-semibold shadow-md hover:shadow-lg hover:scale-105 transform duration-200"
              >
                {saving ? 'Creating...' : 'Create Task'}
              </button>
            </div>
          </div>
        </div>
      )}

      {editingTask && (
        <div className="fixed inset-0 bg-black bg-opacity-40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto border border-gray-100">
            <div className="sticky top-0 bg-gradient-to-r from-purple-600 via-purple-500 to-purple-700 text-white px-6 py-5 flex items-center justify-between rounded-t-2xl shadow-md">
              <div className="flex items-center gap-3">
                <Pencil className="w-6 h-6" />
                <h2 className="text-2xl font-bold">Edit Task</h2>
              </div>
              <button
                onClick={closeEditModal}
                className="p-2 hover:bg-purple-500 rounded-lg transition duration-200"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="p-7 space-y-6">
              <div>
                <label className="block text-sm font-bold text-gray-800 mb-2.5">Task Title *</label>
                <input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-4 py-3 rounded-lg border-2 border-gray-200 focus:border-purple-500 focus:ring-2 focus:ring-purple-100 transition font-medium bg-gray-50 focus:bg-white"
                  placeholder="e.g. Renew SSL certificate"
                />
              </div>

              <div>
                <label className="block text-sm font-bold text-gray-800 mb-2.5">Description</label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={3}
                  className="w-full px-4 py-3 rounded-lg border-2 border-gray-200 focus:border-purple-500 focus:ring-2 focus:ring-purple-100 transition resize-none bg-gray-50 focus:bg-white"
                  placeholder="Add notes or details about this task..."
                />
              </div>

              <div className="relative">
                <label className="block text-sm font-bold text-gray-800 mb-2.5">Assign to AD user</label>
                <input
                  value={assigneeEmail}
                  onChange={(e) => {
                    const value = e.target.value;
                    setAssigneeEmail(value);
                    setAssigneeName('');
                    searchAssigneeInAD(value);
                  }}
                  onBlur={() => setTimeout(() => setShowAssigneeSuggestions(false), 300)}
                  onFocus={() => assigneeEmail && setShowAssigneeSuggestions(assigneeSuggestions.length > 0)}
                  className="w-full px-4 py-3 rounded-lg border-2 border-gray-200 focus:border-purple-500 focus:ring-2 focus:ring-purple-100 transition bg-gray-50 focus:bg-white"
                  placeholder="Start typing name or email"
                />
                {showAssigneeSuggestions && assigneeSuggestions.length > 0 && (
                  <div className="absolute z-50 w-full mt-1 bg-white border-2 border-purple-200 rounded-lg shadow-xl max-h-60 overflow-y-auto">
                    {assigneeSuggestions.map((suggestion, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onMouseDown={(e) => {
                          e.preventDefault();
                          selectAssignee(suggestion.email, suggestion.name);
                        }}
                        className="w-full px-4 py-2.5 text-left hover:bg-purple-50 transition flex flex-col border-b border-gray-100 last:border-b-0"
                      >
                        <span className="font-semibold text-gray-900">{suggestion.name}</span>
                        <span className="text-sm text-gray-600">{suggestion.email}</span>
                      </button>
                    ))}
                  </div>
                )}
                <p className="text-xs text-gray-500 mt-1.5 flex items-center gap-1"><Bell size={12} /> Search Active Directory to assign this task</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-bold text-gray-800 mb-2.5">Due Date &amp; Time *</label>
                  <input
                    type="datetime-local"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full px-4 py-3 rounded-lg border-2 border-gray-200 focus:border-purple-500 focus:ring-2 focus:ring-purple-100 transition font-medium bg-gray-50 focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block text-sm font-bold text-gray-800 mb-2.5">Reminder Frequency</label>
                  <select
                    value={frequency}
                    onChange={(e) => setFrequency(e.target.value as ReminderFrequency)}
                    className="w-full px-4 py-3 rounded-lg border-2 border-gray-200 focus:border-purple-500 focus:ring-2 focus:ring-purple-100 transition font-medium bg-gray-50 focus:bg-white"
                  >
                    <option value="once">Once</option>
                    <option value="hourly">Every Hour</option>
                    <option value="daily">Daily</option>
                    <option value="weekly">Weekly</option>
                    <option value="monthly">Monthly</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-bold text-gray-800 mb-2.5">Optional Notification Email</label>
                  <input
                    value={notificationEmail}
                    onChange={(e) => handleEmailInputChange(e.target.value)}
                    className="w-full px-4 py-3 rounded-lg border-2 border-gray-200 focus:border-purple-500 focus:ring-2 focus:ring-purple-100 transition bg-gray-50 focus:bg-white"
                    placeholder="Enter email manually (no AD lookup)"
                  />
                  <p className="text-xs text-gray-500 mt-1.5">Manual entry only</p>
                </div>

                <div>
                  <label className="block text-sm font-bold text-gray-800 mb-2.5">Task Severity</label>
                  <select
                    value={severity}
                    onChange={(e) => setSeverity(e.target.value as TaskSeverity)}
                    className="w-full px-4 py-3 rounded-lg border-2 border-gray-200 focus:border-purple-500 focus:ring-2 focus:ring-purple-100 transition font-medium bg-gray-50 focus:bg-white"
                  >
                    <option value="High">🔴 High</option>
                    <option value="Medium">🟡 Medium</option>
                    <option value="Low">🟢 Low</option>
                  </select>
                </div>
              </div>

              <div className="relative">
                <label className="block text-sm font-bold text-gray-800 mb-2.5">Notification Emails</label>
                <input
                  value={notificationEmails}
                  onChange={(e) => handleMultiEmailInputChange(e.target.value)}
                  onBlur={() => setTimeout(() => setShowMultiSuggestions(false), 300)}
                  onFocus={() => {
                    const lastCommaIndex = notificationEmails.lastIndexOf(',');
                    const searchText = lastCommaIndex >= 0 ? notificationEmails.substring(lastCommaIndex + 1).trim() : notificationEmails.trim();
                    if (searchText) {
                      setShowMultiSuggestions(multiEmailSuggestions.length > 0);
                    }
                  }}
                  className="w-full px-4 py-3 rounded-lg border-2 border-gray-200 focus:border-purple-500 focus:ring-2 focus:ring-purple-100 transition bg-gray-50 focus:bg-white"
                  placeholder="Type to search Active Directory, separate with commas"
                />
                {showMultiSuggestions && multiEmailSuggestions.length > 0 && (
                  <div className="absolute z-50 w-full mt-1 bg-white border-2 border-purple-200 rounded-lg shadow-xl max-h-60 overflow-y-auto">
                    {multiEmailSuggestions.map((suggestion, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onMouseDown={(e) => {
                          e.preventDefault();
                          selectMultiEmailSuggestion(suggestion.email);
                        }}
                        className="w-full px-4 py-2.5 text-left hover:bg-purple-50 transition flex flex-col border-b border-gray-100 last:border-b-0"
                      >
                        <span className="font-semibold text-gray-900">{suggestion.name}</span>
                        <span className="text-sm text-gray-600">{suggestion.email}</span>
                      </button>
                    ))}
                  </div>
                )}
                <p className="text-xs text-gray-500 mt-1.5">Type to search Active Directory, separate multiple emails with commas</p>
              </div>

              <label className="inline-flex items-center gap-3 text-sm font-semibold text-gray-700 cursor-pointer group">
                <input
                  type="checkbox"
                  checked={notify}
                  onChange={(e) => setNotify(e.target.checked)}
                  className="w-5 h-5 rounded border-2 border-gray-300 text-purple-600 focus:ring-purple-500 accent-purple-600"
                />
                <span className="group-hover:text-purple-600 transition">Enable reminders for this task</span>
              </label>
            </div>

            <div className="px-7 py-5 bg-gray-50 flex justify-end gap-3 rounded-b-2xl border-t border-gray-200">
              <button
                onClick={closeEditModal}
                className="px-6 py-2.5 rounded-lg border-2 border-gray-300 hover:bg-gray-100 text-gray-700 font-semibold transition shadow-sm hover:shadow-md"
              >
                Cancel
              </button>
              <button
                onClick={updateTask}
                disabled={saving || !title || !dueDate}
                className="px-7 py-2.5 bg-gradient-to-r from-purple-600 to-purple-700 text-white rounded-lg hover:from-purple-700 hover:to-purple-800 transition disabled:opacity-50 disabled:cursor-not-allowed font-semibold shadow-md hover:shadow-lg hover:scale-105 transform duration-200"
              >
                {saving ? 'Updating...' : 'Update Task'}
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="space-y-6">
        {!loading && tasks.length > 0 && (
          <TaskStats
            tasks={tasks}
          />
        )}

        {loading ? (
          <div className="bg-white rounded-xl shadow-lg p-12 text-center border border-gray-100">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <p className="text-gray-600 font-medium">Loading tasks...</p>
          </div>
        ) : visibleTasks.length === 0 ? (
          <div className="bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 rounded-xl p-12 text-center border-2 border-dashed border-blue-200 shadow-sm">
            <div className="flex justify-center mb-4">
              <Bell size={48} className="text-blue-400" />
            </div>
            <h3 className="text-xl font-bold text-gray-900 mb-2">No tasks yet</h3>
            <p className="text-gray-600 text-sm">Click "Create Task" to add your first task reminder.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {visibleTasks.map((task) => (
              <div key={task.id} className="group bg-white rounded-lg shadow-md hover:shadow-lg transition-all border border-gray-100 overflow-hidden hover:border-blue-200">
                <TaskListItem
                  task={{
                    id: task.id,
                    title: task.title,
                    description: task.description,
                    due_at: task.due_at || task.dueDate || task.dueAt || '',
                    status: task.status,
                    frequency: task.frequency,
                    notification_emails: task.notification_emails || task.notificationEmails,
                  }}
                  onTaskClick={() => {
                    setSelectedTaskId(task.id);
                    window.history.replaceState({}, document.title, `${window.location.pathname}?taskId=${task.id}`);
                  }}
                  onToggleStatus={(taskId, newStatus) => {
                    toggleStatus(
                      taskId,
                      {
                        id: task.id,
                        title: task.title,
                        description: task.description,
                        dueDate: task.due_at || task.dueDate || task.dueAt || '',
                        notify: task.notify,
                        frequency: task.frequency,
                        status: task.status as TaskStatus,
                        notificationEmails: task.notificationEmails || task.notification_emails || [],
                        notification_email: task.notification_email || null,
                        assigneeEmail: task.assigneeEmail,
                        assigneeName: task.assigneeName,
                        severity: task.severity,
                      },
                      newStatus as TaskStatus
                    );
                  }}
                />

                <div className="opacity-0 group-hover:opacity-100 transition px-5 pb-4 pt-2 flex gap-2 flex-wrap">
                  <button
                    onClick={() => {
                      const newStatus = task.status === 'done' ? 'pending' : 'done';
                      toggleStatus(
                        task.id,
                        {
                          id: task.id,
                          title: task.title,
                          description: task.description,
                          dueDate: task.due_at || task.dueDate || task.dueAt || '',
                          notify: task.notify,
                          frequency: task.frequency,
                          status: task.status as TaskStatus,
                          notificationEmails: task.notificationEmails || task.notification_emails || [],
                          notification_email: task.notification_email || null,
                          assigneeEmail: task.assigneeEmail,
                          assigneeName: task.assigneeName,
                          severity: task.severity,
                        },
                        newStatus as TaskStatus
                      );
                    }}
                    className={`px-3 py-2 rounded-lg border transition text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm hover:shadow-md ${
                      task.status === 'done'
                        ? 'bg-yellow-50 border-yellow-200 hover:bg-yellow-100 text-yellow-700'
                        : 'bg-green-50 border-green-200 hover:bg-green-100 text-green-700'
                    }`}
                  >
                    <CheckCircle size={16} />
                    {task.status === 'done' ? 'Reopen' : 'Complete'}
                  </button>
                  {task.status !== 'done' && (
                    <button
                      onClick={() => startEdit(task)}
                      className="px-3 py-2 rounded-lg bg-purple-50 border border-purple-200 hover:bg-purple-100 hover:border-purple-300 text-purple-700 transition text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm hover:shadow-md"
                    >
                      <Pencil size={16} /> Edit
                    </button>
                  )}
                  <button
                    onClick={() => setSelectedTaskId(task.id)}
                    className="px-3 py-2 text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 hover:border-blue-300 rounded-lg font-semibold text-xs transition inline-flex items-center gap-1.5 shadow-sm hover:shadow-md"
                  >
                    <Eye size={16} /> View
                  </button>
                  <button
                    onClick={() => removeTask(task.id)}
                    className="px-3 py-2 text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 hover:border-red-300 rounded-lg font-semibold text-xs transition shadow-sm hover:shadow-md"
                    aria-label="Delete task"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>

                {task.status === 'done' && (
                  <div className="px-5 py-3 bg-green-50 border-t border-green-100 flex gap-2 items-center">
                    <CheckCircle size={16} className="text-green-600" />
                    <span className="text-xs font-semibold text-green-700">Completed</span>
                    <button
                      onClick={() => setSelectedTaskId(task.id)}
                      className="ml-auto px-2 py-1 text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 text-xs font-semibold rounded transition inline-flex items-center gap-1"
                    >
                      <Eye size={14} /> Timeline
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      <TaskDetailModal taskId={selectedTaskId} onClose={closeTaskDetail} />
    </div>
  </div>
</div>
);
}
