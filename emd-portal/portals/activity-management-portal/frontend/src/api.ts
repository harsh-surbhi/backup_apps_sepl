import axios, { AxiosInstance } from 'axios';

const API_BASE_URL = process.env.VITE_API_URL || '/api/tasktracker';

class TaskTrackerAPI {
  private client: AxiosInstance;

  constructor() {
    this.client = axios.create({
      baseURL: API_BASE_URL,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    // Add token to requests
    this.client.interceptors.request.use((config) => {
      const token = localStorage.getItem('tt_token');
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
      return config;
    });

    // Handle 401 responses
    this.client.interceptors.response.use(
      (response) => response,
      (error) => {
        if (error.response?.status === 401) {
          localStorage.removeItem('tt_token');
          localStorage.removeItem('tt_user');
          window.location.href = '/tasktracker/login';
        }
        return Promise.reject(error);
      }
    );
  }

  // Auth endpoints
  async login(email: string) {
    const response = await this.client.post('/auth/login', { email });
    return response.data;
  }

  async ssoLogin(mainToken: string) {
    const response = await this.client.post('/auth/sso', {}, {
      headers: {
        Authorization: `Bearer ${mainToken}`,
      },
    });
    return response.data;
  }

  async getCurrentUser() {
    const response = await this.client.get('/auth/me');
    return response.data;
  }

  async getUsers() {
    const response = await this.client.get('/users');
    return response.data;
  }

  // Tasks endpoints
  async getTodayTasks() {
    const response = await this.client.get('/tasks/today');
    return response.data;
  }

  async getUserTasks(userId: number, filters?: { status?: string; priority?: string; dateFrom?: string; dateTo?: string }) {
    const response = await this.client.get(`/tasks/user/${userId}`, { params: filters });
    return response.data;
  }

  async getTask(id: number) {
    const response = await this.client.get(`/tasks/${id}`);
    return response.data;
  }

  async createTask(data: any) {
    const payload = normalizeDatesForSend(data);
    const response = await this.client.post('/tasks', payload);
    return response.data;
  }

  async getNotifications(userId: number) {
    const response = await this.client.get(`/notifications/user/${userId}`);
    return response.data;
  }

  async getUnreadCount(userId: number) {
    const response = await this.client.get(`/notifications/unread-count/${userId}`);
    return response.data;
  }

  async markNotificationRead(id: number) {
    const response = await this.client.put(`/notifications/${id}/mark-read`);
    return response.data;
  }

  async updateTask(id: number, data: any) {
    const payload = normalizeDatesForSend(data);
    const response = await this.client.put(`/tasks/${id}`, payload);
    return response.data;
  }

  async deleteTask(id: number) {
    const response = await this.client.delete(`/tasks/${id}`);
    return response.data;
  }

  // Meetings endpoints
  async getUpcomingMeetings() {
    const response = await this.client.get('/meetings/upcoming');
    return response.data;
  }

  async getUserMeetings(userId: number, filters?: { status?: string; dateFrom?: string; dateTo?: string }) {
    const response = await this.client.get(`/meetings/user/${userId}`, { params: filters });
    return response.data;
  }

  async getMeeting(id: number) {
    const response = await this.client.get(`/meetings/${id}`);
    return response.data;
  }

  async createMeeting(data: any) {
    const response = await this.client.post('/meetings', data);
    return response.data;
  }

  async updateMeeting(id: number, data: any) {
    const response = await this.client.put(`/meetings/${id}`, data);
    return response.data;
  }

  async deleteMeeting(id: number) {
    const response = await this.client.delete(`/meetings/${id}`);
    return response.data;
  }

  // Reports endpoints
  async getDashboard() {
    const response = await this.client.get('/reports/dashboard');
    return response.data;
  }

  async getActivityReport(filters?: { dateFrom?: string; dateTo?: string }) {
    const response = await this.client.get('/reports/activity-report', { params: filters });
    return response.data;
  }

  async getTeamReport(filters?: { dateFrom?: string; dateTo?: string }) {
    const response = await this.client.get('/reports/team-report', { params: filters });
    return response.data;
  }

  // Upload Calendar (holidays) endpoints
  async getUploadCalendarHolidays(month: number, year: number) {
    const response = await this.client.get('/upload-calendar/holidays', {
      params: { month, year },
    });
    return response.data;
  }

  async createUploadCalendarHoliday(payload: {
    mode: 'single' | 'multiple' | 'month' | 'monthly-sunday';
    holidayName: string;
    holidayType: 'Public' | 'School' | 'Custom';
    dates?: string[];
    month?: number;
    year?: number;
  }) {
    const response = await this.client.post('/upload-calendar/holidays', payload);
    return response.data;
  }

  async updateUploadCalendarHoliday(
    id: number,
    payload: {
      holidayName: string;
      holidayType: 'Public' | 'School' | 'Custom';
      holidayDate?: string;
      month?: number;
      year?: number;
    }
  ) {
    const response = await this.client.put(`/upload-calendar/holidays/${id}`, payload);
    return response.data;
  }

  async deleteUploadCalendarHoliday(id: number) {
    const response = await this.client.delete(`/upload-calendar/holidays/${id}`);
    return response.data;
  }
}

function pad(n: number) {
  return String(n).padStart(2, '0');
}

function normalizeDatesForSend(obj: any) {
  if (!obj || typeof obj !== 'object') return obj;
  const copy = { ...obj };
  const dateKeys = ['assigned_date', 'due_date', 'meeting_date', 'rating_date'];
  dateKeys.forEach((k) => {
    if (!copy[k]) return;
    try {
      // If it's a Date instance, use local components
      if (copy[k] instanceof Date) {
        const d = copy[k] as Date;
        copy[k] = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
        return;
      }
      // If it's a string with a T (ISO datetime), parse in browser (local tz) and format
      if (typeof copy[k] === 'string') {
        const s = copy[k] as string;
        if (s.indexOf('T') >= 0) {
          const d = new Date(s);
          if (!Number.isNaN(d.getTime())) {
            copy[k] = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
            return;
          }
        }
        // otherwise ensure we send only YYYY-MM-DD
        copy[k] = s.slice(0, 10);
      }
    } catch (e) {
      // fallback: leave as-is
    }
  });
  return copy;
}

export default new TaskTrackerAPI();
