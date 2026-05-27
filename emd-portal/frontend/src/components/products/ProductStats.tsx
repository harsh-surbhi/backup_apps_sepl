import React from 'react';
import { ShoppingCart, TrendingUp } from 'lucide-react';

interface Product {
  id: number;
  name: string;
  price: number | string;
}

interface ProductStatsProps {
  products: Product[];
}

export function ProductStats({ products }: ProductStatsProps) {
  // Ensure prices are numbers
  const validProducts = products.map(p => ({
    ...p,
    price: typeof p.price === 'string' ? parseFloat(p.price) || 0 : (p.price || 0)
  }));
  
  const totalValue = validProducts.reduce((sum, p) => sum + p.price, 0);
  const avgPrice = validProducts.length > 0 ? totalValue / validProducts.length : 0;
  
  const minPrice = validProducts.length > 0 ? Math.min(...validProducts.map(p => p.price)) : 0;
  const maxPrice = validProducts.length > 0 ? Math.max(...validProducts.map(p => p.price)) : 0;

  const formatCurrency = (value: number) => {
    if (isNaN(value)) return 'N/A';
    return value.toLocaleString('en-IN', { 
      maximumFractionDigits: 2,
      minimumFractionDigits: 2 
    });
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
      {/* Total Products */}
      <div className="bg-gradient-to-br from-blue-50 to-blue-100 border-2 border-blue-300 rounded-xl p-5 shadow-md">
        <div className="flex items-center gap-3 mb-2">
          <ShoppingCart className="w-6 h-6 text-blue-600" />
          <h3 className="text-sm font-semibold text-blue-900">Total Products</h3>
        </div>
        <p className="text-3xl font-bold text-blue-700">{validProducts.length}</p>
        <p className="text-xs text-blue-600 mt-1">Items in catalog</p>
      </div>

      {/* Total Value */}
      <div className="bg-gradient-to-br from-green-50 to-green-100 border-2 border-green-300 rounded-xl p-5 shadow-md">
        <div className="flex items-center gap-3 mb-2">
          <TrendingUp className="w-6 h-6 text-green-600" />
          <h3 className="text-sm font-semibold text-green-900">Total Value</h3>
        </div>
        <p className="text-2xl font-bold text-green-700">INR {formatCurrency(totalValue)}</p>
        <p className="text-xs text-green-600 mt-1">Combined inventory</p>
      </div>

      {/* Average Price */}
      <div className="bg-gradient-to-br from-purple-50 to-purple-100 border-2 border-purple-300 rounded-xl p-5 shadow-md">
        <div className="flex items-center gap-3 mb-2">
          <ShoppingCart className="w-6 h-6 text-purple-600" />
          <h3 className="text-sm font-semibold text-purple-900">Avg Price</h3>
        </div>
        <p className="text-2xl font-bold text-purple-700">INR {formatCurrency(avgPrice)}</p>
        <p className="text-xs text-purple-600 mt-1">Per product</p>
      </div>

      {/* Price Range */}
      <div className="bg-gradient-to-br from-orange-50 to-orange-100 border-2 border-orange-300 rounded-xl p-5 shadow-md">
        <div className="flex items-center gap-3 mb-2">
          <TrendingUp className="w-6 h-6 text-orange-600" />
          <h3 className="text-sm font-semibold text-orange-900">Price Range</h3>
        </div>
        <p className="text-xl font-bold text-orange-700">
          {validProducts.length > 0
            ? `INR ${formatCurrency(minPrice)} - ${formatCurrency(maxPrice)}`
            : 'N/A'}
        </p>
        <p className="text-xs text-orange-600 mt-1">Min - Max</p>
      </div>
    </div>
  );
}
