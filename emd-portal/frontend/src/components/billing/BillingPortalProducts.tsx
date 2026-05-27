import { useState, useEffect } from 'react';
import { Package, Plus, Edit, Trash2, Search, X, ChevronDown } from 'lucide-react';
import { productsApi, oemsApi } from '../../services/billingPortalApi';

interface Product {
  id: number;
  oem_id: number;
  oem_name: string;
  product_category: 'Cloud' | 'Security' | 'License';
  product_type: string;
  product_name: string;
}

interface OEM {
  id: number;
  oem_name: string;
}

const CLOUD_PRODUCT_TYPES = [
  'Compute',
  'Networking',
  'Storage',
  'Web',
  'Mobile',
  'Containers',
  'Databases',
  'Analytics',
  'AI + Machine Learning',
  'Internet of Things',
  'Integration',
  'Identity',
  'Security',
  'Developer Tools',
  'DevOps',
  'Management and Governance',
  'Media',
  'Migration',
  'Mixed Reality',
  'Hybrid + multicloud',
];

export function BillingPortalProducts() {
  const [products, setProducts] = useState<Product[]>([]);
  const [oems, setOems] = useState<OEM[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [showProductTypeDropdown, setShowProductTypeDropdown] = useState(false);
  const [showAddProductType, setShowAddProductType] = useState(false);
  const [newProductType, setNewProductType] = useState('');
  const [customProductTypes, setCustomProductTypes] = useState<string[]>([]);
  const [formData, setFormData] = useState({
    oem_id: '',
    product_category: 'Cloud' as 'Cloud' | 'Security' | 'License',
    product_type: '',
    product_name: '',
  });

  useEffect(() => {
    loadProducts();
    loadOEMs();
  }, []);

  const loadProducts = async () => {
    try {
      setError(null);
      const response = await productsApi.getAll();
      setProducts(response.data.data || []);
    } catch (error: any) {
      console.error('Error loading products:', error);
      setError(error.response?.data?.message || 'Failed to load products. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const loadOEMs = async () => {
    try {
      const response = await oemsApi.getAll();
      setOems(response.data.data || []);
    } catch (error: any) {
      console.error('Error loading OEMs:', error);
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
    setShowProductTypeDropdown(false);
    setShowAddProductType(false);
    setNewProductType('');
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
    setShowProductTypeDropdown(false);
    setShowAddProductType(false);
    setNewProductType('');
    setShowForm(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.oem_id || !formData.product_type || !formData.product_name) {
      alert('Please fill in all fields');
      return;
    }

    try {
      setError(null);
      if (editingProduct) {
        await productsApi.update(editingProduct.id, {
          oem_id: parseInt(formData.oem_id),
          product_category: formData.product_category,
          product_type: formData.product_type,
          product_name: formData.product_name,
        });
      } else {
        await productsApi.create({
          oem_id: parseInt(formData.oem_id),
          product_category: formData.product_category,
          product_type: formData.product_type,
          product_name: formData.product_name,
        });
      }
      setShowForm(false);
      setShowProductTypeDropdown(false);
      setShowAddProductType(false);
      setNewProductType('');
      loadProducts();
    } catch (error: any) {
      console.error('Error saving product:', error);
      setError(error.response?.data?.message || 'Failed to save product. Please try again.');
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm('Are you sure you want to delete this product?')) {
      return;
    }

    try {
      setError(null);
      await productsApi.delete(id);
      loadProducts();
    } catch (error: any) {
      console.error('Error deleting product:', error);
      setError(error.response?.data?.message || 'Failed to delete product. Please try again.');
    }
  };

  const filteredProducts = products.filter(product =>
    product.product_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    product.product_type.toLowerCase().includes(searchTerm.toLowerCase()) ||
    product.oem_name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getCategoryColor = (category: string) => {
    switch (category) {
      case 'Cloud':
        return 'bg-blue-100 text-blue-800';
      case 'Security':
        return 'bg-red-100 text-red-800';
      case 'License':
        return 'bg-green-100 text-green-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="flex-1 overflow-auto">
      <div className="p-8 max-w-7xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Manage Products</h1>
          <p className="text-gray-600 mt-2">Add and manage products for your OEMs</p>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg text-red-800">
            {error}
          </div>
        )}

        {/* Stats Cards */}
        <div className="grid grid-cols-3 gap-4 mb-8">
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm">Cloud Products</p>
                <p className="text-3xl font-bold text-blue-600 mt-2">
                  {products.filter(p => p.product_category === 'Cloud').length}
                </p>
              </div>
              <div className="bg-blue-100 rounded-lg p-3">
                <Package className="w-8 h-8 text-blue-600" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm">Security Products</p>
                <p className="text-3xl font-bold text-red-600 mt-2">
                  {products.filter(p => p.product_category === 'Security').length}
                </p>
              </div>
              <div className="bg-red-100 rounded-lg p-3">
                <Package className="w-8 h-8 text-red-600" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm">License Products</p>
                <p className="text-3xl font-bold text-green-600 mt-2">
                  {products.filter(p => p.product_category === 'License').length}
                </p>
              </div>
              <div className="bg-green-100 rounded-lg p-3">
                <Package className="w-8 h-8 text-green-600" />
              </div>
            </div>
          </div>
        </div>

        {/* Search and Add Button */}
        <div className="flex gap-4 mb-8">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-3 w-5 h-5 text-gray-400" />
            <input
              type="text"
              placeholder="Search products by name, type, or OEM..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
          <button
            onClick={handleCreate}
            className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-6 py-2 rounded-lg hover:shadow-lg transition flex items-center gap-2"
          >
            <Plus className="w-5 h-5" />
            Add Product
          </button>
        </div>

        {/* Form Modal */}
        {showForm && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg shadow-xl max-w-md w-full p-6">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-xl font-bold text-gray-900">
                  {editingProduct ? 'Edit Product' : 'Add New Product'}
                </h2>
                <button
                  onClick={() => {
                    setShowForm(false);
                    setShowProductTypeDropdown(false);
                    setShowAddProductType(false);
                    setNewProductType('');
                  }}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    OEM *
                  </label>
                  <select
                    value={formData.oem_id}
                    onChange={(e) => setFormData({ ...formData, oem_id: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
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
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Category *
                  </label>
                  <select
                    value={formData.product_category}
                    onChange={(e) => setFormData({ ...formData, product_category: e.target.value as any })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="Cloud">Cloud</option>
                    <option value="Security">Security</option>
                    <option value="License">License</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Product Type *
                  </label>
                  {formData.product_category === 'Cloud' ? (
                    <div className="relative">
                      <button
                        type="button"
                        onClick={() => setShowProductTypeDropdown(!showProductTypeDropdown)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-left flex items-center justify-between bg-white"
                      >
                        <span>{formData.product_type || 'Select Product Type'}</span>
                        <ChevronDown className="w-4 h-4" />
                      </button>
                      {showProductTypeDropdown && (
                        <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-300 rounded-lg shadow-lg z-10 max-h-64 overflow-y-auto">
                          {!showAddProductType ? (
                            <>
                              {[...CLOUD_PRODUCT_TYPES, ...customProductTypes].map((type) => (
                                <button
                                  key={type}
                                  type="button"
                                  onClick={() => {
                                    setFormData({ ...formData, product_type: type });
                                    setShowProductTypeDropdown(false);
                                  }}
                                  className="w-full text-left px-4 py-2 hover:bg-blue-50 border-b border-gray-100 last:border-b-0"
                                >
                                  {type}
                                </button>
                              ))}
                              <button
                                type="button"
                                onClick={() => setShowAddProductType(true)}
                                className="w-full text-left px-4 py-2 border-t border-gray-200 text-blue-600 hover:bg-blue-50 flex items-center gap-2 font-medium"
                              >
                                <Plus className="w-4 h-4" />
                                Add Product Type
                              </button>
                            </>
                          ) : (
                            <div className="p-3 border-t border-gray-200">
                              <input
                                type="text"
                                value={newProductType}
                                onChange={(e) => setNewProductType(e.target.value)}
                                placeholder="Enter new type"
                                autoFocus
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent mb-2"
                              />
                              <div className="flex gap-2">
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (newProductType.trim()) {
                                      setCustomProductTypes([...customProductTypes, newProductType]);
                                      setFormData({ ...formData, product_type: newProductType });
                                      setNewProductType('');
                                      setShowAddProductType(false);
                                      setShowProductTypeDropdown(false);
                                    }
                                  }}
                                  className="flex-1 px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm font-medium"
                                >
                                  Add
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setShowAddProductType(false);
                                    setNewProductType('');
                                  }}
                                  className="flex-1 px-3 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 text-sm font-medium"
                                >
                                  Cancel
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  ) : (
                    <input
                      type="text"
                      value={formData.product_type}
                      onChange={(e) => setFormData({ ...formData, product_type: e.target.value })}
                      placeholder="e.g., Virtual Machine"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Product Name *
                  </label>
                  <input
                    type="text"
                    value={formData.product_name}
                    onChange={(e) => setFormData({ ...formData, product_name: e.target.value })}
                    placeholder="e.g., Azure VM Standard"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>

                <div className="flex gap-3 pt-4">
                  <button
                    type="button"
                    onClick={() => {
                      setShowForm(false);
                      setShowProductTypeDropdown(false);
                      setShowAddProductType(false);
                      setNewProductType('');
                    }}
                    className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="flex-1 bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-4 py-2 rounded-lg hover:shadow-lg transition"
                  >
                    {editingProduct ? 'Update' : 'Create'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Products Table */}
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
          {loading ? (
            <div className="flex justify-center items-center py-12">
              <p className="text-gray-500">Loading products...</p>
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="flex justify-center items-center py-12">
              <p className="text-gray-500">
                {searchTerm ? 'No products found matching your search.' : 'No products yet. Click "Add Product" to create one.'}
              </p>
            </div>
          ) : (
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-slate-100">
                <tr>
                  <th className="border-r border-slate-200 px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider text-slate-700">OEM</th>
                  <th className="border-r border-slate-200 px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider text-slate-700">Category</th>
                  <th className="border-r border-slate-200 px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider text-slate-700">Type</th>
                  <th className="border-r border-slate-200 px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider text-slate-700">Name</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider text-slate-700">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 bg-white">
                {filteredProducts.map((product, index) => (
                  <tr key={product.id} className={`transition-colors hover:bg-slate-50 ${index % 2 === 0 ? 'bg-white' : 'bg-slate-50/40'}`}>
                    <td className="border-r border-slate-100 px-6 py-4 text-sm text-gray-900">{product.oem_name}</td>
                    <td className="border-r border-slate-100 px-6 py-4 text-sm">
                      <span className={`inline-block px-3 py-1 rounded-full text-xs font-medium ${getCategoryColor(product.product_category)}`}>
                        {product.product_category}
                      </span>
                    </td>
                    <td className="border-r border-slate-100 px-6 py-4 text-sm text-gray-600">{product.product_type}</td>
                    <td className="border-r border-slate-100 px-6 py-4 text-sm text-gray-900 font-medium">{product.product_name}</td>
                    <td className="px-6 py-4 text-sm">
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleEdit(product)}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-blue-100 bg-blue-50 text-blue-600 transition hover:bg-blue-100"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(product.id)}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-red-100 bg-red-50 text-red-600 transition hover:bg-red-100"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
