import React, { useState } from 'react';
import { Search, Bell, Settings, Clock, Zap } from 'lucide-react';

interface HeaderProps {
  title: string;
  onSearch?: (query: string) => void;
  user?: any;
  unread?: number;
}

export const Header: React.FC<HeaderProps> = ({
  title,
  onSearch,
  user,
  unread = 0
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [showQuickStats, setShowQuickStats] = useState(false);

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const query = e.target.value;
    setSearchQuery(query);
    if (onSearch) {
      onSearch(query);
    }
  };

  const quickStats = [
    { icon: CheckCircle2, label: 'Tasks Today', value: '5', color: 'blue' },
    { icon: Zap, label: 'Streak', value: '12 days', color: 'yellow' },
    { icon: Clock, label: 'Avg Time', value: '2.5h', color: 'green' }
  ];

  return (
    <header className="sticky top-0 z-30 bg-white border-b border-gray-200 shadow-sm">
      <div className="px-4 sm:px-6 lg:px-8 py-3">
        <div className="flex items-center justify-between gap-4">
          {/* Left: Title & Breadcrumb */}
          <div className="flex-1 min-w-0">
            <h1 className="text-2xl font-bold text-gray-900">{title}</h1>
            <p className="text-sm text-gray-500 mt-1">
              Welcome back, {user?.firstName}! Keep crushing those tasks 💪
            </p>
          </div>

          {/* Right: Search, Stats, Notifications, Settings */}
          <div className="flex items-center gap-3">
            {/* Search */}
            <div className="relative hidden sm:block">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Search size={18} className="text-gray-400" />
              </div>
              <input
                type="text"
                placeholder="Search tasks..."
                value={searchQuery}
                onChange={handleSearchChange}
                className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent w-64 text-sm"
              />
            </div>

            {/* Quick Stats Button */}
            <button
              onClick={() => setShowQuickStats(!showQuickStats)}
              className="hidden md:flex items-center gap-2 px-3 py-2 rounded-lg bg-gradient-to-r from-blue-50 to-indigo-50 hover:from-blue-100 hover:to-indigo-100 transition-colors"
            >
              <Zap size={18} className="text-blue-600" />
              <span className="text-sm font-medium text-blue-900">Stats</span>
            </button>

            {/* Notifications */}
            <button className="relative p-2 rounded-lg hover:bg-gray-100 transition-colors">
              <Bell size={20} className="text-gray-600" />
              {unread > 0 && (
                <span className="absolute top-1 right-1 w-5 h-5 bg-red-500 text-white text-xs font-bold rounded-full flex items-center justify-center">
                  {unread > 9 ? '9+' : unread}
                </span>
              )}
            </button>

            {/* Settings */}
            <button className="p-2 rounded-lg hover:bg-gray-100 transition-colors">
              <Settings size={20} className="text-gray-600" />
            </button>
          </div>
        </div>

        {/* Quick Stats Dropdown */}
        {showQuickStats && (
          <div className="mt-4 grid grid-cols-3 gap-3 pb-4 border-t border-gray-200 pt-4">
            {quickStats.map((stat, idx) => {
              const Icon = stat.icon;
              const colorMap: any = {
                blue: 'from-blue-50 to-blue-100 text-blue-600',
                yellow: 'from-yellow-50 to-yellow-100 text-yellow-600',
                green: 'from-green-50 to-green-100 text-green-600'
              };

              return (
                <div
                  key={idx}
                  className={`p-4 rounded-lg bg-gradient-to-br ${colorMap[stat.color]} flex items-center gap-3`}
                >
                  <Icon size={24} />
                  <div>
                    <p className="text-xs font-medium opacity-75">{stat.label}</p>
                    <p className="text-lg font-bold">{stat.value}</p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </header>
  );
};

import { CheckCircle2 } from 'lucide-react';

export default Header;
