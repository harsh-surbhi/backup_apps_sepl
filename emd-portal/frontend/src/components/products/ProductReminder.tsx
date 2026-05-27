import React, { useEffect, useState } from 'react';
import { ProductDashboard } from './ProductDashboard';
import { ProductAddItem } from './ProductAddItem';
import { useSearchParams } from 'react-router-dom';

type MenuPage = 'dashboard' | 'add-item';

export function ProductReminder() {
  const [activePage, setActivePage] = useState<MenuPage>('dashboard');
  const [searchParams] = useSearchParams();

  useEffect(() => {
    // Check URL params to determine which page to show
    const page = searchParams.get('page');
    const subpage = searchParams.get('subpage');
    
    if (page === 'products-add-item' || subpage === 'add-item') {
      setActivePage('add-item');
    } else {
      setActivePage('dashboard');
    }
  }, [searchParams]);

  return (
    <div className="flex-1 overflow-y-auto">
      {activePage === 'dashboard' && <ProductDashboard />}
      {activePage === 'add-item' && <ProductAddItem />}
    </div>
  );
}
