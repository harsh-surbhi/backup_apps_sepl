import axios, { AxiosInstance } from 'axios';

const API_BASE_URL = '/api/tasktracker';

class TaskTrackerAPI {
  private client: AxiosInstance;

  constructor() {
    this.client = axios.create({
      baseURL: API_BASE_URL,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    // Add main token to requests for authentication
    this.client.interceptors.request.use((config) => {
      const token = localStorage.getItem('token');
      console.log('TaskTrackerAPI request - Token available:', !!token);
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
      return config;
    });

    // Handle errors - don't redirect, just reject
    this.client.interceptors.response.use(
      (response) => response,
      (error) => {
        // Don't redirect on 401 - let the component handle it
        return Promise.reject(error);
      }
    );
  }

  // Auth endpoints
  async getCurrentUser() {
    const response = await this.client.get('/auth/me');
    return response.data;
  }

  // Dashboard
  async getDashboard() {
    const response = await this.client.get('/reports/dashboard');
    return response.data;
  }

  // Tasks endpoints
  async getUserTasks(userId: number, filters?: any) {
    // Add cache-busting parameter to force fresh data
    const params = { ...filters, _t: Date.now() };
    const response = await this.client.get(`/tasks/user/${userId}`, { params });
    return response.data;
  }

  async getAdminUserTasks(userId: number | string, filters?: any) {
    const response = await this.client.get(`/admin/tasks/user/${userId}`, { params: filters });
    return response.data;
  }

  async getAdminUserMeetings(userId: number | string, filters?: any) {
    const response = await this.client.get(`/admin/meetings/user/${userId}`, { params: filters });
    return response.data;
  }

  async getAdminUserLeaves(userId: number | string, filters?: any) {
    const response = await this.client.get(`/admin/leaves/user/${userId}`, { params: filters });
    return response.data;
  }

  async getTask(id: number) {
    const response = await this.client.get(`/tasks/${id}`);
    return response.data;
  }

  async createTask(data: any) {
    console.log('TaskTrackerAPI.createTask called with:', data);
    const payload = normalizeDatesForSend(data);
    const response = await this.client.post('/tasks', payload);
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

  // Task activity logs
  async getTaskActivity(taskId: number) {
    const response = await this.client.get(`/tasks/${taskId}/activity`);
    return response.data;
  }

  async addTaskActivity(taskId: number, description: string) {
    const response = await this.client.post(`/tasks/${taskId}/activity`, { description });
    return response.data;
  }

  // Meetings endpoints
  async getUserMeetings(userId: number, filters?: any) {
    // Add cache-busting parameter to force fresh data
    const params = { ...filters, _t: Date.now() };
    const response = await this.client.get(`/meetings/user/${userId}`, { params });
    return response.data;
  }

  async getMeeting(id: number) {
    const response = await this.client.get(`/meetings/${id}`);
    return response.data;
  }

  async createMeeting(data: any) {
    const payload = normalizeDatesForSend(data);
    const response = await this.client.post('/meetings', payload);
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

  // Meeting activity logs
  async getMeetingActivity(meetingId: number) {
    const response = await this.client.get(`/meetings/${meetingId}/activity`);
    return response.data;
  }

  async addMeetingActivity(meetingId: number, description: string) {
    const response = await this.client.post(`/meetings/${meetingId}/activity`, { description });
    return response.data;
  }

  // Reports endpoints
  async getReports(filters?: any) {
    const response = await this.client.get('/reports', { params: filters });
    return response.data;
  }

  // Leave dates endpoints
  async getUserLeaves(userId: number, filters?: any) {
    // Add cache-busting parameter to force fresh data
    const params = { ...filters, _t: Date.now() };
    const response = await this.client.get(`/leaves/user/${userId}`, { params });
    return response.data;
  }

  async markLeave(leave_date: string, leave_type: 'full_day' | 'half_day' = 'full_day') {
    const response = await this.client.post('/leaves', { leave_date, leave_type });
    return response.data;
  }

  async unmarkLeave(leave_date: string) {
    const response = await this.client.delete('/leaves', { data: { leave_date } });
    return response.data;
  }

  // Productivity ratings endpoints
  async saveRating(data: { user_id: number | string; rating_date: string; rating: number; notes?: string }) {
    const response = await this.client.post('/ratings', data);
    return response.data;
  }

  async getUserRatings(userId: number | string, filters?: { start_date?: string; end_date?: string }) {
    const response = await this.client.get(`/ratings/user/${userId}`, { params: filters });
    return response.data;
  }

  async getRatingForDate(userId: number | string, date: string) {
    const response = await this.client.get(`/ratings/user/${userId}/date/${date}`);
    return response.data;
  }

  async deleteRating(id: number) {
    const response = await this.client.delete(`/ratings/${id}`);
    return response.data;
  }
}

function pad(n: number) {
  return String(n).padStart(2, '0');
}

function normalizeDatesForSend(obj: any) {
  if (!obj || typeof obj !== 'object') return obj;
  const copy = { ...obj };
  const dateKeys = ['assigned_date', 'due_date', 'meeting_date', 'follow_up_date', 'rating_date', 'leave_date'];
  dateKeys.forEach((k) => {
    if (!copy[k]) return;
    try {
      if (copy[k] instanceof Date) {
        const d = copy[k] as Date;
        copy[k] = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
        return;
      }
      if (typeof copy[k] === 'string') {
        const s = copy[k] as string;
        if (s.indexOf('T') >= 0) {
          const d = new Date(s);
          if (!Number.isNaN(d.getTime())) {
            copy[k] = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
            return;
          }
        }
        copy[k] = s.slice(0, 10);
      }
    } catch (e) {
      // leave as-is
    }
  });
  return copy;
}

export default new TaskTrackerAPI();
