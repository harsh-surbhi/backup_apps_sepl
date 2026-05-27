import React, { useEffect, useMemo, useState } from 'react';
import taskTrackerApi from '../../services/taskTrackerApi';
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon, ChevronDown, ChevronUp, Bell } from 'lucide-react';
import { AdminOrganization } from '../admin/AdminOrganization';
import { TaskTrackerAdmin } from './TaskTrackerAdmin';
import { NotificationContainer } from '../Notification';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { adminApi } from '../../services/api';

interface Task {
  id: number;
  title: string;
  description?: string;
  assigned_date?: string;
  due_date?: string;
  priority?: 'low' | 'medium' | 'high';
  status?: 'pending' | 'in-progress' | 'completed' | 'planned';
  duration?: string;
  clients?: string;
  remark_type?: string;
  follow_up_date?: string;
  follow_up_time?: string;
  remarks?: string;
  created_at?: string;
}

interface Meeting {
  id: number;
  meeting_date: string;
  title?: string;
  description?: string;
  duration?: string;
  clients?: string;
  remark_type?: string;
  follow_up_date?: string;
  follow_up_time?: string;
  remarks?: string;
  created_at?: string;
}

interface CalendarDay {
  date: Date;
  isCurrentMonth: boolean;
  isToday: boolean;
  isPast: boolean;
  tasks: Task[];
  meetings: Meeting[];
}

interface TaskTrackerDashboardProps {
  page?: string;
}

interface TeamUser {
  id: number | string;
  name: string;
  email: string;
  role?: string;
  is_active?: boolean;
}

interface OrgNode {
  id: string;
  name: string;
  email?: string;
  role: string;
  children: OrgNode[];
}

interface PendingRatingUserRow {
  userId: number | string;
  userName: string;
  userEmail: string;
  pendingCount: number;
  nextPendingDate: string;
}

interface HierarchyActivityRow {
  userId: number | string;
  userName: string;
  userEmail: string;
  taskCount: number;
  meetingCount: number;
  totalEntries: number;
  lastActivityDate: string;
  sessionCount: number;
  bulkEntryPenalty: number;
  distributedEntryBonus: number;
  timeGapBonus: number;
  revisitBoost: number;
  finalUserScore: number;
}

type UsageRangeOption = '2d' | '7d' | '30d' | 'custom';

export const TaskTrackerDashboard: React.FC<TaskTrackerDashboardProps> = ({ page = 'dashboard' }) => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const formatLocalDateKey = (date: Date) => {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  };

  const normalizeDateKey = (v: any): string => {
    if (!v) return '';
    const s = String(v).trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
    const explicit = s.match(/^(\d{4}-\d{2}-\d{2})/);
    if (explicit) return explicit[1];
    const d = new Date(s);
    if (!Number.isNaN(d.getTime())) return formatLocalDateKey(d);
    const withYear = new Date(`${s} ${new Date().getFullYear()}`);
    if (!Number.isNaN(withYear.getTime())) return formatLocalDateKey(withYear);
    return '';
  };

  const toEntryTimestamp = (value: any): number | null => {
    if (!value) return null;
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return null;
    return d.getTime();
  };

  const calculateBehaviorScore = (entryTimestamps: number[], totalEntries: number) => {
    if (!totalEntries || entryTimestamps.length === 0) {
      return {
        sessionCount: 0,
        bulkEntryPenalty: 0,
        distributedEntryBonus: 0,
        timeGapBonus: 0,
        revisitBoost: 1,
        finalUserScore: 0,
      };
    }

    const sorted = [...entryTimestamps].sort((a, b) => a - b);

    // Session split: new session if gap > 30 min
    const SESSION_GAP_MS = 30 * 60 * 1000;
    let sessionCount = 1;
    const gapsMinutes: number[] = [];
    for (let i = 1; i < sorted.length; i++) {
      const gapMs = sorted[i] - sorted[i - 1];
      gapsMinutes.push(gapMs / (60 * 1000));
      if (gapMs > SESSION_GAP_MS) sessionCount += 1;
    }

    // Bulk entry detection: many consecutive entries within 15 minutes
    const shortGapCount = gapsMinutes.filter((g) => g <= 15).length;
    const comparableGapCount = Math.max(1, gapsMinutes.length);
    const bulkRatio = shortGapCount / comparableGapCount;
    const bulkEntryPenalty = Number(Math.min(0.35, bulkRatio * 0.35).toFixed(3));

    // Distribution bonus: spread by hour buckets
    const uniqueHourBuckets = new Set(sorted.map((ts) => {
      const d = new Date(ts);
      return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}-${d.getHours()}`;
    })).size;
    const distributedEntryBonus = Number(Math.min(0.35, uniqueHourBuckets * 0.05).toFixed(3));

    // Time gap bonus: encourage larger natural spacing
    const avgGapMinutes = gapsMinutes.length
      ? gapsMinutes.reduce((sum, g) => sum + g, 0) / gapsMinutes.length
      : 0;
    const timeGapBonus = Number(
      (avgGapMinutes > 60 ? 0.2 : avgGapMinutes > 30 ? 0.1 : avgGapMinutes > 15 ? 0.05 : 0).toFixed(3)
    );

    // Session/revisit multipliers
    const baseWeight = 1;
    const sessionWeight = 1 + Math.min(sessionCount, 10) * 0.08;
    const revisitBoost = Number((1 + Math.max(0, sessionCount - 1) * 0.07).toFixed(3));

    const finalUserScoreRaw =
      (totalEntries * baseWeight) *
      sessionWeight *
      (1 + distributedEntryBonus + timeGapBonus) *
      revisitBoost *
      (1 - bulkEntryPenalty);

    const finalUserScore = Number(Math.max(0, finalUserScoreRaw).toFixed(3));

    return {
      sessionCount,
      bulkEntryPenalty,
      distributedEntryBonus,
      timeGapBonus,
      revisitBoost,
      finalUserScore,
    };
  };

  const [currentDate, setCurrentDate] = useState(new Date());
  const [calendarDays, setCalendarDays] = useState<CalendarDay[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [leaveDates, setLeaveDates] = useState<Set<string>>(new Set());
  const [halfDayLeaveDates, setHalfDayLeaveDates] = useState<Set<string>>(new Set());
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [taskTitle, setTaskTitle] = useState('');
  const [taskDescription, setTaskDescription] = useState('');
  const [isLeave, setIsLeave] = useState(false);
  const [saving, setSaving] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [pendingLeaveChange, setPendingLeaveChange] = useState<boolean | null>(null);
  const [leaveType, setLeaveType] = useState<'full_day' | 'half_day' | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [formType, setFormType] = useState<'task' | 'meeting' | null>(null);
  const [clients, setClients] = useState<Array<{ name: string; email: string; contact: string }>>([{ name: '', email: '', contact: '' }]);
  const [remarkType, setRemarkType] = useState<'follow-up' | 'conclude' | 'cancel' | null>(null);
  const [followUpDate, setFollowUpDate] = useState('');
  const [followUpTime, setFollowUpTime] = useState('');
  const [remarks, setRemarks] = useState('');
  const [duration, setDuration] = useState('');
  const [expandedTaskId, setExpandedTaskId] = useState<number | null>(null);
  const [expandedMeetingId, setExpandedMeetingId] = useState<number | null>(null);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [editingMeeting, setEditingMeeting] = useState<Meeting | null>(null);
  const [notifications, setNotifications] = useState<Array<{ id: string; type: 'success' | 'error' | 'warning' | 'info'; message: string }>>([]);
  const [showNotificationsPanel, setShowNotificationsPanel] = useState(false);
  const [pendingRatingRows, setPendingRatingRows] = useState<PendingRatingUserRow[]>([]);
  const [hierarchyActivityRows, setHierarchyActivityRows] = useState<HierarchyActivityRow[]>([]);
  const [loadingPendingRatings, setLoadingPendingRatings] = useState(false);
  const [usageRange, setUsageRange] = useState<UsageRangeOption>('7d');
  const [customStartDate, setCustomStartDate] = useState('');
  const [customEndDate, setCustomEndDate] = useState('');

  const dateRangeFilter = useMemo(() => {
    const today = new Date();
    const endDate = formatLocalDateKey(today);

    const startFromDaysBack = (daysBack: number) => {
      const d = new Date(today);
      d.setDate(d.getDate() - (daysBack - 1));
      return formatLocalDateKey(d);
    };

    if (usageRange === '2d') {
      return { start_date: startFromDaysBack(2), end_date: endDate };
    }
    if (usageRange === '7d') {
      return { start_date: startFromDaysBack(7), end_date: endDate };
    }
    if (usageRange === '30d') {
      return { start_date: startFromDaysBack(30), end_date: endDate };
    }
    if (usageRange === 'custom') {
      if (!customStartDate || !customEndDate) return null;
      return { start_date: customStartDate, end_date: customEndDate };
    }

    return { start_date: startFromDaysBack(7), end_date: endDate };
  }, [usageRange, customStartDate, customEndDate]);

  const findNodeByEmail = (node: OrgNode, email: string): OrgNode | null => {
    const emailLower = email.toLowerCase();
    if (node.email && node.email.toLowerCase() === emailLower) return node;
    for (const child of node.children || []) {
      const found = findNodeByEmail(child, email);
      if (found) return found;
    }
    return null;
  };

  const findNodeByName = (node: OrgNode, name: string): OrgNode | null => {
    const target = name.trim().toLowerCase();
    if (node.name && node.name.trim().toLowerCase() === target) return node;
    for (const child of node.children || []) {
      const found = findNodeByName(child, name);
      if (found) return found;
    }
    return null;
  };

  const collectEmails = (node: OrgNode, bucket: Set<string>): void => {
    if (node.email) bucket.add(node.email.toLowerCase());
    for (const child of node.children || []) {
      collectEmails(child, bucket);
    }
  };

  const collectChildrenEmails = (node: OrgNode, bucket: Set<string>): void => {
    for (const child of node.children || []) {
      collectEmails(child, bucket);
    }
  };

  const getScopedTeamUsers = async (allUsersInput?: TeamUser[]): Promise<TeamUser[]> => {
    let allUsers: TeamUser[] = allUsersInput || [];
    if (!allUsers.length) {
      const allUsersResp = await adminApi.listUsers();
      allUsers = (allUsersResp.data || []) as TeamUser[];
    }

    // Always limit to subtree children from org structure to match hierarchy expectations.
    if (user?.email || user?.name) {
      const orgRes = await adminApi.getOrgStructure();
      const rootNode = orgRes.data as OrgNode;
      const selfNode = (user?.email ? findNodeByEmail(rootNode, user.email) : null)
        || (user?.name ? findNodeByName(rootNode, user.name) : null);
      if (!selfNode) return [];

      const scopedEmails = new Set<string>();
      collectChildrenEmails(selfNode, scopedEmails);
      allUsers = allUsers.filter((u: TeamUser) => {
        const email = String(u?.email || '').toLowerCase();
        return email && scopedEmails.has(email);
      });
    }

    const selfEmail = String(user?.email || '').toLowerCase();
    return allUsers.filter((u: TeamUser) => {
      const email = String(u?.email || '').toLowerCase();
      if (!email) return false;
      if (u?.is_active === false) return false;
      if (selfEmail && email === selfEmail) return false;
      return true;
    });
  };

  const fetchPendingRatingsSummary = async () => {
    if ((page !== 'stats' && page !== 'review-emp') || !user?.email) return;
    if (!dateRangeFilter) return;

    setLoadingPendingRatings(true);
    try {
      const currentTTUser = await taskTrackerApi.getCurrentUser();
      const currentTTUserId = Number(currentTTUser?.id);
      const currentTTUserEmail = String(currentTTUser?.email || user?.email || '').toLowerCase();

      const allUsersResp = await adminApi.listUsers();
      const allUsers: TeamUser[] = (allUsersResp.data || []) as TeamUser[];
      const teamUsers = await getScopedTeamUsers(allUsers);
      const todayKey = formatDateKey(new Date());

      const perUser = await Promise.all(
        teamUsers.map(async (u) => {
          try {
            const [userTasks, userMeetings, userRatings] = await Promise.all([
              taskTrackerApi.getAdminUserTasks(u.id, { email: u.email, ...dateRangeFilter }),
              taskTrackerApi.getAdminUserMeetings(u.id, { email: u.email, ...dateRangeFilter }),
              taskTrackerApi.getUserRatings(u.email, dateRangeFilter),
            ]);

            const taskCount = Array.isArray(userTasks) ? userTasks.length : 0;
            const meetingCount = Array.isArray(userMeetings) ? userMeetings.length : 0;
            const totalEntries = taskCount + meetingCount;

            const taskEntryTimestamps = Array.isArray(userTasks)
              ? userTasks
                  .map((t: any) => toEntryTimestamp(t.created_at || t.updated_at || t.assigned_date || t.due_date))
                  .filter((v: number | null): v is number => v !== null)
              : [];

            const meetingEntryTimestamps = Array.isArray(userMeetings)
              ? userMeetings
                  .map((m: any) => toEntryTimestamp(m.created_at || m.updated_at || m.meeting_date))
                  .filter((v: number | null): v is number => v !== null)
              : [];

            const behavior = calculateBehaviorScore([...taskEntryTimestamps, ...meetingEntryTimestamps], totalEntries);

            const allTaskDates = Array.isArray(userTasks)
              ? userTasks
                  .map((t: any) => normalizeDateKey(t.assigned_date || t.due_date))
                  .filter(Boolean)
              : [];

            const allMeetingDates = Array.isArray(userMeetings)
              ? userMeetings
                  .map((m: any) => normalizeDateKey(m.meeting_date))
                  .filter(Boolean)
              : [];

            const allDates = Array.from(new Set([...allTaskDates, ...allMeetingDates])).sort((a, b) => b.localeCompare(a));

            const taskDates = Array.isArray(userTasks)
              ? userTasks
                  .map((t: any) => normalizeDateKey(t.assigned_date || t.due_date))
                  .filter((d: string) => d && d <= todayKey)
              : [];

            const meetingDates = Array.isArray(userMeetings)
              ? userMeetings
                  .map((m: any) => normalizeDateKey(m.meeting_date))
                  .filter((d: string) => d && d <= todayKey)
              : [];

            const candidateDates = Array.from(new Set([...taskDates, ...meetingDates])).sort((a, b) => b.localeCompare(a));

            const ratedDates = new Set(
              (Array.isArray(userRatings) ? userRatings : [])
                .filter((r: any) => {
                  const ratedBy = Number(r?.rated_by_id);
                  const ratedByEmail = String(r?.rated_by_email || '').toLowerCase();
                  if (currentTTUserEmail && ratedByEmail && ratedByEmail === currentTTUserEmail) return true;
                  if (Number.isFinite(currentTTUserId) && Number.isFinite(ratedBy) && ratedBy === currentTTUserId) return true;
                  return false;
                })
                .map((r: any) => normalizeDateKey(r.rating_date))
                .filter(Boolean)
            );

            const pendingDates = candidateDates.filter((d: string) => !ratedDates.has(d));

            const pendingRow = pendingDates.length > 0
              ? {
                  userId: u.id,
                  userName: u.name || u.email,
                  userEmail: u.email,
                  pendingCount: pendingDates.length,
                  nextPendingDate: pendingDates[0],
                }
              : null;

            const activityRow: HierarchyActivityRow = {
              userId: u.id,
              userName: u.name || u.email,
              userEmail: u.email,
              taskCount,
              meetingCount,
              totalEntries,
              lastActivityDate: allDates[0] || '-',
              sessionCount: behavior.sessionCount,
              bulkEntryPenalty: behavior.bulkEntryPenalty,
              distributedEntryBonus: behavior.distributedEntryBonus,
              timeGapBonus: behavior.timeGapBonus,
              revisitBoost: behavior.revisitBoost,
              finalUserScore: behavior.finalUserScore,
            };

            return { pendingRow, activityRow };
          } catch {
            return {
              pendingRow: null,
              activityRow: {
                userId: u.id,
                userName: u.name || u.email,
                userEmail: u.email,
                taskCount: 0,
                meetingCount: 0,
                totalEntries: 0,
                lastActivityDate: '-',
                sessionCount: 0,
                bulkEntryPenalty: 0,
                distributedEntryBonus: 0,
                timeGapBonus: 0,
                revisitBoost: 1,
                finalUserScore: 0,
              } as HierarchyActivityRow,
            };
          }
        })
      );

      const rows = perUser
        .map((r: any) => r?.pendingRow)
        .filter(Boolean)
        .sort((a: PendingRatingUserRow, b: PendingRatingUserRow) => b.pendingCount - a.pendingCount);
      setPendingRatingRows(rows);

      const activityRows = perUser
        .map((r: any) => r?.activityRow)
        .filter(Boolean)
        .sort((a: HierarchyActivityRow, b: HierarchyActivityRow) => {
          if (b.finalUserScore !== a.finalUserScore) return b.finalUserScore - a.finalUserScore;
          if (b.totalEntries !== a.totalEntries) return b.totalEntries - a.totalEntries;
          return a.userName.localeCompare(b.userName);
        });
      setHierarchyActivityRows(activityRows);
    } catch (err) {
      console.error('Failed to load pending ratings summary:', err);
      setPendingRatingRows([]);
      setHierarchyActivityRows([]);
    } finally {
      setLoadingPendingRatings(false);
    }
  };

  const addNotification = (type: 'success' | 'error' | 'warning' | 'info', message: string) => {
    const id = Date.now().toString();
    setNotifications(prev => [...prev, { id, type, message }]);
    setTimeout(() => {
      setNotifications(prev => prev.filter(n => n.id !== id));
    }, 4000);
  };

  const removeNotification = (id: string) => {
    setNotifications(prev => prev.filter(n => n.id !== id));
  };

  const monthNames = ['January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'];
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  useEffect(() => {
    fetchTasksAndMeetings();
  }, []);

  useEffect(() => {
    if (tasks.length >= 0 || meetings.length >= 0 || leaveDates.size >= 0) {
      generateCalendar();
    }
  }, [currentDate, tasks, meetings, leaveDates]);

  useEffect(() => {
    if (page === 'stats' || page === 'review-emp') {
      fetchPendingRatingsSummary();
    }
  }, [page, user?.email, dateRangeFilter?.start_date, dateRangeFilter?.end_date]);

  const formatDateKey = (date: Date) => formatLocalDateKey(date);

  const fetchTasksAndMeetings = async () => {
    try {
      const user = await taskTrackerApi.getCurrentUser();
      if (!user?.id) return;

      const [tasksData, meetingsData, leavesData] = await Promise.all([
        taskTrackerApi.getUserTasks(user.id),
        taskTrackerApi.getUserMeetings(user.id),
        taskTrackerApi.getUserLeaves(user.id),
      ]);

      if (Array.isArray(tasksData)) {
        const normalized = (tasksData as any[]).map(t => ({
          ...t,
          assigned_date: normalizeDateKey(t.assigned_date),
          due_date: normalizeDateKey(t.due_date),
        }));
        setTasks(normalized || []);
      } else {
        setTasks(tasksData || []);
      }

      setMeetings(meetingsData || []);
      const leaveSet = new Set((leavesData || []).map((row: any) => row.leave_date?.split('T')[0] || row.leave_date));
      const halfDaySet = new Set((leavesData || []).filter((row: any) => row.leave_type === 'half_day').map((row: any) => row.leave_date?.split('T')[0] || row.leave_date));
      setLeaveDates(leaveSet);
      setHalfDayLeaveDates(halfDaySet);
    } catch (err) {
      console.error('Failed to fetch data:', err);
    }
  };

  const generateCalendar = () => {
    console.log('Generating calendar with leave dates:', Array.from(leaveDates));
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const firstDay = new Date(year, month, 1);
    const startDate = new Date(firstDay);
    startDate.setDate(startDate.getDate() - startDate.getDay());

    const days: CalendarDay[] = [];
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    for (let i = 0; i < 42; i++) {
      const date = new Date(startDate);
      date.setDate(startDate.getDate() + i);
      const dateStr = formatDateKey(date);
      const dayTasks = tasks.filter(task => {
        const taskDate = normalizeDateKey(task.assigned_date || task.due_date);
        return taskDate === dateStr;
      });
      const dayMeetings = meetings.filter(meeting => meeting.meeting_date?.startsWith(dateStr));

      days.push({
        date,
        isCurrentMonth: date.getMonth() === month,
        isToday: date.toDateString() === today.toDateString(),
        isPast: date < today,
        tasks: dayTasks,
        meetings: dayMeetings,
      });
    }

    setCalendarDays(days);
  };

  const handleDateClick = (day: CalendarDay) => {
    setSelectedDate(day.date);
    const dateKey = formatDateKey(day.date);
    setIsLeave(leaveDates.has(dateKey));
    setPendingLeaveChange(null); // Clear any pending changes
    setTaskTitle('');
    setTaskDescription('');
    setFormType(null);
    setClients([{ name: '', email: '', contact: '' }]);
    setRemarkType(null);
    setFollowUpDate('');
    setFollowUpTime('');
    setRemarks('');
    setDuration('');
  };

  const isDateEditable = (date: Date) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    const selectedDay = new Date(date);
    selectedDay.setHours(0, 0, 0, 0);
    
    // Allow editing for yesterday, today, and future dates
    return selectedDay >= yesterday;
  };

  const parseClients = (value: any): Array<{ name: string; email: string; contact: string }> => {
    if (!value) return [{ name: '', email: '', contact: '' }];

    const normalize = (arr: any[]) => {
      const mapped = arr
        .map((c: any) => ({
          name: String(c?.name || ''),
          email: String(c?.email || ''),
          contact: String(c?.contact || c?.phone || ''),
        }))
        .filter((c: any) => c.name || c.email || c.contact);
      return mapped.length > 0 ? mapped : [{ name: '', email: '', contact: '' }];
    };

    if (Array.isArray(value)) return normalize(value);
    if (typeof value === 'object') return normalize([value]);

    if (typeof value === 'string') {
      try {
        const parsed = JSON.parse(value);
        if (Array.isArray(parsed)) return normalize(parsed);
        if (parsed && typeof parsed === 'object') return normalize([parsed]);
      } catch {
        return [{ name: '', email: '', contact: '' }];
      }
    }

    return [{ name: '', email: '', contact: '' }];
  };

  const normalizeDateInput = (value?: string) => {
    if (!value) return '';
    const explicit = String(value).match(/^(\d{4}-\d{2}-\d{2})/);
    if (explicit) return explicit[1];
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return '';
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  };

  const normalizeTimeInput = (value?: string) => {
    if (!value) return '';
    const explicit = String(value).match(/^(\d{2}:\d{2})/);
    if (explicit) return explicit[1];
    return '';
  };

  const getDeleteAvailability = (createdAt?: string) => {
    if (!createdAt) {
      return { allowed: true, message: '' };
    }

    const createdMs = new Date(createdAt).getTime();
    if (Number.isNaN(createdMs)) {
      return { allowed: true, message: '' };
    }

    const diffMs = Date.now() - createdMs;
    const windowMs = 24 * 60 * 60 * 1000;
    if (diffMs <= windowMs) {
      return { allowed: true, message: '' };
    }

    return {
      allowed: false,
      message: 'Delete allowed only within 24 hours of creation',
    };
  };

  const handleDeleteTask = async (task: Task) => {
    const availability = getDeleteAvailability(task.created_at);
    if (!availability.allowed) {
      addNotification('warning', availability.message);
      return;
    }

    if (!window.confirm('Are you sure you want to delete this task?')) return;

    try {
      await taskTrackerApi.deleteTask(task.id);
      if (editingTask?.id === task.id) handleCloseEditModal();
      setExpandedTaskId(null);
      await fetchTasksAndMeetings();
      addNotification('success', 'Task deleted successfully.');
    } catch (err: any) {
      const apiMessage = err?.response?.data?.error;
      addNotification('error', apiMessage || 'Failed to delete task.');
    }
  };

  const handleDeleteMeeting = async (meeting: Meeting) => {
    const availability = getDeleteAvailability(meeting.created_at);
    if (!availability.allowed) {
      addNotification('warning', availability.message);
      return;
    }

    if (!window.confirm('Are you sure you want to delete this meeting?')) return;

    try {
      await taskTrackerApi.deleteMeeting(meeting.id);
      if (editingMeeting?.id === meeting.id) handleCloseEditModal();
      setExpandedMeetingId(null);
      await fetchTasksAndMeetings();
      addNotification('success', 'Meeting deleted successfully.');
    } catch (err: any) {
      const apiMessage = err?.response?.data?.error;
      addNotification('error', apiMessage || 'Failed to delete meeting.');
    }
  };

  const handleEditTask = (task: Task) => {
    setEditingTask(task);
    setEditingMeeting(null);
    setFormType('task');
    setTaskTitle(task.title || '');
    setTaskDescription(task.description || '');
    setDuration(task.duration || '');
    
    setClients(parseClients(task.clients));
    
    // Set remark type and related fields
    setRemarkType(task.remark_type as any || null);
    setFollowUpDate(normalizeDateInput(task.follow_up_date));
    setFollowUpTime(normalizeTimeInput(task.follow_up_time));
    setRemarks(task.remarks || '');
    
    // Collapse the expanded task
    setExpandedTaskId(null);
  };

  const handleEditMeeting = (meeting: Meeting) => {
    setEditingMeeting(meeting);
    setEditingTask(null);
    setFormType('meeting');
    setTaskTitle(meeting.title || '');
    setTaskDescription(meeting.description || '');
    setDuration(meeting.duration || '');
    
    setClients(parseClients(meeting.clients));
    
    // Set remark type and related fields
    setRemarkType(meeting.remark_type as any || null);
    setFollowUpDate(normalizeDateInput(meeting.follow_up_date));
    setFollowUpTime(normalizeTimeInput(meeting.follow_up_time));
    setRemarks(meeting.remarks || '');
    
    // Collapse the expanded meeting
    setExpandedMeetingId(null);
  };

  const handleCloseEditModal = () => {
    setEditingTask(null);
    setEditingMeeting(null);
    setFormType(null);
    setTaskTitle('');
    setTaskDescription('');
    setDuration('');
    setClients([{ name: '', email: '', contact: '' }]);
    setRemarkType(null);
    setFollowUpDate('');
    setFollowUpTime('');
    setRemarks('');
  };

  const addClient = () => {
    setClients([...clients, { name: '', email: '', contact: '' }]);
  };

  const removeClient = (index: number) => {
    setClients(clients.filter((_, i) => i !== index));
  };

  const updateClient = (index: number, field: 'name' | 'email' | 'contact', value: string) => {
    const updated = [...clients];
    updated[index][field] = value;
    setClients(updated);
  };

  const handleLeaveToggle = (checked: boolean) => {
    setPendingLeaveChange(checked);
    setLeaveType(null);
    setShowConfirm(true);
  };

  const handleCancelConfirm = () => {
    // Clear pending change
    setPendingLeaveChange(null);
    setLeaveType(null);
    setShowConfirm(false);
  };

  const handleSave = async () => {
    if (!selectedDate) return;
    if (saving) return;
    setSaving(true);
    try {
      const dateKey = formatDateKey(selectedDate);
      const savedDate = selectedDate;
      const actionMessages: string[] = [];

      // Apply pending leave change if any
      const leaveStateToApply = pendingLeaveChange !== null ? pendingLeaveChange : isLeave;

      // Check for conflicts
      const hasTasksOnDate = tasks.some(task => {
        const taskDate = task.assigned_date || task.due_date;
        return taskDate?.startsWith(dateKey);
      });
      const hasNewTask = taskTitle.trim();

      // Validation: Cannot mark leave if tasks exist or are being added
      if (leaveStateToApply && (hasTasksOnDate || hasNewTask)) {
        setErrorMessage('Cannot mark leave on a date with tasks. Please remove tasks first.');
        setSaving(false);
        return;
      }

      // Validation: Cannot add task if date is marked as leave
      if (hasNewTask && (leaveDates.has(dateKey) || leaveStateToApply)) {
        setErrorMessage('Cannot add tasks on a leave date. Please unmark leave first.');
        setSaving(false);
        return;
      }

      if (leaveStateToApply && !leaveDates.has(dateKey)) {
        await taskTrackerApi.markLeave(dateKey, leaveType || 'full_day');
        actionMessages.push('Leave marked successfully.');
      }

      if (!leaveStateToApply && leaveDates.has(dateKey)) {
        await taskTrackerApi.unmarkLeave(dateKey);
        actionMessages.push('Leave removed successfully.');
      }

      const hasTitle = taskTitle.trim();
      if (hasTitle && !formType) {
        setErrorMessage('Please select Task or Meeting before saving.');
        setSaving(false);
        return;
      }

      if (formType === 'task' && hasTitle) {
        const taskData = {
          title: taskTitle.trim(),
          description: taskDescription.trim() || taskTitle.trim(),
          assigned_date: dateKey,
          due_date: dateKey,
          status: 'planned',
          duration: duration || undefined,
          clients: clients.some(c => c.name || c.email || c.contact) ? JSON.stringify(clients) : undefined,
          remark_type: remarkType || undefined,
          follow_up_date: remarkType === 'follow-up' ? followUpDate : undefined,
          follow_up_time: remarkType === 'follow-up' ? followUpTime : undefined,
          remarks: (remarkType === 'conclude' || remarkType === 'cancel') ? remarks : undefined,
        };

        if (editingTask) {
          await taskTrackerApi.updateTask(editingTask.id, taskData);
          actionMessages.push('Task updated successfully.');
        } else {
          await taskTrackerApi.createTask(taskData);
          actionMessages.push('Task added successfully.');
        }
      }

      // Handle meeting create/update (only when formType is meeting)
      if (formType === 'meeting' && hasTitle) {
        const firstClientWithData = clients.find(c => c.name || c.email || c.contact);
        const meetingData = {
          title: taskTitle.trim(),
          description: taskDescription.trim() || undefined,
          meeting_date: dateKey,
          client_name: firstClientWithData?.name || taskTitle.trim(),
          client_email: firstClientWithData?.email || undefined,
          client_phone: firstClientWithData?.contact || undefined,
          duration: duration || undefined,
          clients: clients.some(c => c.name || c.email || c.contact) ? JSON.stringify(clients) : undefined,
          remark_type: remarkType || undefined,
          follow_up_date: remarkType === 'follow-up' ? followUpDate : undefined,
          follow_up_time: remarkType === 'follow-up' ? followUpTime : undefined,
          remarks: (remarkType === 'conclude' || remarkType === 'cancel') ? remarks : undefined,
        };

        if (editingMeeting) {
          await taskTrackerApi.updateMeeting(editingMeeting.id, meetingData);
          actionMessages.push('Meeting updated successfully.');
        } else {
          await taskTrackerApi.createMeeting(meetingData);
          actionMessages.push('Meeting added successfully.');
        }
      }

      // Fetch fresh data from DB
      const user = await taskTrackerApi.getCurrentUser();
      if (user?.id) {
        const [tasksData, meetingsData, leavesData] = await Promise.all([
          taskTrackerApi.getUserTasks(user.id),
          taskTrackerApi.getUserMeetings(user.id),
          taskTrackerApi.getUserLeaves(user.id),
        ]);

        console.log('Fetched leaves data:', leavesData);
        console.log('Tasks data:', tasksData);
        console.log('Meetings data:', meetingsData);
        
        const normalizedTasks = Array.isArray(tasksData)
          ? (tasksData as any[]).map(t => ({
              ...t,
              assigned_date: normalizeDateKey(t.assigned_date),
              due_date: normalizeDateKey(t.due_date),
            }))
          : [];

        setTasks(normalizedTasks || []);
        setMeetings(meetingsData || []);
        const leaveSet = new Set((leavesData || []).map((row: any) => row.leave_date?.split('T')[0] || row.leave_date));
        const halfDaySet = new Set((leavesData || []).filter((row: any) => row.leave_type === 'half_day').map((row: any) => row.leave_date?.split('T')[0] || row.leave_date));
        console.log('Leave dates set:', Array.from(leaveSet));
        setLeaveDates(leaveSet);
        setHalfDayLeaveDates(halfDaySet);
        
        // Update isLeave state to reflect DB state for current date
        const currentDateKey = formatDateKey(savedDate);
        const isLeaveNow = leaveSet.has(currentDateKey);
        console.log(`Date ${currentDateKey} is leave:`, isLeaveNow);
        setIsLeave(isLeaveNow);

        // Calendar will regenerate automatically via useEffect when tasks/meetings state updates
      }
      
      // Clear task form and pending changes but keep date selected
      setTaskTitle('');
      setTaskDescription('');
      setDuration('');
      setClients([{ name: '', email: '', contact: '' }]);
      setRemarkType(null);
      setFollowUpDate('');
      setFollowUpTime('');
      setRemarks('');
      setPendingLeaveChange(null);
      setLeaveType(null);
      setFormType(null);
      setEditingTask(null);
      setEditingMeeting(null);
      setSelectedDate(savedDate);

      if (actionMessages.length > 0) {
        addNotification('success', actionMessages.join(' '));
      }
    } catch (err: any) {
      console.error('Failed to save task/leave:', err);
      const apiMessage = err?.response?.data?.error || err?.message;
      addNotification('error', apiMessage ? `Failed to save changes: ${apiMessage}` : 'Failed to save changes. Please try again.');
      setErrorMessage(apiMessage ? `Failed to save changes: ${apiMessage}` : 'Failed to save changes. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmSave = () => {
    setShowConfirm(true);
  };

  const hasPendingLeaveChange = selectedDate
    ? (pendingLeaveChange !== null ? pendingLeaveChange !== leaveDates.has(formatDateKey(selectedDate)) : false)
    : false;

  const hasPendingTask = Boolean(taskTitle.trim());

  const calendarHeader = useMemo(() => {
    return `${monthNames[currentDate.getMonth()]} ${currentDate.getFullYear()}`;
  }, [currentDate, monthNames]);

  const stats = useMemo(() => {
    const todayKey = formatDateKey(new Date());
    const monthPrefix = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}`;

    const completedTasks = tasks.filter(t => t.status === 'completed').length;
    const activeTasks = tasks.filter(t => t.status !== 'completed').length;
    const todayTasks = tasks.filter(t => normalizeDateKey(t.assigned_date || t.due_date) === todayKey).length;
    const todayMeetings = meetings.filter(m => normalizeDateKey(m.meeting_date) === todayKey).length;
    const monthTasks = tasks.filter(t => normalizeDateKey(t.assigned_date || t.due_date).startsWith(monthPrefix)).length;
    const monthMeetings = meetings.filter(m => normalizeDateKey(m.meeting_date).startsWith(monthPrefix)).length;
    const monthLeaves = Array.from(leaveDates).filter(d => String(d).startsWith(monthPrefix)).length;

    return {
      totalTasks: tasks.length,
      completedTasks,
      activeTasks,
      totalMeetings: meetings.length,
      todayTasks,
      todayMeetings,
      totalLeaves: leaveDates.size,
      monthTasks,
      monthMeetings,
      monthLeaves,
      pendingRatingsCount: pendingRatingRows.reduce((sum, r) => sum + r.pendingCount, 0),
    };
  }, [tasks, meetings, leaveDates, currentDate, pendingRatingRows]);

  const userWiseUsage = useMemo(() => {
    const allScores = hierarchyActivityRows.reduce((sum, r) => sum + (r.finalUserScore || 0), 0);
    return hierarchyActivityRows
      .map((row) => {
        const usagePercent = allScores > 0 ? Number((((row.finalUserScore || 0) / allScores) * 100).toFixed(1)) : 0;
        return {
          ...row,
          usagePercent,
        };
      })
      .sort((a, b) => b.usagePercent - a.usagePercent);
  }, [hierarchyActivityRows]);

  if (page === 'stats') {
    return (
      <div className="h-full bg-gradient-to-br from-gray-50 to-gray-100 p-8 overflow-auto">
        <div className="max-w-6xl mx-auto space-y-6">
          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
            <h1 className="text-3xl font-bold text-gray-800">Activity Management Dashboard</h1>
            <div className="w-full md:w-auto">
              <label className="block text-xs font-semibold text-gray-700 mb-1">Usage Range</label>
              <div className="flex flex-col sm:flex-row gap-2">
                <select
                  value={usageRange}
                  onChange={(e) => setUsageRange(e.target.value as UsageRangeOption)}
                  className="border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white"
                >
                  <option value="2d">Last 2 Days</option>
                  <option value="7d">Last 7 Days</option>
                  <option value="30d">Last 30 Days</option>
                  <option value="custom">Custom Range</option>
                </select>

                {usageRange === 'custom' && (
                  <>
                    <input
                      type="date"
                      value={customStartDate}
                      onChange={(e) => setCustomStartDate(e.target.value)}
                      className="border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white"
                    />
                    <input
                      type="date"
                      value={customEndDate}
                      onChange={(e) => setCustomEndDate(e.target.value)}
                      className="border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white"
                    />
                  </>
                )}
              </div>
            </div>
          </div>

          <p className="text-gray-600">User-wise portal usage report</p>

          {usageRange === 'custom' && !dateRangeFilter && (
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-amber-700 text-sm">
              Select both start and end date to refresh dashboard data.
            </div>
          )}

          <div className="text-xs text-gray-500">
            Showing data for {dateRangeFilter ? `${dateRangeFilter.start_date} to ${dateRangeFilter.end_date}` : 'custom range (incomplete)'}
          </div>

          {loadingPendingRatings ? (
            <div className="bg-white rounded-xl shadow p-5 border border-gray-100">
              <p className="text-sm text-gray-500">Loading user-wise usage...</p>
            </div>
          ) : userWiseUsage.length === 0 ? (
            <div className="bg-white rounded-xl shadow p-5 border border-gray-100">
              <p className="text-sm text-gray-500">No user activity found.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white rounded-xl shadow p-5 border border-gray-100">
                <div className="flex items-center justify-between mb-3">
                  <p className="text-sm font-semibold text-gray-700">Top 5 Performers</p>
                  <p className="text-sm font-bold text-emerald-700">Highest Usage</p>
                </div>
                <div className="space-y-3">
                  {userWiseUsage.slice(0, 5).map((row) => (
                    <div key={`top-${row.userEmail}`} className="border border-emerald-100 rounded-lg p-3 bg-emerald-50/40">
                      <div className="flex items-center justify-between mb-2">
                        <div>
                          <p className="text-sm font-semibold text-gray-800">{row.userName}</p>
                          <p className="text-xs text-gray-500">{row.userEmail}</p>
                        </div>
                        <div className="text-right">
                          <p className="text-sm font-bold text-emerald-700">{row.usagePercent}%</p>
                          <p className="text-xs text-gray-500">{row.totalEntries} entries</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-white rounded-xl shadow p-5 border border-gray-100">
                <div className="flex items-center justify-between mb-3">
                  <p className="text-sm font-semibold text-gray-700">Bottom 5 Performers</p>
                  <p className="text-sm font-bold text-rose-700">Lowest Usage</p>
                </div>
                <div className="space-y-3">
                  {[...userWiseUsage].sort((a, b) => a.usagePercent - b.usagePercent).slice(0, 5).map((row) => (
                    <div key={`bottom-${row.userEmail}`} className="border border-rose-100 rounded-lg p-3 bg-rose-50/40">
                      <div className="flex items-center justify-between mb-2">
                        <div>
                          <p className="text-sm font-semibold text-gray-800">{row.userName}</p>
                          <p className="text-xs text-gray-500">{row.userEmail}</p>
                        </div>
                        <div className="text-right">
                          <p className="text-sm font-bold text-rose-700">{row.usagePercent}%</p>
                          <p className="text-xs text-gray-500">{row.totalEntries} entries</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  if (page === 'review-emp') {
    return (
      <div className="h-full bg-gradient-to-br from-gray-50 to-gray-100 p-8 overflow-auto">
        <div className="max-w-6xl mx-auto space-y-6">
          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
            <h1 className="text-3xl font-bold text-gray-800">Review Emp</h1>
            <div className="w-full md:w-auto">
              <label className="block text-xs font-semibold text-gray-700 mb-1">Usage Range</label>
              <div className="flex flex-col sm:flex-row gap-2">
                <select
                  value={usageRange}
                  onChange={(e) => setUsageRange(e.target.value as UsageRangeOption)}
                  className="border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white"
                >
                  <option value="2d">Last 2 Days</option>
                  <option value="7d">Last 7 Days</option>
                  <option value="30d">Last 30 Days</option>
                  <option value="custom">Custom Range</option>
                </select>

                {usageRange === 'custom' && (
                  <>
                    <input
                      type="date"
                      value={customStartDate}
                      onChange={(e) => setCustomStartDate(e.target.value)}
                      className="border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white"
                    />
                    <input
                      type="date"
                      value={customEndDate}
                      onChange={(e) => setCustomEndDate(e.target.value)}
                      className="border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white"
                    />
                  </>
                )}
              </div>
            </div>
          </div>

          <p className="text-gray-600">Team review lists for productivity and hierarchy activity</p>

          {usageRange === 'custom' && !dateRangeFilter && (
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-amber-700 text-sm">
              Select both start and end date to refresh review data.
            </div>
          )}

          <div className="text-xs text-gray-500">
            Showing data for {dateRangeFilter ? `${dateRangeFilter.start_date} to ${dateRangeFilter.end_date}` : 'custom range (incomplete)'}
          </div>

          <div className="bg-white rounded-xl shadow p-5 border border-gray-100">
            <div className="flex items-center justify-between mb-3">
              <p className="text-sm font-semibold text-gray-700">Pending Productivity Ratings (Team)</p>
              <p className="text-lg font-bold text-red-600">{stats.pendingRatingsCount}</p>
            </div>

            {loadingPendingRatings ? (
              <p className="text-sm text-gray-500">Loading pending ratings...</p>
            ) : pendingRatingRows.length === 0 ? (
              <p className="text-sm text-gray-500">No pending ratings found.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full text-sm">
                  <thead>
                    <tr className="text-left text-gray-500 border-b">
                      <th className="py-2 pr-3">User</th>
                      <th className="py-2 pr-3">Pending</th>
                      <th className="py-2">Next Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pendingRatingRows.map((row) => (
                      <tr key={row.userEmail} className="border-b last:border-b-0">
                        <td className="py-2 pr-3">
                          <div className="font-medium text-gray-800">{row.userName}</div>
                          <div className="text-xs text-gray-500">{row.userEmail}</div>
                        </td>
                        <td className="py-2 pr-3">
                          <button
                            className="px-2 py-1 rounded bg-red-50 text-red-700 font-semibold hover:bg-red-100"
                            onClick={() => {
                              navigate(`/?page=tasktracker-admin&user=${encodeURIComponent(row.userEmail)}&date=${encodeURIComponent(row.nextPendingDate)}`);
                            }}
                            title="Open Team Task for pending rating"
                          >
                            {row.pendingCount}
                          </button>
                        </td>
                        <td className="py-2 text-gray-700">{row.nextPendingDate}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="bg-white rounded-xl shadow p-5 border border-gray-100">
            <div className="flex items-center justify-between mb-3">
              <p className="text-sm font-semibold text-gray-700">Hierarchy Users Activity (Tasks/Meetings)</p>
              <p className="text-lg font-bold text-blue-700">{hierarchyActivityRows.length}</p>
            </div>

            {loadingPendingRatings ? (
              <p className="text-sm text-gray-500">Loading hierarchy user stats...</p>
            ) : hierarchyActivityRows.length === 0 ? (
              <p className="text-sm text-gray-500">No hierarchy user activity found.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full text-sm">
                  <thead>
                    <tr className="text-left text-gray-500 border-b">
                      <th className="py-2 pr-3">User</th>
                      <th className="py-2 pr-3">Tasks</th>
                      <th className="py-2 pr-3">Meetings</th>
                      <th className="py-2 pr-3">Total</th>
                      <th className="py-2">Last Activity</th>
                    </tr>
                  </thead>
                  <tbody>
                    {hierarchyActivityRows.map((row) => (
                      <tr key={row.userEmail} className="border-b last:border-b-0">
                        <td className="py-2 pr-3">
                          <div className="font-medium text-gray-800">{row.userName}</div>
                          <div className="text-xs text-gray-500">{row.userEmail}</div>
                        </td>
                        <td className="py-2 pr-3 text-gray-700 font-semibold">{row.taskCount}</td>
                        <td className="py-2 pr-3 text-gray-700 font-semibold">{row.meetingCount}</td>
                        <td className="py-2 pr-3 text-gray-900 font-bold">{row.totalEntries}</td>
                        <td className="py-2 text-gray-700">{row.lastActivityDate}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (page === 'admin') {
    return <TaskTrackerAdmin addNotification={addNotification} />;
  }

  if (page === 'organisation') {
    return <AdminOrganization />;
  }

  if (page === 'upload-calendar') {
    return (
      <div className="h-full bg-white">
        <iframe
          src="/tasktracker/?page=upload-calendar&embed=1"
          style={{ width: '100%', height: '100%', border: 'none' }}
          title="Task Tracker Upload Calendar"
        />
      </div>
    );
  }

  if (page === 'notifications' || page === 'tasktracker-notifications') {
    return (
      <div className="h-full bg-gradient-to-br from-gray-50 to-gray-100 p-8 overflow-auto">
        <NotificationContainer 
          notifications={notifications}
          onRemove={removeNotification}
        />
        <div className="max-w-4xl mx-auto">
          <h1 className="text-3xl font-bold text-gray-800 mb-6">Notifications</h1>
          <div className="bg-white rounded-lg shadow p-6">
            {notifications.length > 0 ? (
              <div className="space-y-3">
                {notifications.map((notif) => (
                  <div
                    key={notif.id}
                    className={`p-4 rounded-lg border-l-4 ${
                      notif.type === 'success'
                        ? 'bg-green-50 border-green-500'
                        : notif.type === 'error'
                        ? 'bg-red-50 border-red-500'
                        : notif.type === 'warning'
                        ? 'bg-yellow-50 border-yellow-500'
                        : 'bg-blue-50 border-blue-500'
                    }`}
                  >
                    <p className="text-sm font-medium text-gray-800 capitalize">{notif.type}</p>
                    <p className="text-sm text-gray-700 mt-1">{notif.message}</p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-gray-600">No new notifications at the moment.</p>
            )}
          </div>
        </div>
      </div>
    );
  }

  const legendItems = [
    { label: 'Week Off', color: 'bg-yellow-500' },
    { label: 'Absent', color: 'bg-red-500' },
    { label: 'Full Day Leave', color: 'bg-purple-500' },
    { label: 'Half Day Leave', color: 'bg-orange-500' },
    { label: 'Added Task', color: 'bg-green-500' },
    { label: 'Accepted Task', color: 'bg-emerald-600' },
  ];

  const isWeekOff = (date: Date) => {
    const dayOfWeek = date.getDay(); // 0 = Sunday, 1 = Monday, ..., 6 = Saturday
    
    // Check if it's Sunday (0)
    if (dayOfWeek === 0) {
      return true;
    }
    
    // Check if it's second Saturday of the month
    if (dayOfWeek === 6) { // Saturday
      // Calculate which Saturday of the month this is
      // Formula: Math.floor((day - 1) / 7) + 1
      const day = date.getDate();
      const saturdaySequence = Math.floor((day - 1) / 7) + 1;
      return saturdaySequence === 2;
    }
    
    return false;
  };

  const getDayStatuses = (day: CalendarDay) => {
    const dateKey = formatDateKey(day.date);
    const isWeekOffDay = isWeekOff(day.date);
    const isLeaveDay = leaveDates.has(dateKey);
    const hasTasks = day.tasks.length > 0;
    const hasMeetings = day.meetings.length > 0;
    const hasActivity = hasTasks || hasMeetings;
    const hasAccepted = day.tasks.some(task => task.status === 'completed');
    const isAbsent = day.isPast && !isWeekOffDay && !isLeaveDay && !hasActivity;

    const statuses: string[] = [];
    if (isWeekOffDay) statuses.push('Week Off');
    if (isAbsent) statuses.push('Absent');
    if (isLeaveDay) {
      statuses.push(halfDayLeaveDates.has(dateKey) ? 'Half Day Leave' : 'Full Day Leave');
    }
    if (hasActivity) statuses.push('Added Task');
    if (hasAccepted) statuses.push('Accepted Task');

    const priority = ['Accepted Task', 'Added Task', 'Full Day Leave', 'Half Day Leave', 'Week Off', 'Absent'];
    return statuses.sort((a, b) => priority.indexOf(a) - priority.indexOf(b));
  };

  const getPrimaryStatus = (statuses: string[]) => {
    if (statuses.includes('Accepted Task')) return 'Accepted Task';
    if (statuses.includes('Added Task')) return 'Added Task';
    if (statuses.includes('Full Day Leave')) return 'Full Day Leave';
    if (statuses.includes('Half Day Leave')) return 'Half Day Leave';
    if (statuses.includes('Week Off')) return 'Week Off';
    if (statuses.includes('Absent')) return 'Absent';
    return 'None';
  };

  const getStatusClasses = (status: string) => {
    switch (status) {
      case 'Week Off':
        return 'bg-yellow-50 text-yellow-700 border-yellow-200 hover:bg-yellow-100';
      case 'Absent':
        return 'bg-red-50 text-red-700 border-red-200 hover:bg-red-100';
      case 'Full Day Leave':
        return 'bg-purple-50 text-purple-700 border-purple-200 hover:bg-purple-100';
      case 'Half Day Leave':
        return 'bg-orange-50 text-orange-700 border-orange-200 hover:bg-orange-100';
      case 'Added Task':
        return 'bg-green-50 text-green-700 border-green-200 hover:bg-green-100';
      case 'Accepted Task':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100';
      default:
        return 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50';
    }
  };

  const getIndicatorColor = (status: string) => {
    switch (status) {
      case 'Week Off':
        return 'bg-yellow-500';
      case 'Absent':
        return 'bg-red-500';
      case 'Full Day Leave':
        return 'bg-purple-500';
      case 'Half Day Leave':
        return 'bg-orange-500';
      case 'Added Task':
        return 'bg-green-500';
      case 'Accepted Task':
        return 'bg-emerald-600';
      default:
        return 'bg-gray-300';
    }
  };

  const getAccentClasses = (status: string) => {
    switch (status) {
      case 'Week Off':
        return 'border-l-4 border-l-yellow-400';
      case 'Absent':
        return 'border-l-4 border-l-red-400';
      case 'Full Day Leave':
        return 'border-l-4 border-l-purple-400';
      case 'Half Day Leave':
        return 'border-l-4 border-l-orange-400';
      case 'Added Task':
        return 'border-t-4 border-t-green-400';
      default:
        return '';
    }
  };

  return (
    <div className="h-full bg-gradient-to-br from-gray-50 to-gray-100 overflow-auto">
      <NotificationContainer 
        notifications={notifications}
        onRemove={removeNotification}
      />

      <div className="p-8">
        <div className="max-w-[1400px] mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-[1.2fr_0.8fr] gap-6">
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-2">
                <CalendarIcon className="w-5 h-5 text-blue-600" />
                <h2 className="text-2xl font-semibold text-gray-800">{calendarHeader}</h2>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1))}
                  className="p-2 rounded-lg border border-gray-200 hover:bg-gray-50"
                  title="Previous month"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1))}
                  className="p-2 rounded-lg border border-gray-200 hover:bg-gray-50"
                  title="Next month"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-7 gap-2 text-xs font-semibold text-gray-500 mb-3">
              {dayNames.map((day) => (
                <div key={day} className="text-center">
                  {day}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-2">
              {calendarDays.map((day, index) => {
                const dateKey = formatDateKey(day.date);
                const isSelected = selectedDate ? formatDateKey(selectedDate) === dateKey : false;
                const statuses = getDayStatuses(day);
                const primaryStatus = getPrimaryStatus(statuses);
                const tooltip = statuses.length > 0 ? statuses.join(', ') : 'No status';

                return (
                  <button
                    key={`${dateKey}-${index}`}
                    onClick={() => handleDateClick(day)}
                    title={tooltip}
                    className={`flex flex-col items-center justify-between rounded-lg border text-sm h-24 transition ${
                      getStatusClasses(primaryStatus)
                    } ${getAccentClasses(primaryStatus)} ${day.isToday ? 'ring-1 ring-gray-300' : ''} ${
                      isSelected ? 'ring-2 ring-blue-300' : ''
                    } ${!day.isCurrentMonth ? 'opacity-50' : ''}`}
                  >
                    <div className="w-full flex items-center justify-between px-2 pt-2">
                      <span className={`text-sm font-semibold ${day.isToday ? 'text-gray-800' : ''}`}>
                        {day.date.getDate()}
                      </span>
                      <div className="flex items-center gap-1">
                        {statuses.length > 0 ? (
                          statuses.map((status) => (
                            <span
                              key={`${dateKey}-${status}`}
                              className={`w-2 h-2 rounded-full ${getIndicatorColor(status)}`}
                            />
                          ))
                        ) : (
                          <span className="w-2 h-2 rounded-full bg-gray-300" />
                        )}
                      </div>
                    </div>
                    <div className="w-full px-2 pb-2 text-[10px] text-left">
                      {primaryStatus !== 'None' ? primaryStatus : 'Working Day'}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="mt-6 border-t pt-4">
              <div className="text-xs font-semibold text-gray-500 mb-2">Legend</div>
              <div className="flex flex-wrap gap-x-6 gap-y-2">
                {legendItems.map((item) => (
                  <div key={item.label} className="flex items-center gap-2 text-xs text-gray-700">
                    <span className={`w-3 h-3 rounded ${item.color}`} />
                    <span>{item.label}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-800">
                {editingTask ? 'Edit Task' : editingMeeting ? 'Edit Meeting' : 'Date Details'}
              </h3>
              {selectedDate && (
                <div className="text-right">
                  <span className="text-sm text-gray-500 block">
                    {selectedDate.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}
                  </span>
                </div>
              )}
            </div>

            {!selectedDate ? (
              <div className="text-sm text-gray-500">Select a date to view tasks and status.</div>
            ) : !isDateEditable(selectedDate) ? (
              <div className="text-sm text-amber-600 bg-amber-50 p-3 rounded-lg border border-amber-200">
                Tasks and meetings can only be added or edited for today, tomorrow, and future dates.
              </div>
            ) : (
              <div className="space-y-4">
                <label className="flex items-center justify-between gap-3 text-sm text-gray-700">
                  <span>Mark this day as leave</span>
                  <input
                    type="checkbox"
                    checked={pendingLeaveChange !== null ? pendingLeaveChange : isLeave}
                    onChange={(e) => handleLeaveToggle(e.target.checked)}
                    className="h-4 w-4"
                  />
                </label>

                {!(pendingLeaveChange !== null ? pendingLeaveChange : isLeave) && (
                  <>
                    <div className="flex gap-2 mb-4">
                      <button
                        onClick={() => setFormType('task')}
                        className={`flex-1 px-4 py-2 rounded-lg text-sm font-medium ${
                          formType === 'task'
                            ? 'bg-blue-600 text-white'
                            : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                        }`}
                      >
                        Task
                      </button>
                      <button
                        onClick={() => setFormType('meeting')}
                        className={`flex-1 px-4 py-2 rounded-lg text-sm font-medium ${
                          formType === 'meeting'
                            ? 'bg-blue-600 text-white'
                            : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                        }`}
                      >
                        Meeting
                      </button>
                    </div>

                    {formType && (
                      <div className="space-y-4">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            {formType === 'task' ? 'Task' : 'Meeting'} Title
                          </label>
                          <input
                            type="text"
                            value={taskTitle}
                            onChange={(e) => setTaskTitle(e.target.value)}
                            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                            placeholder={`Enter ${formType} title`}
                          />
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                          <textarea
                            value={taskDescription}
                            onChange={(e) => setTaskDescription(e.target.value)}
                            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                            rows={2}
                            placeholder="Optional details"
                          />
                        </div>

                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Duration (in hours)
                          </label>
                          <input
                            type="number"
                            value={duration}
                            onChange={(e) => setDuration(e.target.value)}
                            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                            placeholder="e.g., 2 or 1.5"
                            step="0.5"
                            min="0"
                          />
                        </div>

                        <div className="border-t pt-4">
                          <div className="flex items-center justify-between mb-3">
                            <label className="block text-sm font-medium text-gray-700">Client Details</label>
                            <button
                              onClick={addClient}
                              className="text-xs text-blue-600 hover:text-blue-700 font-medium"
                            >
                              + Add Client
                            </button>
                          </div>
                          {clients.map((client, index) => (
                            <div key={index} className="space-y-2 mb-3 p-3 bg-gray-50 rounded-lg">
                              <div className="flex items-center justify-between mb-2">
                                <span className="text-xs font-medium text-gray-600">Client {index + 1}</span>
                                {clients.length > 1 && (
                                  <button
                                    onClick={() => removeClient(index)}
                                    className="text-xs text-red-600 hover:text-red-700"
                                  >
                                    Remove
                                  </button>
                                )}
                              </div>
                              <input
                                type="text"
                                value={client.name}
                                onChange={(e) => updateClient(index, 'name', e.target.value)}
                                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                                placeholder="Client Name"
                              />
                              <input
                                type="email"
                                value={client.email}
                                onChange={(e) => updateClient(index, 'email', e.target.value)}
                                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                                placeholder="Client Email ID"
                              />
                              <input
                                type="tel"
                                value={client.contact}
                                onChange={(e) => updateClient(index, 'contact', e.target.value)}
                                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                                placeholder="Client Contact Number"
                              />
                            </div>
                          ))}
                        </div>

                        <div className="border-t pt-4">
                          <label className="block text-sm font-medium text-gray-700 mb-3">Remarks</label>
                          <div className="flex gap-2 mb-3">
                            <button
                              onClick={() => setRemarkType('follow-up')}
                              className={`flex-1 px-3 py-2 rounded-lg text-sm font-medium ${
                                remarkType === 'follow-up'
                                  ? 'bg-green-600 text-white'
                                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                              }`}
                            >
                              Follow-up
                            </button>
                            <button
                              onClick={() => setRemarkType('conclude')}
                              className={`flex-1 px-3 py-2 rounded-lg text-sm font-medium ${
                                remarkType === 'conclude'
                                  ? 'bg-blue-600 text-white'
                                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                              }`}
                            >
                              Conclude
                            </button>
                            <button
                              onClick={() => setRemarkType('cancel')}
                              className={`flex-1 px-3 py-2 rounded-lg text-sm font-medium ${
                                remarkType === 'cancel'
                                  ? 'bg-red-600 text-white'
                                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                              }`}
                            >
                              Cancel
                            </button>
                          </div>

                          {remarkType === 'follow-up' && (
                            <div className="space-y-2">
                              <input
                                type="date"
                                value={followUpDate}
                                onChange={(e) => setFollowUpDate(e.target.value)}
                                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                              />
                              <input
                                type="time"
                                value={followUpTime}
                                onChange={(e) => setFollowUpTime(e.target.value)}
                                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                              />
                            </div>
                          )}

                          {(remarkType === 'conclude' || remarkType === 'cancel') && (
                            <textarea
                              value={remarks}
                              onChange={(e) => setRemarks(e.target.value)}
                              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                              rows={3}
                              placeholder="Enter remarks..."
                            />
                          )}
                        </div>

                        <div className="pt-2 flex gap-2">
                          {(editingTask || editingMeeting) && (
                            <button
                              onClick={handleCloseEditModal}
                              className="px-4 py-2 rounded-lg border border-gray-300 text-sm font-medium text-gray-700 hover:bg-gray-50"
                            >
                              Cancel Edit
                            </button>
                          )}
                          <button
                            onClick={handleConfirmSave}
                            disabled={saving || (!hasPendingLeaveChange && !hasPendingTask)}
                            className="px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 disabled:opacity-60"
                          >
                            {saving ? (editingTask || editingMeeting ? 'Updating...' : 'Saving...') : (editingTask || editingMeeting ? 'Update' : 'Save')}
                          </button>
                        </div>
                      </div>
                    )}
                  </>
                )}

                {(pendingLeaveChange !== null ? pendingLeaveChange : isLeave) && (
                  <div className="pt-2">
                    <button
                      onClick={handleConfirmSave}
                      disabled={saving || !hasPendingLeaveChange}
                      className="px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 disabled:opacity-60"
                    >
                      {saving ? 'Saving...' : 'Save'}
                    </button>
                  </div>
                )}

                <div className="border-t pt-4">
                  <h4 className="text-sm font-semibold text-gray-700 mb-3">Tasks on this Date</h4>
                  {calendarDays
                    .find(day => formatDateKey(day.date) === formatDateKey(selectedDate))
                    ?.tasks?.length ? (
                    <div className="space-y-2">
                      {calendarDays
                        .find(day => formatDateKey(day.date) === formatDateKey(selectedDate))
                        ?.tasks.map(task => (
                          <div key={task.id} className="border border-gray-200 rounded-lg overflow-hidden">
                            <button
                              onClick={() => setExpandedTaskId(expandedTaskId === task.id ? null : task.id)}
                              className="w-full flex items-center justify-between p-3 hover:bg-gray-50 transition"
                            >
                              <div className="flex items-center gap-2">
                                <span className="text-sm font-medium text-gray-800">{task.title}</span>
                                <span className={`text-xs px-2 py-0.5 rounded-full ${
                                  task.status === 'completed' ? 'bg-green-100 text-green-700' :
                                  task.status === 'in-progress' ? 'bg-blue-100 text-blue-700' :
                                  task.status === 'planned' ? 'bg-yellow-100 text-yellow-700' :
                                  'bg-gray-100 text-gray-700'
                                }`}>
                                  {task.status}
                                </span>
                              </div>
                              {expandedTaskId === task.id ? (
                                <ChevronUp className="w-4 h-4 text-gray-500" />
                              ) : (
                                <ChevronDown className="w-4 h-4 text-gray-500" />
                              )}
                            </button>
                            
                            {expandedTaskId === task.id && (
                              <div className="p-3 bg-gray-50 border-t space-y-3 text-sm">
                                {task.description && (
                                  <div>
                                    <span className="font-medium text-gray-700">Description:</span>
                                    <p className="text-gray-600 mt-1">{task.description}</p>
                                  </div>
                                )}
                                
                                {task.duration && (
                                  <div>
                                    <span className="font-medium text-gray-700">Duration:</span>
                                    <span className="ml-2 text-gray-600">{task.duration} hours</span>
                                  </div>
                                )}

                                {task.clients && (() => {
                                  const validClients = parseClients(task.clients).filter((c: any) => c && (c.name || c.email || c.contact));
                                  if (validClients.length === 0) return null;
                                  return (
                                    <div>
                                      <span className="font-medium text-gray-700">Client Details:</span>
                                      <div className="mt-2 space-y-2">
                                        {validClients.map((client: any, idx: number) => (
                                          <div key={idx} className="p-2 bg-white rounded border border-gray-200">
                                            {client.name && <p className="text-gray-800 font-medium">{String(client.name)}</p>}
                                            {client.email && <p className="text-gray-600 text-xs">{String(client.email)}</p>}
                                            {client.contact && <p className="text-gray-600 text-xs">{String(client.contact)}</p>}
                                          </div>
                                        ))}
                                      </div>
                                    </div>
                                  );
                                })()}

                                {task.remark_type && (
                                  <div>
                                    <span className="font-medium text-gray-700">Remark Type:</span>
                                    <span className={`ml-2 px-2 py-0.5 rounded text-xs ${
                                      task.remark_type === 'follow-up' ? 'bg-green-100 text-green-700' :
                                      task.remark_type === 'conclude' ? 'bg-blue-100 text-blue-700' :
                                      'bg-red-100 text-red-700'
                                    }`}>
                                      {task.remark_type}
                                    </span>
                                  </div>
                                )}

                                {task.remark_type === 'follow-up' && (task.follow_up_date || task.follow_up_time) && (
                                  <div>
                                    <span className="font-medium text-gray-700">Follow-up:</span>
                                    <p className="text-gray-600 mt-1">
                                      {task.follow_up_date && new Date(task.follow_up_date).toLocaleDateString()}
                                      {task.follow_up_time && ` at ${task.follow_up_time}`}
                                    </p>
                                  </div>
                                )}

                                {(task.remark_type === 'conclude' || task.remark_type === 'cancel') && task.remarks && (
                                  <div>
                                    <span className="font-medium text-gray-700">Remarks:</span>
                                    <p className="text-gray-600 mt-1">{task.remarks}</p>
                                  </div>
                                )}

                                <div className="grid grid-cols-2 gap-2 pt-2 border-t">
                                  {task.assigned_date && (
                                    <div>
                                      <span className="font-medium text-gray-700">Assigned:</span>
                                      <p className="text-gray-600">{new Date(task.assigned_date).toLocaleDateString()}</p>
                                    </div>
                                  )}
                                  {task.due_date && (
                                    <div>
                                      <span className="font-medium text-gray-700">Due:</span>
                                      <p className="text-gray-600">{new Date(task.due_date).toLocaleDateString()}</p>
                                    </div>
                                  )}
                                </div>

                                <div className="pt-3 border-t flex items-center justify-end gap-2">
                                  {selectedDate && isDateEditable(selectedDate) && (
                                    <button
                                      className="px-3 py-1.5 bg-blue-600 text-white text-xs font-medium rounded-lg hover:bg-blue-700"
                                      onClick={() => handleEditTask(task)}
                                    >
                                      Edit Task
                                    </button>
                                  )}
                                  <button
                                    className={`px-3 py-1.5 text-white text-xs font-medium rounded-lg ${
                                      getDeleteAvailability(task.created_at).allowed
                                        ? 'bg-red-600 hover:bg-red-700'
                                        : 'bg-gray-400 cursor-not-allowed'
                                    }`}
                                    onClick={() => handleDeleteTask(task)}
                                    title={getDeleteAvailability(task.created_at).message || 'Delete task'}
                                  >
                                    Delete Task
                                  </button>
                                </div>
                              </div>
                            )}
                          </div>
                        ))}
                    </div>
                  ) : (
                    <div className="text-sm text-gray-500 p-3 bg-gray-50 rounded-lg">No tasks for this date.</div>
                  )}
                </div>

                <div className="border-t pt-4">
                  <h4 className="text-sm font-semibold text-gray-700 mb-3">Meetings on this Date</h4>
                  {calendarDays
                    .find(day => formatDateKey(day.date) === formatDateKey(selectedDate))
                    ?.meetings?.length ? (
                    <div className="space-y-2">
                      {calendarDays
                        .find(day => formatDateKey(day.date) === formatDateKey(selectedDate))
                        ?.meetings.map(meeting => (
                          <div key={meeting.id} className="border border-gray-200 rounded-lg overflow-hidden">
                            <button
                              onClick={() => setExpandedMeetingId(expandedMeetingId === meeting.id ? null : meeting.id)}
                              className="w-full flex items-center justify-between p-3 hover:bg-gray-50 transition"
                            >
                              <div className="flex items-center gap-2">
                                <span className="text-sm font-medium text-gray-800">
                                  {meeting.title || new Date(meeting.meeting_date).toLocaleTimeString('en-US', {
                                    hour: '2-digit',
                                    minute: '2-digit',
                                  })}
                                </span>
                              </div>
                              {expandedMeetingId === meeting.id ? (
                                <ChevronUp className="w-4 h-4 text-gray-500" />
                              ) : (
                                <ChevronDown className="w-4 h-4 text-gray-500" />
                              )}
                            </button>
                            
                            {expandedMeetingId === meeting.id && (
                              <div className="p-3 bg-gray-50 border-t space-y-3 text-sm">
                                <div>
                                  <span className="font-medium text-gray-700">Date & Time:</span>
                                  <p className="text-gray-600">
                                    {new Date(meeting.meeting_date).toLocaleString('en-US', {
                                      weekday: 'long',
                                      year: 'numeric',
                                      month: 'long',
                                      day: 'numeric',
                                      hour: '2-digit',
                                      minute: '2-digit',
                                    })}
                                  </p>
                                </div>

                                {meeting.description && (
                                  <div>
                                    <span className="font-medium text-gray-700">Description:</span>
                                    <p className="text-gray-600 mt-1">{meeting.description}</p>
                                  </div>
                                )}

                                {meeting.duration && (
                                  <div>
                                    <span className="font-medium text-gray-700">Duration:</span>
                                    <span className="ml-2 text-gray-600">{meeting.duration} hours</span>
                                  </div>
                                )}

                                {meeting.clients && (() => {
                                  const validClients = parseClients(meeting.clients).filter((c: any) => c && (c.name || c.email || c.contact));
                                  if (validClients.length === 0) return null;
                                  return (
                                    <div>
                                      <span className="font-medium text-gray-700">Client Details:</span>
                                      <div className="mt-2 space-y-2">
                                        {validClients.map((client: any, idx: number) => (
                                          <div key={idx} className="p-2 bg-white rounded border border-gray-200">
                                            {client.name && <p className="text-gray-800 font-medium">{String(client.name)}</p>}
                                            {client.email && <p className="text-gray-600 text-xs">{String(client.email)}</p>}
                                            {client.contact && <p className="text-gray-600 text-xs">{String(client.contact)}</p>}
                                          </div>
                                        ))}
                                      </div>
                                    </div>
                                  );
                                })()}

                                {meeting.remark_type && (
                                  <div>
                                    <span className="font-medium text-gray-700">Remark Type:</span>
                                    <span className={`ml-2 px-2 py-0.5 rounded text-xs ${
                                      meeting.remark_type === 'follow-up' ? 'bg-green-100 text-green-700' :
                                      meeting.remark_type === 'conclude' ? 'bg-blue-100 text-blue-700' :
                                      'bg-red-100 text-red-700'
                                    }`}>
                                      {meeting.remark_type}
                                    </span>
                                  </div>
                                )}

                                {meeting.remark_type === 'follow-up' && (meeting.follow_up_date || meeting.follow_up_time) && (
                                  <div>
                                    <span className="font-medium text-gray-700">Follow-up:</span>
                                    <p className="text-gray-600 mt-1">
                                      {meeting.follow_up_date && new Date(meeting.follow_up_date).toLocaleDateString()}
                                      {meeting.follow_up_time && ` at ${meeting.follow_up_time}`}
                                    </p>
                                  </div>
                                )}

                                {(meeting.remark_type === 'conclude' || meeting.remark_type === 'cancel') && meeting.remarks && (
                                  <div>
                                    <span className="font-medium text-gray-700">Remarks:</span>
                                    <p className="text-gray-600 mt-1">{meeting.remarks}</p>
                                  </div>
                                )}

                                <div className="pt-3 border-t flex items-center justify-end gap-2">
                                  {selectedDate && isDateEditable(selectedDate) && (
                                    <button
                                      className="px-3 py-1.5 bg-blue-600 text-white text-xs font-medium rounded-lg hover:bg-blue-700"
                                      onClick={() => handleEditMeeting(meeting)}
                                    >
                                      Edit Meeting
                                    </button>
                                  )}
                                  <button
                                    className={`px-3 py-1.5 text-white text-xs font-medium rounded-lg ${
                                      getDeleteAvailability(meeting.created_at).allowed
                                        ? 'bg-red-600 hover:bg-red-700'
                                        : 'bg-gray-400 cursor-not-allowed'
                                    }`}
                                    onClick={() => handleDeleteMeeting(meeting)}
                                    title={getDeleteAvailability(meeting.created_at).message || 'Delete meeting'}
                                  >
                                    Delete Meeting
                                  </button>
                                </div>
                              </div>
                            )}
                          </div>
                        ))}
                    </div>
                  ) : (
                    <div className="text-sm text-gray-500 p-3 bg-gray-50 rounded-lg">No meetings for this date.</div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
      </div>

      {showConfirm && selectedDate && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="px-5 py-4 border-b">
              <h4 className="text-lg font-semibold text-gray-800">Confirm Changes</h4>
              <p className="text-xs text-gray-500">
                {selectedDate.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}
              </p>
            </div>

            <div className="p-5 space-y-3 text-sm text-gray-700">
              {hasPendingLeaveChange ? (
                <div className="flex items-start gap-2">
                  <span className="mt-1 w-2 h-2 rounded-full bg-purple-500" />
                  <div>
                    {pendingLeaveChange ? 'Mark this date as Leave.' : 'Remove Leave from this date.'}
                  </div>
                </div>
              ) : null}
                            {hasPendingLeaveChange && pendingLeaveChange ? (
                              <div className="mt-2 space-y-2">
                                <p className="font-medium text-gray-700 text-sm">Select leave type:</p>
                                <label className="flex items-center gap-2 text-sm cursor-pointer select-none">
                                  <input type="radio" name="leaveType" value="full_day"
                                    checked={leaveType === 'full_day'} onChange={() => setLeaveType('full_day')} />
                                  <span className="w-3 h-3 rounded-full bg-purple-500 inline-block" />
                                  Full Day
                                </label>
                                <label className="flex items-center gap-2 text-sm cursor-pointer select-none">
                                  <input type="radio" name="leaveType" value="half_day"
                                    checked={leaveType === 'half_day'} onChange={() => setLeaveType('half_day')} />
                                  <span className="w-3 h-3 rounded-full bg-orange-500 inline-block" />
                                  Half Day
                                </label>
                                {!leaveType && (
                                  <p className="text-xs text-red-500">Please select a leave type to continue.</p>
                                )}
                              </div>
                            ) : null}
              {hasPendingTask ? (
                <div className="flex items-start gap-2">
                  <span className="mt-1 w-2 h-2 rounded-full bg-blue-500" />
                  <div>
                    {(editingMeeting || formType === 'meeting')
                      ? `${editingMeeting ? 'Update' : 'Add'} meeting:`
                      : `${editingTask ? 'Update' : 'Add'} task:`}{' '}
                    <span className="font-medium">{taskTitle.trim()}</span>
                  </div>
                </div>
              ) : null}
              {!hasPendingLeaveChange && !hasPendingTask && (
                <div>No changes to confirm.</div>
              )}
            </div>

            <div className="px-5 py-4 border-t flex justify-end gap-2">
              <button
                onClick={handleCancelConfirm}
                className="px-3 py-2 rounded-lg border border-gray-200 text-sm text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  setShowConfirm(false);
                  handleSave();
                }}
                disabled={saving || (!hasPendingLeaveChange && !hasPendingTask) || (pendingLeaveChange === true && !leaveType)}
                className="px-3 py-2 rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 disabled:opacity-60"
              >
                {saving ? 'Saving...' : 'Confirm'}
              </button>
            </div>
          </div>
        </div>
      )}

      {errorMessage && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="px-5 py-4 border-b bg-red-50">
              <h4 className="text-lg font-semibold text-red-800">Error</h4>
            </div>

            <div className="p-5 text-sm text-gray-700">
              {errorMessage}
            </div>

            <div className="px-5 py-4 border-t flex justify-end">
              <button
                onClick={() => setErrorMessage(null)}
                className="px-4 py-2 rounded-lg bg-red-600 text-white text-sm font-medium hover:bg-red-700"
              >
                OK
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Notifications Panel Modal */}
      {showNotificationsPanel && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full max-h-[80vh] overflow-hidden flex flex-col">
            <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
              <h2 className="text-xl font-semibold text-gray-800">Notifications</h2>
              <button
                onClick={() => setShowNotificationsPanel(false)}
                className="text-gray-500 hover:text-gray-700"
              >
                ✕
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-6">
              {notifications.length > 0 ? (
                <div className="space-y-3">
                  {notifications.map((notif) => (
                    <div
                      key={notif.id}
                      className={`p-4 rounded-lg border-l-4 ${
                        notif.type === 'success'
                          ? 'bg-green-50 border-green-500'
                          : notif.type === 'error'
                          ? 'bg-red-50 border-red-500'
                          : notif.type === 'warning'
                          ? 'bg-yellow-50 border-yellow-500'
                          : 'bg-blue-50 border-blue-500'
                      }`}
                    >
                      <p className="text-sm text-gray-800">{notif.message}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8">
                  <p className="text-gray-600">No notifications</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TaskTrackerDashboard;

