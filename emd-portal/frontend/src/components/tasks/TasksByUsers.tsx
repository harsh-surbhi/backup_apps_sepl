import React, { useEffect, useState } from 'react';
import {
  Users,
  Calendar,
  AlertCircle,
  CheckCircle,
  Clock,
  Search,
  Filter,
  Loader,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { adminApi, tasksApi, usersApi } from '../../services/api';
import { TaskDetailModal } from './TaskDetailModal';
import { useAuth } from '../../context/AuthContext';

interface User {
  id: number;
  email: string;
  name: string;
  is_active?: boolean;
  is_admin?: boolean;
}

interface Task {
  id: number;
  title: string;
  description?: string;
  dueDate?: string;
  due_at?: string;
  status: 'pending' | 'done';
  severity?: 'High' | 'Medium' | 'Low';
  notification_email?: string;
  notification_emails?: string[];
  created_at?: string;
  owner_email?: string;
  owner_name?: string;
}

interface UserWithTasks extends User {
  pendingTasks: Task[];
  completedTasks: Task[];
  totalTasks: number;
  pendingCount: number;
}

interface OrgNode {
  id: string;
  name: string;
  email?: string;
  role?: string;
  children?: OrgNode[];
}

export function TasksByUsers() {
  const { user } = useAuth();
  const [usersWithTasks, setUsersWithTasks] = useState<UserWithTasks[]>([]);
  const [allTasks, setAllTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<'all' | 'pending' | 'completed'>('all');
  const [expandedUsers, setExpandedUsers] = useState<Set<number>>(new Set());
  const [sortBy, setSortBy] = useState<'pending' | 'name' | 'created'>('pending');
  const [selectedUserEmail, setSelectedUserEmail] = useState<string>('');
  const [selectedTaskId, setSelectedTaskId] = useState<number | null>(null);
  const [allowedEmails, setAllowedEmails] = useState<Set<string> | null>(null);
  const [userSearchOpen, setUserSearchOpen] = useState(false);
  const [userSearchTerm, setUserSearchTerm] = useState('');

  const normalizeStatus = (status?: string) => (status || '').toLowerCase().trim();
  const isCompletedStatus = (status?: string) => {
    const normalized = normalizeStatus(status);
    return ['done', 'completed', 'complete', 'closed'].includes(normalized);
  };
  const isPendingStatus = (status?: string) => {
    const normalized = normalizeStatus(status);
    if (!normalized) return true;
    if (isCompletedStatus(normalized)) return false;
    return ['pending', 'open', 'in_progress', 'in-progress', 'todo'].includes(normalized) || true;
  };

  const findNodeByEmail = (node: OrgNode | undefined, email: string): OrgNode | null => {
    if (!node) return null;
    if (node.email && node.email.toLowerCase() === email.toLowerCase()) return node;
    if (node.children && node.children.length > 0) {
      for (const child of node.children) {
        const found = findNodeByEmail(child, email);
        if (found) return found;
      }
    }
    return null;
  };

  const collectEmails = (node: OrgNode | undefined, bucket: Set<string>) => {
    if (!node) return;
    if (node.email) bucket.add(node.email.toLowerCase());
    if (node.children && node.children.length > 0) {
      node.children.forEach((child) => collectEmails(child, bucket));
    }
  };

  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        setError('');

        // Fetch all users and tasks
        // Try to load full lists; fall back gracefully if not allowed
        let users: User[] = [];
        try {
          const usersRes = await usersApi.listAll();
          users = usersRes.data || [];
        } catch (err: any) {
          console.warn('Users listAll failed (non-admin?) - will derive from tasks');
          users = [];
        }

        let tasks: Task[] = [];
        try {
          const tasksRes = await tasksApi.listAll();
          tasks = tasksRes.data || [];
        } catch (err: any) {
          console.warn('Tasks listAll failed, falling back to personal list');
          const fallback = await tasksApi.list();
          tasks = fallback.data || [];
        }

        // If we could not fetch users, derive minimal user list from tasks
        if (users.length === 0) {
          const userMap: Record<string, User> = {};
          tasks.forEach((t) => {
            const email = t.owner_email || t.notification_email;
            if (email) {
              userMap[email] = userMap[email] || { id: 0, email, name: t.owner_name || email };
            }
            if (Array.isArray(t.notification_emails)) {
              t.notification_emails.forEach((e) => {
                if (e) {
                  userMap[e] = userMap[e] || { id: 0, email: e, name: e };
                }
              });
            }
          });
          users = Object.values(userMap);
        }

        // Group tasks by assignee email
        const tasksByEmail: Record<string, Task[]> = {};
        tasks.forEach((task) => {
          const primary = task.notification_email || task.owner_email;
          const emails = new Set<string>();
          if (primary) emails.add(primary);
          if (Array.isArray(task.notification_emails)) {
            task.notification_emails.forEach((e) => e && emails.add(e));
          }
          emails.forEach((email) => {
            if (!tasksByEmail[email]) tasksByEmail[email] = [];
            tasksByEmail[email].push(task);
          });
        });

        // Create UserWithTasks array - show all users from AD (active and inactive)
        let usersData: UserWithTasks[] = users
          .map((user) => {
            const userTasks = tasksByEmail[user.email] || [];
            const pendingTasks = userTasks.filter((t) => isPendingStatus(t.status));
            const completedTasks = userTasks.filter((t) => isCompletedStatus(t.status));

            return {
              ...user,
              pendingTasks,
              completedTasks,
              totalTasks: userTasks.length,
              pendingCount: pendingTasks.length,
            };
          });

        // Apply org hierarchy scope - but admins see ALL users
        let scopedEmails: Set<string> | null = null;
        
        // For regular users, apply hierarchy scope
        if (user?.email && !user?.permissions?.is_admin) {
          try {
            const orgRes = await adminApi.getOrgStructure();
            const root: OrgNode | undefined = orgRes.data;
            const node = findNodeByEmail(root, user.email);
            if (node) {
              scopedEmails = new Set<string>();
              collectEmails(node, scopedEmails);
            }
          } catch (err) {
            console.warn('Org structure not available; showing all users');
          }
        }

        // For regular users only: if no hierarchy scope, restrict to own email
        if (!scopedEmails && user?.email && !user?.permissions?.is_admin) {
          scopedEmails = new Set<string>([user.email.toLowerCase()]);
        }

        // For admins: scopedEmails stays null (no filtering applied)
        // For regular users: apply the scope filter
        if (scopedEmails && scopedEmails.size > 0) {
          usersData = usersData.filter((u) => scopedEmails!.has(u.email.toLowerCase()));
        }

        setAllowedEmails(scopedEmails);
        if (selectedUserEmail && scopedEmails && !scopedEmails.has(selectedUserEmail.toLowerCase())) {
          setSelectedUserEmail('');
        }

        // Sort users
        usersData.sort((a, b) => {
          if (sortBy === 'pending') {
            return b.pendingCount - a.pendingCount;
          } else if (sortBy === 'name') {
            return a.name.localeCompare(b.name);
          }
          return 0;
        });

        setUsersWithTasks(usersData);
        setAllTasks(tasks);
      } catch (err: any) {
        console.error('Error loading data:', err);
        setError(err.response?.data?.error || 'Failed to load tasks');
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, []);

  const toggleUser = (userId: number) => {
    const newExpanded = new Set(expandedUsers);
    if (newExpanded.has(userId)) {
      newExpanded.delete(userId);
    } else {
      newExpanded.add(userId);
    }
    setExpandedUsers(newExpanded);
  };

  const visibleUsers = user?.permissions?.is_admin 
    ? usersWithTasks  // Admins see all users
    : allowedEmails && allowedEmails.size > 0
      ? usersWithTasks.filter((u) => allowedEmails.has(u.email.toLowerCase()))
      : (user?.email ? usersWithTasks.filter((u) => u.email.toLowerCase() === user.email.toLowerCase()) : usersWithTasks);

  const filteredUsers = visibleUsers
      .filter((user) => {
        // If a specific user is selected, only show that user
        if (selectedUserEmail) {
          const matchSelected = user.email === selectedUserEmail;
          return matchSelected;
        }
        // If no user selected, show all users with any tasks
        return user.totalTasks > 0;
      })
    .filter((user) => {
      if (filterStatus === 'pending') return user.pendingCount > 0;
      if (filterStatus === 'completed') return user.completedTasks.length > 0;
      return true;
    });

  const totalPendingTasks = filteredUsers.reduce((sum, u) => sum + u.pendingCount, 0);
  const totalCompletedTasks = filteredUsers.reduce((sum, u) => sum + u.completedTasks.length, 0);
  const usersWithAssignments = filteredUsers.length;
  const selectableUsers = visibleUsers;

  const getSeverityColor = (severity?: string) => {
    switch (severity?.toLowerCase()) {
      case 'high':
        return 'bg-red-50 border-red-200 text-red-700';
      case 'medium':
        return 'bg-yellow-50 border-yellow-200 text-yellow-700';
      case 'low':
        return 'bg-green-50 border-green-200 text-green-700';
      default:
        return 'bg-gray-50 border-gray-200 text-gray-700';
    }
  };

  const isOverdue = (dueDate?: string) => {
    if (!dueDate) return false;
    return new Date(dueDate) < new Date();
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader className="w-8 h-8 text-blue-600 animate-spin mr-3" />
        <span className="text-gray-600 font-semibold">Loading tasks by users...</span>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-6">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-4">
            <Users className="w-8 h-8 text-blue-600" />
            <div>
              <h1 className="text-4xl font-bold text-gray-800">Tasks by Users</h1>
              <p className="text-gray-600 mt-1">View all AD users and their task assignments</p>
            </div>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mt-6">
            <div className="bg-white rounded-lg shadow-sm p-4 border border-gray-200">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-600 text-sm font-semibold">Users with Tasks</p>
                  <p className="text-3xl font-bold text-gray-800 mt-2">{usersWithAssignments}</p>
                </div>
                <Users className="w-8 h-8 text-blue-400 opacity-40" />
              </div>
            </div>
            <div className="bg-white rounded-lg shadow-sm p-4 border border-gray-200">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-600 text-sm font-semibold">Pending Tasks</p>
                  <p className="text-3xl font-bold text-red-600 mt-2">{totalPendingTasks}</p>
                </div>
                <AlertCircle className="w-8 h-8 text-red-400 opacity-40" />
              </div>
            </div>
            <div className="bg-white rounded-lg shadow-sm p-4 border border-gray-200">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-600 text-sm font-semibold">Completed Tasks</p>
                  <p className="text-3xl font-bold text-green-600 mt-2">{totalCompletedTasks}</p>
                </div>
                <CheckCircle className="w-8 h-8 text-green-400 opacity-40" />
              </div>
            </div>
            <div className="bg-white rounded-lg shadow-sm p-4 border border-gray-200">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-600 text-sm font-semibold">Total Tasks</p>
                  <p className="text-3xl font-bold text-blue-600 mt-2">{totalPendingTasks + totalCompletedTasks}</p>
                </div>
                <Calendar className="w-8 h-8 text-blue-400 opacity-40" />
              </div>
            </div>
          </div>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="mb-6 bg-red-50 border border-red-200 rounded-lg p-4 flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
            <p className="text-red-700">{error}</p>
          </div>
        )}

        {/* Controls */}
        <div className="mb-6 grid grid-cols-1 md:grid-cols-4 gap-4">
          {/* Active Users Dropdown with Search */}
          <div className="relative">
            <Users className="absolute left-3 top-3 w-5 h-5 text-gray-400 z-10 pointer-events-none" />
            <input
              type="text"
              placeholder="Search users..."
              value={userSearchOpen ? userSearchTerm : (selectedUserEmail ? (selectableUsers.find(u => u.email === selectedUserEmail)?.name || 'Select user') : 'All active users')}
              onChange={(e) => {
                setUserSearchTerm(e.target.value);
                setUserSearchOpen(true);
              }}
              onFocus={() => setUserSearchOpen(true)}
              onBlur={() => setTimeout(() => setUserSearchOpen(false), 200)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg bg-white text-gray-800 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition"
            />
            
            {/* Dropdown List */}
            {userSearchOpen && (
              <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-300 rounded-lg shadow-lg z-50 max-h-64 overflow-y-auto">
                <div
                  onMouseDown={(e) => {
                    e.preventDefault();
                    setSelectedUserEmail('');
                    setUserSearchTerm('');
                    setUserSearchOpen(false);
                  }}
                  className="px-4 py-2 hover:bg-blue-50 cursor-pointer text-gray-700 border-b"
                >
                  All active users
                </div>
                {(selectableUsers.length > 0 ? selectableUsers : usersWithTasks)
                  .filter(user =>
                    user.name.toLowerCase().includes(userSearchTerm.toLowerCase()) ||
                    user.email.toLowerCase().includes(userSearchTerm.toLowerCase())
                  )
                  .map((user) => (
                    <div
                      key={user.email}
                      onMouseDown={(e) => {
                        e.preventDefault();
                        setSelectedUserEmail(user.email);
                        setUserSearchTerm('');
                        setUserSearchOpen(false);
                      }}
                      className={`px-4 py-2 hover:bg-blue-50 cursor-pointer transition ${
                        selectedUserEmail === user.email ? 'bg-blue-100 text-blue-700 font-semibold' : 'text-gray-700'
                      }`}
                    >
                      <div className="font-semibold">{user.name}</div>
                      <div className="text-xs text-gray-500">{user.email}</div>
                    </div>
                  ))}
                {(selectableUsers.length > 0 ? selectableUsers : usersWithTasks).filter(user =>
                  user.name.toLowerCase().includes(userSearchTerm.toLowerCase()) ||
                  user.email.toLowerCase().includes(userSearchTerm.toLowerCase())
                ).length === 0 && userSearchTerm && (
                  <div className="px-4 py-3 text-center text-gray-500 text-sm">
                    No users found
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-3 w-5 h-5 text-gray-400" />
            <input
              type="text"
              placeholder="Search users by name or email..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg bg-white text-gray-800 placeholder-gray-500 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition"
            />
          </div>

          {/* Filter */}
          <div className="relative">
            <Filter className="absolute left-3 top-3 w-5 h-5 text-gray-400" />
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value as any)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg bg-white text-gray-800 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition"
            >
              <option value="all">All Tasks</option>
              <option value="pending">Pending Only</option>
              <option value="completed">Completed Only</option>
            </select>
          </div>

          {/* Sort */}
          <div className="relative">
            <Calendar className="absolute left-3 top-3 w-5 h-5 text-gray-400" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg bg-white text-gray-800 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition"
            >
              <option value="pending">Sort by Pending Count</option>
              <option value="name">Sort by Name</option>
            </select>
          </div>
        </div>

        {/* Users List */}
        <div className="space-y-4">
          {filteredUsers.length === 0 ? (
            <div className="bg-white rounded-lg shadow-sm p-8 text-center border border-gray-200">
              <Users className="w-12 h-12 text-gray-400 mx-auto mb-4 opacity-50" />
              <p className="text-gray-600 font-semibold">
                {selectedUserEmail ? 'No tasks found' : 'No pending tasks'}
              </p>
              <p className="text-gray-500 text-sm mt-1">
                {selectedUserEmail 
                  ? 'This user has no pending tasks' 
                  : 'All users have completed their tasks'}
              </p>
            </div>
          ) : (
            filteredUsers.map((user) => (
              <div
                key={user.id}
                className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden hover:shadow-md transition"
              >
                {/* User Header */}
                <button
                  onClick={() => toggleUser(user.id)}
                  className="w-full px-6 py-4 flex items-center justify-between hover:bg-gray-50 transition"
                >
                  <div className="flex items-center gap-4 flex-1 text-left">
                    <div className="flex-shrink-0 w-12 h-12 bg-gradient-to-br from-blue-400 to-indigo-600 rounded-full flex items-center justify-center text-white font-bold">
                      {user.name.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <p className="font-semibold text-gray-800">{user.name}</p>
                      <p className="text-sm text-gray-500">{user.email}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 flex-shrink-0">
                    <div className="text-right">
                      <div className="flex gap-2">
                        {user.pendingCount > 0 && (
                          <span className="px-3 py-1 bg-red-100 text-red-700 text-sm font-semibold rounded-full">
                            {user.pendingCount} pending
                          </span>
                        )}
                        {user.completedTasks.length > 0 && (
                          <span className="px-3 py-1 bg-green-100 text-green-700 text-sm font-semibold rounded-full">
                            {user.completedTasks.length} completed
                          </span>
                        )}
                      </div>
                    </div>
                    {expandedUsers.has(user.id) ? (
                      <ChevronUp className="w-5 h-5 text-gray-400" />
                    ) : (
                      <ChevronDown className="w-5 h-5 text-gray-400" />
                    )}
                  </div>
                </button>

                {/* Tasks List (Expanded) */}
                {expandedUsers.has(user.id) && (
                  <div className="border-t border-gray-200 bg-gray-50">
                    {user.pendingTasks.length === 0 && user.completedTasks.length === 0 ? (
                      <div className="px-6 py-4 text-center text-gray-500 text-sm">
                        No tasks assigned
                      </div>
                    ) : (
                      <div className="divide-y divide-gray-200">
                        {/* Pending Tasks */}
                        {user.pendingTasks.length > 0 && (
                          <>
                            <div className="px-6 py-3 bg-red-50 flex items-center gap-2">
                              <AlertCircle className="w-4 h-4 text-red-600" />
                              <span className="font-semibold text-red-700 text-sm">
                                Pending Tasks ({user.pendingTasks.length})
                              </span>
                            </div>
                            {user.pendingTasks.map((task) => (
                              <button
                                key={task.id}
                                type="button"
                                onClick={() => setSelectedTaskId(task.id)}
                                className="w-full text-left px-6 py-4 hover:bg-white transition flex items-start gap-4"
                              >
                                <div className="flex-shrink-0 mt-1">
                                  <div className={`w-2 h-2 rounded-full ${task.severity === 'High' ? 'bg-red-600' : task.severity === 'Medium' ? 'bg-yellow-600' : 'bg-green-600'}`} />
                                </div>
                                <div className="flex-1 min-w-0">
                                  <p className="font-semibold text-gray-800 truncate">{task.title}</p>
                                  {task.description && (
                                    <p className="text-sm text-gray-600 mt-1 line-clamp-2">{task.description}</p>
                                  )}
                                  <div className="flex items-center gap-2 mt-2 flex-wrap">
                                    {task.severity && (
                                      <span className={`px-2 py-1 text-xs font-semibold rounded border ${getSeverityColor(task.severity)}`}>
                                        {task.severity} Severity
                                      </span>
                                    )}
                                    {task.due_at && (
                                      <span
                                        className={`px-2 py-1 text-xs font-semibold rounded flex items-center gap-1 ${isOverdue(task.due_at) ? 'bg-red-100 text-red-700 border border-red-200' : 'bg-blue-100 text-blue-700 border border-blue-200'}`}
                                      >
                                        <Clock className="w-3 h-3" />
                                        {new Date(task.due_at).toLocaleDateString('en-US', {
                                          month: 'short',
                                          day: 'numeric',
                                          year: 'numeric',
                                        })}
                                        {isOverdue(task.due_at) && ' (Overdue)'}
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </button>
                            ))}
                          </>
                        )}

                        {/* Completed Tasks */}
                        {user.completedTasks.length > 0 && (
                          <>
                            <div className="px-6 py-3 bg-green-50 flex items-center gap-2">
                              <CheckCircle className="w-4 h-4 text-green-600" />
                              <span className="font-semibold text-green-700 text-sm">
                                Completed Tasks ({user.completedTasks.length})
                              </span>
                            </div>
                            {user.completedTasks.map((task) => (
                              <button
                                key={task.id}
                                type="button"
                                onClick={() => setSelectedTaskId(task.id)}
                                className="w-full text-left px-6 py-4 hover:bg-white transition flex items-start gap-4 opacity-70"
                              >
                                <div className="flex-shrink-0 mt-1">
                                  <CheckCircle className="w-5 h-5 text-green-600" />
                                </div>
                                <div className="flex-1 min-w-0">
                                  <p className="font-semibold text-gray-600 line-through">{task.title}</p>
                                  {task.description && (
                                    <p className="text-sm text-gray-500 mt-1 line-clamp-2 line-through">{task.description}</p>
                                  )}
                                </div>
                              </button>
                            ))}
                          </>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))
          )}
        </div>

        {/* Bottom Section - Selected User Profile */}
        {selectedUserEmail && (
          <div className="mt-8 bg-white rounded-lg shadow-md border border-blue-200 overflow-hidden">
            {/* Selected User Header */}
            <div className="bg-gradient-to-r from-blue-500 to-indigo-600 text-white px-6 py-4 flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 bg-white bg-opacity-20 rounded-full flex items-center justify-center text-2xl font-bold">
                  {usersWithTasks.find(u => u.email === selectedUserEmail)?.name.charAt(0).toUpperCase()}
                </div>
                <div>
                  <h2 className="text-2xl font-bold">{usersWithTasks.find(u => u.email === selectedUserEmail)?.name || 'User'}</h2>
                  <p className="text-blue-100">{selectedUserEmail}</p>
                </div>
              </div>
              <button
                onClick={() => setSelectedUserEmail('')}
                className="text-white hover:text-gray-200 transition text-lg font-bold"
              >
                ✕
              </button>
            </div>

            {/* Selected User Tasks */}
            <div className="p-6">
              {usersWithTasks.find(u => u.email === selectedUserEmail) ? (
                (() => {
                  const selectedUserData = usersWithTasks.find(u => u.email === selectedUserEmail)!;
                  const hasAnyTasks = selectedUserData.pendingTasks.length > 0 || selectedUserData.completedTasks.length > 0;

                  return (
                    <div>
                      {/* Task Stats */}
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                        <div className="bg-red-50 rounded-lg p-4 border border-red-200">
                          <div className="flex items-center justify-between">
                            <div>
                              <p className="text-red-600 text-sm font-semibold">Pending Tasks</p>
                              <p className="text-3xl font-bold text-red-700 mt-2">{selectedUserData.pendingCount}</p>
                            </div>
                            <AlertCircle className="w-10 h-10 text-red-400" />
                          </div>
                        </div>
                        <div className="bg-green-50 rounded-lg p-4 border border-green-200">
                          <div className="flex items-center justify-between">
                            <div>
                              <p className="text-green-600 text-sm font-semibold">Completed Tasks</p>
                              <p className="text-3xl font-bold text-green-700 mt-2">{selectedUserData.completedTasks.length}</p>
                            </div>
                            <CheckCircle className="w-10 h-10 text-green-400" />
                          </div>
                        </div>
                        <div className="bg-blue-50 rounded-lg p-4 border border-blue-200">
                          <div className="flex items-center justify-between">
                            <div>
                              <p className="text-blue-600 text-sm font-semibold">Total Tasks</p>
                              <p className="text-3xl font-bold text-blue-700 mt-2">{selectedUserData.totalTasks}</p>
                            </div>
                            <Clock className="w-10 h-10 text-blue-400" />
                          </div>
                        </div>
                      </div>

                      {/* Tasks Display */}
                      {!hasAnyTasks ? (
                        <div className="text-center py-8">
                          <CheckCircle className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                          <p className="text-gray-500 font-semibold">No tasks assigned</p>
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                          {/* Pending Tasks */}
                          {selectedUserData.pendingTasks.length > 0 && (
                            <div className="border border-red-200 rounded-lg overflow-hidden">
                              <div className="bg-red-50 px-4 py-3 flex items-center gap-2 border-b border-red-200">
                                <AlertCircle className="w-5 h-5 text-red-600" />
                                <h3 className="font-bold text-red-700">Pending Tasks ({selectedUserData.pendingTasks.length})</h3>
                              </div>
                              <div className="divide-y">
                                {selectedUserData.pendingTasks.map((task) => (
                                  <button
                                    key={task.id}
                                    onClick={() => setSelectedTaskId(task.id)}
                                    className="w-full text-left px-4 py-3 hover:bg-red-50 transition flex items-start gap-3"
                                  >
                                    <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                                    <div className="flex-1 min-w-0">
                                      <p className="font-semibold text-gray-800">{task.title}</p>
                                      {task.description && (
                                        <p className="text-sm text-gray-600 mt-1 line-clamp-2">{task.description}</p>
                                      )}
                                      {task.due_at && (
                                        <p className="text-xs text-gray-500 mt-2">
                                          Due: {new Date(task.due_at).toLocaleDateString('en-US', {
                                            month: 'short',
                                            day: 'numeric',
                                            year: 'numeric',
                                          })}
                                          {isOverdue(task.due_at) && ' (Overdue)'}
                                        </p>
                                      )}
                                    </div>
                                  </button>
                                ))}
                              </div>
                            </div>
                          )}

                          {/* Completed Tasks */}
                          {selectedUserData.completedTasks.length > 0 && (
                            <div className="border border-green-200 rounded-lg overflow-hidden">
                              <div className="bg-green-50 px-4 py-3 flex items-center gap-2 border-b border-green-200">
                                <CheckCircle className="w-5 h-5 text-green-600" />
                                <h3 className="font-bold text-green-700">Completed Tasks ({selectedUserData.completedTasks.length})</h3>
                              </div>
                              <div className="divide-y">
                                {selectedUserData.completedTasks.map((task) => (
                                  <button
                                    key={task.id}
                                    onClick={() => setSelectedTaskId(task.id)}
                                    className="w-full text-left px-4 py-3 hover:bg-green-50 transition flex items-start gap-3 opacity-75"
                                  >
                                    <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
                                    <div className="flex-1 min-w-0">
                                      <p className="font-semibold text-gray-600 line-through">{task.title}</p>
                                      {task.description && (
                                        <p className="text-sm text-gray-500 mt-1 line-clamp-2 line-through">{task.description}</p>
                                      )}
                                    </div>
                                  </button>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })()
              ) : (
                <p className="text-gray-500">User data not found</p>
              )}
            </div>
          </div>
        )}
      </div>
      {selectedTaskId && (
        <TaskDetailModal taskId={selectedTaskId} onClose={() => setSelectedTaskId(null)} />
      )}
    </div>
  );
}
