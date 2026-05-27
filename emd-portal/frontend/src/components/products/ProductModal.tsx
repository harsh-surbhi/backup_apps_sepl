import React, { useEffect, useState } from 'react';
import { X, Plus, Trash2 } from 'lucide-react';
import { productsApi, usersApi } from '../../services/api';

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

interface ProductModalProps {
  product: Partial<Product> | null;
  onClose: (saved?: boolean) => void;
}

function formatDateForInput(dateStr?: string): string {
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
}

function normalizeProduct(p?: Partial<Product> | null): Product {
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

export function ProductModal({ product, onClose }: ProductModalProps) {
  const [formData, setFormData] = useState<Product>(normalizeProduct(product));
  const [newEmail, setNewEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [fetching, setFetching] = useState(product?.id ? true : false);
  const [emailSuggestions, setEmailSuggestions] = useState<string[]>([]);
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);

  // Fetch fresh product data when editing
  useEffect(() => {
    if (product?.id) {
      fetchProductData();
    } else {
      setFormData(normalizeProduct(product));
      setFetching(false);
    }
  }, [product?.id]);

  const fetchProductData = async () => {
    if (!product?.id) return;
    try {
      setFetching(true);
      const response = await productsApi.getOne(product.id);
      setFormData(normalizeProduct(response.data));
    } catch (err) {
      console.error('Failed to fetch product details:', err);
      setError('Failed to load product details');
      setFormData(normalizeProduct(product));
    } finally {
      setFetching(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: name === 'price' ? (value ? parseFloat(value) : null) : value,
    }));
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

  const handleEmailChange = async (value: string) => {
    setNewEmail(value);
    
    // Search for AD users when typing
    if (value.trim().length >= 2) {
      try {
        setLoadingSuggestions(true);
        const response = await usersApi.searchAD(value);
        const raw = response?.data;
        const users = Array.isArray(raw)
          ? raw
          : (raw?.users || raw?.data || []);
        const suggestions = users
          .map((user: any) => {
            if (typeof user === 'string') return user;
            return user?.email || user?.mail || user?.userPrincipalName || '';
          })
          .filter((email: string) => !!email && email.includes('@'));
        setEmailSuggestions(Array.from(new Set(suggestions)).slice(0, 10));
      } catch (err) {
        console.error('Error searching AD users:', err);
        setEmailSuggestions([]);
      } finally {
        setLoadingSuggestions(false);
      }
    } else {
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
    setLoading(true);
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
        setLoading(false);
        return;
      }

      if (product?.id) {
        await productsApi.update(product.id, payload);
      } else {
        await productsApi.create(payload);
      }
      onClose(true); // Pass true to indicate successful save
    } catch (err: any) {
      setError(err?.response?.data?.error || err?.response?.data?.message || 'Failed to save product');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center p-6 border-b">
          <h2 className="text-2xl font-bold text-gray-900">
            {product ? 'Edit Product' : 'Add New Product'}
          </h2>
          <button onClick={onClose} className="p-1 hover:bg-gray-100 rounded">
            <X size={24} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {fetching && (
            <div className="p-4 bg-blue-50 border border-blue-200 rounded text-blue-700">
              Loading product details...
            </div>
          )}
          
          {error && (
            <div className="p-4 bg-red-50 border border-red-200 rounded text-red-700">
              {error}
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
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
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Vendor / Company
              </label>
              <input
                type="text"
                name="vendor"
                value={formData.vendor}
                onChange={handleChange}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Purchase Date
              </label>
              <input
                type="date"
                name="purchase_date"
                value={formData.purchase_date}
                onChange={handleChange}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-600"
              />
            </div>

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
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-600"
              />
            </div>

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
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Notes / Details
            </label>
            <textarea
              name="notes"
              value={formData.notes}
              onChange={handleChange}
              rows={3}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-600"
            />
          </div>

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
                  className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-600"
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
                        className="w-full text-left px-4 py-2 hover:bg-blue-50 text-sm text-gray-700 border-b last:border-b-0"
                      >
                        {email}
                      </button>
                    ))}
                </div>
              )}
            </div>

            {(() => {
              const emails = Array.isArray(formData?.notification_emails)
                ? formData.notification_emails
                : [];
              return emails.length > 0;
            })() && (
              <div className="space-y-2">
                {(
                  Array.isArray(formData?.notification_emails)
                    ? formData.notification_emails
                    : []
                ).map((email) => (
                  <div key={email} className="flex items-center justify-between bg-gray-50 p-3 rounded">
                    <span className="text-sm text-gray-700">{email}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveEmail(email)}
                      className="text-red-600 hover:bg-red-50 p-1 rounded transition"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex gap-4 justify-end pt-4">
            <button
              type="button"
              onClick={() => onClose(false)}
              className="px-6 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition disabled:opacity-50"
            >
              {loading ? 'Saving...' : 'Save Product'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
