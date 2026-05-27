import { useState, useEffect } from 'react';
import { Building2, Plus, Edit, Trash2, Search, X } from 'lucide-react';
import { oemsApi } from '../services/api';

interface OEM {
  id: number;
  oem_name: string;
  partnership_status: 'Active' | 'Inactive';
}

export function ManageOEMs() {
  const [oems, setOems] = useState<OEM[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingOem, setEditingOem] = useState<OEM | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [formData, setFormData] = useState({
    oem_name: '',
    partnership_status: 'Active' as 'Active' | 'Inactive',
  });

  useEffect(() => {
    loadOEMs();
  }, []);

  const loadOEMs = async () => {
    try {
      const response = await oemsApi.getAll();
      setOems(response.data.data || []);
    } catch (error) {
      console.error('Error loading OEMs:', error);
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
      if (editingOem) {
        await oemsApi.update(editingOem.id, formData);
      } else {
        await oemsApi.create(formData);
      }
      setShowForm(false);
      loadOEMs();
    } catch (error: any) {
      console.error('Error saving OEM:', error);
      if (error.response?.data?.message) {
        alert(error.response.data.message);
      } else {
        alert('Failed to save OEM');
      }
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm('Are you sure you want to delete this OEM?')) return;
    try {
      await oemsApi.delete(id);
      loadOEMs();
    } catch (error) {
      console.error('Error deleting OEM:', error);
      alert('Failed to delete OEM');
    }
  };

  const filteredOems = oems.filter((oem) =>
    oem.oem_name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const activeOems = filteredOems.filter((oem) => oem.partnership_status === 'Active');
  const inactiveOems = filteredOems.filter((oem) => oem.partnership_status === 'Inactive');

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 to-pink-100 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-3">
            <Building2 className="w-10 h-10 text-purple-600" />
            <div>
              <h1 className="text-4xl font-bold text-gray-800">Manage OEMs</h1>
              <p className="text-gray-600 mt-1">Manage Original Equipment Manufacturers</p>
            </div>
          </div>
          <button
            onClick={handleCreate}
            className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-lg hover:from-purple-700 hover:to-pink-700 transition shadow-md font-semibold"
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
          <div className="bg-white rounded-xl shadow-lg overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gradient-to-r from-purple-600 to-pink-600 text-white">
                  <tr>
                    <th className="px-6 py-4 text-left text-sm font-semibold">OEM Name</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold">
                      Partnership Status
                    </th>
                    <th className="px-6 py-4 text-center text-sm font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {filteredOems.length === 0 ? (
                    <tr>
                      <td colSpan={3} className="px-6 py-12 text-center text-gray-500">
                        No OEMs found
                      </td>
                    </tr>
                  ) : (
                    filteredOems.map((oem, index) => (
                      <tr
                        key={oem.id}
                        className={`hover:bg-gray-50 transition ${
                          index % 2 === 0 ? 'bg-white' : 'bg-gray-50'
                        }`}
                      >
                        <td className="px-6 py-4 text-sm font-semibold text-gray-900">
                          {oem.oem_name}
                        </td>
                        <td className="px-6 py-4">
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
                              className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition"
                              title="Edit"
                            >
                              <Edit className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleDelete(oem.id)}
                              className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition"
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
