import React, { useEffect, useState } from 'react';
import { Search, Filter, Plus, Edit, Trash2, AlertCircle, CheckCircle, Package } from 'lucide-react';
import { productsApi } from '../../services/api';
import { ProductModal } from './ProductModal';
import { ProductStats } from './ProductStats';
import { useAuth } from '../../context/AuthContext';
import { useSearchParams } from 'react-router-dom';

interface Product {
  id: number;
  name: string;
  vendor: string;
  expiry_date: string;
  price: number;
  notification_emails: string[];
}

type FilterType = 'all' | 'active' | 'expiring-soon' | 'expired' | 'mine';

export function ProductList() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<FilterType>('all');
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [highlightedProductId, setHighlightedProductId] = useState<number | null>(null);

  useEffect(() => {
    fetchProducts();
    
    // Check for highlight parameter
    const highlight = searchParams.get('highlight');
    if (highlight) {
      const productId = parseInt(highlight, 10);
      if (!isNaN(productId)) {
        setHighlightedProductId(productId);
        // Clear the highlight parameter after a delay
        setTimeout(() => {
          const params = new URLSearchParams(searchParams);
          params.delete('highlight');
          setSearchParams(params);
          setHighlightedProductId(null);
        }, 3000);
      }
    }
  }, [filter, search]);

  const fetchProducts = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await productsApi.getAll(
        filter === 'all' || filter === 'mine' ? undefined : filter,
        search || undefined
      );
      const list: Product[] = response.data;
      if (filter === 'mine' && user?.email) {
        const email = user.email.toLowerCase();
        const filtered = list.filter((p) =>
          (p.notification_emails || []).some((e) => e?.toLowerCase() === email)
        );
        setProducts(filtered);
      } else {
        setProducts(list);
      }
    } catch (error: any) {
      console.error('Failed to fetch products:', error);
      setError(error.response?.data?.error || 'Failed to load products');
      setProducts([]);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (window.confirm('Are you sure you want to delete this product?')) {
      try {
        await productsApi.delete(id);
        setProducts(products.filter((p) => p.id !== id));
        setSuccessMessage('Product deleted successfully');
        setTimeout(() => setSuccessMessage(''), 3000);
      } catch (error: any) {
        console.error('Failed to delete product:', error);
        setError(error.response?.data?.error || 'Failed to delete product');
      }
    }
  };

  const handleEdit = (product: Product) => {
    setSelectedProduct(product);
    setShowModal(true);
  };

  const handleAddNew = () => {
    setSelectedProduct(null);
    setShowModal(true);
  };

  const handleModalClose = (saved: boolean = false) => {
    setShowModal(false);
    setSelectedProduct(null);
    if (saved) {
      setSuccessMessage('Product saved successfully');
      setTimeout(() => setSuccessMessage(''), 3000);
      fetchProducts();
    }
  };

  const getStatusBadge = (expiryDate: string) => {
    const today = new Date();
    const expiry = new Date(expiryDate);
    const daysLeft = Math.ceil((expiry.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

    if (daysLeft < 0) {
      return (
        <span className="flex items-center gap-1 px-3 py-1 bg-red-100 text-red-700 rounded-full text-sm">
          <AlertCircle size={16} /> Expired
        </span>
      );
    }
    if (daysLeft <= 30) {
      return (
        <span className="flex items-center gap-1 px-3 py-1 bg-yellow-100 text-yellow-700 rounded-full text-sm">
          <AlertCircle size={16} /> Expiring
        </span>
      );
    }
    return (
      <span className="flex items-center gap-1 px-3 py-1 bg-green-100 text-green-700 rounded-full text-sm">
        <CheckCircle size={16} /> Active
      </span>
    );
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-6 py-8 max-w-7xl">
        <div className="space-y-6">
          <div className="flex justify-between items-center">
            <h1 className="text-3xl font-bold text-gray-900">Products</h1>
            <button
              onClick={handleAddNew}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
            >
              <Plus size={20} /> Add Product
            </button>
          </div>

          {/* Stats Dashboard */}
          {!loading && products.length > 0 && <ProductStats products={products} />}

      <div className="bg-white rounded-lg shadow p-4 space-y-4">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-3 text-gray-400" size={20} />
            <input
              type="text"
              placeholder="Search by product name or vendor..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-600 focus:border-transparent"
            />
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setFilter('all')}
              className={`px-4 py-2 rounded-lg transition ${
                filter === 'all'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              All
            </button>
            <button
              onClick={() => setFilter('mine')}
              className={`px-4 py-2 rounded-lg transition ${
                filter === 'mine'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              My reminders
            </button>
            <button
              onClick={() => setFilter('active')}
              className={`px-4 py-2 rounded-lg transition ${
                filter === 'active'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              Active
            </button>
            <button
              onClick={() => setFilter('expiring-soon')}
              className={`px-4 py-2 rounded-lg transition ${
                filter === 'expiring-soon'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              Expiring
            </button>
            <button
              onClick={() => setFilter('expired')}
              className={`px-4 py-2 rounded-lg transition ${
                filter === 'expired'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              Expired
            </button>
          </div>
        </div>
      </div>

      {successMessage && (
        <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg">
          {successMessage}
        </div>
      )}

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
          {error}
        </div>
      )}

      {loading ? (
        <div className="text-center py-12">
          <p className="text-gray-500">Loading products...</p>
        </div>
      ) : products.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-lg">
          <Package size={48} className="mx-auto text-gray-300 mb-4" />
          <p className="text-gray-500">No products found</p>
        </div>
      ) : (
        <div className="overflow-x-auto bg-white rounded-lg shadow">
          <table className="w-full">
            <thead className="bg-gray-50 border-b">
              <tr>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900 w-12">S.No</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Product</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Vendor</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Expiry Date</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Price (₹)</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Status</th>
                <th className="px-6 py-3 text-right text-sm font-semibold text-gray-900">Actions</th>
              </tr>
            </thead>
            <tbody>
              {products.map((product, index) => (
                <tr 
                  key={product.id} 
                  className={`border-b transition ${
                    highlightedProductId === product.id 
                      ? 'bg-yellow-100 hover:bg-yellow-50' 
                      : 'hover:bg-gray-50'
                  }`}
                >
                  <td className="px-6 py-4 text-sm text-gray-600 font-medium">{index + 1}</td>
                  <td className="px-6 py-4 text-sm text-gray-900 font-medium">{product.name}</td>
                  <td className="px-6 py-4 text-sm text-gray-600">{product.vendor || '-'}</td>
                  <td className="px-6 py-4 text-sm text-gray-600">
                    {new Date(product.expiry_date).toLocaleDateString()}
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-600">
                    {product.price ? `INR ${parseFloat(product.price.toString()).toFixed(2)}` : '-'}
                  </td>
                  <td className="px-6 py-4 text-sm">{getStatusBadge(product.expiry_date)}</td>
                  <td className="px-6 py-4 text-right">
                    <button
                      onClick={() => handleEdit(product)}
                      className="mr-2 p-2 text-blue-600 hover:bg-blue-50 rounded transition"
                    >
                      <Edit size={18} />
                    </button>
                    <button
                      onClick={() => handleDelete(product.id)}
                      className="p-2 text-red-600 hover:bg-red-50 rounded transition"
                    >
                      <Trash2 size={18} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showModal && (
        <ProductModal product={selectedProduct} onClose={handleModalClose} />
      )}
        </div>
      </div>
    </div>
  );
}

// Remove stray props/interface re-export; ProductModal is already imported above
