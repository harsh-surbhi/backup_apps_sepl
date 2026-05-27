import { useState, useEffect } from 'react';
import { Package, Plus, Edit, Trash2, Search, X } from 'lucide-react';
import { productsApi, oemsApi } from '../services/api';

interface Product {
  id: number;
  oem_id: number;
  product_category: 'Cloud' | 'Security' | 'License';
  product_type: string;
  product_name: string;
  oem_name?: string;
  created_at?: string;
  updated_at?: string;
}

interface OEM {
  id: number;
  oem_name: string;
}

const PRODUCT_CATEGORIES = ['Cloud', 'Security', 'License'];

export function ManageProducts() {
  const [products, setProducts] = useState<Product[]>([]);
  const [oems, setOems] = useState<OEM[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [formData, setFormData] = useState({
    oem_id: '',
    product_category: 'Cloud' as 'Cloud' | 'Security' | 'License',
    product_type: '',
    product_name: '',
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [productsRes, oemsRes] = await Promise.all([
        productsApi.getAll(),
        oemsApi.getAll(),
      ]);
      setProducts(productsRes.data.data || []);
      setOems(oemsRes.data.data || []);
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = () => {
    setEditingProduct(null);
    setFormData({
      oem_id: '',
      product_category: 'Cloud',
      product_type: '',
      product_name: '',
    });
    setShowForm(true);
  };

  const handleEdit = (product: Product) => {
    setEditingProduct(product);
    setFormData({
      oem_id: product.oem_id.toString(),
      product_category: product.product_category,
      product_type: product.product_type,
      product_name: product.product_name,
    });
    setShowForm(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (!formData.oem_id || !formData.product_category || !formData.product_type || !formData.product_name) {
        alert('All fields are required');
        return;
      }

      const payload = {
        oem_id: parseInt(formData.oem_id),
        product_category: formData.product_category,
        product_type: formData.product_type,
        product_name: formData.product_name,
      };

      if (editingProduct) {
        await productsApi.update(editingProduct.id, payload);
      } else {
        await productsApi.create(payload);
      }
      setShowForm(false);
      loadData();
    } catch (error: any) {
      console.error('Error saving product:', error);
      if (error.response?.data?.message) {
        alert(error.response.data.message);
      } else {
        alert('Failed to save product');
      }
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm('Are you sure you want to delete this product?')) return;
    try {
      await productsApi.delete(id);
      loadData();
    } catch (error) {
      console.error('Error deleting product:', error);
      alert('Failed to delete product');
    }
  };

  const filteredProducts = products.filter((product) =>
    product.product_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    product.product_type.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (product.oem_name && product.oem_name.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const productsByCategory = {
    Cloud: filteredProducts.filter((p) => p.product_category === 'Cloud'),
    Security: filteredProducts.filter((p) => p.product_category === 'Security'),
    License: filteredProducts.filter((p) => p.product_category === 'License'),
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-3">
            <Package className="w-10 h-10 text-blue-600" />
            <div>
              <h1 className="text-4xl font-bold text-gray-800">Manage Products</h1>
              <p className="text-gray-600 mt-1">Manage OEM products and categories</p>
            </div>
          </div>
          <button
            onClick={handleCreate}
            className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-lg hover:from-blue-700 hover:to-indigo-700 transition shadow-md font-semibold"
          >
            <Plus className="w-5 h-5" />
            Add Product
          </button>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
          {PRODUCT_CATEGORIES.map((category) => {
            const count = productsByCategory[category as keyof typeof productsByCategory].length;
            const colors = {
              Cloud: { bg: 'bg-blue-100', text: 'text-blue-600', border: 'border-blue-500' },
              Security: { bg: 'bg-red-100', text: 'text-red-600', border: 'border-red-500' },
              License: { bg: 'bg-green-100', text: 'text-green-600', border: 'border-green-500' },
            };
            const color = colors[category as keyof typeof colors];
            
            return (
              <div key={category} className={`bg-white rounded-xl shadow-lg p-6 border-l-4 ${color.border}`}>
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-gray-600 text-sm font-semibold uppercase mb-2">
                      {category} Products
                    </h3>
                    <p className="text-4xl font-bold text-gray-800">{count}</p>
                  </div>
                  <div className={`p-3 ${color.bg} rounded-lg`}>
                    <Package className={`w-8 h-8 ${color.text}`} />
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Search Bar */}
        <div className="mb-6">
          <div className="relative">
            <Search className="absolute left-3 top-3 w-5 h-5 text-gray-400" />
            <input
              type="text"
              placeholder="Search products..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white shadow-sm"
            />
          </div>
        </div>

        {/* Products Table */}
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="text-gray-600 text-lg">Loading products...</div>
          </div>
        ) : (
          <div className="bg-white rounded-xl shadow-lg overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white">
                  <tr>
                    <th className="px-6 py-4 text-left text-sm font-semibold">OEM Name</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold">Category</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold">Product Type</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold">Product Name</th>
                    <th className="px-6 py-4 text-center text-sm font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {filteredProducts.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-6 py-12 text-center text-gray-500">
                        No products found
                      </td>
                    </tr>
                  ) : (
                    filteredProducts.map((product, index) => {
                      const categoryColors = {
                        Cloud: 'bg-blue-100 text-blue-800',
                        Security: 'bg-red-100 text-red-800',
                        License: 'bg-green-100 text-green-800',
                      };

                      return (
                        <tr
                          key={product.id}
                          className={`hover:bg-gray-50 transition ${
                            index % 2 === 0 ? 'bg-white' : 'bg-gray-50'
                          }`}
                        >
                          <td className="px-6 py-4 text-sm font-semibold text-gray-900">
                            {product.oem_name || 'N/A'}
                          </td>
                          <td className="px-6 py-4">
                            <span
                              className={`inline-flex px-3 py-1 text-xs font-semibold rounded-full ${
                                categoryColors[product.product_category as keyof typeof categoryColors]
                              }`}
                            >
                              {product.product_category}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-sm text-gray-700">
                            {product.product_type}
                          </td>
                          <td className="px-6 py-4 text-sm font-semibold text-gray-900">
                            {product.product_name}
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex items-center justify-center gap-2">
                              <button
                                onClick={() => handleEdit(product)}
                                className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition"
                                title="Edit"
                              >
                                <Edit className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => handleDelete(product.id)}
                                className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition"
                                title="Delete"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Form Modal */}
        {showForm && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-xl shadow-2xl max-w-md w-full p-6">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-2xl font-bold text-gray-800">
                  {editingProduct ? 'Edit Product' : 'Add New Product'}
                </h3>
                <button
                  onClick={() => setShowForm(false)}
                  className="p-2 hover:bg-gray-100 rounded-lg transition"
                >
                  <X className="w-5 h-5 text-gray-500" />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    OEM *
                  </label>
                  <select
                    required
                    value={formData.oem_id}
                    onChange={(e) => setFormData({ ...formData, oem_id: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  >
                    <option value="">Select OEM</option>
                    {oems.map((oem) => (
                      <option key={oem.id} value={oem.id}>
                        {oem.oem_name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Product Category *
                  </label>
                  <select
                    required
                    value={formData.product_category}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        product_category: e.target.value as 'Cloud' | 'Security' | 'License',
                      })
                    }
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  >
                    {PRODUCT_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Product Type *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.product_type}
                    onChange={(e) => setFormData({ ...formData, product_type: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder="e.g., Virtual Machine, Web Server"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Product Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.product_name}
                    onChange={(e) => setFormData({ ...formData, product_name: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder="e.g., Azure VM Standard"
                  />
                </div>

                <div className="flex gap-3 mt-6">
                  <button
                    type="button"
                    onClick={() => setShowForm(false)}
                    className="flex-1 px-4 py-3 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="flex-1 px-4 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-lg hover:from-blue-700 hover:to-indigo-700 transition font-semibold"
                  >
                    {editingProduct ? 'Update' : 'Create'} Product
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
