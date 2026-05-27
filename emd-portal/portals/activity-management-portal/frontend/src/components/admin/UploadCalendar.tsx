import React, { useEffect, useMemo, useState } from 'react';
import api from '../../api';

type HolidayMode = 'single' | 'multiple' | 'month' | 'monthly-sunday';
type HolidayType = 'Public' | 'School' | 'Custom';

type HolidayRecord = {
  id: number;
  mode: 'date' | 'month';
  holiday_name: string;
  holiday_type: HolidayType;
  holiday_date: string | null;
  month_year: string | null;
  start_date: string;
  end_date: string;
};

type HolidayEvent = {
  id: string;
  sourceId: number;
  date: string;
  holidayName: string;
  holidayType: HolidayType;
  color: string;
};

interface UploadCalendarProps {
  user: any;
}

const TYPE_CLASS: Record<HolidayType, string> = {
  Public: 'bg-red-100 text-red-700 border-red-200',
  School: 'bg-amber-100 text-amber-700 border-amber-200',
  Custom: 'bg-blue-100 text-blue-700 border-blue-200',
};

const TODAY = new Date();

export const UploadCalendar: React.FC<UploadCalendarProps> = ({ user }) => {
  const [viewYear, setViewYear] = useState(TODAY.getFullYear());
  const [viewMonth, setViewMonth] = useState(TODAY.getMonth() + 1);

  const [holidays, setHolidays] = useState<HolidayRecord[]>([]);
  const [events, setEvents] = useState<HolidayEvent[]>([]);
  const [loading, setLoading] = useState(false);

  const [mode, setMode] = useState<HolidayMode>('single');
  const [holidayName, setHolidayName] = useState('');
  const [holidayType, setHolidayType] = useState<HolidayType>('Public');
  const [singleDate, setSingleDate] = useState('');
  const [multiDateInput, setMultiDateInput] = useState('');
  const [multiDates, setMultiDates] = useState<string[]>([]);
  const [selectedMonth, setSelectedMonth] = useState(`${viewYear}-${String(viewMonth).padStart(2, '0')}`);

  const [selectedHolidayId, setSelectedHolidayId] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const isAllowed = (user?.email || '').toLowerCase() === 'vikas@surbhi.net';

  useEffect(() => {
    if (isAllowed) {
      loadHolidays(viewMonth, viewYear);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [viewMonth, viewYear, isAllowed]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3000);
    return () => clearTimeout(timer);
  }, [toast]);

  const loadHolidays = async (month: number, year: number) => {
    try {
      setLoading(true);
      const data = await api.getUploadCalendarHolidays(month, year);
      setHolidays(data.holidays || []);
      setEvents(data.events || []);
    } catch (err: any) {
      setToast({ type: 'error', message: err?.response?.data?.error || 'Failed to load holidays' });
    } finally {
      setLoading(false);
    }
  };

  const selectedHoliday = useMemo(
    () => holidays.find((h) => h.id === selectedHolidayId) || null,
    [holidays, selectedHolidayId]
  );

  const eventMap = useMemo(() => {
    const map = new Map<string, HolidayEvent[]>();
    for (const event of events) {
      const list = map.get(event.date) || [];
      list.push(event);
      map.set(event.date, list);
    }
    return map;
  }, [events]);

  const monthLabel = useMemo(() => {
    const dt = new Date(viewYear, viewMonth - 1, 1);
    return dt.toLocaleString('en-IN', { month: 'long', year: 'numeric' });
  }, [viewMonth, viewYear]);

  const calendarCells = useMemo(() => {
    const first = new Date(viewYear, viewMonth - 1, 1);
    const daysInMonth = new Date(viewYear, viewMonth, 0).getDate();
    const startDay = first.getDay();

    const cells: Array<{ date: string | null; day: number | null }> = [];
    for (let i = 0; i < startDay; i++) cells.push({ date: null, day: null });

    for (let day = 1; day <= daysInMonth; day++) {
      const iso = `${viewYear}-${String(viewMonth).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      cells.push({ date: iso, day });
    }

    while (cells.length % 7 !== 0) cells.push({ date: null, day: null });
    return cells;
  }, [viewMonth, viewYear]);

  const resetForm = () => {
    setMode('single');
    setHolidayName('');
    setHolidayType('Public');
    setSingleDate('');
    setMultiDateInput('');
    setMultiDates([]);
    setSelectedHolidayId(null);
    setSelectedMonth(`${viewYear}-${String(viewMonth).padStart(2, '0')}`);
  };

  const onSelectHoliday = (holidayId: number) => {
    const record = holidays.find((h) => h.id === holidayId);
    if (!record) return;

    setSelectedHolidayId(record.id);
    setHolidayName(record.holiday_name);
    setHolidayType(record.holiday_type);

    if (record.mode === 'month') {
      setMode('month');
      setSelectedMonth(record.month_year || `${viewYear}-${String(viewMonth).padStart(2, '0')}`);
      setSingleDate('');
      setMultiDates([]);
    } else {
      setMode('single');
      setSingleDate(record.holiday_date || '');
      setMultiDates([]);
      setSelectedMonth(`${viewYear}-${String(viewMonth).padStart(2, '0')}`);
    }
  };

  const addMultiDate = () => {
    if (!multiDateInput) return;
    if (!multiDates.includes(multiDateInput)) {
      setMultiDates((prev) => [...prev, multiDateInput].sort());
    }
    setMultiDateInput('');
  };

  const removeMultiDate = (date: string) => {
    setMultiDates((prev) => prev.filter((d) => d !== date));
  };

  const handleAdd = async () => {
    try {
      setBusy(true);

      if (!holidayName.trim()) {
        setToast({ type: 'error', message: 'Holiday name is required' });
        return;
      }

      if (mode === 'single' && !singleDate) {
        setToast({ type: 'error', message: 'Please select a date' });
        return;
      }

      if (mode === 'multiple' && multiDates.length === 0) {
        setToast({ type: 'error', message: 'Please add at least one date' });
        return;
      }

      if ((mode === 'month' || mode === 'monthly-sunday') && !selectedMonth) {
        setToast({ type: 'error', message: 'Please select a month' });
        return;
      }

      if (mode === 'month' || mode === 'monthly-sunday') {
        const [year, month] = selectedMonth.split('-').map(Number);
        await api.createUploadCalendarHoliday({
          mode,
          holidayName,
          holidayType,
          year,
          month,
        });
      } else {
        const dates = mode === 'single' ? [singleDate] : multiDates;
        await api.createUploadCalendarHoliday({
          mode,
          holidayName,
          holidayType,
          dates,
        });
      }

      await loadHolidays(viewMonth, viewYear);
      setToast({ type: 'success', message: 'Holiday added successfully' });
      resetForm();
    } catch (err: any) {
      setToast({ type: 'error', message: err?.response?.data?.error || 'Failed to add holiday' });
    } finally {
      setBusy(false);
    }
  };

  const handleEdit = async () => {
    if (!selectedHolidayId) {
      setToast({ type: 'error', message: 'Select a holiday from calendar to edit' });
      return;
    }

    try {
      setBusy(true);

      if (mode === 'month') {
        const [year, month] = selectedMonth.split('-').map(Number);
        await api.updateUploadCalendarHoliday(selectedHolidayId, {
          holidayName,
          holidayType,
          year,
          month,
        });
      } else {
        await api.updateUploadCalendarHoliday(selectedHolidayId, {
          holidayName,
          holidayType,
          holidayDate: singleDate,
        });
      }

      await loadHolidays(viewMonth, viewYear);
      setToast({ type: 'success', message: 'Holiday updated successfully' });
      resetForm();
    } catch (err: any) {
      setToast({ type: 'error', message: err?.response?.data?.error || 'Failed to update holiday' });
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    if (!selectedHolidayId) {
      setToast({ type: 'error', message: 'Select a holiday from calendar to delete' });
      return;
    }

    if (!window.confirm('Are you sure you want to delete this holiday?')) return;

    try {
      setBusy(true);
      await api.deleteUploadCalendarHoliday(selectedHolidayId);
      await loadHolidays(viewMonth, viewYear);
      setToast({ type: 'success', message: 'Holiday deleted successfully' });
      resetForm();
    } catch (err: any) {
      setToast({ type: 'error', message: err?.response?.data?.error || 'Failed to delete holiday' });
    } finally {
      setBusy(false);
    }
  };

  const prevMonth = () => {
    if (viewMonth === 1) {
      setViewMonth(12);
      setViewYear((y) => y - 1);
      return;
    }
    setViewMonth((m) => m - 1);
  };

  const nextMonth = () => {
    if (viewMonth === 12) {
      setViewMonth(1);
      setViewYear((y) => y + 1);
      return;
    }
    setViewMonth((m) => m + 1);
  };

  if (!isAllowed) {
    return (
      <div className="p-6">
        <div className="bg-white rounded-xl border border-red-200 p-6 text-red-600 font-semibold">
          Access denied. Upload Calendar is only available for vikas@surbhi.net
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 bg-gray-50 min-h-screen space-y-4">
      {toast && (
        <div
          className={`rounded-lg px-4 py-3 text-sm font-medium ${
            toast.type === 'success' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
          }`}
        >
          {toast.message}
        </div>
      )}

      <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm">
        <h2 className="text-xl font-bold text-gray-800 mb-4">Upload Calendar</h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-3">
          <div>
            <label className="text-sm font-semibold text-gray-700">Mode</label>
            <select
              className="w-full mt-1 border border-gray-300 rounded-lg px-3 py-2"
              value={mode}
              onChange={(e) => setMode(e.target.value as HolidayMode)}
            >
              <option value="single">Single date</option>
              <option value="multiple">Multiple dates</option>
              <option value="month">Full month</option>
              <option value="monthly-sunday">Each month Sunday</option>
            </select>
          </div>

          <div>
            <label className="text-sm font-semibold text-gray-700">Holiday Name</label>
            <input
              className="w-full mt-1 border border-gray-300 rounded-lg px-3 py-2"
              value={holidayName}
              onChange={(e) => setHolidayName(e.target.value)}
              placeholder="Enter holiday name"
            />
          </div>

          <div>
            <label className="text-sm font-semibold text-gray-700">Holiday Type</label>
            <select
              className="w-full mt-1 border border-gray-300 rounded-lg px-3 py-2"
              value={holidayType}
              onChange={(e) => setHolidayType(e.target.value as HolidayType)}
            >
              <option value="Public">Public</option>
              <option value="School">School</option>
              <option value="Custom">Custom</option>
            </select>
          </div>
        </div>

        {mode === 'single' && (
          <div className="mb-3">
            <label className="text-sm font-semibold text-gray-700">Date</label>
            <input
              type="date"
              className="w-full md:w-64 mt-1 border border-gray-300 rounded-lg px-3 py-2"
              value={singleDate}
              onChange={(e) => setSingleDate(e.target.value)}
            />
          </div>
        )}

        {mode === 'multiple' && (
          <div className="mb-3">
            <label className="text-sm font-semibold text-gray-700">Add Dates</label>
            <div className="flex gap-2 mt-1">
              <input
                type="date"
                className="border border-gray-300 rounded-lg px-3 py-2"
                value={multiDateInput}
                onChange={(e) => setMultiDateInput(e.target.value)}
              />
              <button
                onClick={addMultiDate}
                className="px-3 py-2 rounded-lg bg-indigo-600 text-white hover:bg-indigo-700"
                type="button"
              >
                Add Date
              </button>
            </div>
            <div className="flex flex-wrap gap-2 mt-2">
              {multiDates.map((d) => (
                <button
                  key={d}
                  onClick={() => removeMultiDate(d)}
                  type="button"
                  className="px-2 py-1 text-xs rounded-full bg-indigo-100 text-indigo-700 border border-indigo-200"
                  title="Click to remove"
                >
                  {d} ✕
                </button>
              ))}
            </div>
          </div>
        )}

        {(mode === 'month' || mode === 'monthly-sunday') && (
          <div className="mb-3">
            <label className="text-sm font-semibold text-gray-700">Month</label>
            <input
              type="month"
              className="w-full md:w-64 mt-1 border border-gray-300 rounded-lg px-3 py-2"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
            />
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          <button
            onClick={handleAdd}
            disabled={busy}
            className="px-4 py-2 rounded-lg bg-green-600 text-white hover:bg-green-700 disabled:opacity-60"
          >
            Add Holiday
          </button>
          <button
            onClick={handleEdit}
            disabled={busy || !selectedHolidayId}
            className="px-4 py-2 rounded-lg bg-amber-500 text-white hover:bg-amber-600 disabled:opacity-60"
          >
            Edit Holiday
          </button>
          <button
            onClick={handleDelete}
            disabled={busy || !selectedHolidayId}
            className="px-4 py-2 rounded-lg bg-red-600 text-white hover:bg-red-700 disabled:opacity-60"
          >
            Delete Holiday
          </button>
          <button
            onClick={resetForm}
            className="px-4 py-2 rounded-lg bg-gray-200 text-gray-700 hover:bg-gray-300"
            type="button"
          >
            Clear
          </button>
        </div>

        {selectedHoliday && (
          <p className="text-xs text-gray-500 mt-3">
            Selected: {selectedHoliday.holiday_name} ({selectedHoliday.holiday_type})
          </p>
        )}
      </div>

      <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h3 className="text-lg font-semibold text-gray-800">{monthLabel}</h3>
            <p className="text-sm text-gray-500">Click a holiday to edit or delete</p>
          </div>
          <div className="flex gap-2">
            <button onClick={prevMonth} className="px-3 py-2 rounded-lg border border-gray-300 hover:bg-gray-100">◀</button>
            <button onClick={nextMonth} className="px-3 py-2 rounded-lg border border-gray-300 hover:bg-gray-100">▶</button>
          </div>
        </div>

        <div className="flex gap-3 text-xs mb-4 flex-wrap">
          <span className="px-2 py-1 rounded-full bg-red-100 text-red-700 border border-red-200">Public</span>
          <span className="px-2 py-1 rounded-full bg-amber-100 text-amber-700 border border-amber-200">School</span>
          <span className="px-2 py-1 rounded-full bg-blue-100 text-blue-700 border border-blue-200">Custom</span>
        </div>

        {loading ? (
          <div className="py-10 text-center text-gray-500">Loading calendar...</div>
        ) : (
          <>
            <div className="grid grid-cols-7 gap-2 text-xs font-semibold text-gray-500 mb-2">
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
                <div key={day} className="text-center py-1">{day}</div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-2">
              {calendarCells.map((cell, idx) => {
                const dayEvents = cell.date ? eventMap.get(cell.date) || [] : [];
                return (
                  <div
                    key={idx}
                    className={`min-h-24 border rounded-lg p-2 ${cell.date ? 'bg-white border-gray-200' : 'bg-gray-50 border-gray-100'}`}
                  >
                    {cell.day && <div className="text-sm font-semibold text-gray-700 mb-1">{cell.day}</div>}
                    <div className="space-y-1">
                      {dayEvents.map((ev) => (
                        <button
                          key={ev.id}
                          title={`${ev.holidayName} (${ev.holidayType})`}
                          onClick={() => onSelectHoliday(ev.sourceId)}
                          className={`w-full text-left px-2 py-1 text-[11px] rounded border ${TYPE_CLASS[ev.holidayType]} hover:opacity-80`}
                          type="button"
                        >
                          {ev.holidayName}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default UploadCalendar;
