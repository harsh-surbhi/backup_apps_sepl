import React, { useState } from 'react';
import { 
  Home, CheckCircle2, Calendar, BarChart3, Users, 
  LogOut, ChevronDown, Menu, X, Shield, Bell
} from 'lucide-react';

interface SidebarProps {
  currentPage: string;
  onNavigate: (page: string) => void;
  onLogout: () => void;
  user: any;
  unread: number;
  isMobile: boolean;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentPage,
  onNavigate,
  onLogout,
  user,
  unread,
  isMobile
}) => {
  const [isOpen, setIsOpen] = useState(!isMobile);
  const [expandedMenu, setExpandedMenu] = useState<string | null>(null);

  const menuItems = [
    {
      id: 'dashboard',
      label: 'Dashboard',
      icon: Home,
      badge: null,
      submenu: []
    },
    {
      id: 'tasks',
      label: 'Tasks',
      icon: CheckCircle2,
      badge: null,
      submenu: [
        { id: 'tasks-list', label: 'List View' },
        { id: 'tasks-board', label: 'Kanban Board' },
        { id: 'tasks-calendar', label: 'Calendar' }
      ]
    },
    {
      id: 'meetings',
      label: 'Meetings',
      icon: Calendar,
      badge: null,
      submenu: []
    },
    {
      id: 'reports',
      label: 'Analytics',
      icon: BarChart3,
      badge: 'NEW',
      submenu: []
    },
    {
      id: 'notifications',
      label: 'Notifications',
      icon: Bell,
      badge: unread > 0 ? unread.toString() : null,
      submenu: []
    }
  ];

  const adminItems = [
    {
      id: 'admin',
      label: 'Admin Panel',
      icon: Shield,
      badge: null,
      submenu: []
    },
    {
      id: 'organisation',
      label: 'Organisation',
      icon: Users,
      badge: null,
      submenu: []
    }
  ];

  const handleMenuClick = (id: string) => {
    if (menuItems.find(item => item.submenu.length > 0 && item.id === id)) {
      setExpandedMenu(expandedMenu === id ? null : id);
    } else {
      onNavigate(id);
      if (isMobile) setIsOpen(false);
    }
  };

  const isActive = (id: string) => {
    return currentPage === id || currentPage.startsWith(id + '-');
  };

  const sidebarClass = `
    fixed left-0 top-0 h-screen w-64 bg-gradient-to-b from-slate-900 via-slate-800 to-slate-900
    text-white transform transition-transform duration-300 ease-in-out z-40
    ${isMobile && !isOpen ? '-translate-x-full' : 'translate-x-0'}
    overflow-y-auto shadow-lg
  `;

  return (
    <>
      {/* Mobile Toggle Button */}
      {isMobile && (
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="fixed top-4 left-4 z-50 p-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white lg:hidden"
        >
          {isOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      )}

      {/* Overlay for Mobile */}
      {isMobile && isOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-30"
          onClick={() => setIsOpen(false)}
        />
      )}

      {/* Sidebar */}
      <nav className={sidebarClass}>
        {/* Logo Section */}
        <div className="p-6 border-b border-slate-700">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center">
              <CheckCircle2 size={24} className="text-white" />
            </div>
            <div>
              <h1 className="text-lg font-bold">Daily Task Tracker</h1>
              <p className="text-xs text-slate-400">Productivity Hub</p>
            </div>
          </div>
        </div>

        {/* User Profile */}
        {user && (
          <div className="p-4 border-b border-slate-700">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-blue-500 flex items-center justify-center font-bold">
                {user.firstName?.[0]}{user.lastName?.[0]}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold truncate">{user.firstName} {user.lastName}</p>
                <p className="text-xs text-slate-400 truncate">{user.email}</p>
              </div>
            </div>
          </div>
        )}

        {/* Main Menu */}
        <div className="py-4 px-3">
          <div className="text-xs uppercase text-slate-500 font-semibold px-3 py-2 mb-2">Menu</div>
          <div className="space-y-1">
            {menuItems.map((item) => {
              const Icon = item.icon;
              const hasSubmenu = item.submenu.length > 0;
              const isExpanded = expandedMenu === item.id;

              return (
                <div key={item.id}>
                  <button
                    onClick={() => handleMenuClick(item.id)}
                    className={`
                      w-full flex items-center justify-between px-3 py-3 rounded-lg
                      transition-all duration-200 font-medium
                      ${isActive(item.id)
                        ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/50'
                        : 'text-slate-300 hover:bg-slate-700/50 hover:text-white'
                      }
                    `}
                  >
                    <div className="flex items-center gap-3">
                      <Icon size={20} />
                      <span>{item.label}</span>
                      {item.badge && (
                        <span className={`
                          ml-auto text-xs font-bold px-2 py-1 rounded-full
                          ${item.label === 'Notifications'
                            ? 'bg-red-500 text-white'
                            : 'bg-emerald-500 text-white'
                          }
                        `}>
                          {item.badge}
                        </span>
                      )}
                    </div>
                    {hasSubmenu && (
                      <ChevronDown
                        size={16}
                        className={`transition-transform duration-200 ${isExpanded ? 'rotate-180' : ''}`}
                      />
                    )}
                  </button>

                  {/* Submenu */}
                  {hasSubmenu && isExpanded && (
                    <div className="ml-6 mt-1 space-y-1 border-l border-slate-700 pl-4">
                      {item.submenu.map((sub) => (
                        <button
                          key={sub.id}
                          onClick={() => {
                            onNavigate(sub.id);
                            if (isMobile) setIsOpen(false);
                          }}
                          className={`
                            w-full text-left px-3 py-2 rounded-lg text-sm
                            transition-all duration-200
                            ${currentPage === sub.id
                              ? 'bg-blue-500/30 text-blue-300 font-semibold'
                              : 'text-slate-400 hover:text-slate-300 hover:bg-slate-700/30'
                            }
                          `}
                        >
                          {sub.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Admin Section */}
        {user?.role === 'admin' && (
          <>
            <div className="py-4 px-3 border-t border-slate-700">
              <div className="text-xs uppercase text-slate-500 font-semibold px-3 py-2 mb-2">Admin</div>
              <div className="space-y-1">
                {adminItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.id}
                      onClick={() => {
                        onNavigate(item.id);
                        if (isMobile) setIsOpen(false);
                      }}
                      className={`
                        w-full flex items-center gap-3 px-3 py-3 rounded-lg
                        transition-all duration-200 font-medium
                        ${isActive(item.id)
                          ? 'bg-orange-600 text-white shadow-lg shadow-orange-500/50'
                          : 'text-slate-300 hover:bg-slate-700/50 hover:text-white'
                        }
                      `}
                    >
                      <Icon size={20} />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </>
        )}

        {/* Footer */}
        <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-slate-700 bg-slate-900/50 backdrop-blur">
          <button
            onClick={onLogout}
            className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-lg
              bg-red-600/20 hover:bg-red-600/30 text-red-400 hover:text-red-300
              transition-all duration-200 font-medium"
          >
            <LogOut size={18} />
            Logout
          </button>
        </div>
      </nav>

      {/* Spacer for desktop */}
      {!isMobile && <div className="w-64" />}
    </>
  );
};

export default Sidebar;
