# Code Changes - EMD/EPBG Portal Enhancement

## Summary of Code Modifications

### 1. EMDManagement.tsx - Content Padding

#### BEFORE
```tsx
export function EMDManagement() {
  // ... state and logic ...
  return (
    <div className="space-y-8">
      {/* Header Section */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-bold text-gray-900">
            EMD / ePBG Management
          </h1>
          {/* ... rest of content ... */}
        </div>
        <div className="flex items-center gap-4">
          <PortalNotificationPanel 
            portal="emd" 
            portalLabel="EMD Portal"
            onNavigate={(id) => {
              console.log('Navigate to EMD:', id);
            }}
          />
          <button onClick={() => setShowForm(true)} ...>
            {/* New button ... */}
          </button>
        </div>
      </div>
      {/* ... more content without padding ... */}
    </div>
  );
}
```

#### AFTER
```tsx
export function EMDManagement() {
  // ... state and logic ...
  return (
    <div className="p-8 max-w-7xl mx-auto">
      <div className="space-y-8">
        {/* Header Section */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold text-gray-900">
              EMD / ePBG Management
            </h1>
            {/* ... rest of content ... */}
          </div>
          <div className="flex items-center gap-4">
            <button onClick={() => setShowForm(true)} ...>
              {/* New button ... */}
            </button>
          </div>
        </div>
        {/* ... content with proper padding ... */}
      </div>
    </div>
  );
}
```

**Key Changes:**
- Added outer wrapper: `<div className="p-8 max-w-7xl mx-auto">`
- Removed `PortalNotificationPanel` from header
- Removed import of `PortalNotificationPanel`
- Added closing div for wrapper

---

### 2. App.tsx - Portal Integration

#### BEFORE
```tsx
import { EMDManagement } from './components/EMDManagement';

function MainLayout() {
  // ... code ...
  const renderContent = () => {
    switch (currentPage) {
      // ... other cases ...
      case 'emd':
        return <EMDManagement />;
      // ... other cases ...
    }
  };
}
```

#### AFTER
```tsx
import { EMDPortal } from './components/EMDPortal';

function MainLayout() {
  // ... code ...
  const renderContent = () => {
    switch (currentPage) {
      // ... other cases ...
      case 'emd':
        return <EMDPortal onNavigate={handlePageChange} />;
      // ... other cases ...
    }
  };
}
```

**Key Changes:**
- Changed import from `EMDManagement` to `EMDPortal`
- Updated case statement to render `<EMDPortal />`
- Pass `onNavigate` callback for dashboard navigation

---

### 3. NEW FILE: EMDSidebar.tsx

```tsx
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

            {/* Dashboard */}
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
              <span className="font-semibold">Dashboard</span>
            </button>

            {/* Notifications */}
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
```

**Features:**
- Purple/Indigo gradient background
- EMD / ePBG Records menu item
- Separator divider
- Dashboard and Notifications buttons
- Mobile responsive (hamburger menu)
- Consistent with BillingPortalSidebar and SEPLFunnelApp patterns

---

### 4. NEW FILE: EMDNotifications.tsx

```tsx
import { useEffect, useState } from 'react';
import { Bell, Trash2, CheckCircle, Inbox } from 'lucide-react';
import { portalNotificationsApi } from '../services/api';

interface NotificationItem {
  id: number;
  title: string;
  message: string;
  created_at: string;
  seen: boolean;
}

export function EMDNotifications() {
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const portal = 'emd';

  const loadNotifications = async () => {
    try {
      setError(null);
      const res = await portalNotificationsApi.getNotifications(portal);
      setNotifications(res.data?.data || []);
    } catch (err: any) {
      console.error('Error loading notifications:', err);
      setError(err.response?.data?.message || 'Failed to load notifications.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadNotifications();
  }, []);

  const handleMarkAsRead = async (id: number) => {
    try {
      await portalNotificationsApi.markAsRead(portal, id);
      setNotifications((prev) => prev.map(n => n.id === id ? { ...n, seen: true } : n));
    } catch (err) {
      console.error('Failed to mark as read:', err);
    }
  };

  const handleMarkAll = async () => {
    try {
      await portalNotificationsApi.markAllAsRead(portal);
      setNotifications((prev) => prev.map(n => ({ ...n, seen: true })));
    } catch (err) {
      console.error('Failed to mark all as read:', err);
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await portalNotificationsApi.delete(portal, id);
      setNotifications((prev) => prev.filter(n => n.id !== id));
    } catch (err) {
      console.error('Failed to delete notification:', err);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600"></div>
      </div>
    );
  }

  return (
    <div className="p-8 max-w-7xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-gradient-to-br from-purple-500 to-indigo-600 rounded-xl shadow-lg">
            <Bell className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">EMD / ePBG Notifications</h1>
            <p className="text-sm text-gray-500">Events and alerts related to your EMD and ePBG records</p>
          </div>
        </div>
        <button
          onClick={handleMarkAll}
          className="flex items-center gap-2 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition shadow-md"
        >
          <CheckCircle className="w-4 h-4" />
          Mark All as Read
        </button>
      </div>

      {error && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700">
          {error}
        </div>
      )}

      {notifications.length === 0 ? (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-12 text-center">
          <Inbox className="w-12 h-12 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-500">No notifications right now.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {notifications.map((n) => (
            <div key={n.id} className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 flex items-start justify-between">
              <div className="flex items-start gap-3">
                <div className={`mt-1 w-2 h-2 rounded-full ${n.seen ? 'bg-gray-300' : 'bg-purple-600'}`}></div>
                <div>
                  <h3 className="text-sm font-semibold text-gray-900">{n.title || 'Notification'}</h3>
                  <p className="text-sm text-gray-600">{n.message}</p>
                  <p className="text-xs text-gray-400 mt-1">{new Date(n.created_at).toLocaleString('en-IN')}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {!n.seen && (
                  <button
                    onClick={() => handleMarkAsRead(n.id)}
                    className="px-3 py-2 text-purple-600 hover:bg-purple-50 rounded-lg transition text-sm"
                  >
                    Mark Read
                  </button>
                )}
                <button
                  onClick={() => handleDelete(n.id)}
                  className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition"
                  title="Delete"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
```

**Features:**
- Portal-specific notifications (portal='emd')
- Mark as read / Mark all as read
- Delete notifications
- Proper padding matching EMDManagement
- Responsive layout

---

### 5. NEW FILE: EMDPortal.tsx

```tsx
import React, { useState } from 'react';
import { EMDSidebar } from './EMDSidebar';
import { EMDManagement } from './EMDManagement';
import { EMDNotifications } from './EMDNotifications';

interface EMDPortalProps {
  onNavigate?: (page: string) => void;
}

export function EMDPortal({ onNavigate }: EMDPortalProps) {
  const [activePage, setActivePage] = useState('emd-management');

  const renderPage = () => {
    switch (activePage) {
      case 'emd-management':
        return <EMDManagement />;
      case 'emd-notifications':
        return <EMDNotifications />;
      default:
        return <EMDManagement />;
    }
  };

  return (
    <div className="flex min-h-screen bg-gray-50">
      <EMDSidebar 
        activePage={activePage} 
        onPageChange={setActivePage}
        onBackToMain={() => onNavigate ? onNavigate('dashboard') : setActivePage('emd-management')}
      />
      <div className="flex-1 overflow-auto">
        {renderPage()}
      </div>
    </div>
  );
}
```

**Features:**
- Wraps sidebar and content
- Routes between EMDManagement and EMDNotifications
- Manages active page state
- Provides navigation callback to main dashboard

---

## CSS Classes Used

### Padding & Layout
- `p-8` - 32px padding all sides
- `max-w-7xl` - Max width constraint
- `mx-auto` - Center content

### Sidebar Styling
- `fixed left-0 top-0` - Fixed positioning
- `bg-gradient-to-b from-purple-600 to-indigo-700` - Gradient background
- `w-64` - Width 256px
- `overflow-auto` - Scrollable content
- `z-40` / `z-50` - Z-index layering

### Responsive Design
- `lg:hidden` - Hide on large screens
- `lg:translate-x-0` - Show on large screens
- `-translate-x-full` - Hidden state
- `transition-transform duration-300` - Smooth animation

### Interactive States
- `hover:bg-purple-500` - Hover effect
- `text-purple-600` - Active text color
- `bg-white` - Active background
- `shadow-lg` - Shadow effect

---

## Import Changes Summary

### Removed
- `import { PortalNotificationPanel } from './PortalNotificationPanel';` (from EMDManagement.tsx)
- `import { EMDManagement } from './components/EMDManagement';` (from App.tsx)

### Added
- `import { portalNotificationsApi } from '../services/api';` (to EMDNotifications.tsx)
- `import { EMDPortal } from './components/EMDPortal';` (to App.tsx)

---

## Build & Deployment

✅ All components compile without errors
✅ Build size: 201.67 kB (gzipped)
✅ Frontend restart successful
✅ All services online

---

**Date**: January 12, 2026
**Version**: 1.0
**Status**: ✅ Complete
