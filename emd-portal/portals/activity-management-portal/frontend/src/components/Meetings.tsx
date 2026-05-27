import React, { useEffect, useState } from 'react';
import api from '../api';
import { Plus, Edit2, Trash2, Calendar, Phone, Mail } from 'lucide-react';

interface Meeting {
  id: number;
  organizer_id: number;
  client_name: string;
  client_email: string;
  client_phone: string;
  meeting_date: string;
  duration_minutes: number;
  agenda: string;
  meeting_notes: string;
  outcome: string;
  follow_up_date: string;
  status: 'scheduled' | 'completed' | 'cancelled' | 'rescheduled';
  location: string;
  meeting_link: string;
}

export const Meetings: React.FC = () => {
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [filter, setFilter] = useState({ status: '' });
  const [formData, setFormData] = useState({
    client_name: '',
    client_email: '',
    client_phone: '',
    meeting_date: '',
    duration_minutes: 30,
    agenda: '',
    meeting_notes: '',
    outcome: '',
    follow_up_date: '',
    status: 'scheduled' as const,
    location: '',
    meeting_link: ''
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
      const userData = await api.getCurrentUser();
      setUser(userData);
    } catch (err) {
    }
  };

  const fetchMeetings = async () => {
    try {
      setLoading(true);
      const filters: any = {};
      if (filter.status) filters.status = filter.status;
      
      const data = await api.getUserMeetings(user.id, filters);
      setMeetings(data);
      setError(null);
    } catch (err) {
      setError('Failed to load meetings');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingId) {
        await api.updateMeeting(editingId, formData);
      } else {
        await api.createMeeting(formData);
      }
      resetForm();
      fetchMeetings();
    } catch (err) {
      setError('Failed to save meeting');
    }
  };

  const handleDelete = async (id: number) => {
    if (confirm('Are you sure you want to delete this meeting?')) {
      try {
        await api.deleteMeeting(id);
        fetchMeetings();
      } catch (err) {
        setError('Failed to delete meeting');
      }
    }
  };

  const handleEdit = (meeting: Meeting) => {
    setFormData({
      client_name: meeting.client_name,
      client_email: meeting.client_email,
      client_phone: meeting.client_phone,
      meeting_date: meeting.meeting_date,
      duration_minutes: meeting.duration_minutes,
      agenda: meeting.agenda,
      meeting_notes: meeting.meeting_notes,
      outcome: meeting.outcome,
      follow_up_date: meeting.follow_up_date,
      status: (meeting.status as any) || 'scheduled',
      location: meeting.location,
      meeting_link: meeting.meeting_link
    });
    setEditingId(meeting.id);
    setShowForm(true);
  };

  const resetForm = () => {
    setFormData({
      client_name: '',
      client_email: '',
      client_phone: '',
      meeting_date: '',
      duration_minutes: 30,
      agenda: '',
      meeting_notes: '',
      outcome: '',
      follow_up_date: '',
      status: 'scheduled',
      location: '',
      meeting_link: ''
    });
    setShowForm(false);
    setEditingId(null);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'scheduled':
        return 'bg-blue-100 text-blue-800';
      case 'completed':
        return 'bg-green-100 text-green-800';
      case 'cancelled':
        return 'bg-red-100 text-red-800';
      case 'rescheduled':
        return 'bg-orange-100 text-orange-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  if (loading || !user) {
    return <div className="p-6 text-center text-gray-500">Loading meetings...</div>;
  }

  return (
    <div className="p-6 bg-gray-50 min-h-screen">
      <div className="max-w-7xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-3xl font-bold text-gray-800">Meetings</h1>
          <button
            onClick={() => {
              setShowForm(!showForm);
              resetForm();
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

        {/* Filter */}
        <div className="mb-6">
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
              {editingId ? 'Edit Meeting' : 'Schedule New Meeting'}
            </h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <input
                  type="text"
                  placeholder="Client Name"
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
                <input
                  type="datetime-local"
                  value={formData.meeting_date}
                  onChange={(e) => setFormData({ ...formData, meeting_date: e.target.value })}
                  required
                  className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <input
                  type="number"
                  placeholder="Duration (minutes)"
                  value={formData.duration_minutes}
                  onChange={(e) => setFormData({ ...formData, duration_minutes: parseInt(e.target.value) })}
                  className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <input
                  type="text"
                  placeholder="Location"
                  value={formData.location}
                  onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                  className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <input
                  type="url"
                  placeholder="Meeting Link"
                  value={formData.meeting_link}
                  onChange={(e) => setFormData({ ...formData, meeting_link: e.target.value })}
                  className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <textarea
                placeholder="Agenda"
                value={formData.agenda}
                onChange={(e) => setFormData({ ...formData, agenda: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 h-20"
              />

              {editingId && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
                  <input
                    type="date"
                    placeholder="Follow-up Date"
                    value={formData.follow_up_date}
                    onChange={(e) => setFormData({ ...formData, follow_up_date: e.target.value })}
                    className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              )}

              {editingId && (
                <>
                  <textarea
                    placeholder="Meeting Notes"
                    value={formData.meeting_notes}
                    onChange={(e) => setFormData({ ...formData, meeting_notes: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 h-20"
                  />
                  <textarea
                    placeholder="Outcome"
                    value={formData.outcome}
                    onChange={(e) => setFormData({ ...formData, outcome: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 h-20"
                  />
                </>
              )}

              <div className="flex gap-2">
                <button
                  type="submit"
                  className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                >
                  {editingId ? 'Update' : 'Schedule'} Meeting
                </button>
                <button
                  type="button"
                  onClick={resetForm}
                  className="px-6 py-2 bg-gray-300 text-gray-700 rounded-lg hover:bg-gray-400"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Meetings List */}
        <div className="space-y-3">
          {meetings.length > 0 ? (
            meetings.map((meeting) => (
              <div
                key={meeting.id}
                className="bg-white rounded-lg shadow-sm p-4 hover:shadow-md transition"
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <h3 className="font-semibold text-gray-800 text-lg">{meeting.client_name}</h3>
                    <p className="text-gray-600 mt-1">{meeting.agenda}</p>
                    <div className="flex flex-wrap gap-4 mt-3 text-sm text-gray-600">
                      <div className="flex items-center gap-1">
                        <Calendar className="w-4 h-4" />
                        {new Date(meeting.meeting_date).toLocaleString()}
                      </div>
                      {meeting.client_email && (
                        <div className="flex items-center gap-1">
                          <Mail className="w-4 h-4" />
                          {meeting.client_email}
                        </div>
                      )}
                      {meeting.client_phone && (
                        <div className="flex items-center gap-1">
                          <Phone className="w-4 h-4" />
                          {meeting.client_phone}
                        </div>
                      )}
                    </div>
                    {meeting.location && (
                      <div className="text-sm text-gray-600 mt-2">📍 {meeting.location}</div>
                    )}
                    <span className={`inline-block text-xs font-semibold px-3 py-1 rounded mt-3 ${getStatusColor(meeting.status)}`}>
                      {meeting.status}
                    </span>
                  </div>
                  <div className="flex gap-2 ml-4">
                    <button
                      onClick={() => handleEdit(meeting)}
                      className="p-2 text-blue-600 hover:bg-blue-50 rounded"
                    >
                      <Edit2 className="w-5 h-5" />
                    </button>
                    <button
                      onClick={() => handleDelete(meeting.id)}
                      className="p-2 text-red-600 hover:bg-red-50 rounded"
                    >
                      <Trash2 className="w-5 h-5" />
                    </button>
                  </div>
                </div>
              </div>
            ))
          ) : (
            <div className="text-center py-8 text-gray-500">No meetings found. Schedule one to get started!</div>
          )}
        </div>
      </div>
    </div>
  );
};
