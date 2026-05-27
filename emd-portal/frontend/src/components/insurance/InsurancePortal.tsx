import React, { useEffect } from 'react';

export function InsurancePortal() {
  useEffect(() => {
    // Ensure token is in localStorage before redirecting
    const token = localStorage.getItem('token');
    const user = localStorage.getItem('user');
    
    if (!token || !user) {
      console.error('No authentication found for insurance portal');
      // Stay on main portal if not authenticated
      return;
    }
    
    // Redirect to the standalone insurance portal
    window.location.href = '/insurance/dashboard';
  }, []);

  return (
    <div className="flex items-center justify-center h-96">
      <div className="text-center">
        <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mb-4"></div>
        <p className="text-gray-600">Loading Insurance Portal...</p>
      </div>
    </div>
  );
}
