import React, { useState, useEffect } from 'react';
import api from './api';
import { Dashboard } from './components/Dashboard';
import { Tasks } from './components/Tasks';
import { Meetings } from './components/Meetings';
import Notifications from './components/Notifications';
import UploadCalendar from './components/admin/UploadCalendar';
import { BarChart3, CheckCircle, Calendar, LogOut, Home, Bell, Briefcase, Shield } from 'lucide-react';

type Page = 'dashboard' | 'tasks' | 'meetings' | 'reports' | 'admin' | 'organisation' | 'upload-calendar' | 'notifications';

export const App: React.FC = () => {
  const [currentPage, setCurrentPage] = useState<Page>('dashboard');
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [unread, setUnread] = useState<number>(0);
  const isEmbedded = (() => {
    const params = new URLSearchParams(window.location.search);
    const explicitEmbed = params.get('embed') === '1';
    const page = params.get('page');

    // Fallback: if running inside an iframe for upload-calendar, force embedded layout
    // so we don't render an extra sidebar/column inside Activity Management portal.
    const iframeEmbedFallback = window.self !== window.top && page === 'upload-calendar';
    return explicitEmbed || iframeEmbedFallback;
  })();

  useEffect(() => {
    const queryPage = new URLSearchParams(window.location.search).get('page');
    const allowedPages: Page[] = ['dashboard', 'tasks', 'meetings', 'reports', 'admin', 'organisation', 'upload-calendar', 'notifications'];
    if (queryPage && allowedPages.includes(queryPage as Page)) {
      setCurrentPage(queryPage as Page);
    }

    loadUser();
  }, []);

  useEffect(() => {
    let mounted = true;
    const fetchUnread = async () => {
      try {
        if (user?.id) {
          const res = await api.getUnreadCount(user.id);
          if (mounted) setUnread(res.unread || 0);
        }
      } catch (err) {
        // ignore
      }
    };

    fetchUnread();
    const iv = setInterval(fetchUnread, 30000);

    // refresh unread when notifications change (mark-read)
    const handler = () => { fetchUnread(); };
    window.addEventListener('notifications-updated', handler);

    return () => { mounted = false; clearInterval(iv); window.removeEventListener('notifications-updated', handler); };
  }, [user]);

  const loadUser = async () => {
    try {
      const token = localStorage.getItem('tt_token');
      if (!token) {
        const mainToken = localStorage.getItem('token');
        if (mainToken) {
          const response = await api.ssoLogin(mainToken);
          localStorage.setItem('tt_token', response.token);
          localStorage.setItem('tt_user', JSON.stringify(response.user));
          setUser(response.user);
          setLoading(false);
          return;
        }

        window.location.href = '/tasktracker/login';
        return;
      }

      const userData = await api.getCurrentUser();
      setUser(userData);
      setLoading(false);
    } catch (err) {
      localStorage.removeItem('tt_token');
      localStorage.removeItem('tt_user');
      window.location.href = '/tasktracker/login';
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('tt_token');
    localStorage.removeItem('tt_user');
    window.location.href = '/tasktracker/login';
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-gray-50">
        <div className="text-center">
          <div className="text-2xl font-bold text-gray-800 mb-4">Task Tracker</div>
          <div className="text-gray-500">Loading...</div>
        </div>
      </div>
    );
  }

  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: <BarChart3 className="w-5 h-5" /> },
    { id: 'tasks', label: 'Tasks', icon: <CheckCircle className="w-5 h-5" /> },
    { id: 'meetings', label: 'Meetings', icon: <Calendar className="w-5 h-5" /> }
  ];

  // Check if user is vikas@surbhi.net to show admin button
  const isVikas = user?.email?.toLowerCase() === 'vikas@surbhi.net';

  // Admin menu items for vikas only
  const adminMenuItems = isVikas ? [
    { id: 'admin', label: 'Admin', icon: <Shield className="w-5 h-5" /> },
    { id: 'organisation', label: 'Organisation', icon: <Briefcase className="w-5 h-5" /> },
    { id: 'upload-calendar', label: 'Upload Calendar', icon: <Calendar className="w-5 h-5" /> }
  ] : [];

  // Debug console logs
  console.log('Task Tracker App State:');
  console.log('User:', user);
  console.log('User Email:', user?.email);
  console.log('User Email (lowercase):', user?.email?.toLowerCase());
  console.log('isVikas:', isVikas);
  console.log('adminMenuItems:', adminMenuItems);
  console.log('menuItems:', menuItems);

  const renderMainContent = () => (
    <div className="flex-1 overflow-auto">
      {currentPage === 'dashboard' && <Dashboard />}
      {currentPage === 'tasks' && <Tasks />}
      {currentPage === 'meetings' && <Meetings />}
      {currentPage === 'notifications' && <Notifications />}
      {currentPage === 'admin' && <Dashboard showAdmin={true} />}
      {currentPage === 'organisation' && <Dashboard showOrganisation={true} />}
      {currentPage === 'upload-calendar' && <UploadCalendar user={user} />}
    </div>
  );

  if (isEmbedded) {
    return <div className="h-screen bg-gray-50">{renderMainContent()}</div>;
  }

  return (
    <div className="flex h-screen bg-gray-50">
      {/* Sidebar */}
      <div className="w-64 bg-gradient-to-b from-blue-600 to-blue-800 text-white transition-all duration-300 flex flex-col shadow-lg">
        {/* Logo Header */}
        <div className="p-4 border-b border-blue-500">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-white rounded-lg flex items-center justify-center">
              <CheckCircle className="w-6 h-6 text-blue-600" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-white">Task Tracker</h1>
              <p className="text-xs text-blue-200">Project Management</p>
            </div>
          </div>
        </div>

        <nav className="flex-1 p-4 space-y-2">
          {menuItems.map((item) => (
            <button
              key={item.id}
              onClick={() => setCurrentPage(item.id as Page)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition ${
                currentPage === item.id
                  ? 'bg-blue-500 text-white'
                  : 'text-blue-100 hover:bg-blue-500'
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}

          {/* Admin Buttons - only for vikas@surbhi.net */}
          {adminMenuItems.map((item) => (
            <button
              key={item.id}
              onClick={() => setCurrentPage(item.id as Page)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition ${
                currentPage === item.id
                  ? 'bg-blue-500 text-white'
                  : 'text-blue-100 hover:bg-blue-500'
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}

          {/* Separator */}
          <div className="my-4 border-t border-blue-400"></div>

          {/* Home Button */}
          <button
            onClick={() => {
              window.parent.location.href = '/?page=dashboard';
            }}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-lg transition text-blue-100 hover:bg-blue-500"
          >
            <Home className="w-5 h-5" />
            <span>Home</span>
          </button>

          {/* Notifications Button */}
          <button
            onClick={() => setCurrentPage('notifications')}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-lg transition text-blue-100 hover:bg-blue-500"
          >
            <Bell className="w-5 h-5" />
            <span className="flex items-center gap-2">Notifications{unread > 0 && <span className="ml-2 inline-flex items-center justify-center px-2 py-1 text-xs font-semibold leading-none text-red-700 bg-white rounded-full">{unread}</span>}</span>
          </button>
        </nav>

        {/* User Profile and Logout */}
        <div className="border-t border-blue-400 p-4 space-y-3">
          <div className="text-sm">
            <p className="font-semibold text-white truncate">{user?.name}</p>
            <p className="text-blue-200 text-xs truncate">{user?.email}</p>
            <p className="text-blue-300 text-xs mt-1 uppercase tracking-wide">{user?.role}</p>
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-2 px-4 py-2 text-blue-100 hover:bg-red-600 rounded-lg transition"
          >
            <LogOut className="w-5 h-5" />
            <span>Logout</span>
          </button>
        </div>
      </div>

      {/* Main Content */}
      {renderMainContent()}
    </div>
  );
};

export default App;
