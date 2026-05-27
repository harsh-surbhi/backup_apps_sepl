import React, { useEffect, useState } from 'react';
import { Package, AlertCircle, CheckCircle, Clock } from 'lucide-react';
import { productsApi } from '../../services/api';
import { useAuth } from '../../context/AuthContext';

interface Product {
  id: number;
  name: string;
  vendor: string;
  expiry_date: string;
  purchase_date: string;
  price: number;
  notes: string;
  notification_emails: string[];
}

interface DashboardStats {
  totalProducts: number;
  activeProducts: number;
  expiringProducts: number;
  expiredProducts: number;
  myProducts: number;
}

export function ProductDashboard() {
  const [stats, setStats] = useState<DashboardStats>({
    totalProducts: 0,
    activeProducts: 0,
    expiringProducts: 0,
    expiredProducts: 0,
    myProducts: 0,
  });
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const { user } = useAuth();

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      setError('');

      const response = await productsApi.getAll();
      const allProducts: Product[] = Array.isArray(response.data)
        ? response.data
        : Array.isArray(response.data?.data)
          ? response.data.data
          : [];

      const recentProducts = [...allProducts].sort((a: any, b: any) => {
        const aTime = new Date((a as any).created_at || a.expiry_date).getTime();
        const bTime = new Date((b as any).created_at || b.expiry_date).getTime();
        return bTime - aTime;
      });

      setProducts(recentProducts);

      // Calculate stats
      const today = new Date();
      const sevenDaysFromNow = new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000);

      let activeCount = 0;
      let expiringCount = 0;
      let expiredCount = 0;
      let myProductsCount = 0;

      const userEmail = user?.email?.toLowerCase();

      allProducts.forEach((product) => {
        const expiryDate = new Date(product.expiry_date);
        const ownerId = (product as any).user_id;
        const currentUserId = (user as any)?.id;

        if (expiryDate < today) {
          expiredCount++;
        } else if (expiryDate <= sevenDaysFromNow) {
          expiringCount++;
        } else {
          activeCount++;
        }

        if (
          (currentUserId && ownerId && String(ownerId) === String(currentUserId)) ||
          (
            userEmail &&
            product.notification_emails &&
            product.notification_emails.some((e) => e?.toLowerCase() === userEmail)
          )
        ) {
          myProductsCount++;
        }
      });

      setStats({
        totalProducts: allProducts.length,
        activeProducts: activeCount,
        expiringProducts: expiringCount,
        expiredProducts: expiredCount,
        myProducts: myProductsCount,
      });
    } catch (err) {
      console.error('Failed to fetch dashboard data:', err);
      setError('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  const StatCard = ({
    icon: Icon,
    title,
    value,
    color,
    bgColor,
  }: {
    icon: React.ReactNode;
    title: string;
    value: string | number;
    color: string;
    bgColor: string;
  }) => (
    <div className={`${bgColor} rounded-lg shadow p-6 border-l-4 ${color}`}>
      <div className="flex items-center justify-between">
        <div>
          <p className="text-gray-600 text-sm font-medium">{title}</p>
          <p className="text-3xl font-bold text-gray-900 mt-2">{value}</p>
        </div>
        <div className={`${color} bg-opacity-10 p-3 rounded-full`}>{Icon}</div>
      </div>
    </div>
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center">
          <Package className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <p className="text-gray-600">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-6 py-8 max-w-7xl">
      {error && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700">
          {error}
        </div>
      )}

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
        <StatCard
          icon={<Package className="w-8 h-8" />}
          title="Total Products"
          value={stats.totalProducts}
          color="border-blue-500 text-blue-600"
          bgColor="bg-blue-50"
        />

        <StatCard
          icon={<CheckCircle className="w-8 h-8" />}
          title="Active Products"
          value={stats.activeProducts}
          color="border-green-500 text-green-600"
          bgColor="bg-green-50"
        />

        <StatCard
          icon={<Clock className="w-8 h-8" />}
          title="Expiring Soon (7 days)"
          value={stats.expiringProducts}
          color="border-yellow-500 text-yellow-600"
          bgColor="bg-yellow-50"
        />

        <StatCard
          icon={<AlertCircle className="w-8 h-8" />}
          title="Expired Products"
          value={stats.expiredProducts}
          color="border-red-500 text-red-600"
          bgColor="bg-red-50"
        />

        <StatCard
          icon={<Package className="w-8 h-8" />}
          title="My Products"
          value={stats.myProducts}
          color="border-indigo-500 text-indigo-600"
          bgColor="bg-indigo-50"
        />
      </div>

      {/* Recent Products Table */}
      <div className="bg-white rounded-lg shadow-md overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900">Recent Products</h2>
        </div>

        {products.length === 0 ? (
          <div className="p-8 text-center">
            <Package className="w-12 h-12 text-gray-300 mx-auto mb-3" />
            <p className="text-gray-500">No products found</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">
                    Product Name
                  </th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">
                    Vendor
                  </th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">
                    Expiry Date
                  </th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">
                    Price (₹)
                  </th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody>
                {products.slice(0, 10).map((product) => {
                  const expiryDate = new Date(product.expiry_date);
                  const today = new Date();
                  const daysUntilExpiry = Math.ceil(
                    (expiryDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)
                  );

                  let statusBg = 'bg-green-100';
                  let statusText = 'text-green-800';
                  let statusLabel = 'Active';

                  if (expiryDate < today) {
                    statusBg = 'bg-red-100';
                    statusText = 'text-red-800';
                    statusLabel = 'Expired';
                  } else if (daysUntilExpiry <= 7) {
                    statusBg = 'bg-yellow-100';
                    statusText = 'text-yellow-800';
                    statusLabel = `Expiring in ${daysUntilExpiry} days`;
                  }

                  return (
                    <tr
                      key={product.id}
                      className="border-b border-gray-200 hover:bg-gray-50 transition"
                    >
                      <td className="px-6 py-4 text-sm font-medium text-gray-900">
                        {product.name}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-600">
                        {product.vendor || '-'}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-600">
                        {new Date(product.expiry_date).toLocaleDateString('en-IN')}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-600">
                        {product.price
                          ? product.price.toLocaleString('en-IN', {
                              minimumFractionDigits: 2,
                              maximumFractionDigits: 2,
                            })
                          : '-'}
                      </td>
                      <td className="px-6 py-4 text-sm">
                        <span className={`px-3 py-1 rounded-full text-xs font-semibold ${statusBg} ${statusText}`}>
                          {statusLabel}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {products.length > 10 && (
          <div className="px-6 py-4 bg-gray-50 border-t border-gray-200 text-center">
            <p className="text-sm text-gray-600">
              Showing 10 of {products.length} products. View all in the product list.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
