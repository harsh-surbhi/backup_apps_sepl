import { useState, useEffect } from 'react';
import { Sidebar } from './components/Sidebar';
import { Dashboard } from './pages/Dashboard';
import { ManageProjects } from './pages/ManageProjects';
import { ManageOEMs } from './pages/ManageOEMs';
import { ManagePartners } from './pages/ManagePartners';
import { ManageProducts } from './pages/ManageProducts';
import './index.css';

// Storage helper functions
const getStoredState = () => {
  try {
    const stored = localStorage.getItem('bp_state');
    console.log('Retrieved from localStorage:', stored);
    if (stored) {
      const parsed = JSON.parse(stored);
      console.log('Parsed state:', parsed);
      return parsed;
    }
  } catch (error) {
    console.error('Failed to restore billing portal state:', error);
  }
  console.log('Using default state: dashboard');
  return { page: 'dashboard', projectId: null };
};

const setStoredState = (state: { page: string; projectId: string | null }) => {
  try {
    console.log('Saving state to localStorage:', state);
    const stringified = JSON.stringify(state);
    localStorage.setItem('bp_state', stringified);
    console.log('Successfully saved:', stringified);
    // Verify it was saved
    const verify = localStorage.getItem('bp_state');
    console.log('Verification - read back from localStorage:', verify);
  } catch (error) {
    console.error('Failed to save billing portal state:', error);
  }
};

function App() {
  // Initialize state with a function to read from localStorage on every mount
  const [activePage, setActivePage] = useState(() => {
    const savedState = getStoredState();
    console.log('Initial page restore:', savedState.page);
    return savedState.page;
  });
  
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(() => {
    const savedState = getStoredState();
    return savedState.projectId || null;
  });

  // Persist state to localStorage whenever it changes
  useEffect(() => {
    setStoredState({ page: activePage, projectId: selectedProjectId });
  }, [activePage, selectedProjectId]);

  const handlePageChange = (page: string, projectId?: string | null) => {
    console.log('handlePageChange called with:', { page, projectId });
    setActivePage(page);
    // When navigating to projects page, set projectId; otherwise clear it
    if (page === 'projects') {
      if (projectId !== undefined) {
        setSelectedProjectId(projectId ?? null);
      }
      // Don't clear projectId if staying on projects page
    } else {
      setSelectedProjectId(null);
    }
  };

  const renderPage = () => {
    switch (activePage) {
      case 'dashboard':
        return <Dashboard />;
      case 'projects':
        return <ManageProjects 
          selectedProjectId={selectedProjectId} 
          onProjectSelect={(id) => handlePageChange('projects', id?.toString())}
        />;
      case 'partners':
        return <ManagePartners />;
      case 'oems':
        return <ManageOEMs />;
      case 'products':
        return <ManageProducts />;
      default:
        return <Dashboard />;
    }
  };

  return (
    <div className="flex min-h-screen bg-gray-50">
      <Sidebar activePage={activePage} onPageChange={(page) => handlePageChange(page)} />
      <div className="flex-1">
        {renderPage()}
      </div>
    </div>
  );
}

export default App;
