import { useState, useEffect } from 'react';
import { Plus, Edit, Trash2, ChevronDown, ChevronUp, X, Save } from 'lucide-react';
import { salesHeadersApi } from '../services/api';

interface SalesHeader {
  id: number;
  project_id: number;
  header_name: string;
  quantity: number;
  description: string | null;
  display_order: number;
  is_expanded: boolean;
}

interface SalesHeadersManagerProps {
  projectId: number;
  projectName: string;
  onClose: () => void;
}

export function SalesHeadersManager({ projectId, projectName, onClose }: SalesHeadersManagerProps) {
  const [headers, setHeaders] = useState<SalesHeader[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingHeader, setEditingHeader] = useState<SalesHeader | null>(null);
  const [formData, setFormData] = useState({
    header_name: '',
    quantity: 1,
    description: '',
  });

  useEffect(() => {
    loadHeaders();
  }, [projectId]);

  const loadHeaders = async () => {
    try {
      setLoading(true);
      const response = await salesHeadersApi(projectId).list();
      setHeaders(response.data.data || []);
    } catch (error) {
      console.error('Error loading sales headers:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateClick = () => {
    setEditingHeader(null);
    setFormData({
      header_name: '',
      quantity: 1,
      description: '',
    });
    setShowForm(true);
  };

  const handleEditClick = (header: SalesHeader) => {
    setEditingHeader(header);
    setFormData({
      header_name: header.header_name,
      quantity: header.quantity,
      description: header.description || '',
    });
    setShowForm(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingHeader) {
        await salesHeadersApi(projectId).update(editingHeader.id, formData);
      } else {
        await salesHeadersApi(projectId).create(formData);
      }
      setShowForm(false);
      loadHeaders();
    } catch (error) {
      console.error('Error saving sales header:', error);
      alert('Failed to save sales header');
    }
  };

  const handleDelete = async (headerId: number) => {
    if (window.confirm('Are you sure you want to delete this sales header?')) {
      try {
        await salesHeadersApi(projectId).delete(headerId);
        loadHeaders();
      } catch (error) {
        console.error('Error deleting sales header:', error);
        alert('Failed to delete sales header');
      }
    }
  };

  const toggleExpanded = async (header: SalesHeader) => {
    try {
      await salesHeadersApi(projectId).update(header.id, { is_expanded: !header.is_expanded });
      loadHeaders();
    } catch (error) {
      console.error('Error toggling expansion:', error);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4 overflow-y-auto">
      <div className="bg-white rounded-xl shadow-2xl max-w-4xl w-full p-6 my-8 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-6 pb-4 border-b">
          <div>
            <h2 className="text-2xl font-bold text-gray-800">Sales Headers</h2>
            <p className="text-gray-600 text-sm mt-1">{projectName}</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleCreateClick}
              className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition flex items-center gap-2"
            >
              <Plus className="w-4 h-4" />
              Add Header
            </button>
            <button
              onClick={onClose}
              className="p-2 text-gray-500 hover:bg-gray-100 rounded-lg transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Loading State */}
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="text-gray-600">Loading sales headers...</div>
          </div>
        ) : (
          <>
            {/* Headers List */}
            {headers.length === 0 ? (
              <div className="text-center py-12 text-gray-500">
                <p>No sales headers found</p>
                <p className="text-sm mt-2">Click "Add Header" to create one</p>
              </div>
            ) : (
              <div className="space-y-3">
                {headers.map((header) => (
                  <div
                    key={header.id}
                    className="border border-gray-200 rounded-lg overflow-hidden hover:border-gray-300 transition"
                  >
                    {/* Header Row */}
                    <div className="bg-gray-50 p-4 flex items-center justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-3">
                          <button
                            onClick={() => toggleExpanded(header)}
                            className="p-1 hover:bg-gray-200 rounded transition"
                          >
                            {header.is_expanded ? (
                              <ChevronUp className="w-5 h-5 text-gray-600" />
                            ) : (
                              <ChevronDown className="w-5 h-5 text-gray-600" />
                            )}
                          </button>
                          <div>
                            <h3 className="font-semibold text-gray-800">{header.header_name}</h3>
                            <p className="text-sm text-gray-600">Quantity: {header.quantity}</p>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleEditClick(header)}
                          className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition"
                          title="Edit"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(header.id)}
                          className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition"
                          title="Delete"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {/* Expandable Description */}
                    {header.is_expanded && (
                      <div className="p-4 bg-white border-t border-gray-200">
                        <p className="text-sm text-gray-700">
                          {header.description || <span className="italic text-gray-400">No description provided</span>}
                        </p>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {/* Form Modal */}
        {showForm && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[60] p-4">
            <div className="bg-white rounded-xl shadow-2xl max-w-lg w-full p-6">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-xl font-bold text-gray-800">
                  {editingHeader ? 'Edit Sales Header' : 'Create Sales Header'}
                </h3>
                <button
                  onClick={() => setShowForm(false)}
                  className="p-2 text-gray-500 hover:bg-gray-100 rounded-lg transition"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Header Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.header_name}
                    onChange={(e) => setFormData({ ...formData, header_name: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500"
                    placeholder="e.g., Azure Services, Office 365 Licenses"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Quantity <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    required
                    min="1"
                    value={formData.quantity}
                    onChange={(e) => setFormData({ ...formData, quantity: parseInt(e.target.value) || 1 })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Description
                  </label>
                  <textarea
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    rows={4}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500"
                    placeholder="Enter description..."
                  />
                </div>

                <div className="flex justify-end gap-3 pt-4">
                  <button
                    type="button"
                    onClick={() => setShowForm(false)}
                    className="px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition flex items-center gap-2"
                  >
                    <Save className="w-4 h-4" />
                    {editingHeader ? 'Update' : 'Create'}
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
