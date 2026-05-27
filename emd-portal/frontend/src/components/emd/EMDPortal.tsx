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
