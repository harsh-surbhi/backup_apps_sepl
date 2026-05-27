import { useState, useEffect, useMemo } from 'react';
import { ChevronLeft, ChevronRight, Calendar, X } from 'lucide-react';
import { adminApi } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import taskTrackerApi from '../../services/taskTrackerApi';
import { useSearchParams } from 'react-router-dom';

interface TaskTrackerAdminProps {
  addNotification?: (type: 'success' | 'error' | 'warning' | 'info', message: string) => void;
}

interface User {
  id: number | string;
  name: string;
  email: string;
  role: string;
  is_active?: boolean;
}

interface OrgNode {
  id: string;
  name: string;
  email?: string;
  role: string;
  children: OrgNode[];
}

interface Task {
  id: number;
  title: string;
  description?: string;
  status: string;
  priority: string;
  assigned_date?: string;
  due_date?: string;
  created_at?: string;
  updated_at?: string;
  duration?: string;
  clients?: string;
  remark_type?: string;
  follow_up_date?: string;
  follow_up_time?: string;
  remarks?: string;
}

interface Meeting {
  id: number;
  title?: string;
  description?: string;
  meeting_date?: string;
  status?: string;
  duration?: string;
  clients?: string | Array<{ name?: string; email?: string; contact?: string }>;
  client_name?: string;
  client_email?: string;
  client_phone?: string;
  created_at?: string;
  updated_at?: string;
}

export function TaskTrackerAdmin({ addNotification = () => {} }: TaskTrackerAdminProps) {
  const [searchParams, setSearchParams] = useSearchParams();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const { user } = useAuth();
  const isAdmin = user?.permissions?.is_admin || false;
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [userTasks, setUserTasks] = useState<Task[]>([]);
  const [userMeetings, setUserMeetings] = useState<Meeting[]>([]);
  const [loadingTasks, setLoadingTasks] = useState(false);
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [userLeaveDates, setUserLeaveDates] = useState<Set<string>>(new Set());
  const [dateRatings, setDateRatings] = useState<Map<string, number>>(new Map());
  const [showRatingInput, setShowRatingInput] = useState(false);
  const [savingRating, setSavingRating] = useState(false);

  // Restore state from URL params
  useEffect(() => {
    const userEmail = searchParams.get('user');
    const date = searchParams.get('date');
    
    if (userEmail && users.length > 0) {
      const user = users.find(u => u.email === userEmail);
      if (user && user !== selectedUser) {
        setSelectedUser(user);
        handleViewTasks(user);
      }
    }
    
    if (date) {
      // Parse date-only strings as local date to avoid timezone shifts
      const m = String(date).match(/^(\d{4})-(\d{2})-(\d{2})$/);
      if (m) {
        const y = parseInt(m[1], 10);
        const mo = parseInt(m[2], 10) - 1;
        const d = parseInt(m[3], 10);
        setSelectedDate(new Date(y, mo, d));
      } else {
        setSelectedDate(new Date(date));
      }
    }
  }, [searchParams, users]);

  // Load ratings when user is selected
  useEffect(() => {
    if (selectedUser) {
      loadUserRatings();
    }
  }, [selectedUser]);

  const loadUserRatings = async () => {
    if (!selectedUser) return;
    
    try {
      // Use email to fetch ratings (backend will convert to user_id)
      const ratings = await taskTrackerApi.getUserRatings(selectedUser.email);
      const ratingsMap = new Map<string, number>();
      ratings.forEach((r: any) => {
        ratingsMap.set(r.rating_date?.split('T')[0] || r.rating_date, r.rating);
      });
      setDateRatings(ratingsMap);
    } catch (err) {
      console.error('Failed to load ratings:', err);
    }
  };

  useEffect(() => {
    if (!user?.email) return;

    if (isAdmin) {
      fetchUsers();
    } else {
      fetchScopedUsers();
    }
  }, [isAdmin, user?.email]);

  const findNodeByEmail = (node: OrgNode, email: string): OrgNode | null => {
    const emailLower = email.toLowerCase();
    if (node.email && node.email.toLowerCase() === emailLower) return node;
    for (const child of node.children) {
      const found = findNodeByEmail(child, email);
      if (found) return found;
    }
    return null;
  };

  const collectEmails = (node: OrgNode, bucket: Set<string>): void => {
    if (node.email) bucket.add(node.email.toLowerCase());
    for (const child of node.children) {
      collectEmails(child, bucket);
    }
  };

  const collectChildrenEmails = (node: OrgNode, bucket: Set<string>): void => {
    for (const child of node.children) {
      collectEmails(child, bucket);
    }
  };

  const fetchUsers = async () => {
    try {
      const response = await adminApi.listUsers();
      let allUsers = response.data || [];

      // Apply organization hierarchy filtering
      if (user?.email) {
        try {
          const orgRes = await adminApi.getOrgStructure();
          const node = findNodeByEmail(orgRes.data, user.email);
          if (node) {
            const scopedEmails = new Set<string>();
            collectChildrenEmails(node, scopedEmails);
            allUsers = allUsers.filter((u: User) => scopedEmails.has(u.email.toLowerCase()));
          } else {
            // If org node not found, show no users
            allUsers = [];
          }
        } catch (orgErr) {
          console.error('Failed to fetch org structure:', orgErr);
          // If org structure fails, show no users
          allUsers = [];
        }
      }

      setUsers(allUsers);
    } catch (err) {
      setError('Failed to fetch users');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const collectUsersFromNode = (node: OrgNode, bucket: User[]): void => {
    if (node.email) {
      bucket.push({
        id: node.email,
        name: node.name,
        email: node.email,
        role: node.role,
      });
    }
    for (const child of node.children) {
      collectUsersFromNode(child, bucket);
    }
  };

  const fetchScopedUsers = async () => {
    try {
      const orgRes = await adminApi.getOrgStructure();
      const node = findNodeByEmail(orgRes.data, user!.email);
      if (node) {
        const bucket: User[] = [];
        for (const child of node.children) {
          collectUsersFromNode(child, bucket);
        }
        setUsers(bucket);
      } else {
        setUsers([]);
      }
      setError('');
    } catch (orgErr) {
      console.error('Failed to fetch org structure:', orgErr);
      setUsers([]);
      setError('Failed to fetch users');
    } finally {
      setLoading(false);
    }
  };

  const handleViewTasks = async (nextUser: User) => {
    setSelectedUser(nextUser);
    setLoadingTasks(true);
    try {
      const [data, meetings, leaves] = await Promise.all([
        taskTrackerApi.getAdminUserTasks(nextUser.id, {
          email: nextUser.email,
        }),
        taskTrackerApi.getAdminUserMeetings(nextUser.id, {
          email: nextUser.email,
        }),
        taskTrackerApi.getAdminUserLeaves(nextUser.id, {
          email: nextUser.email,
        }),
      ]);

      setUserTasks(data || []);
      setUserMeetings(meetings || []);
      const leaveSet = new Set<string>(
        (leaves || []).map((row: any) => String(row.leave_date?.split('T')[0] || row.leave_date))
      );
      setUserLeaveDates(leaveSet);
    } catch (err) {
      console.error('Failed to fetch user tasks:', err);
      setUserTasks([]);
      setUserMeetings([]);
      setUserLeaveDates(new Set());
    } finally {
      setLoadingTasks(false);
    }
  };

  const formatDateKey = (date: Date) => {
    // Use local date components so calendar selection maps to server YYYY-MM-DD keys
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const getTaskDateKey = (task: Task) => {
    const candidate = task.assigned_date || task.due_date || task.created_at;
    if (!candidate) return '';

    // If already a date-only string (YYYY-MM-DD), use it directly.
    if (/^\d{4}-\d{2}-\d{2}$/.test(candidate)) return candidate;

    // If string starts with YYYY-MM-DD, use that part directly to avoid timezone shifts.
    const explicitDate = String(candidate).match(/^(\d{4}-\d{2}-\d{2})/);
    if (explicitDate) return explicitDate[1];

    // Fallback: parse timestamp and return local date components.
    const d = new Date(candidate);
    if (Number.isNaN(d.getTime())) return '';
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  };

  const getMeetingDateKey = (meeting: Meeting) => {
    const candidate = meeting.meeting_date || meeting.created_at;
    if (!candidate) return '';

    if (/^\d{4}-\d{2}-\d{2}$/.test(candidate)) return candidate;
    const explicitDate = String(candidate).match(/^(\d{4}-\d{2}-\d{2})/);
    if (explicitDate) return explicitDate[1];

    const d = new Date(candidate);
    if (Number.isNaN(d.getTime())) return '';
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  };

  const parseClientList = (value: any) => {
    if (!value) return [] as Array<{ name?: string; email?: string; contact?: string }>;
    if (Array.isArray(value)) {
      return value.filter((c: any) => c && (c.name || c.email || c.contact));
    }
    if (typeof value === 'object') {
      return [value].filter((c: any) => c && (c.name || c.email || c.contact));
    }
    if (typeof value === 'string') {
      try {
        const parsed = JSON.parse(value);
        if (Array.isArray(parsed)) {
          return parsed.filter((c: any) => c && (c.name || c.email || c.contact));
        }
        if (parsed && typeof parsed === 'object') {
          return [parsed].filter((c: any) => c && (c.name || c.email || c.contact));
        }
      } catch {
        return [];
      }
    }
    return [];
  };

  const monthLabel = useMemo(() => {
    return currentMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  }, [currentMonth]);

  const calendarDays = useMemo(() => {
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();
    const firstDay = new Date(year, month, 1);
    const startDay = firstDay.getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const days: Array<{ date: Date; isCurrentMonth: boolean }> = [];

    for (let i = 0; i < startDay; i++) {
      const date = new Date(year, month, i - startDay + 1);
      days.push({ date, isCurrentMonth: false });
    }

    for (let day = 1; day <= daysInMonth; day++) {
      days.push({ date: new Date(year, month, day), isCurrentMonth: true });
    }

    const remaining = 42 - days.length;
    for (let i = 1; i <= remaining; i++) {
      days.push({ date: new Date(year, month + 1, i), isCurrentMonth: false });
    }

    return days;
  }, [currentMonth]);

  const tasksByDate = useMemo(() => {
    const map = new Map<string, Task[]>();
    userTasks.forEach((task) => {
      const key = getTaskDateKey(task);
      if (!key) return;
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(task);
    });
    // Log mapping for debugging: date keys and counts
    // eslint-disable-next-line no-console
    console.log('Admin: tasksByDate built', Array.from(map.entries()).map(([k,v])=>({date:k,count:v.length,ids:v.map(t=>t.id)})));
    return map;
  }, [userTasks]);

  const meetingsByDate = useMemo(() => {
    const map = new Map<string, Meeting[]>();
    userMeetings.forEach((meeting) => {
      const key = getMeetingDateKey(meeting);
      if (!key) return;
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(meeting);
    });
    return map;
  }, [userMeetings]);

  const selectedDateKey = selectedDate ? formatDateKey(selectedDate) : '';
  const selectedDateTasks = selectedDateKey ? tasksByDate.get(selectedDateKey) || [] : [];
  const selectedDateMeetings = selectedDateKey ? meetingsByDate.get(selectedDateKey) || [] : [];
  const isSelectedDateLeave = selectedDateKey ? userLeaveDates.has(selectedDateKey) : false;
  const todayKey = formatDateKey(new Date());
  const isSelectedDateAbsent = Boolean(selectedDateKey && selectedDateKey < todayKey && !isSelectedDateLeave && selectedDateTasks.length === 0 && selectedDateMeetings.length === 0);

  const handleTaskClick = (task: Task) => {
    setSelectedTask(task);
    setShowTaskModal(true);
  };

  const handleSaveRating = async (rating: number) => {
    if (!selectedDate || !selectedUser) {
      addNotification('error', 'Please select a user and date first');
      return;
    }
    
    setSavingRating(true);
    try {
      const dateKey = formatDateKey(selectedDate);
      
      console.log('Saving rating:', {
        user_id: selectedUser.id,
        user_id_type: typeof selectedUser.id,
        user_email: selectedUser.email,
        user_object: selectedUser,
        rating_date: dateKey,
        rating: rating,
      });
      
      await taskTrackerApi.saveRating({
        user_id: selectedUser.email, // Use email directly instead of ID
        rating_date: dateKey,
        rating: rating,
      });
      
      setDateRatings(new Map(dateRatings.set(dateKey, rating)));
      setShowRatingInput(false);
      addNotification('success', `Productivity rating ${rating}/10 saved successfully!`);
    } catch (err: any) {
      console.error('Failed to save rating:', err);
      const errorMessage = err.response?.data?.error || err.message || 'Failed to save rating. Please try again.';
      addNotification('error', errorMessage);
    } finally {
      setSavingRating(false);
    }
  };

  const handleUserSelect = (user: User) => {
    setSelectedUser(user);
    setSelectedDate(null);
    setUserTasks([]);
    
    // Update URL params
    const params = new URLSearchParams(searchParams);
    params.set('user', user.email);
    params.delete('date');
    setSearchParams(params);
    
    if (user) {
      handleViewTasks(user);
    }
  };

  const handleDateSelect = (date: Date) => {
    setSelectedDate(date);
    
    // Update URL params
    if (selectedUser) {
      const params = new URLSearchParams(searchParams);
      params.set('user', selectedUser.email);
      params.set('date', formatDateKey(date));
      setSearchParams(params);
      // eslint-disable-next-line no-console
      console.log('Admin: date selected', { user: selectedUser.email, date: formatDateKey(date) });
    }
  };

  const getCurrentRating = () => {
    if (!selectedDate) return 0;
    const dateKey = formatDateKey(selectedDate);
    return dateRatings.get(dateKey) || 0;
  };

  return (
    <div className="h-full bg-gradient-to-br from-gray-50 to-gray-100 p-8 overflow-auto">
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-800">Team Task</h1>
            <p className="text-gray-600">View tasks for your team members</p>
          </div>

          <div className="w-full md:w-80">
            <label className="block text-sm font-medium text-gray-700 mb-2">Select Team Member</label>
            <select
              value={selectedUser?.email || ''}
              onChange={(event) => {
                const nextEmail = event.target.value;
                const nextUser = users.find((u) => u.email === nextEmail) || null;
                if (nextUser) {
                  handleUserSelect(nextUser);
                }
              }}
              className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
            >
              <option value="">Select user</option>
              {users.map((userItem) => (
                <option key={userItem.email} value={userItem.email}>
                  {userItem.name} ({userItem.email})
                </option>
              ))}
            </select>
          </div>
        </div>

        {loading && (
          <div className="bg-white rounded-lg shadow p-6 text-center text-gray-500">Loading users...</div>
        )}
        {!loading && error && (
          <div className="bg-white rounded-lg shadow p-6 text-center text-red-500">{error}</div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-[2fr_1fr] gap-6">
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-xl font-semibold text-gray-800">{monthLabel}</h2>
                {selectedUser && (
                  <p className="text-sm text-gray-500">{selectedUser.name}</p>
                )}
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1))}
                  className="p-2 rounded-lg border border-gray-200 hover:bg-gray-50"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1))}
                  className="p-2 rounded-lg border border-gray-200 hover:bg-gray-50"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-7 gap-2 text-xs font-semibold text-gray-500 mb-3">
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
                <div key={day} className="text-center">
                  {day}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-2">
              {calendarDays.map(({ date, isCurrentMonth }) => {
                const dateKey = formatDateKey(date);
                const dayTasks = tasksByDate.get(dateKey) || [];
                const dayMeetings = meetingsByDate.get(dateKey) || [];
                const isSelected = selectedDateKey === dateKey;
                const isToday = formatDateKey(new Date()) === dateKey;
                const hasEntries = dayTasks.length > 0 || dayMeetings.length > 0;
                const isLeave = userLeaveDates.has(dateKey);
                const isAbsent = dateKey < todayKey && !isLeave && !hasEntries;

                return (
                  <button
                    key={date.toISOString()}
                    onClick={() => handleDateSelect(date)}
                    className={`flex flex-col items-center justify-center rounded-lg border text-sm h-20 transition ${
                      isSelected
                        ? 'border-blue-500 bg-blue-50 text-blue-700'
                        : isLeave
                        ? 'border-amber-300 bg-amber-50 text-amber-700'
                        : hasEntries
                        ? 'border-green-200 bg-green-50 text-green-700'
                        : isAbsent
                        ? 'border-red-200 bg-red-50 text-red-700'
                        : 'border-gray-200 bg-white text-gray-700'
                    } ${!isCurrentMonth ? 'opacity-50' : ''}`}
                  >
                    <span className={`text-sm font-semibold ${isToday ? 'text-blue-600' : ''}`}>
                      {date.getDate()}
                    </span>
                    <span className="text-[10px]">
                      {isLeave ? 'Leave' : hasEntries ? `${dayTasks.length} task${dayTasks.length !== 1 ? 's' : ''}${dayMeetings.length ? `, ${dayMeetings.length} meeting${dayMeetings.length !== 1 ? 's' : ''}` : ''}` : isAbsent ? 'Absent' : ''}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="mb-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-semibold text-gray-800">Task Details</h3>
                  {selectedDate && (
                    <p className="text-sm text-gray-500">{selectedDate.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}</p>
                  )}
                </div>
                {selectedDate && selectedUser && (
                  <div className="flex items-center gap-2">
                    <div className="text-right">
                      <p className="text-xs text-gray-500">Productivity</p>
                      {getCurrentRating() > 0 ? (
                        <div className="flex items-center gap-1">
                          <span className="text-lg font-bold text-blue-600">{getCurrentRating()}</span>
                          <span className="text-xs text-gray-500">/10</span>
                          <button
                            onClick={() => setShowRatingInput(true)}
                            className="ml-1 text-xs text-blue-600 hover:text-blue-700"
                          >
                            Edit
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => setShowRatingInput(true)}
                          className="text-sm text-blue-600 hover:text-blue-700"
                        >
                          Rate Day
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {showRatingInput && selectedDate && (
              <div className="mb-4 p-4 border border-blue-200 rounded-lg bg-blue-50">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-sm font-medium text-gray-700">Rate productivity (1-10)</p>
                  <button
                    onClick={() => setShowRatingInput(false)}
                    className="text-gray-400 hover:text-gray-600"
                    disabled={savingRating}
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                {savingRating ? (
                  <div className="text-center py-4 text-sm text-gray-600">Saving rating...</div>
                ) : (
                  <div className="flex gap-1">
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((rating) => (
                      <button
                        key={rating}
                        onClick={() => handleSaveRating(rating)}
                        className={`flex-1 py-2 rounded text-sm font-semibold transition ${
                          getCurrentRating() === rating
                            ? 'bg-blue-600 text-white'
                            : 'bg-white border border-gray-300 text-gray-700 hover:bg-gray-50'
                        }`}
                      >
                        {rating}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {!selectedUser && (
              <div className="text-sm text-gray-500">Select a team member to view tasks.</div>
            )}

            {selectedUser && loadingTasks && (
              <div className="text-sm text-gray-500">Loading tasks...</div>
            )}

            {selectedUser && !loadingTasks && !selectedDate && (
              <div className="text-sm text-gray-500">Select a date to see task details.</div>
            )}

            {selectedUser && selectedDate && !loadingTasks && selectedDateTasks.length === 0 && selectedDateMeetings.length === 0 && isSelectedDateLeave && (
              <div className="flex flex-col items-center justify-center text-amber-600 py-8">
                <Calendar className="w-10 h-10 mb-3" />
                <p className="text-sm font-semibold">User marked this day as Leave.</p>
              </div>
            )}

            {selectedUser && selectedDate && !loadingTasks && selectedDateTasks.length === 0 && selectedDateMeetings.length === 0 && !isSelectedDateLeave && (
              <div className="flex flex-col items-center justify-center text-gray-400 py-8">
                <Calendar className="w-10 h-10 mb-3" />
                <p className="text-sm">{isSelectedDateAbsent ? 'No data added by user (Absent).' : 'No tasks for this date.'}</p>
              </div>
            )}

            {selectedUser && selectedDate && selectedDateTasks.length > 0 && (
              <div className="space-y-4">
                {selectedDateTasks.map((task) => (
                  <button
                    key={task.id}
                    onClick={() => handleTaskClick(task)}
                    className="w-full border border-gray-200 rounded-lg p-4 hover:border-blue-300 hover:bg-blue-50 transition text-left"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <h4 className="font-semibold text-gray-900">{task.title}</h4>
                      <span className={`px-2 py-1 text-xs font-semibold rounded-full ${
                        task.status === 'completed'
                          ? 'bg-green-100 text-green-800'
                          : task.status === 'in-progress'
                          ? 'bg-blue-100 text-blue-800'
                          : 'bg-gray-100 text-gray-800'
                      }`}>
                        {task.status}
                      </span>
                    </div>
                    {task.description && (
                      <p className="text-sm text-gray-600 mb-2 line-clamp-2">{task.description}</p>
                    )}
                    <div className="flex flex-wrap gap-2 text-xs text-gray-500">
                      <span className="px-2 py-1 bg-gray-50 rounded">Priority: {task.priority}</span>
                      {task.duration && (
                        <span className="px-2 py-1 bg-gray-50 rounded">Duration: {task.duration}h</span>
                      )}
                    </div>
                  </button>
                ))}
              </div>
            )}

            {selectedUser && selectedDate && selectedDateMeetings.length > 0 && (
              <div className="space-y-3 mt-4">
                <p className="text-sm font-semibold text-gray-700">Meetings</p>
                {selectedDateMeetings.map((meeting) => {
                  const parsedClients = parseClientList(meeting.clients);
                  const fallbackClient = meeting.client_name || meeting.client_email || meeting.client_phone
                    ? [{ name: meeting.client_name, email: meeting.client_email, contact: meeting.client_phone }]
                    : [];
                  const finalClients = parsedClients.length > 0 ? parsedClients : fallbackClient;

                  return (
                    <div
                      key={`meeting-${meeting.id}`}
                      className="w-full border border-gray-200 rounded-lg p-4 bg-white"
                    >
                      <div className="flex items-center justify-between mb-2">
                        <h4 className="font-semibold text-gray-900">{meeting.title || 'Meeting'}</h4>
                        {meeting.status && (
                          <span className="px-2 py-1 text-xs font-semibold rounded-full bg-blue-50 text-blue-700">
                            {meeting.status}
                          </span>
                        )}
                      </div>

                      {meeting.description && (
                        <p className="text-sm text-gray-600 mb-2">{meeting.description}</p>
                      )}

                      {meeting.meeting_date && (
                        <p className="text-xs text-gray-500 mb-2">Meeting Date: {String(meeting.meeting_date).slice(0, 16).replace('T', ' ')}</p>
                      )}

                      {finalClients.length > 0 && (
                        <div className="mt-2">
                          <p className="text-xs font-medium text-gray-700 mb-1">Client Details</p>
                          <div className="space-y-2">
                            {finalClients.map((client: any, idx: number) => (
                              <div key={idx} className="p-2 bg-gray-50 rounded border border-gray-100">
                                {client.name && <p className="text-sm font-medium text-gray-900">{client.name}</p>}
                                {client.email && <p className="text-xs text-gray-600">{client.email}</p>}
                                {client.contact && <p className="text-xs text-gray-600">{client.contact}</p>}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Task Details Modal */}
      {showTaskModal && selectedTask && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
              <h2 className="text-xl font-semibold text-gray-800">Task Details</h2>
              <button
                onClick={() => setShowTaskModal(false)}
                className="p-1 rounded-lg hover:bg-gray-100 transition"
              >
                <X className="w-5 h-5 text-gray-500" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              {/* Title and Status */}
              <div>
                <div className="flex items-start justify-between gap-4 mb-2">
                  <h3 className="text-lg font-semibold text-gray-900">{selectedTask.title}</h3>
                  <span className={`px-3 py-1 text-sm font-semibold rounded-full whitespace-nowrap ${
                    selectedTask.status === 'completed'
                      ? 'bg-green-100 text-green-800'
                      : selectedTask.status === 'in-progress'
                      ? 'bg-blue-100 text-blue-800'
                      : 'bg-gray-100 text-gray-800'
                  }`}>
                    {selectedTask.status}
                  </span>
                </div>
                {selectedTask.description && (
                  <p className="text-gray-600">{selectedTask.description}</p>
                )}
              </div>

              {/* Basic Info */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm font-medium text-gray-700">Priority</p>
                  <p className="text-gray-900 capitalize">{selectedTask.priority}</p>
                </div>
                {selectedTask.duration && (
                  <div>
                    <p className="text-sm font-medium text-gray-700">Duration</p>
                    <p className="text-gray-900">{selectedTask.duration} hours</p>
                  </div>
                )}
                {selectedTask.assigned_date && (
                  <div>
                    <p className="text-sm font-medium text-gray-700">Assigned Date</p>
                    <p className="text-gray-900">{selectedTask.assigned_date.slice(0,10)}</p>
                  </div>
                )}
                {selectedTask.due_date && (
                  <div>
                    <p className="text-sm font-medium text-gray-700">Due Date</p>
                    <p className="text-gray-900">{selectedTask.due_date.slice(0,10)}</p>
                  </div>
                )}
              </div>

              {/* Client Details */}
              {selectedTask.clients && (() => {
                const validClients = parseClientList(selectedTask.clients);
                if (validClients.length === 0) return null;
                return (
                  <div>
                    <p className="text-sm font-medium text-gray-700 mb-2">Client Details</p>
                    <div className="space-y-2">
                      {validClients.map((client: any, idx: number) => (
                        <div key={idx} className="p-3 bg-gray-50 rounded-lg border border-gray-200">
                          {client.name && <p className="font-medium text-gray-900">{client.name}</p>}
                          {client.email && <p className="text-sm text-gray-600">{client.email}</p>}
                          {client.contact && <p className="text-sm text-gray-600">{client.contact}</p>}
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })()}

              {/* Remarks */}
              {selectedTask.remark_type && (
                <div>
                  <p className="text-sm font-medium text-gray-700 mb-2">Remark Type</p>
                  <span className={`inline-block px-3 py-1 text-sm font-semibold rounded-full ${
                    selectedTask.remark_type === 'follow-up' ? 'bg-green-100 text-green-800' :
                    selectedTask.remark_type === 'conclude' ? 'bg-blue-100 text-blue-800' :
                    'bg-red-100 text-red-800'
                  }`}>
                    {selectedTask.remark_type}
                  </span>
                </div>
              )}

              {selectedTask.remark_type === 'follow-up' && (selectedTask.follow_up_date || selectedTask.follow_up_time) && (
                <div>
                  <p className="text-sm font-medium text-gray-700 mb-1">Follow-up</p>
                  <p className="text-gray-900">
                    {selectedTask.follow_up_date && new Date(selectedTask.follow_up_date).toLocaleDateString()}
                    {selectedTask.follow_up_time && ` at ${selectedTask.follow_up_time}`}
                  </p>
                </div>
              )}

              {(selectedTask.remark_type === 'conclude' || selectedTask.remark_type === 'cancel') && selectedTask.remarks && (
                <div>
                  <p className="text-sm font-medium text-gray-700 mb-1">Remarks</p>
                  <p className="text-gray-900 whitespace-pre-wrap">{selectedTask.remarks}</p>
                </div>
              )}

              {/* Timestamps */}
              <div className="pt-4 border-t border-gray-200">
                <div className="grid grid-cols-2 gap-4 text-sm">
                  {selectedTask.created_at && (
                    <div>
                      <p className="font-medium text-gray-700">Created</p>
                      <p className="text-gray-600">{new Date(selectedTask.created_at).toLocaleString()}</p>
                    </div>
                  )}
                  {selectedTask.updated_at && (
                    <div>
                      <p className="font-medium text-gray-700">Last Updated</p>
                      <p className="text-gray-600">{new Date(selectedTask.updated_at).toLocaleString()}</p>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="sticky bottom-0 bg-gray-50 border-t border-gray-200 px-6 py-4">
              <button
                onClick={() => setShowTaskModal(false)}
                className="w-full px-4 py-2 bg-gray-900 text-white rounded-lg hover:bg-gray-800 transition font-medium"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
