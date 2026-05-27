import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { 
  FaHome, 
  FaFileAlt, 
  FaUsers, 
  FaChartBar, 
  FaBuilding,
  FaSignOutAlt,
  FaBars,
  FaTimes,
  FaListAlt,
  FaCalendarAlt,
  FaWallet,
  FaExternalLinkAlt,
  FaBell
} from 'react-icons/fa';
import { formatUserDisplayName } from '../utils/helpers';

const Sidebar = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout, isAdmin } = useAuth();
  const [isOpen, setIsOpen] = useState(true);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const handleMainDashboard = () => {
    window.location.href = '/';
  };

  const menuItems = [
    { path: '/dashboard', icon: FaHome, label: 'Dashboard', roles: ['admin', 'user'] },
    { path: '/policies', icon: FaFileAlt, label: 'Policies', roles: ['admin', 'user'] },
    { path: '/payments', icon: FaChartBar, label: 'Payments', roles: ['admin', 'user'] },
    { path: '/family-members', icon: FaUsers, label: 'Manage Users', roles: ['admin'] },
    { path: '/insurers', icon: FaBuilding, label: 'Manage Insurers', roles: ['admin'] },
    { path: '/agencies', icon: FaBuilding, label: 'Manage Agencies', roles: ['admin'] },
  ];
  const userRole = isAdmin() ? 'admin' : 'user';
  const filteredMenuItems = menuItems.filter(item => item.roles.includes(userRole));

  return (
    <>
      {/* Mobile toggle button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="lg:hidden fixed top-4 left-4 z-50 p-2 bg-blue-600 text-white rounded-lg shadow"
      >
        {isOpen ? <FaTimes /> : <FaBars />}
      </button>

      {/* Sidebar */}
      <aside
        className={`w-64 bg-gradient-to-b from-blue-600 to-blue-800 text-white flex-col shadow-lg hidden lg:flex h-screen overflow-y-auto ${
          isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        {/* Logo/Header */}
        <div className="p-4 border-b border-blue-400 flex items-center gap-3">
          <div className="bg-white p-2 rounded">
            <FaFileAlt className="w-6 h-6 text-blue-600" />
          </div>
          <div>
            <p className="text-xs text-blue-200 uppercase tracking-wide">Reminder</p>
            <p className="text-sm font-semibold">Insurance Portal</p>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
          {filteredMenuItems.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;
            
            return (
              <Link
                key={item.path}
                to={item.path}
                onClick={() => setIsOpen(false)}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition ${
                  isActive
                    ? 'bg-blue-500 text-white'
                    : 'text-blue-100 hover:bg-blue-500'
                }`}
              >
                <Icon size={20} />
                <span>{item.label}</span>
              </Link>
            );
          })}
          
          {/* Separator */}
          <div className="my-4 border-t border-blue-400"></div>
          
          {/* Home & Notifications */}
          <button
            onClick={handleMainDashboard}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-lg transition text-blue-100 hover:bg-blue-500"
          >
            <FaHome size={20} />
            <span>Home</span>
          </button>
        </nav>

        {/* User Info & Logout */}
        <div className="p-4 border-t border-blue-400">
          <div className="mb-4 pb-4 border-b border-blue-400">
            <p className="text-sm font-semibold truncate">{formatUserDisplayName(user?.fullName || `${user?.firstName || ''} ${user?.lastName || ''}`)}</p>
            <p className="text-xs text-blue-200 truncate">{user?.email}</p>
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-blue-100 hover:bg-red-600 transition"
          >
            <FaSignOutAlt size={20} />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Overlay for mobile */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 z-30 lg:hidden"
          onClick={() => setIsOpen(false)}
        />
      )}
    </>
  );
};

export default Sidebar;
