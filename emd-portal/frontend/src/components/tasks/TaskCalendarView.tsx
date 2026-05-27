import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon } from 'lucide-react';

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
}

interface Meeting {
  id: number;
  title: string;
  date: string;
  time: string;
}

interface Event {
  id: number;
  title: string;
  date: string;
}

interface Leave {
  id: number;
  user_id: number;
  start_date: string;
  end_date: string;
  type: string;
}

interface TaskCalendarViewProps {
  tasks: Task[];
  meetings?: Meeting[];
  events?: Event[];
  leaves?: Leave[];
  onDateClick?: (date: Date) => void;
}

export const TaskCalendarView: React.FC<TaskCalendarViewProps> = ({ 
  tasks, 
  meetings = [], 
  events = [], 
  leaves = [],
  onDateClick 
}) => {
  const [currentDate, setCurrentDate] = useState(new Date());

  const getDaysInMonth = (date: Date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    return new Date(year, month + 1, 0).getDate();
  };

  const getFirstDayOfMonth = (date: Date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    return new Date(year, month, 1).getDay();
  };

  const previousMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
  };

  const nextMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));
  };

  const isToday = (day: number) => {
    const today = new Date();
    return (
      day === today.getDate() &&
      currentDate.getMonth() === today.getMonth() &&
      currentDate.getFullYear() === today.getFullYear()
    );
  };

  const isPastDate = (day: number) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const checkDate = new Date(currentDate.getFullYear(), currentDate.getMonth(), day);
    checkDate.setHours(0, 0, 0, 0);
    return checkDate < today;
  };

  const isFutureDate = (day: number) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const checkDate = new Date(currentDate.getFullYear(), currentDate.getMonth(), day);
    checkDate.setHours(0, 0, 0, 0);
    return checkDate > today;
  };

  const getDateActivities = (day: number) => {
    const dateStr = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

    const dayTasks = tasks.filter(task =>
      (task.due_date && task.due_date.startsWith(dateStr)) ||
      (task.assigned_date && task.assigned_date.startsWith(dateStr))
    );
    
    const dayMeetings = meetings.filter(meeting => 
      meeting.date && meeting.date.startsWith(dateStr)
    );
    
    const dayEvents = events.filter(event => 
      event.date && event.date.startsWith(dateStr)
    );
    // Distinct console log for production debugging
    // eslint-disable-next-line no-console
    console.log('CALENDAR_GETDATEACTIVITIES', { dateStr, tasks: dayTasks.map(t => t.id), meetings: dayMeetings.map(m => m.id), events: dayEvents.map(e => e.id) });
    
    return {
      tasks: dayTasks,
      meetings: dayMeetings,
      events: dayEvents,
      count: dayTasks.length + dayMeetings.length + dayEvents.length
    };
  };

  const isLeaveDate = (day: number) => {
    const dateStr = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    return leaves.some(leave => {
      const leaveStart = new Date(leave.start_date);
      const leaveEnd = new Date(leave.end_date);
      const checkDate = new Date(dateStr);
      return checkDate >= leaveStart && checkDate <= leaveEnd;
    });
  };

  const isWeekOff = (day: number) => {
    const date = new Date(currentDate.getFullYear(), currentDate.getMonth(), day);
    const dayOfWeek = date.getDay(); // 0 = Sunday, 1 = Monday, ..., 6 = Saturday
    
    // Check if it's Sunday (0)
    if (dayOfWeek === 0) {
      return true;
    }
    
    // Check if it's second Saturday of the month
    if (dayOfWeek === 6) { // Saturday
      // Calculate which Saturday of the month this is
      // Formula: Math.floor((day - 1) / 7) + 1
      const saturdaySequence = Math.floor((day - 1) / 7) + 1;
      return saturdaySequence === 2;
    }
    
    return false;
  };

  const getDateCellClass = (day: number) => {
    const activities = getDateActivities(day);
    const hasActivity = activities.count > 0;
    const isLeave = isLeaveDate(day);
    const weekOff = isWeekOff(day);
    const past = isPastDate(day);
    const future = isFutureDate(day);

    let bgColor = 'bg-white';
    let textColor = 'text-gray-900';
    let borderColor = 'border-gray-200';

    if (weekOff) {
      bgColor = 'bg-yellow-100';
      textColor = 'text-yellow-900';
      borderColor = 'border-yellow-300';
    } else if (isLeave) {
      bgColor = 'bg-orange-100';
      textColor = 'text-orange-900';
      borderColor = 'border-orange-300';
    } else if (hasActivity) {
      bgColor = 'bg-green-100';
      textColor = 'text-green-900';
      borderColor = 'border-green-300';
    } else if (past) {
      bgColor = 'bg-red-50';
      textColor = 'text-red-700';
      borderColor = 'border-red-200';
    } else if (future) {
      bgColor = 'bg-gray-50';
      textColor = 'text-gray-500';
      borderColor = 'border-gray-200';
    }

    return `${bgColor} ${textColor} ${borderColor}`;
  };

  const getActivityIndicators = (day: number) => {
    const activities = getDateActivities(day);
    const indicators = [];

    if (activities.tasks.length > 0) {
      indicators.push({ label: 'T', color: 'bg-blue-500', title: `${activities.tasks.length} Task(s)` });
    }
    if (activities.meetings.length > 0) {
      indicators.push({ label: 'M', color: 'bg-purple-500', title: `${activities.meetings.length} Meeting(s)` });
    }
    if (activities.events.length > 0) {
      indicators.push({ label: 'E', color: 'bg-indigo-500', title: `${activities.events.length} Event(s)` });
    }

    return indicators;
  };

  const daysInMonth = getDaysInMonth(currentDate);
  const firstDayOfMonth = getFirstDayOfMonth(currentDate);
  const monthName = currentDate.toLocaleString('default', { month: 'long', year: 'numeric' });

  const days = [];
  for (let i = 0; i < firstDayOfMonth; i++) {
    days.push(null);
  }
  for (let i = 1; i <= daysInMonth; i++) {
    days.push(i);
  }

  return (
    <div className="bg-white rounded-lg shadow-sm p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
          <CalendarIcon className="w-6 h-6" />
          {monthName}
        </h2>
        <div className="flex gap-2">
          <button
            onClick={previousMonth}
            className="p-2 hover:bg-gray-100 rounded-lg transition"
            title="Previous Month"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            onClick={nextMonth}
            className="p-2 hover:bg-gray-100 rounded-lg transition"
            title="Next Month"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap gap-4 mb-4 text-sm">
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 bg-green-100 border border-green-300 rounded"></div>
          <span className="text-gray-700">Has Activity</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 bg-yellow-100 border border-yellow-300 rounded"></div>
          <span className="text-gray-700">Week Off</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 bg-orange-100 border border-orange-300 rounded"></div>
          <span className="text-gray-700">Leave</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 bg-red-50 border border-red-200 rounded"></div>
          <span className="text-gray-700">Past (No Activity)</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 bg-gray-50 border border-gray-200 rounded"></div>
          <span className="text-gray-700">Future (No Activity)</span>
        </div>
      </div>

      {/* Calendar Grid */}
      <div className="grid grid-cols-7 gap-1">
        {/* Day headers */}
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
          <div
            key={day}
            className="text-center font-semibold text-gray-600 py-2 text-sm"
          >
            {day}
          </div>
        ))}

        {/* Date cells */}
        {days.map((day, index) => (
          <div
            key={index}
            className={`
              min-h-[100px] p-2 border rounded-lg transition-all duration-200
              ${day ? getDateCellClass(day) : 'bg-gray-50 border-transparent'}
              ${day && 'hover:shadow-md hover:scale-105 cursor-pointer'}
              ${isToday(day || 0) ? 'ring-2 ring-blue-500' : ''}
            `}
            onClick={() => day && onDateClick && onDateClick(new Date(currentDate.getFullYear(), currentDate.getMonth(), day))}
          >
            {day && (
              <div className="h-full flex flex-col">
                {/* Date number */}
                <div className="font-semibold text-sm mb-1">
                  {day}
                </div>

                {/* Activity indicators */}
                <div className="flex flex-wrap gap-1 mt-auto">
                  {getActivityIndicators(day).map((indicator, idx) => (
                    <div
                      key={idx}
                      className={`${indicator.color} text-white text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center`}
                      title={indicator.title}
                    >
                      {indicator.label}
                    </div>
                  ))}
                </div>

                {/* Week Off indicator */}
                {isWeekOff(day) && (
                  <div className="text-xs font-semibold text-yellow-700 mt-1">
                    Week Off
                  </div>
                )}

                {/* Leave indicator */}
                {isLeaveDate(day) && (
                  <div className="text-xs font-semibold text-orange-700 mt-1">
                    Leave
                  </div>
                )}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Mobile responsive note */}
      <div className="mt-4 text-xs text-gray-500 text-center md:hidden">
        Tap on a date to view details
      </div>
    </div>
  );
};
