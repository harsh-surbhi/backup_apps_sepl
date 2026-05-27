import React, { useEffect, useState } from 'react';
import taskTrackerApi from '../../services/taskTrackerApi';
import { Plus, Edit2, Trash2, Calendar, Clock, User, MessageSquare, Send, ChevronDown, ChevronUp } from 'lucide-react';

interface Meeting {
  id: number;
  client_name: string;
  client_email: string;
  client_phone: string;
  meeting_date: string;
  duration_minutes: number;
  agenda: string;
  meeting_notes: string;
  outcome: string;
  location: string;
  meeting_link: string;
  follow_up_date: string;
  status: 'scheduled' | 'completed' | 'cancelled' | 'rescheduled';
}

interface Activity {
  id: number;
  user_id: number;
  user_name: string;
  activity_type: string;
  description: string;
  created_at: string;
}

export const TaskTrackerMeetings: React.FC = () => {
  const getTodayLocalDate = () => {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  };

  const getNowLocalDateTime = () => {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    const h = String(now.getHours()).padStart(2, '0');
    const min = String(now.getMinutes()).padStart(2, '0');
    return `${y}-${m}-${d}T${h}:${min}`;
  };

  const toDateTimeLocalInput = (value?: string) => {
    if (!value) return '';
    const s = String(value);
    const explicit = s.match(/^(\d{4}-\d{2}-\d{2})[T\s]?(\d{2}:\d{2})?/);
    if (explicit) {
      const datePart = explicit[1];
      const timePart = explicit[2] || '00:00';
      return `${datePart}T${timePart}`;
    }
    const d = new Date(s);
    if (Number.isNaN(d.getTime())) return '';
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    const h = String(d.getHours()).padStart(2, '0');
    const min = String(d.getMinutes()).padStart(2, '0');
    return `${y}-${m}-${day}T${h}:${min}`;
  };

  const toDateInput = (value?: string) => {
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

  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [expandedMeeting, setExpandedMeeting] = useState<number | null>(null);
  const [activities, setActivities] = useState<{ [key: number]: Activity[] }>({});
  const [newActivity, setNewActivity] = useState<{ [key: number]: string }>({});
  const [editingId, setEditingId] = useState<number | null>(null);
  const [filter, setFilter] = useState({ status: '' });
  const [formData, setFormData] = useState({
    client_name: '',
    client_email: '',
    client_phone: '',
    meeting_date: getNowLocalDateTime(),
    duration_minutes: 30,
    agenda: '',
    meeting_notes: '',
    outcome: '',
    location: '',
    meeting_link: '',
    follow_up_date: '',
    status: 'scheduled'
  });
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    loadUser();
  }, []);

  useEffect(() => {
    if (user) {
      fetchMeetings();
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

  const fetchMeetings = async () => {
    try {
      setLoading(true);
      const filters: any = {};
      if (filter.status) filters.status = filter.status;
      
      const data = await taskTrackerApi.getUserMeetings(user.id, filters);
      setMeetings(data);
      setError(null);
    } catch (err: any) {
      const errorMessage = err?.response?.data?.error || err?.message || 'Failed to load meetings';
      setError(errorMessage);
      console.error('Fetch meetings error:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validate dates - no past dates allowed
    const today = getTodayLocalDate();
    const meetingDate = formData.meeting_date.split('T')[0];
    const followUpDate = formData.follow_up_date ? formData.follow_up_date.split('T')[0] : null;
    
    if (meetingDate < today) {
      setError('Meeting date cannot be in the past. Please select today or a future date.');
      return;
    }
    
    if (followUpDate && followUpDate < today) {
      setError('Follow-up date cannot be in the past. Please select today or a future date.');
      return;
    }
    
    try {
      if (editingId) {
        await taskTrackerApi.updateMeeting(editingId, formData);
      } else {
        await taskTrackerApi.createMeeting(formData);
      }
      setFormData({
        client_name: '',
        client_email: '',
        client_phone: '',
        meeting_date: getNowLocalDateTime(),
        duration_minutes: 30,
        agenda: '',
        meeting_notes: '',
        outcome: '',
        location: '',
        meeting_link: '',
        follow_up_date: '',
        status: 'scheduled'
      });
      setShowForm(false);
      setEditingId(null);
      fetchMeetings();
      setError(null);
    } catch (err: any) {
      const errorMessage = err?.response?.data?.error || err?.message || 'Failed to save meeting';
      setError(errorMessage);
      console.error('Save meeting error:', err);
    }
  };

  const handleDelete = async (id: number) => {
    // eslint-disable-next-line no-restricted-globals
    if (window.confirm('Are you sure you want to delete this meeting?')) {
      try {
        await taskTrackerApi.deleteMeeting(id);
        fetchMeetings();
      } catch (err) {
        setError('Failed to delete meeting');
      }
    }
  };

  const toggleActivity = async (meetingId: number) => {
    if (expandedMeeting === meetingId) {
      setExpandedMeeting(null);
    } else {
      setExpandedMeeting(meetingId);
      if (!activities[meetingId]) {
        try {
          const data = await taskTrackerApi.getMeetingActivity(meetingId);
          setActivities({ ...activities, [meetingId]: data });
        } catch (err) {
          console.error('Failed to load activities:', err);
        }
      }
    }
  };

  const handleAddActivity = async (meetingId: number) => {
    const description = newActivity[meetingId];
    if (!description?.trim()) return;

    try {
      const activity = await taskTrackerApi.addMeetingActivity(meetingId, description);
      setActivities({
        ...activities,
        [meetingId]: [activity, ...(activities[meetingId] || [])]
      });
      setNewActivity({ ...newActivity, [meetingId]: '' });
    } catch (err) {
      console.error('Failed to add activity:', err);
    }
  };

  const handleEdit = (meeting: Meeting) => {
    setFormData({
      client_name: meeting.client_name,
      client_email: meeting.client_email || '',
      client_phone: meeting.client_phone || '',
      meeting_date: toDateTimeLocalInput(meeting.meeting_date),
      duration_minutes: meeting.duration_minutes,
      agenda: meeting.agenda || '',
      meeting_notes: meeting.meeting_notes || '',
      outcome: meeting.outcome || '',
      location: meeting.location || '',
      meeting_link: meeting.meeting_link || '',
      follow_up_date: toDateInput(meeting.follow_up_date),
      status: meeting.status
    });
    setEditingId(meeting.id);
    setShowForm(true);
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'completed':
        return <span className="px-3 py-1 bg-green-100 text-green-800 rounded-full text-sm">Completed</span>;
      case 'cancelled':
        return <span className="px-3 py-1 bg-red-100 text-red-800 rounded-full text-sm">Cancelled</span>;
      case 'rescheduled':
        return <span className="px-3 py-1 bg-orange-100 text-orange-800 rounded-full text-sm">Rescheduled</span>;
      default:
        return <span className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm">Scheduled</span>;
    }
  };

  if (loading || !user) {
    return <div className="p-6 text-center text-gray-500">Loading meetings...</div>;
  }

  return (
    <div className="p-6 bg-gray-50">
      <div className="max-w-7xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-3xl font-bold text-gray-800">Meetings</h1>
          <button
            onClick={() => {
              setShowForm(!showForm);
              setEditingId(null);
              setFormData({
                client_name: '',
                client_email: '',
                client_phone: '',
                meeting_date: getNowLocalDateTime(),
                duration_minutes: 30,
                agenda: '',
                meeting_notes: '',
                outcome: '',
                location: '',
                meeting_link: '',
                follow_up_date: '',
                status: 'scheduled'
              });
            }}
            className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
          >
            <Plus className="w-5 h-5" />
            New Meeting
          </button>
        </div>

        {error && (
          <div className="mb-4 p-4 bg-red-100 text-red-700 rounded-lg">{error}</div>
        )}

        {/* Filters */}
        <div className="flex gap-4 mb-6">
          <select
            value={filter.status}
            onChange={(e) => setFilter({ status: e.target.value })}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">All Status</option>
            <option value="scheduled">Scheduled</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
            <option value="rescheduled">Rescheduled</option>
          </select>
        </div>

        {/* Form */}
        {showForm && (
          <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
            <h2 className="text-xl font-semibold mb-4">
              {editingId ? 'Edit Meeting' : 'Create New Meeting'}
            </h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <input
                  type="text"
                  placeholder="Client Name *"
                  value={formData.client_name}
                  onChange={(e) => setFormData({ ...formData, client_name: e.target.value })}
                  required
                  className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <input
                  type="email"
                  placeholder="Client Email"
                  value={formData.client_email}
                  onChange={(e) => setFormData({ ...formData, client_email: e.target.value })}
                  className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <input
                  type="tel"
                  placeholder="Client Phone"
                  value={formData.client_phone}
                  onChange={(e) => setFormData({ ...formData, client_phone: e.target.value })}
                  className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <select
                  value={formData.status}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value as any })}
                  className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="scheduled">Scheduled</option>
                  <option value="completed">Completed</option>
                  <option value="cancelled">Cancelled</option>
                  <option value="rescheduled">Rescheduled</option>
                </select>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <input
                  type="datetime-local"
                  value={formData.meeting_date}
                  onChange={(e) => setFormData({ ...formData, meeting_date: e.target.value })}
                  min={getNowLocalDateTime()}
                  required
                  className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <input
                  type="number"
                  placeholder="Duration (minutes)"
                  value={formData.duration_minutes}
                  onChange={(e) => setFormData({ ...formData, duration_minutes: parseInt(e.target.value) })}
                  min="5"
                  className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <input
                  type="text"
                  placeholder="Location"
                  value={formData.location}
                  onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                  className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <input
                type="url"
                placeholder="Meeting Link (optional)"
                value={formData.meeting_link}
                onChange={(e) => setFormData({ ...formData, meeting_link: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />

              <textarea
                placeholder="Agenda"
                value={formData.agenda}
                onChange={(e) => setFormData({ ...formData, agenda: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 h-20"
              />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <textarea
                  placeholder="Meeting Notes"
                  value={formData.meeting_notes}
                  onChange={(e) => setFormData({ ...formData, meeting_notes: e.target.value })}
                  className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 h-20"
                />
                <textarea
                  placeholder="Outcome (optional)"
                  value={formData.outcome}
                  onChange={(e) => setFormData({ ...formData, outcome: e.target.value })}
                  className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 h-20"
                />
              </div>

              <input
                type="date"
                placeholder="Follow-up Date"
                value={formData.follow_up_date}
                onChange={(e) => setFormData({ ...formData, follow_up_date: e.target.value })}
                min={getTodayLocalDate()}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />

              <div className="flex gap-2">
                <button
                  type="submit"
                  className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                >
                  {editingId ? 'Update' : 'Create'} Meeting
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

        {/* Meetings List */}
        <div className="grid gap-4">
          {meetings.length === 0 ? (
            <div className="text-center py-12 bg-white rounded-lg">
              <Calendar className="w-12 h-12 text-gray-300 mx-auto mb-3" />
              <p className="text-gray-500">No meetings found</p>
            </div>
          ) : (
            meetings.map((meeting) => (
              <div key={meeting.id} className="bg-white rounded-lg shadow-sm p-6 hover:shadow-md transition">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex-1">
                    <h3 className="text-lg font-semibold text-gray-800">{meeting.client_name}</h3>
                    {meeting.agenda && (
                      <p className="text-gray-600 text-sm mt-1">{meeting.agenda}</p>
                    )}
                  </div>
                  {getStatusBadge(meeting.status)}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                  <div className="flex items-center gap-2 text-gray-600">
                    <Calendar className="w-5 h-5 text-blue-500" />
                    <span>{new Date(meeting.meeting_date).toLocaleString()}</span>
                  </div>
                  <div className="flex items-center gap-2 text-gray-600">
                    <Clock className="w-5 h-5 text-blue-500" />
                    <span>{meeting.duration_minutes} min</span>
                  </div>
                  {meeting.location && (
                    <div className="text-gray-600">
                      <span className="text-sm">{meeting.location}</span>
                    </div>
                  )}
                </div>

                {(meeting.client_email || meeting.client_phone) && (
                  <div className="mb-4">
                    <div className="flex items-center gap-2 text-gray-600">
                      <User className="w-5 h-5 text-blue-500" />
                      <span className="text-sm">
                        {meeting.client_email && <span>{meeting.client_email}</span>}
                        {meeting.client_email && meeting.client_phone && <span> | </span>}
                        {meeting.client_phone && <span>{meeting.client_phone}</span>}
                      </span>
                    </div>
                  </div>
                )}

                {(meeting.meeting_notes || meeting.outcome) && (
                  <div className="mb-4 p-3 bg-gray-50 rounded">
                    {meeting.meeting_notes && <p className="text-sm text-gray-600"><strong>Notes:</strong> {meeting.meeting_notes}</p>}
                    {meeting.outcome && <p className="text-sm text-gray-600 mt-2"><strong>Outcome:</strong> {meeting.outcome}</p>}
                  </div>
                )}

                {(meeting as any).updated_at && (
                  <div className="text-xs text-gray-400 mb-3">
                    Last updated: {new Date((meeting as any).updated_at).toLocaleString()}
                  </div>
                )}

                <div className="flex gap-2 mb-4">
                  <button
                    onClick={() => handleEdit(meeting)}
                    className="flex items-center gap-1 px-3 py-1 text-blue-600 hover:bg-blue-50 rounded"
                  >
                    <Edit2 className="w-4 h-4" />
                    Edit
                  </button>
                  <button
                    onClick={() => handleDelete(meeting.id)}
                    className="flex items-center gap-1 px-3 py-1 text-red-600 hover:bg-red-50 rounded"
                  >
                    <Trash2 className="w-4 h-4" />
                    Delete
                  </button>
                  <button
                    onClick={() => toggleActivity(meeting.id)}
                    className="flex items-center gap-1 px-3 py-1 text-purple-600 hover:bg-purple-50 rounded ml-auto"
                  >
                    {expandedMeeting === meeting.id ? (
                      <>
                        <ChevronUp className="w-4 h-4" />
                        <span>Hide Follow-ups</span>
                      </>
                    ) : (
                      <>
                        <MessageSquare className="w-4 h-4" />
                        <span>Follow-ups</span>
                      </>
                    )}
                  </button>
                </div>

                {/* Follow-up Updates Section */}
                {expandedMeeting === meeting.id && (
                  <div className="border-t pt-4 mt-4">
                    <h4 className="text-sm font-semibold text-gray-700 mb-3">Follow-up Updates</h4>
                    
                    {/* Add new activity */}
                    <div className="flex gap-2 mb-4">
                      <input
                        type="text"
                        value={newActivity[meeting.id] || ''}
                        onChange={(e) => setNewActivity({ ...newActivity, [meeting.id]: e.target.value })}
                        onKeyPress={(e) => {
                          if (e.key === 'Enter') {
                            handleAddActivity(meeting.id);
                          }
                        }}
                        placeholder="Add a follow-up update..."
                        className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                      />
                      <button
                        onClick={() => handleAddActivity(meeting.id)}
                        className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 flex items-center gap-2"
                      >
                        <Send className="w-4 h-4" />
                      </button>
                    </div>

                    {/* Activity list */}
                    <div className="space-y-2 max-h-64 overflow-y-auto">
                      {activities[meeting.id] && activities[meeting.id].length > 0 ? (
                        activities[meeting.id].map((activity) => (
                          <div key={activity.id} className="p-3 bg-gray-50 rounded-lg">
                            <p className="text-sm text-gray-800">{activity.description}</p>
                            <div className="flex items-center gap-2 mt-1 text-xs text-gray-500">
                              <span>{activity.user_name || 'Unknown User'}</span>
                              <span>•</span>
                              <span>{new Date(activity.created_at).toLocaleString()}</span>
                            </div>
                          </div>
                        ))
                      ) : (
                        <p className="text-sm text-gray-500 text-center py-4">No follow-up updates yet</p>
                      )}
                    </div>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
