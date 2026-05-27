import { useState, useEffect } from 'react';
import { ArrowLeft, Plus, Edit, Trash2, ChevronDown, ChevronUp, Power, Save, X } from 'lucide-react';
import { projectsApi, salesHeadersApi, projectItemsApi } from '../services/api';

interface Project {
  id: number;
  project_name: string;
  start_date: string;
  end_date: string;
  tenure_years: number;
  tenure_months: number;
  project_type: string;
  owner_name: string;
  owner_email: string;
}

interface SalesHeader {
  id: number;
  project_id: number;
  header_name: string;
  quantity: number;
  description: string | null;
  display_order: number;
  is_expanded: boolean;
}

interface ProjectItem {
  id: number;
  sales_header_id: number;
  project_id: number;
  product: string;
  type?: string;
  distributor?: string;
  quoted_price?: number;
  unit_measure?: string;
  quantity: number;
  model?: string;
  deployed_on?: string;
  status?: string;
  deactivation_date?: string;
  discovery_status?: string;
  purchase_header?: string;
  description?: string;
  resource_id?: string;
  is_active: boolean;
}

interface CloudProjectDetailProps {
  projectId: number;
  onBack: () => void;
}

export function CloudProjectDetail({ projectId, onBack }: CloudProjectDetailProps) {
  const [project, setProject] = useState<Project | null>(null);
  const [headers, setHeaders] = useState<SalesHeader[]>([]);
  const [items, setItems] = useState<{ [headerId: number]: ProjectItem[] }>({});
  const [loading, setLoading] = useState(true);
  const [showHeaderForm, setShowHeaderForm] = useState(false);
  const [showItemForm, setShowItemForm] = useState<number | null>(null);
  const [editingHeader, setEditingHeader] = useState<SalesHeader | null>(null);
  const [editingItem, setEditingItem] = useState<ProjectItem | null>(null);
  
  const [headerForm, setHeaderForm] = useState({
    header_name: '',
    quantity: 1,
    description: '',
  });

  const [itemForm, setItemForm] = useState({
    product: '',
    type: '',
    distributor: '',
    quoted_price: 0,
    unit_measure: '',
    quantity: 1,
    model: '',
    deployed_on: '',
    status: '',
    deactivation_date: '',
    discovery_status: '',
    purchase_header: '',
    description: '',
    resource_id: '',
  });

  useEffect(() => {
    loadProjectData();
  }, [projectId]);

  const loadProjectData = async () => {
    try {
      setLoading(true);
      const [projectRes, headersRes] = await Promise.all([
        projectsApi.getById(projectId),
        salesHeadersApi(projectId).list(),
      ]);
      
      setProject(projectRes.data.data);
      setHeaders(headersRes.data.data || []);
      
      // Load items for each header
      const itemsData: { [key: number]: ProjectItem[] } = {};
      for (const header of headersRes.data.data || []) {
        const itemsRes = await projectItemsApi(projectId, header.id).list();
        itemsData[header.id] = itemsRes.data.data || [];
      }
      setItems(itemsData);
    } catch (error) {
      console.error('Error loading project data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateHeader = () => {
    setEditingHeader(null);
    setHeaderForm({ header_name: '', quantity: 1, description: '' });
    setShowHeaderForm(true);
  };

  const handleEditHeader = (header: SalesHeader) => {
    setEditingHeader(header);
    setHeaderForm({
      header_name: header.header_name,
      quantity: header.quantity,
      description: header.description || '',
    });
    setShowHeaderForm(true);
  };

  const handleSubmitHeader = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingHeader) {
        await salesHeadersApi(projectId).update(editingHeader.id, headerForm);
      } else {
        await salesHeadersApi(projectId).create(headerForm);
      }
      setShowHeaderForm(false);
      loadProjectData();
    } catch (error) {
      console.error('Error saving header:', error);
      alert('Failed to save header');
    }
  };

  const handleDeleteHeader = async (headerId: number) => {
    if (window.confirm('Delete this sales header and all its items?')) {
      try {
        await salesHeadersApi(projectId).delete(headerId);
        loadProjectData();
      } catch (error) {
        console.error('Error deleting header:', error);
      }
    }
  };

  const toggleHeaderExpanded = async (header: SalesHeader) => {
    try {
      await salesHeadersApi(projectId).update(header.id, { is_expanded: !header.is_expanded });
      loadProjectData();
    } catch (error) {
      console.error('Error toggling header:', error);
    }
  };

  const handleCreateItem = (headerId: number) => {
    setEditingItem(null);
    setItemForm({
      product: '', type: '', distributor: '', quoted_price: 0, unit_measure: '',
      quantity: 1, model: '', deployed_on: '', status: '', deactivation_date: '',
      discovery_status: '', purchase_header: '', description: '', resource_id: '',
    });
    setShowItemForm(headerId);
  };

  const handleEditItem = (item: ProjectItem) => {
    setEditingItem(item);
    setItemForm({
      product: item.product,
      type: item.type || '',
      distributor: item.distributor || '',
      quoted_price: item.quoted_price || 0,
      unit_measure: item.unit_measure || '',
      quantity: item.quantity,
      model: item.model || '',
      deployed_on: item.deployed_on || '',
      status: item.status || '',
      deactivation_date: item.deactivation_date || '',
      discovery_status: item.discovery_status || '',
      purchase_header: item.purchase_header || '',
      description: item.description || '',
      resource_id: item.resource_id || '',
    });
    setShowItemForm(item.sales_header_id);
  };

  const handleSubmitItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (showItemForm === null) return;

    try {
      if (editingItem) {
        await projectItemsApi(projectId, showItemForm).update(editingItem.id, itemForm);
      } else {
        await projectItemsApi(projectId, showItemForm).create(itemForm);
      }
      setShowItemForm(null);
      loadProjectData();
    } catch (error) {
      console.error('Error saving item:', error);
      alert('Failed to save item');
    }
  };

  const handleToggleItem = async (headerId: number, itemId: number, isActive: boolean) => {
    try {
      await projectItemsApi(projectId, headerId).toggle(itemId, !isActive);
      loadProjectData();
    } catch (error) {
      console.error('Error toggling item:', error);
    }
  };

  const handleDeleteItem = async (headerId: number, itemId: number) => {
    if (window.confirm('Delete this project item?')) {
      try {
        await projectItemsApi(projectId, headerId).delete(itemId);
        loadProjectData();
      } catch (error) {
        console.error('Error deleting item:', error);
      }
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-xl text-gray-600">Loading project...</div>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-xl text-red-600">Project not found</div>
      </div>
    );
  }

  return (
    <div className="p-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-4">
          <button
            onClick={onBack}
            className="p-2 hover:bg-gray-100 rounded-lg transition"
          >
            <ArrowLeft className="w-6 h-6 text-gray-600" />
          </button>
          <div>
            <h1 className="text-3xl font-bold text-gray-800">{project.project_name}</h1>
            <p className="text-gray-600 mt-1">{project.owner_name} • {project.project_type}</p>
          </div>
        </div>
        <button
          onClick={handleCreateHeader}
          className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition flex items-center gap-2"
        >
          <Plus className="w-5 h-5" />
          Add Sales Header
        </button>
      </div>

      {/* Sales Headers */}
      {headers.length === 0 ? (
        <div className="bg-white rounded-xl shadow-lg p-12 text-center">
          <p className="text-gray-500 text-lg">No sales headers yet</p>
          <p className="text-gray-400 mt-2">Create a sales header to start adding project items</p>
        </div>
      ) : (
        <div className="space-y-6">
          {headers.map((header) => (
            <div key={header.id} className="bg-white rounded-xl shadow-lg overflow-hidden">
              {/* Header Row */}
              <div className="bg-gradient-to-r from-green-600 to-teal-600 text-white p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => toggleHeaderExpanded(header)}
                      className="p-1 hover:bg-white/20 rounded transition"
                    >
                      {header.is_expanded ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                    </button>
                    <div>
                      <h3 className="text-xl font-bold">{header.header_name}</h3>
                      <p className="text-green-100 text-sm">Quantity: {header.quantity}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleCreateItem(header.id)}
                      className="px-3 py-1 bg-white text-green-600 rounded-lg hover:bg-green-50 transition text-sm flex items-center gap-1"
                    >
                      <Plus className="w-4 h-4" />
                      Add Item
                    </button>
                    <button
                      onClick={() => handleEditHeader(header)}
                      className="p-2 hover:bg-white/20 rounded-lg transition"
                    >
                      <Edit className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDeleteHeader(header.id)}
                      className="p-2 hover:bg-white/20 rounded-lg transition"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                {header.description && (
                  <p className="mt-2 text-green-100 text-sm">{header.description}</p>
                )}
              </div>

              {/* Project Items Table */}
              {header.is_expanded && (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-gray-50 border-b">
                      <tr>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600">S.No</th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600">Product</th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600">Type</th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600">Distributor</th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600">Quoted Price</th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600">Unit</th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600">Qty</th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600">Model</th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600">Deployed On</th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600">Status</th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600">Discovery</th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600">Purchase Header</th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600">Resource ID</th>
                        <th className="px-4 py-3 text-center text-xs font-semibold text-gray-600">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                      {(!items[header.id] || items[header.id].length === 0) ? (
                        <tr>
                          <td colSpan={14} className="px-4 py-8 text-center text-gray-500">
                            No items yet. Click "Add Item" to create one.
                          </td>
                        </tr>
                      ) : (
                        items[header.id].map((item, index) => (
                          <tr key={item.id} className={`hover:bg-gray-50 ${!item.is_active ? 'opacity-50' : ''}`}>
                            <td className="px-4 py-3 text-sm text-gray-700">{index + 1}</td>
                            <td className="px-4 py-3 text-sm font-medium text-gray-900">{item.product}</td>
                            <td className="px-4 py-3 text-sm text-gray-700">{item.type || '-'}</td>
                            <td className="px-4 py-3 text-sm text-gray-700">{item.distributor || '-'}</td>
                            <td className="px-4 py-3 text-sm text-gray-700">
                              {item.quoted_price ? `$${item.quoted_price.toFixed(2)}` : '-'}
                            </td>
                            <td className="px-4 py-3 text-sm text-gray-700">{item.unit_measure || '-'}</td>
                            <td className="px-4 py-3 text-sm text-gray-700">{item.quantity}</td>
                            <td className="px-4 py-3 text-sm text-gray-700">{item.model || '-'}</td>
                            <td className="px-4 py-3 text-sm text-gray-700">
                              {item.deployed_on ? new Date(item.deployed_on).toLocaleDateString() : '-'}
                            </td>
                            <td className="px-4 py-3 text-sm text-gray-700">{item.status || '-'}</td>
                            <td className="px-4 py-3 text-sm text-gray-700">{item.discovery_status || '-'}</td>
                            <td className="px-4 py-3 text-sm text-gray-700">{item.purchase_header || '-'}</td>
                            <td className="px-4 py-3 text-sm text-gray-700">{item.resource_id || '-'}</td>
                            <td className="px-4 py-3">
                              <div className="flex items-center justify-center gap-1">
                                <button
                                  onClick={() => handleToggleItem(header.id, item.id, item.is_active)}
                                  className={`p-1 rounded transition ${
                                    item.is_active ? 'text-green-600 hover:bg-green-50' : 'text-gray-400 hover:bg-gray-100'
                                  }`}
                                  title={item.is_active ? 'Disable' : 'Enable'}
                                >
                                  <Power className="w-4 h-4" />
                                </button>
                                <button
                                  onClick={() => handleEditItem(item)}
                                  className="p-1 text-blue-600 hover:bg-blue-50 rounded transition"
                                  title="Edit"
                                >
                                  <Edit className="w-4 h-4" />
                                </button>
                                <button
                                  onClick={() => handleDeleteItem(header.id, item.id)}
                                  className="p-1 text-red-600 hover:bg-red-50 rounded transition"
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
              )}
            </div>
          ))}
        </div>
      )}

      {/* Header Form Modal */}
      {showHeaderForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-lg w-full p-6">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold text-gray-800">
                {editingHeader ? 'Edit Sales Header' : 'Create Sales Header'}
              </h3>
              <button onClick={() => setShowHeaderForm(false)} className="p-2 hover:bg-gray-100 rounded-lg">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSubmitHeader} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Header Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={headerForm.header_name}
                  onChange={(e) => setHeaderForm({ ...headerForm, header_name: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Quantity <span className="text-red-500">*</span></label>
                <input
                  type="number"
                  required
                  min="1"
                  value={headerForm.quantity}
                  onChange={(e) => setHeaderForm({ ...headerForm, quantity: parseInt(e.target.value) || 1 })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Description</label>
                <textarea
                  value={headerForm.description}
                  onChange={(e) => setHeaderForm({ ...headerForm, description: e.target.value })}
                  rows={3}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
                />
              </div>
              <div className="flex justify-end gap-3 pt-4">
                <button type="button" onClick={() => setShowHeaderForm(false)} className="px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200">
                  Cancel
                </button>
                <button type="submit" className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 flex items-center gap-2">
                  <Save className="w-4 h-4" />
                  {editingHeader ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Item Form Modal */}
      {showItemForm !== null && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-white rounded-xl shadow-2xl max-w-4xl w-full p-6 my-8 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold text-gray-800">
                {editingItem ? 'Edit Project Item' : 'Create Project Item'}
              </h3>
              <button onClick={() => setShowItemForm(null)} className="p-2 hover:bg-gray-100 rounded-lg">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSubmitItem} className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Product <span className="text-red-500">*</span></label>
                <input
                  type="text"
                  required
                  value={itemForm.product}
                  onChange={(e) => setItemForm({ ...itemForm, product: e.target.value })}
                  className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Type</label>
                <input
                  type="text"
                  value={itemForm.type}
                  onChange={(e) => setItemForm({ ...itemForm, type: e.target.value })}
                  className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Distributor</label>
                <input
                  type="text"
                  value={itemForm.distributor}
                  onChange={(e) => setItemForm({ ...itemForm, distributor: e.target.value })}
                  className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Quoted Price</label>
                <input
                  type="number"
                  step="0.01"
                  value={itemForm.quoted_price}
                  onChange={(e) => setItemForm({ ...itemForm, quoted_price: parseFloat(e.target.value) || 0 })}
                  className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Unit Measure</label>
                <input
                  type="text"
                  value={itemForm.unit_measure}
                  onChange={(e) => setItemForm({ ...itemForm, unit_measure: e.target.value })}
                  className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Quantity</label>
                <input
                  type="number"
                  min="1"
                  value={itemForm.quantity}
                  onChange={(e) => setItemForm({ ...itemForm, quantity: parseInt(e.target.value) || 1 })}
                  className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Model</label>
                <input
                  type="text"
                  value={itemForm.model}
                  onChange={(e) => setItemForm({ ...itemForm, model: e.target.value })}
                  className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Deployed On</label>
                <input
                  type="date"
                  value={itemForm.deployed_on}
                  onChange={(e) => setItemForm({ ...itemForm, deployed_on: e.target.value })}
                  className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Status</label>
                <input
                  type="text"
                  value={itemForm.status}
                  onChange={(e) => setItemForm({ ...itemForm, status: e.target.value })}
                  className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Deactivation Date</label>
                <input
                  type="date"
                  value={itemForm.deactivation_date}
                  onChange={(e) => setItemForm({ ...itemForm, deactivation_date: e.target.value })}
                  className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Discovery Status</label>
                <input
                  type="text"
                  value={itemForm.discovery_status}
                  onChange={(e) => setItemForm({ ...itemForm, discovery_status: e.target.value })}
                  className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Purchase Header</label>
                <input
                  type="text"
                  value={itemForm.purchase_header}
                  onChange={(e) => setItemForm({ ...itemForm, purchase_header: e.target.value })}
                  className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Resource ID</label>
                <input
                  type="text"
                  value={itemForm.resource_id}
                  onChange={(e) => setItemForm({ ...itemForm, resource_id: e.target.value })}
                  className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500"
                />
              </div>
              <div className="col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-2">Description</label>
                <textarea
                  value={itemForm.description}
                  onChange={(e) => setItemForm({ ...itemForm, description: e.target.value })}
                  rows={3}
                  className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500"
                />
              </div>
              <div className="col-span-2 flex justify-end gap-3 pt-4">
                <button type="button" onClick={() => setShowItemForm(null)} className="px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200">
                  Cancel
                </button>
                <button type="submit" className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 flex items-center gap-2">
                  <Save className="w-4 h-4" />
                  {editingItem ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
