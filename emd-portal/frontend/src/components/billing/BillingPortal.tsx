import React, { useState, useEffect } from 'react';
import { BillingPortalSidebar } from './BillingPortalSidebar';
import { BillingPortalDashboard } from './BillingPortalDashboard';
import { BillingPortalProjects } from './BillingPortalProjects';
import { BillingPortalOEMs } from './BillingPortalOEMs';
import { BillingPortalProducts } from './BillingPortalProducts';
import { BillingPortalPurchaseHeaders } from './BillingPortalPurchaseHeaders';
import { ManageCloudProjects } from './ManageCloudProjects';
import { ManageLicenseProjects } from './ManageLicenseProjects';
import { BillingPortalNotifications } from './BillingPortalNotifications';
import { BillingPortalPartners } from './BillingPortalPartners';
import { useNavigation } from '../../context/NavigationContext';

interface BillingPortalProps {
  onNavigate?: (page: string) => void;
}

const BILLING_ACTIVE_PAGE_KEY = 'billing_portal_active_page';
const CLOUD_SELECTED_PROJECT_KEY = 'billing_cloud_selected_project_id';

export function BillingPortal({ onNavigate }: BillingPortalProps) {
  const { setPortalState } = useNavigation();
  const [activePage, setActivePage] = useState(() => {
    try {
      return sessionStorage.getItem(BILLING_ACTIVE_PAGE_KEY) || 'home';
    } catch {
      return 'home';
    }
  });
  const [cloudProjectsViewKey, setCloudProjectsViewKey] = useState(0);

  // Save state to NavigationContext whenever it changes
  useEffect(() => {
    setPortalState('billing-portal', { activePage });
    try {
      sessionStorage.setItem(BILLING_ACTIVE_PAGE_KEY, activePage);
    } catch {
      // ignore storage errors
    }
  }, [activePage, setPortalState]);

  const handlePageChange = (page: string) => {
    // Clicking Cloud Projects from menu should always open project LIST view
    // (not previously opened project detail)
    if (page === 'cloud-projects') {
      setPortalState('cloud-projects', { selectedProjectId: null });
      try {
        sessionStorage.removeItem(CLOUD_SELECTED_PROJECT_KEY);
      } catch {
        // ignore storage errors
      }
      setCloudProjectsViewKey((prev) => prev + 1);
    }

    setActivePage(page);
  };

  const renderPage = () => {
    switch (activePage) {
      case 'home':
        return <BillingPortalDashboard />;
      case 'projects':
        return <BillingPortalProjects />;
      case 'cloud-projects':
        return <ManageCloudProjects key={cloudProjectsViewKey} />;
      case 'partners':
        return <BillingPortalPartners />;
      case 'oems':
        return <BillingPortalOEMs />;
      case 'products':
        return <BillingPortalProducts />;
      case 'purchase-headers':
        return <BillingPortalPurchaseHeaders />;
      case 'notifications':
        return <BillingPortalNotifications />;
      default:
        return <BillingPortalDashboard />;
    }
  };

  return (
    <div className="flex min-h-screen bg-gray-50">
      <BillingPortalSidebar 
        activePage={activePage} 
        onPageChange={handlePageChange}
        onBackToMain={() => onNavigate ? onNavigate('dashboard') : setActivePage('home')}
      />
      <div className="flex-1">
        {renderPage()}
      </div>
    </div>
  );
}
