import { useState } from 'react';
import { BarChart3, FolderKanban, Building2, Menu, X, Home, Cloud, FileKey, LayoutDashboard, Bell, Users, Package, ClipboardList, ChevronDown } from 'lucide-react';

interface SidebarProps {
  activePage: string;
  onPageChange: (page: string) => void;
  onBackToMain?: () => void;
}

interface MenuItem {
  id: string;
  label: string;
  icon: any;
  children?: MenuItem[];
}

export function BillingPortalSidebar({ activePage, onPageChange, onBackToMain }: SidebarProps) {
  const [isOpen, setIsOpen] = useState(true);
  const [expandedMenus, setExpandedMenus] = useState<string[]>([]);

  const menuItems: MenuItem[] = [
    { id: 'home', label: 'Dashboard', icon: BarChart3 },
    { id: 'cloud-projects', label: 'Cloud Projects', icon: Cloud },
    {
      id: 'masters-record',
      label: 'Masters Record',
      icon: LayoutDashboard,
      children: [
        { id: 'partners', label: 'Distributor', icon: Users },
        { id: 'oems', label: 'Manage OEMs', icon: Building2 },
        { id: 'products', label: 'Manage Products', icon: Package },
        { id: 'purchase-headers', label: 'Purchase Headers', icon: ClipboardList },
      ],
    },
  ];

  const toggleMenu = (menuId: string) => {
    setExpandedMenus((prev) =>
      prev.includes(menuId) ? prev.filter((id) => id !== menuId) : [...prev, menuId]
    );
  };

  const handleMenuItemClick = (menuId: string) => {
    onPageChange(menuId);
    if (window.innerWidth < 1024) setIsOpen(false);
  };

  const renderMenuItems = (items: MenuItem[], level: number = 0) => {
    return items.map((item) => {
      const Icon = item.icon;
      const isExpanded = expandedMenus.includes(item.id);
      const hasChildren = item.children && item.children.length > 0;

      return (
        <div key={item.id}>
          <button
            onClick={() => {
              if (hasChildren) {
                toggleMenu(item.id);
              } else {
                handleMenuItemClick(item.id);
              }
            }}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition ${
              level === 0 ? 'ml-0' : 'ml-4'
            } ${
              activePage === item.id && !hasChildren
                ? 'bg-white text-blue-600 shadow-lg'
                : 'text-blue-100 hover:bg-blue-500 hover:text-white'
            }`}
          >
            <Icon className="w-5 h-5 flex-shrink-0" />
            <span className="font-semibold flex-1 text-left">{item.label}</span>
            {hasChildren && (
              <ChevronDown
                className={`w-4 h-4 flex-shrink-0 transition-transform ${
                  isExpanded ? 'rotate-180' : ''
                }`}
              />
            )}
          </button>

          {hasChildren && isExpanded && (
            <div className="space-y-1 mt-1 ml-2 border-l-2 border-blue-400 pl-2">
              {renderMenuItems(item.children, level + 1)}
            </div>
          )}
        </div>
      );
    });
  };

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
        className={`fixed left-0 top-0 h-full bg-gradient-to-b from-blue-600 to-indigo-700 text-white shadow-xl transition-transform duration-300 z-40 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        } lg:translate-x-0 w-64 overflow-y-auto`}
      >
        <div className="p-6">
          <h2 className="text-2xl font-bold text-white mb-2">Billing Portal</h2>
          <p className="text-blue-100 text-sm mb-8">Project & OEM Management</p>
          
          <nav className="space-y-2">
            {renderMenuItems(menuItems)}

            {/* Separator to match Funnel sidebar */}
            <div className="my-4 border-t border-blue-400"></div>

            {/* Home (redirect to main app if handler provided) */}
            <button
              onClick={() => {
                if (onBackToMain) {
                  onBackToMain();
                } else {
                  handleMenuItemClick('home');
                }
              }}
              className="w-full flex items-center gap-3 px-4 py-3 rounded-lg transition text-blue-100 hover:bg-blue-500 hover:text-white"
            >
              <Home className="w-5 h-5" />
              <span className="font-semibold">Home</span>
            </button>
            <button
              onClick={() => handleMenuItemClick('notifications')}
              className="w-full flex items-center gap-3 px-4 py-3 rounded-lg transition text-blue-100 hover:bg-blue-500 hover:text-white"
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
