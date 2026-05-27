import { useState } from 'react';
import { Building2, Home, BarChart3, Bell, LogOut } from 'lucide-react';
import { EMDManagement } from './EMDManagement';
import { EMDNotifications } from './EMDNotifications';
import { useAuth } from '../../context/AuthContext';
import { useNavigate } from 'react-router-dom';

export function EMDPortalApp() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [activePage, setActivePage] = useState('home');

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const handleDashboard = () => {
    navigate('/?page=dashboard');
  };

  const menuItems = [
    { id: 'home', label: 'Dashboard', icon: BarChart3 },
  ];

  const renderPage = () => {
    switch (activePage) {
      case 'home':
        return <EMDManagement />;
      case 'notifications':
        return <EMDNotifications />;
      default:
        return <EMDManagement />;
    }
  };

  return (
    <div className="flex h-screen bg-gray-50">
      {/* Sidebar - fixed width, scrollable, with logo */}
      <aside className="hidden lg:flex fixed left-0 top-0 w-64 h-screen bg-gradient-to-b from-blue-600 to-blue-800 text-white flex-col shadow-lg overflow-y-auto">
        {/* Logo/Header */}
        <div className="p-4 border-b border-blue-400 flex items-center gap-3">
          <div className="bg-white p-2 rounded">
            <BarChart3 className="w-6 h-6 text-blue-600" />
          </div>
          <div>
            <p className="text-xs text-blue-200 uppercase tracking-wide">Reminder</p>
            <p className="text-sm font-semibold">EMD / ePBG</p>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
          {menuItems.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setActivePage(id)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition ${
                activePage === id
                  ? 'bg-blue-500 text-white'
                  : 'text-blue-100 hover:bg-blue-500'
              }`}
            >
              <Icon size={20} />
              <span>{label}</span>
            </button>
          ))}
          
          {/* Separator */}
          <div className="my-4 border-t border-blue-400"></div>
          
          {/* Home & Notifications */}
          <button
            onClick={handleDashboard}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition text-blue-100 hover:bg-blue-500`}
          >
            <Home size={20} />
            <span>Home</span>
          </button>
          <button
            onClick={() => setActivePage('notifications')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition ${
              activePage === 'notifications'
                ? 'bg-blue-500 text-white'
                : 'text-blue-100 hover:bg-blue-500'
            }`}
          >
            <Bell size={20} />
            <span>Notifications</span>
          </button>
        </nav>

        {/* User Info & Logout */}
        <div className="p-4 border-t border-blue-400">
          <div className="mb-4 pb-4 border-b border-blue-400">
            <p className="text-sm font-semibold truncate">{user?.name}</p>
            <p className="text-xs text-blue-200 truncate">{user?.email}</p>
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-blue-100 hover:bg-red-600 transition"
          >
            <LogOut size={20} />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 ml-0 overflow-auto h-screen">
        {renderPage()}
      </main>
    </div>
  );
}
