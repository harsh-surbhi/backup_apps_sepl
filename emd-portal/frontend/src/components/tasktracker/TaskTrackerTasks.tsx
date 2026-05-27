import React, { useEffect, useState } from 'react';
import taskTrackerApi from '../../services/taskTrackerApi';
import { Plus, Edit2, Trash2, CheckCircle, Clock, AlertCircle, MessageSquare, Send, ChevronDown, ChevronUp, Calendar, List } from 'lucide-react';
import { TaskCalendarView } from '../tasks/TaskCalendarView';

interface Task {
  id: number;
  title: string;
  description: string;
  status: 'planned' | 'in_progress' | 'completed' | 'pending';
  priority: 'high' | 'medium' | 'low';
  assigned_date: string;
  due_date: string;
  category: string;
  notes: string;
  duration?: string;
  clients?: string;
  remark_type?: string;
  follow_up_date?: string;
  follow_up_time?: string;
  remarks?: string;
}

interface Activity {
  id: number;
  user_id: number;
  user_name: string;
  activity_type: string;
  description: string;
  created_at: string;
}

export const TaskTrackerTasks: React.FC = () => {
  const getTodayLocalDate = () => {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  };

  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expandedTask, setExpandedTask] = useState<number | null>(null);
  const [activities, setActivities] = useState<{ [key: number]: Activity[] }>({});
  const [newActivity, setNewActivity] = useState<{ [key: number]: string }>({});
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [filter, setFilter] = useState({ status: '', priority: '' });
  const [viewMode, setViewMode] = useState<'list' | 'calendar'>('list');
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    status: 'planned',
    priority: 'medium',
    assigned_date: getTodayLocalDate(),
    due_date: '',
    category: 'General',
    notes: '',
    duration: '',
    clients: '',
    remark_type: '',
    follow_up_date: '',
    follow_up_time: '',
    remarks: ''
  });
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    loadUser();
  }, []);

  useEffect(() => {
    if (user) {
      fetchTasks();
    }
  }, [user, filter]);

  const loadUser = async () => {
    try {
      const userData = await taskTrackerApi.getCurrentUser();
      setUser(userData);
    } catch (err: any) {
      const errorMessage = err?.response?.data?.error || err?.message || 'Failed to load user';
      setError(errorMessage);
      console.error('Load user error:', err);
    }
  };

  const fetchTasks = async () => {
    try {
      setLoading(true);
      const filters: any = {};
      if (filter.status) filters.status = filter.status;
      if (filter.priority) filters.priority = filter.priority;
      
      const data = await taskTrackerApi.getUserTasks(user.id, filters);
      setTasks(data);
      // Log tasks loaded for user calendar debugging
      // eslint-disable-next-line no-console
      console.log('User: fetchTasks', { userId: user.id, count: Array.isArray(data)?data.length:0, ids: Array.isArray(data)?data.map((t:any)=>t.id):[] });
      setError(null);
    } catch (err: any) {
      const errorMessage = err?.response?.data?.error || err?.message || 'Failed to load tasks';
      setError(errorMessage);
      console.error('Fetch tasks error:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validate dates - no past dates allowed
    const today = getTodayLocalDate();
    const assignedDate = formData.assigned_date.split('T')[0];
    const dueDate = formData.due_date ? formData.due_date.split('T')[0] : null;
    
    if (assignedDate < today) {
      setError('Assigned date cannot be in the past. Please select today or a future date.');
      return;
    }
    
    if (dueDate && dueDate < today) {
      setError('Due date cannot be in the past. Please select today or a future date.');
      return;
    }
    
    try {
      // Ensure dates are in YYYY-MM-DD format
      const taskData = {
        ...formData,
        assigned_date: assignedDate,
        due_date: dueDate,
      };
      
      if (editingId) {
        await taskTrackerApi.updateTask(editingId, taskData);
      } else {
        await taskTrackerApi.createTask(taskData);
      }
      setFormData({
        title: '',
        description: '',
        status: 'planned',
        priority: 'medium',
        assigned_date: getTodayLocalDate(),
        due_date: '',
        category: 'General',
        notes: '',
        duration: '',
        clients: '',
        remark_type: '',
        follow_up_date: '',
        follow_up_time: '',
        remarks: ''
      });
      setShowForm(false);
      setEditingId(null);
      fetchTasks();
      setError(null);
    } catch (err: any) {
      const errorMessage = err?.response?.data?.error || err?.message || 'Failed to save task';
      setError(errorMessage);
      console.error('Save task error:', err);
    }
  };

  const handleDelete = async (id: number) => {
    // eslint-disable-next-line no-restricted-globals
    if (window.confirm('Are you sure you want to delete this task?')) {
      try {
        await taskTrackerApi.deleteTask(id);
        fetchTasks();
      } catch (err) {
        setError('Failed to delete task');
      }
    }
  };

  const handleEdit = (task: Task) => {
    setFormData({
      title: task.title,
      description: task.description,
      status: task.status,
      priority: task.priority,
      assigned_date: task.assigned_date ? task.assigned_date.split('T')[0] : '',
      due_date: task.due_date ? task.due_date.split('T')[0] : '',
      category: task.category,
      notes: task.notes,
      duration: task.duration || '',
      clients: task.clients || '',
      remark_type: task.remark_type || '',
      follow_up_date: task.follow_up_date ? task.follow_up_date.split('T')[0] : '',
      follow_up_time: task.follow_up_time || '',
      remarks: task.remarks || ''
    });
    setEditingId(task.id);
    setShowForm(true);
  };

  const toggleActivity = async (taskId: number) => {
    if (expandedTask === taskId) {
      setExpandedTask(null);
    } else {
      setExpandedTask(taskId);
      if (!activities[taskId]) {
        try {
          const data = await taskTrackerApi.getTaskActivity(taskId);
          setActivities({ ...activities, [taskId]: data });
        } catch (err) {
          console.error('Failed to load activities:', err);
        }
      }
    }
  };

  const handleAddActivity = async (taskId: number) => {
    const description = newActivity[taskId];
    if (!description?.trim()) return;

    try {
      const activity = await taskTrackerApi.addTaskActivity(taskId, description);
      setActivities({
        ...activities,
        [taskId]: [activity, ...(activities[taskId] || [])],
      });
      setNewActivity({ ...newActivity, [taskId]: '' });
    } catch (err: any) {
      setError(err?.response?.data?.error || 'Failed to add follow-up');
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed':
        return <CheckCircle className="w-5 h-5 text-green-500" />;
      case 'in_progress':
        return <Clock className="w-5 h-5 text-blue-500" />;
      default:
        return <AlertCircle className="w-5 h-5 text-orange-500" />;
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high':
        return 'bg-red-100 text-red-800';
      case 'medium':
        return 'bg-orange-100 text-orange-800';
      default:
        return 'bg-green-100 text-green-800';
    }
  };

  if (loading || !user) {
    return <div className="p-6 text-center text-gray-500">Loading tasks...</div>;
  }

  return (
    <div className="p-6 bg-gray-50">
      <div className="max-w-7xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-3xl font-bold text-gray-800">Tasks</h1>
          <div className="flex items-center gap-3">
            {/* View Toggle */}
            <div className="flex items-center bg-white rounded-lg shadow-sm border border-gray-200">
              <button
                onClick={() => setViewMode('list')}
                className={`flex items-center gap-2 px-4 py-2 rounded-l-lg transition ${
                  viewMode === 'list'
                    ? 'bg-blue-600 text-white'
                    : 'text-gray-600 hover:bg-gray-100'
                }`}
              >
                <List className="w-5 h-5" />
                <span className="hidden sm:inline">List</span>
              </button>
              <button
                onClick={() => setViewMode('calendar')}
                className={`flex items-center gap-2 px-4 py-2 rounded-r-lg transition ${
                  viewMode === 'calendar'
                    ? 'bg-blue-600 text-white'
                    : 'text-gray-600 hover:bg-gray-100'
                }`}
              >
                <Calendar className="w-5 h-5" />
                <span className="hidden sm:inline">Calendar</span>
              </button>
            </div>
            
            <button
              onClick={() => {
                setShowForm(!showForm);
                setEditingId(null);
                setFormData({
                  title: '',
                  description: '',
                  status: 'planned',
                  priority: 'medium',
                  assigned_date: getTodayLocalDate(),
                  due_date: '',
                  category: 'General',
                  notes: ''
                });
              }}
              className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 shadow-sm"
            >
              <Plus className="w-5 h-5" />
              <span className="hidden sm:inline">New Task</span>
            </button>
          </div>
        </div>

        {error && (
          <div className="mb-4 p-4 bg-red-100 text-red-700 rounded-lg">{error}</div>
        )}

        {/* Filters */}
        <div className="flex gap-4 mb-6">
          <select
            value={filter.status}
            onChange={(e) => setFilter({ ...filter, status: e.target.value })}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">All Status</option>
            <option value="planned">Planned</option>
            <option value="in_progress">In Progress</option>
            <option value="completed">Completed</option>
            <option value="pending">Pending</option>
          </select>
          <select
            value={filter.priority}
            onChange={(e) => setFilter({ ...filter, priority: e.target.value })}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">All Priority</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
        </div>

        {/* Form */}
        {showForm && (
          <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
            <h2 className="text-xl font-semibold mb-4">
              {editingId ? 'Edit Task' : 'Create New Task'}
            </h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <input
                  type="text"
                  placeholder="Task Title"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  required
                  className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <select
                  value={formData.priority}
                  onChange={(e) => setFormData({ ...formData, priority: e.target.value as any })}
                  className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="low">Low Priority</option>
                  <option value="medium">Medium Priority</option>
                  <option value="high">High Priority</option>
                </select>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <input
                  type="date"
                  value={formData.due_date}
                  onChange={(e) => setFormData({ ...formData, due_date: e.target.value })}
                  min={getTodayLocalDate()}
                  placeholder="Due Date"
                  className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <select
                  value={formData.status}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value as any })}
                  className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="planned">Planned</option>
                  <option value="in_progress">In Progress</option>
                  <option value="completed">Completed</option>
                  <option value="pending">Pending</option>
                </select>
              </div>

              <textarea
                placeholder="Description"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 h-20"
              />

              <textarea
                placeholder="Notes (optional)"
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 h-20"
              />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <input
                  type="number"
                  placeholder="Duration (in hours)"
                  value={formData.duration}
                  onChange={(e) => setFormData({ ...formData, duration: e.target.value })}
                  className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <input
                  type="text"
                  placeholder="Client Details (JSON format or free text)"
                  value={formData.clients}
                  onChange={(e) => setFormData({ ...formData, clients: e.target.value })}
                  className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <select
                  value={formData.remark_type}
                  onChange={(e) => setFormData({ ...formData, remark_type: e.target.value })}
                  className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">No Remark Type</option>
                  <option value="follow-up">Follow-up</option>
                  <option value="conclude">Conclude</option>
                  <option value="cancel">Cancel</option>
                </select>
                {formData.remark_type === 'follow-up' && (
                  <>
                    <input
                      type="date"
                      placeholder="Follow-up Date"
                      value={formData.follow_up_date}
                      onChange={(e) => setFormData({ ...formData, follow_up_date: e.target.value })}
                      className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                    <input
                      type="time"
                      placeholder="Follow-up Time"
                      value={formData.follow_up_time}
                      onChange={(e) => setFormData({ ...formData, follow_up_time: e.target.value })}
                      className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </>
                )}
              </div>

              {(formData.remark_type === 'conclude' || formData.remark_type === 'cancel') && (
                <textarea
                  placeholder="Remarks (required for conclude/cancel)"
                  value={formData.remarks}
                  onChange={(e) => setFormData({ ...formData, remarks: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 h-20"
                />
              )}

              <div className="flex gap-2">
                <button
                  type="submit"
                  className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                >
                  {editingId ? 'Update' : 'Create'} Task
                </button>
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="px-6 py-2 bg-gray-300 text-gray-700 rounded-lg hover:bg-gray-400"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Calendar View */}
        {viewMode === 'calendar' ? (
          <TaskCalendarView
            tasks={tasks}
            onDateClick={(date) => {
              console.log('Date clicked:', date);
              // You can implement a modal or detail view here
            }}
          />
        ) : (
          /* Tasks List */
          <div className="space-y-3">
            {tasks.length > 0 ? (
              tasks.map((task) => (
              <div
                key={task.id}
                className="bg-white rounded-lg shadow-sm p-4 hover:shadow-md transition"
              >
                <div className="flex items-start gap-4">
                  <div className="mt-1">{getStatusIcon(task.status)}</div>
                  <div className="flex-1">
                    <h3 className="font-semibold text-gray-800">{task.title}</h3>
                    <p className="text-gray-600 text-sm mt-1">{task.description}</p>
                    <div className="flex flex-wrap gap-2 mt-3">
                      <span className={`text-xs font-semibold px-2 py-1 rounded ${getPriorityColor(task.priority)}`}>
                        {task.priority}
                      </span>
                      <span className="text-xs text-gray-500">
                        Due: {new Date(task.due_date).toLocaleDateString()}
                      </span>
                      {task.category && (
                        <span className="text-xs bg-gray-100 text-gray-700 px-2 py-1 rounded">
                          {task.category}
                        </span>
                      )}
                    </div>
                    {(task as any).updated_at && (
                      <div className="text-xs text-gray-400 mt-2">
                        Last updated: {new Date((task as any).updated_at).toLocaleString()}
                      </div>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => toggleActivity(task.id)}
                      className="p-2 text-purple-600 hover:bg-purple-50 rounded"
                      title={expandedTask === task.id ? 'Hide follow-ups' : 'Show follow-ups'}
                    >
                      {expandedTask === task.id ? <ChevronUp className="w-5 h-5" /> : <MessageSquare className="w-5 h-5" />}
                    </button>
                    <button
                      onClick={() => handleEdit(task)}
                      className="p-2 text-blue-600 hover:bg-blue-50 rounded"
                    >
                      <Edit2 className="w-5 h-5" />
                    </button>
                    <button
                      onClick={() => handleDelete(task.id)}
                      className="p-2 text-red-600 hover:bg-red-50 rounded"
                    >
                      <Trash2 className="w-5 h-5" />
                    </button>
                  </div>
                </div>

                {/* Follow-ups Section */}
                {expandedTask === task.id && (
                  <div className="mt-4 pt-4 border-t border-gray-200">
                    <h4 className="font-semibold text-gray-700 mb-3 flex items-center gap-2">
                      <MessageSquare className="w-4 h-4" />
                      Follow-up Updates
                    </h4>
                    
                    {/* Add new follow-up */}
                    <div className="mb-4 flex gap-2">
                      <input
                        type="text"
                        placeholder="Add a follow-up update..."
                        value={newActivity[task.id] || ''}
                        onChange={(e) => setNewActivity({ ...newActivity, [task.id]: e.target.value })}
                        onKeyPress={(e) => e.key === 'Enter' && handleAddActivity(task.id)}
                        className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                      />
                      <button
                        onClick={() => handleAddActivity(task.id)}
                        className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-1"
                      >
                        <Send className="w-4 h-4" />
                      </button>
                    </div>

                    {/* Activity list */}
                    <div className="space-y-2 max-h-64 overflow-y-auto">
                      {activities[task.id]?.length > 0 ? (
                        activities[task.id].map((activity) => (
                          <div key={activity.id} className="bg-gray-50 p-3 rounded-lg">
                            <div className="flex items-start justify-between">
                              <div className="flex-1">
                                <p className="text-sm text-gray-800">{activity.description}</p>
                              </div>
                            </div>
                            <div className="text-xs text-gray-500 mt-1">
                              {activity.user_name} • {new Date(activity.created_at).toLocaleString()}
                            </div>
                          </div>
                        ))
                      ) : (
                        <p className="text-sm text-gray-500 text-center py-4">No follow-ups yet</p>
                      )}
                    </div>
                  </div>
                )}
              </div>
            ))
          ) : (
            <div className="text-center py-8 text-gray-500">No tasks found. Create one to get started!</div>
          )}
          </div>
        )}
      </div>
    </div>
  );
};
