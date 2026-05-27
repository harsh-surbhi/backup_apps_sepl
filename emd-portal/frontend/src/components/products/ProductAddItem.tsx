import React, { useEffect, useState } from 'react';
import { Plus, Edit, Trash2, AlertCircle, CheckCircle, Package, X } from 'lucide-react';
import { productsApi, usersApi } from '../../services/api';
import { useAuth } from '../../context/AuthContext';

interface Product {
  id?: number;
  name: string;
  vendor: string;
  purchase_date: string;
  expiry_date: string;
  price: number | null;
  notes: string;
  notification_emails: string[];
}

function normalizeProduct(p?: Partial<Product> | null): Product {
  const formatDateForInput = (dateStr?: string): string => {
    if (!dateStr) return '';
    try {
      const date = new Date(dateStr);
      if (isNaN(date.getTime())) return '';
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const day = String(date.getDate()).padStart(2, '0');
      return `${year}-${month}-${day}`;
    } catch (e) {
      return '';
    }
  };

  return {
    id: p?.id,
    name: p?.name ?? '',
    vendor: p?.vendor ?? '',
    purchase_date: formatDateForInput(p?.purchase_date),
    expiry_date: formatDateForInput(p?.expiry_date),
    price: typeof p?.price === 'number' ? (p?.price as number) : p?.price ?? null,
    notes: p?.notes ?? '',
    notification_emails: Array.isArray(p?.notification_emails) ? (p?.notification_emails as string[]) : [],
  };
}

export function ProductAddItem() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [formData, setFormData] = useState<Product>(normalizeProduct(null));
  const [newEmail, setNewEmail] = useState('');
  const [emailSuggestions, setEmailSuggestions] = useState<string[]>([]);
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);
  const [formLoading, setFormLoading] = useState(false);
  const { user } = useAuth();

  useEffect(() => {
    fetchProducts();
  }, []);

  const fetchProducts = async () => {
    try {
      setLoading(true);
      setError('');
      const response = await productsApi.getAll();
      setProducts(response.data);
    } catch (err: any) {
      console.error('Failed to fetch products:', err);
      setError(err.response?.data?.error || 'Failed to load products');
      setProducts([]);
    } finally {
      setLoading(false);
    }
  };

  const handleAddNew = () => {
    setEditingProduct(null);
    setFormData(normalizeProduct(null));
    setNewEmail('');
    setEmailSuggestions([]);
    setError('');
    setShowForm(true);
  };

  const handleEdit = (product: Product) => {
    setEditingProduct(product);
    setFormData(normalizeProduct(product));
    setNewEmail('');
    setEmailSuggestions([]);
    setError('');
    setShowForm(true);
  };

  const handleCloseForm = () => {
    setShowForm(false);
    setEditingProduct(null);
    setFormData(normalizeProduct(null));
    setNewEmail('');
    setEmailSuggestions([]);
    setError('');
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: name === 'price' ? (value ? parseFloat(value) : null) : value,
    }));
  };

  const handleEmailChange = async (value: string) => {
    setNewEmail(value);

    if (value.length < 2) {
      setEmailSuggestions([]);
      return;
    }

    try {
      setLoadingSuggestions(true);
      const response = await usersApi.searchAD(value);

      // Normalize response shape
      const userList = response.data?.users || response.data?.data || (Array.isArray(response.data) ? response.data : []);
      const emails = userList
        .map((u: any) => u.email || u.mail || u.userPrincipalName)
        .filter((email: string) => email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
        .filter((email: string, idx: number, arr: string[]) => arr.indexOf(email) === idx);

      setEmailSuggestions(emails);
    } catch (err) {
      console.error('Error fetching AD users:', err);
      setEmailSuggestions([]);
    } finally {
      setLoadingSuggestions(false);
    }
  };

  const handleAddEmail = () => {
    if (newEmail && !formData.notification_emails.includes(newEmail)) {
      setFormData((prev) => ({
        ...prev,
        notification_emails: [...prev.notification_emails, newEmail],
      }));
      setNewEmail('');
      setEmailSuggestions([]);
    }
  };

  const handleRemoveEmail = (email: string) => {
    setFormData((prev) => ({
      ...prev,
      notification_emails: prev.notification_emails.filter((e) => e !== email),
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormLoading(true);
    setError('');

    try {
      const payload = {
        name: formData.name?.trim(),
        vendor: formData.vendor?.trim() || '',
        purchase_date: formData.purchase_date || null,
        expiry_date: formData.expiry_date,
        price: Number.isFinite(Number(formData.price)) ? Number(formData.price) : null,
        notes: formData.notes?.trim() || '',
        notification_emails: (formData.notification_emails || [])
          .map((email) => String(email || '').trim())
          .filter((email) => !!email),
      };

      if (!payload.name || !payload.expiry_date) {
        setError('Product name and expiry date are required');
        setFormLoading(false);
        return;
      }

      if (editingProduct?.id) {
        await productsApi.update(editingProduct.id, payload);
        setSuccessMessage('Product updated successfully');
      } else {
        await productsApi.create(payload);
        setSuccessMessage('Product added successfully');
      }

      setTimeout(() => setSuccessMessage(''), 3000);
      handleCloseForm();
      fetchProducts();
    } catch (err: any) {
      setError(err?.response?.data?.error || err?.response?.data?.message || 'Failed to save product');
      console.error(err);
    } finally {
      setFormLoading(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (window.confirm('Are you sure you want to delete this product?')) {
      try {
        await productsApi.delete(id);
        setProducts(products.filter((p) => p.id !== id));
        setSuccessMessage('Product deleted successfully');
        setTimeout(() => setSuccessMessage(''), 3000);
      } catch (err: any) {
        console.error('Failed to delete product:', err);
        setError(err.response?.data?.error || 'Failed to delete product');
      }
    }
  };

  if (loading && !showForm) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center">
          <Package className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <p className="text-gray-600">Loading products...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-6 py-8 max-w-7xl">
      {error && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700 flex items-start gap-3">
          <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {successMessage && (
        <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-lg text-green-700 flex items-start gap-3">
          <CheckCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
          <span>{successMessage}</span>
        </div>
      )}

      {/* Add Product Button */}
      <div className="mb-6">
        <button
          onClick={handleAddNew}
          className="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition font-medium shadow-md"
        >
          <Plus size={20} /> Add New Product
        </button>
      </div>

      {/* Product Form Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50 overflow-y-auto">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl my-8">
            {/* Form Header */}
            <div className="flex justify-between items-center p-6 border-b border-gray-200">
              <h2 className="text-2xl font-bold text-gray-900">
                {editingProduct ? 'Edit Product' : 'Add New Product'}
              </h2>
              <button
                onClick={handleCloseForm}
                className="p-1 hover:bg-gray-100 rounded transition"
              >
                <X size={24} />
              </button>
            </div>

            {/* Form Body */}
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {error && (
                <div className="p-4 bg-red-50 border border-red-200 rounded text-red-700">
                  {error}
                </div>
              )}

              {/* Grid for fields */}
              <div className="grid grid-cols-2 gap-4">
                {/* Product Name */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Product Name *
                  </label>
                  <input
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    required
                    placeholder="Enter product name"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-600 focus:border-transparent"
                  />
                </div>

                {/* Vendor */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Vendor / Company
                  </label>
                  <input
                    type="text"
                    name="vendor"
                    value={formData.vendor}
                    onChange={handleChange}
                    placeholder="Enter vendor name"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-600 focus:border-transparent"
                  />
                </div>

                {/* Purchase Date */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Purchase Date
                  </label>
                  <input
                    type="date"
                    name="purchase_date"
                    value={formData.purchase_date}
                    onChange={handleChange}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-600 focus:border-transparent"
                  />
                </div>

                {/* Expiry Date */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Expiry Date *
                  </label>
                  <input
                    type="date"
                    name="expiry_date"
                    value={formData.expiry_date}
                    onChange={handleChange}
                    required
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-600 focus:border-transparent"
                  />
                </div>

                {/* Price */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Price (₹)
                  </label>
                  <input
                    type="number"
                    name="price"
                    value={formData.price || ''}
                    onChange={handleChange}
                    step="0.01"
                    placeholder="0.00"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-600 focus:border-transparent"
                  />
                </div>
              </div>

              {/* Notes */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Notes / Details
                </label>
                <textarea
                  name="notes"
                  value={formData.notes}
                  onChange={handleChange}
                  placeholder="Add any additional notes..."
                  rows={3}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-600 focus:border-transparent"
                />
              </div>

              {/* Notification Emails */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Notification Emails
                </label>
                <div className="relative mb-3">
                  <div className="flex gap-2">
                    <input
                      type="email"
                      value={newEmail}
                      onChange={(e) => handleEmailChange(e.target.value)}
                      placeholder="Enter email address (min 2 chars for suggestions)"
                      className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-600 focus:border-transparent"
                      onKeyPress={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddEmail();
                        }
                      }}
                    />
                    <button
                      type="button"
                      onClick={handleAddEmail}
                      className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition flex items-center gap-2"
                    >
                      <Plus size={18} /> Add
                    </button>
                  </div>

                  {/* Email suggestions dropdown */}
                  {emailSuggestions.length > 0 && (
                    <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-300 rounded-lg shadow-lg z-10">
                      {loadingSuggestions && (
                        <div className="px-4 py-2 text-sm text-gray-500">Loading...</div>
                      )}
                      {!loadingSuggestions &&
                        emailSuggestions.map((email) => (
                          <button
                            key={email}
                            type="button"
                            onClick={() => {
                              setNewEmail(email);
                              setEmailSuggestions([]);
                            }}
                            className="w-full text-left px-4 py-2 hover:bg-blue-50 text-sm text-gray-700 border-b last:border-b-0 transition"
                          >
                            {email}
                          </button>
                        ))}
                    </div>
                  )}
                </div>

                {/* Added Emails */}
                {formData.notification_emails.length > 0 && (
                  <div className="space-y-2">
                    {formData.notification_emails.map((email) => (
                      <div
                        key={email}
                        className="flex items-center justify-between bg-gray-50 p-3 rounded border border-gray-200"
                      >
                        <span className="text-sm text-gray-700">{email}</span>
                        <button
                          type="button"
                          onClick={() => handleRemoveEmail(email)}
                          className="text-red-600 hover:bg-red-50 p-1 rounded transition"
                          title="Remove email"
                        >
                          <Trash2 size={18} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Form Actions */}
              <div className="flex gap-4 justify-end pt-4 border-t">
                <button
                  type="button"
                  onClick={handleCloseForm}
                  className="px-6 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={formLoading}
                  className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {formLoading ? 'Saving...' : 'Save Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Products List */}
      <div className="bg-white rounded-lg shadow-md overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-gray-900">All Products</h2>
          <span className="text-sm text-gray-600 bg-gray-100 px-3 py-1 rounded-full">
            {products.length} total
          </span>
        </div>

        {products.length === 0 ? (
          <div className="p-8 text-center">
            <Package className="w-12 h-12 text-gray-300 mx-auto mb-3" />
            <p className="text-gray-500 mb-4">No products added yet</p>
            <button
              onClick={handleAddNew}
              className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
            >
              <Plus size={18} /> Add First Product
            </button>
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
                    Emails
                  </th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-700">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {products.map((product) => {
                  const expiryDate = new Date(product.expiry_date);
                  const today = new Date();

                  let rowClass = 'hover:bg-gray-50';
                  if (expiryDate < today) {
                    rowClass = 'bg-red-50 hover:bg-red-100';
                  } else if (
                    expiryDate <=
                    new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000)
                  ) {
                    rowClass = 'bg-yellow-50 hover:bg-yellow-100';
                  }

                  return (
                    <tr key={product.id} className={`border-b border-gray-200 transition ${rowClass}`}>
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
                      <td className="px-6 py-4 text-sm text-gray-600">
                        <div className="flex flex-wrap gap-1">
                          {product.notification_emails && product.notification_emails.length > 0 ? (
                            product.notification_emails.slice(0, 2).map((email) => (
                              <span
                                key={email}
                                className="inline-block px-2 py-1 bg-blue-100 text-blue-700 rounded text-xs"
                                title={email}
                              >
                                {email.split('@')[0]}
                              </span>
                            ))
                          ) : (
                            <span className="text-gray-400">None</span>
                          )}
                          {product.notification_emails && product.notification_emails.length > 2 && (
                            <span className="inline-block px-2 py-1 bg-gray-100 text-gray-700 rounded text-xs">
                              +{product.notification_emails.length - 2}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4 text-sm">
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => handleEdit(product)}
                            className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition"
                            title="Edit"
                          >
                            <Edit size={18} />
                          </button>
                          <button
                            onClick={() => product.id && handleDelete(product.id)}
                            className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition"
                            title="Delete"
                          >
                            <Trash2 size={18} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
