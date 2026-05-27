import { useState } from 'react';
import { Menu, X, Home, FileText, LayoutDashboard, Bell } from 'lucide-react';

interface SidebarProps {
  activePage: string;
  onPageChange: (page: string) => void;
  onBackToMain?: () => void;
}

export function EMDSidebar({ activePage, onPageChange, onBackToMain }: SidebarProps) {
  const [isOpen, setIsOpen] = useState(true);

  const menuItems = [
    { id: 'emd-management', label: 'EMD / ePBG Records', icon: FileText },
  ];

  return (
    <>
      {/* Mobile Menu Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="lg:hidden fixed top-4 left-4 z-50 p-2 bg-white rounded-lg shadow-lg"
      >
        {isOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
      </button>

      {/* Sidebar */}
      <div
        className={`fixed left-0 top-0 h-full bg-gradient-to-b from-purple-600 to-indigo-700 text-white shadow-xl transition-transform duration-300 z-40 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        } lg:translate-x-0 w-64`}
      >
        <div className="p-6">
          <h2 className="text-2xl font-bold text-white mb-2">EMD / ePBG Portal</h2>
          <p className="text-purple-100 text-sm mb-8">Guarantee Management</p>
          
          <nav className="space-y-2">
            {menuItems.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    onPageChange(item.id);
                    if (window.innerWidth < 1024) setIsOpen(false);
                  }}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition ${
                    activePage === item.id
                      ? 'bg-white text-purple-600 shadow-lg'
                      : 'text-purple-100 hover:bg-purple-500 hover:text-white'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                  <span className="font-semibold">{item.label}</span>
                </button>
              );
            })}

            {/* Separator to match other sidebars */}
            <div className="my-4 border-t border-purple-400"></div>

            {/* Home (redirect to main app if handler provided) */}
            <button
              onClick={() => {
                if (onBackToMain) {
                  onBackToMain();
                } else {
                  onPageChange('emd-management');
                }
                if (window.innerWidth < 1024) setIsOpen(false);
              }}
              className="w-full flex items-center gap-3 px-4 py-3 rounded-lg transition text-purple-100 hover:bg-purple-500 hover:text-white"
            >
              <LayoutDashboard className="w-5 h-5" />
              <span className="font-semibold">Home</span>
            </button>
            <button
              onClick={() => {
                onPageChange('emd-notifications');
                if (window.innerWidth < 1024) setIsOpen(false);
              }}
              className="w-full flex items-center gap-3 px-4 py-3 rounded-lg transition text-purple-100 hover:bg-purple-500 hover:text-white"
            >
              <Bell className="w-5 h-5" />
              <span className="font-semibold">Notifications</span>
            </button>
          </nav>
        </div>
      </div>

      {/* Overlay for mobile */}
      {isOpen && (
        <div
          className="lg:hidden fixed inset-0 bg-black bg-opacity-50 z-30"
          onClick={() => setIsOpen(false)}
        />
      )}
    </>
  );
}
