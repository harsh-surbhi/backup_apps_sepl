import { useState, useEffect } from 'react';
import { Building2, Plus, Edit, Trash2, Search, X } from 'lucide-react';
import { oemsApi } from '../../services/billingPortalApi';

interface OEM {
  id: number;
  oem_name: string;
  partnership_status: 'Active' | 'Inactive';
}

export function BillingPortalOEMs() {
  const [oems, setOems] = useState<OEM[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingOem, setEditingOem] = useState<OEM | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    oem_name: '',
    partnership_status: 'Active' as 'Active' | 'Inactive',
  });

  useEffect(() => {
    loadOEMs();
  }, []);

  const loadOEMs = async () => {
    try {
      setError(null);
      const response = await oemsApi.getAll();
      setOems(response.data.data || []);
    } catch (error: any) {
      console.error('Error loading OEMs:', error);
      setError(error.response?.data?.message || 'Failed to load OEMs. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = () => {
    setEditingOem(null);
    setFormData({
      oem_name: '',
      partnership_status: 'Active',
    });
    setShowForm(true);
  };

  const handleEdit = (oem: OEM) => {
    setEditingOem(oem);
    setFormData({
      oem_name: oem.oem_name,
      partnership_status: oem.partnership_status,
    });
    setShowForm(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setError(null);
      if (editingOem) {
        await oemsApi.update(editingOem.id, formData);
      } else {
        await oemsApi.create(formData);
      }
      setShowForm(false);
      loadOEMs();
    } catch (error: any) {
      console.error('Error saving OEM:', error);
      setError(error.response?.data?.message || 'Failed to save OEM. Please check all fields and try again.');
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm('Are you sure you want to delete this OEM?')) return;
    try {
      setError(null);
      await oemsApi.delete(id);
      loadOEMs();
    } catch (error: any) {
      console.error('Error deleting OEM:', error);
      setError(error.response?.data?.message || 'Failed to delete OEM. Please try again.');
    }
  };

  const filteredOems = oems.filter((oem) =>
    oem.oem_name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const activeOems = filteredOems.filter((oem) => oem.partnership_status === 'Active');
  const inactiveOems = filteredOems.filter((oem) => oem.partnership_status === 'Inactive');

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Error Message */}
        {error && (
          <div className="mb-6 bg-red-50 border-l-4 border-red-500 p-4 rounded-lg shadow-sm">
            <div className="flex items-start">
              <div className="flex-shrink-0">
                <svg className="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                </svg>
              </div>
              <div className="ml-3 flex-1">
                <p className="text-sm text-red-700 font-medium">{error}</p>
              </div>
              <button
                onClick={() => setError(null)}
                className="ml-3 flex-shrink-0 text-red-400 hover:text-red-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>
        )}

        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-lg bg-blue-600 text-white">
              <Building2 className="w-7 h-7" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Manage OEMs</h1>
              <p className="text-gray-600 mt-1">Manage Original Equipment Manufacturers</p>
            </div>
          </div>
          <button
            onClick={handleCreate}
            className="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition shadow-sm font-semibold"
          >
            <Plus className="w-5 h-5" />
            Add OEM
          </button>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
          <div className="bg-white rounded-xl shadow-lg p-6 border-l-4 border-green-500">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-gray-600 text-sm font-semibold uppercase mb-2">
                  Active Partnerships
                </h3>
                <p className="text-4xl font-bold text-gray-800">{activeOems.length}</p>
              </div>
              <div className="p-3 bg-green-100 rounded-lg">
                <Building2 className="w-8 h-8 text-green-600" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-lg p-6 border-l-4 border-red-500">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-gray-600 text-sm font-semibold uppercase mb-2">
                  Inactive Partnerships
                </h3>
                <p className="text-4xl font-bold text-gray-800">{inactiveOems.length}</p>
              </div>
              <div className="p-3 bg-red-100 rounded-lg">
                <Building2 className="w-8 h-8 text-red-600" />
              </div>
            </div>
          </div>
        </div>

        {/* Search Bar */}
        <div className="mb-6">
          <div className="relative">
            <Search className="absolute left-3 top-3 w-5 h-5 text-gray-400" />
            <input
              type="text"
              placeholder="Search OEMs..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500 bg-white shadow-sm"
            />
          </div>
        </div>

        {/* OEMs Table */}
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="text-gray-600 text-lg">Loading OEMs...</div>
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-slate-100">
                  <tr>
                    <th className="border-r border-slate-200 px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider text-slate-700">OEM Name</th>
                    <th className="border-r border-slate-200 px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider text-slate-700">
                      Partnership Status
                    </th>
                    <th className="px-6 py-4 text-center text-xs font-semibold uppercase tracking-wider text-slate-700">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 bg-white">
                  {filteredOems.length === 0 ? (
                    <tr>
                      <td colSpan={3} className="px-6 py-14 text-center text-sm text-gray-500">
                        No OEMs found
                      </td>
                    </tr>
                  ) : (
                    filteredOems.map((oem, index) => (
                      <tr
                        key={oem.id}
                        className={`transition-colors hover:bg-slate-50 ${
                          index % 2 === 0 ? 'bg-white' : 'bg-slate-50/40'
                        }`}
                      >
                        <td className="border-r border-slate-100 px-6 py-4 text-sm font-semibold text-gray-900">
                          {oem.oem_name}
                        </td>
                        <td className="border-r border-slate-100 px-6 py-4">
                          <span
                            className={`inline-flex px-3 py-1 text-xs font-semibold rounded-full ${
                              oem.partnership_status === 'Active'
                                ? 'bg-green-100 text-green-800'
                                : 'bg-red-100 text-red-800'
                            }`}
                          >
                            {oem.partnership_status}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center justify-center gap-2">
                            <button
                              onClick={() => handleEdit(oem)}
                              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-blue-100 bg-blue-50 text-blue-600 transition hover:bg-blue-100"
                              title="Edit"
                            >
                              <Edit className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleDelete(oem.id)}
                              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-red-100 bg-red-50 text-red-600 transition hover:bg-red-100"
                              title="Delete"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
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
                  {editingOem ? 'Edit OEM' : 'Add New OEM'}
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
                    OEM Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.oem_name}
                    onChange={(e) => setFormData({ ...formData, oem_name: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
                    placeholder="e.g., Microsoft Corporation"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Partnership Status *
                  </label>
                  <select
                    required
                    value={formData.partnership_status}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        partnership_status: e.target.value as 'Active' | 'Inactive',
                      })
                    }
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
                  >
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                  </select>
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
                    className="flex-1 px-4 py-3 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-lg hover:from-purple-700 hover:to-pink-700 transition font-semibold"
                  >
                    {editingOem ? 'Update' : 'Create'} OEM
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
