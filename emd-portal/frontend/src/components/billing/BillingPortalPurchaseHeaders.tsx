import { useState, useEffect } from 'react';
import { Plus, Edit, Trash2, Search, X } from 'lucide-react';
import { purchaseHeadersApi, projectsApi } from '../../services/billingPortalApi';

interface PurchaseHeader {
  id: number;
  header_name: string;
  project_id: number | null;
  project_name: string | null;
  created_at?: string;
  updated_at?: string;
}

interface Project {
  id: number;
  project_name: string;
}

export function BillingPortalPurchaseHeaders() {
  const [headers, setHeaders] = useState<PurchaseHeader[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingHeader, setEditingHeader] = useState<PurchaseHeader | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    header_name: '',
    project_id: '',
  });

  useEffect(() => {
    loadHeaders();
    loadProjects();
  }, []);

  const loadHeaders = async () => {
    try {
      setError(null);
      const response = await purchaseHeadersApi.getAll();
      setHeaders(response.data.data || []);
    } catch (error: any) {
      console.error('Error loading headers:', error);
      setError(error.response?.data?.message || 'Failed to load purchase headers. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const loadProjects = async () => {
    try {
      const response = await projectsApi.getAll();
      setProjects(response.data.data || []);
    } catch (error: any) {
      console.error('Error loading projects:', error);
    }
  };

  const handleCreate = () => {
    setEditingHeader(null);
    setFormData({
      header_name: '',
      project_id: '',
    });
    setShowForm(true);
  };

  const handleEdit = (header: PurchaseHeader) => {
    setEditingHeader(header);
    setFormData({
      header_name: header.header_name,
      project_id: header.project_id ? header.project_id.toString() : '',
    });
    setShowForm(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.header_name || formData.header_name.trim() === '') {
      alert('Please enter a header name');
      return;
    }

    try {
      setError(null);
      if (editingHeader) {
        await purchaseHeadersApi.update(editingHeader.id, {
          header_name: formData.header_name.trim(),
          project_id: formData.project_id ? parseInt(formData.project_id) : null,
        });
      } else {
        await purchaseHeadersApi.create({
          header_name: formData.header_name.trim(),
          project_id: formData.project_id ? parseInt(formData.project_id) : null,
        });
      }
      setShowForm(false);
      loadHeaders();
    } catch (error: any) {
      console.error('Error saving header:', error);
      setError(error.response?.data?.message || 'Failed to save purchase header. Please try again.');
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm('Are you sure you want to delete this purchase header?')) {
      return;
    }

    try {
      setError(null);
      await purchaseHeadersApi.delete(id);
      loadHeaders();
    } catch (error: any) {
      console.error('Error deleting header:', error);
      setError(error.response?.data?.message || 'Failed to delete purchase header. Please try again.');
    }
  };

  const filteredHeaders = headers.filter((header) =>
    header.header_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (header.project_name && header.project_name.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  return (
    <div className="flex-1 overflow-auto">
      <div className="p-8 max-w-7xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Purchase Headers</h1>
          <p className="text-gray-600 mt-2">Manage purchase headers and assign them to cloud projects</p>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg text-red-800">
            {error}
          </div>
        )}

        {/* Stats Card */}
        <div className="bg-white rounded-lg shadow p-6 mb-8">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 text-sm">Total Purchase Headers</p>
              <p className="text-4xl font-bold text-blue-600 mt-2">{headers.length}</p>
            </div>
            <div className="bg-blue-100 rounded-lg p-4">
              <div className="text-blue-600 text-4xl">📋</div>
            </div>
          </div>
        </div>

        {/* Search and Add Button */}
        <div className="flex gap-4 mb-8">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-3 w-5 h-5 text-gray-400" />
            <input
              type="text"
              placeholder="Search by header name or project..."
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
            Add Header
          </button>
        </div>

        {/* Form Modal */}
        {showForm && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg shadow-xl max-w-md w-full p-6">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-xl font-bold text-gray-900">
                  {editingHeader ? 'Edit Purchase Header' : 'Add New Purchase Header'}
                </h2>
                <button
                  onClick={() => setShowForm(false)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Header Name *
                  </label>
                  <input
                    type="text"
                    value={formData.header_name}
                    onChange={(e) => setFormData({ ...formData, header_name: e.target.value })}
                    placeholder="e.g., PH-2026-001"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Assign to Cloud Project (Optional)
                  </label>
                  <select
                    value={formData.project_id}
                    onChange={(e) => setFormData({ ...formData, project_id: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="">No Project</option>
                    {projects.map((project) => (
                      <option key={project.id} value={project.id}>
                        {project.project_name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex gap-3 pt-4">
                  <button
                    type="button"
                    onClick={() => setShowForm(false)}
                    className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="flex-1 bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-4 py-2 rounded-lg hover:shadow-lg transition"
                  >
                    {editingHeader ? 'Update' : 'Create'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Purchase Headers Table */}
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
          {loading ? (
            <div className="flex justify-center items-center py-12">
              <p className="text-gray-500">Loading purchase headers...</p>
            </div>
          ) : filteredHeaders.length === 0 ? (
            <div className="flex justify-center items-center py-12">
              <p className="text-gray-500">
                {searchTerm ? 'No headers found matching your search.' : 'No purchase headers yet. Click "Add Header" to create one.'}
              </p>
            </div>
          ) : (
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-slate-100">
                <tr>
                  <th className="border-r border-slate-200 px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider text-slate-700">Header Name</th>
                  <th className="border-r border-slate-200 px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider text-slate-700">Assigned Project</th>
                  <th className="border-r border-slate-200 px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider text-slate-700">Created</th>
                  <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider text-slate-700">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 bg-white">
                {filteredHeaders.map((header, index) => (
                  <tr key={header.id} className={`transition-colors hover:bg-slate-50 ${index % 2 === 0 ? 'bg-white' : 'bg-slate-50/40'}`}>
                    <td className="border-r border-slate-100 px-6 py-4 text-sm font-semibold text-gray-900">{header.header_name}</td>
                    <td className="border-r border-slate-100 px-6 py-4 text-sm text-gray-600">
                      {header.project_name ? (
                        <span className="inline-block px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-xs font-medium">
                          {header.project_name}
                        </span>
                      ) : (
                        <span className="text-gray-400">Not assigned</span>
                      )}
                    </td>
                    <td className="border-r border-slate-100 px-6 py-4 text-sm text-gray-600">
                      {header.created_at ? new Date(header.created_at).toLocaleDateString() : '—'}
                    </td>
                    <td className="px-6 py-4 text-sm">
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleEdit(header)}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-blue-100 bg-blue-50 text-blue-600 transition hover:bg-blue-100"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(header.id)}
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
