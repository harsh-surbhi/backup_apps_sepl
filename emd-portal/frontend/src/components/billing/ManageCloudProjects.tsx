import { useState, useEffect, useMemo } from 'react';
import { Cloud, Plus, Edit, Trash2, Search, X, MapPin, Mail } from 'lucide-react';
import { adUsersApi, projectsApi, partnersApi } from '../../services/billingPortalApi';
import { CloudProjectDetail } from './CloudProjectDetail';
import { useNavigation } from '../../context/NavigationContext';

interface Project {
  id: number;
  project_name: string;
  start_date: string;
  end_date: string;
  tenure_years: number;
  tenure_months: number;
  project_type: string;
  billing_model?: string | null;
  billing_partner_id?: number | null;
  state?: string | null;
  city?: string | null;
  project_reference?: string | null;
  owner_name: string;
  owner_email: string;
}

interface Partner {
  id: number;
  name: string;
}

const CLOUD_SELECTED_PROJECT_KEY = 'billing_cloud_selected_project_id';

export function ManageCloudProjects() {
  const { getPortalState, setPortalState } = useNavigation();

  const restoredSelectedProjectId = (() => {
    try {
      const value = sessionStorage.getItem(CLOUD_SELECTED_PROJECT_KEY);
      return value ? Number(value) : null;
    } catch {
      return null;
    }
  })();
  const [allProjects, setAllProjects] = useState<Project[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [partners, setPartners] = useState<Partner[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [selectedProjectId, setSelectedProjectId] = useState<number | null>(restoredSelectedProjectId);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [ownerQuery, setOwnerQuery] = useState('');
  const [ownerSuggestions, setOwnerSuggestions] = useState<{ email: string; name: string }[]>([]);
  const [ownerLoading, setOwnerLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showNewPartnerForm, setShowNewPartnerForm] = useState(false);
  const [newPartnerName, setNewPartnerName] = useState('');
  const [formData, setFormData] = useState({
    project_name: '',
    start_date: '',
    end_date: '',
    tenure_years: 0,
    tenure_months: 0,
    project_type: 'Cloud',
    billing_partner_id: undefined as number | undefined,
    billing_model: '',
    state: '',
    city: '',
    project_reference: '',
    owner_name: '',
    owner_email: '',
  });

  const billingModels = ['Monthly', 'Quarterly', 'Half-yearly', 'Yearly', '3-Year', 'Perpetual'];

  const stateCities: Record<string, string[]> = useMemo(() => ({
    'Andhra Pradesh': ['Vijayawada', 'Visakhapatnam', 'Guntur', 'Nellore'],
    'Delhi': ['New Delhi', 'South Delhi', 'Dwarka'],
    'Gujarat': ['Ahmedabad', 'Surat', 'Vadodara', 'Rajkot'],
    'Karnataka': ['Bengaluru', 'Mysuru', 'Mangaluru', 'Hubballi'],
    'Maharashtra': ['Mumbai', 'Pune', 'Nagpur', 'Nashik', 'Thane'],
    'Rajasthan': ['Jaipur', 'Udaipur', 'Jodhpur'],
    'Tamil Nadu': ['Chennai', 'Coimbatore', 'Madurai', 'Tiruchirappalli'],
    'Telangana': ['Hyderabad', 'Warangal', 'Karimnagar'],
    'Uttar Pradesh': ['Lucknow', 'Noida', 'Ghaziabad', 'Kanpur', 'Varanasi'],
    'West Bengal': ['Kolkata', 'Siliguri', 'Durgapur'],
  }), []);

  // Save state to NavigationContext whenever selectedProjectId changes
  useEffect(() => {
    setPortalState('cloud-projects', { selectedProjectId });

    try {
      if (selectedProjectId) {
        sessionStorage.setItem(CLOUD_SELECTED_PROJECT_KEY, String(selectedProjectId));
      } else {
        sessionStorage.removeItem(CLOUD_SELECTED_PROJECT_KEY);
      }
    } catch {
      // ignore storage errors
    }
  }, [selectedProjectId, setPortalState]);

  useEffect(() => {
    loadProjects();
    loadPartners();
  }, []);

  const loadPartners = async () => {
    try {
      const res = await partnersApi.getAll();
      setPartners(res.data.data || []);
    } catch (e) {
      console.error('Error loading partners:', e);
    }
  };

  const loadProjects = async () => {
    try {
      setError(null);
      const response = await projectsApi.getAll();
      const all = response.data.data || [];
      setAllProjects(all);
      // Filter only Cloud projects
      const cloudProjects = all.filter(
        (p: Project) => String(p.project_type || '').trim().toLowerCase() === 'cloud'
      );
      setProjects(cloudProjects);
    } catch (error: any) {
      console.error('Error loading cloud projects:', error);
      setError(error.response?.data?.message || 'Failed to load cloud projects. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const computeTenure = (start: string, end: string) => {
    if (!start || !end) return { years: 0, months: 0 };
    const startDate = new Date(start);
    const endDate = new Date(end);
    if (isNaN(startDate.getTime()) || isNaN(endDate.getTime()) || endDate < startDate) {
      return { years: 0, months: 0 };
    }
    const totalMonths = (endDate.getFullYear() - startDate.getFullYear()) * 12 + (endDate.getMonth() - startDate.getMonth());
    const years = Math.floor(totalMonths / 12);
    const months = totalMonths % 12;
    return { years, months };
  };

  const formatDateForInput = (date: string) => {
    if (!date) return '';
    // If date is already in YYYY-MM-DD format, return as is
    if (date.match(/^\d{4}-\d{2}-\d{2}$/)) return date;
    // Otherwise, convert from ISO format (2025-01-09T00:00:00) or other formats
    const parsed = new Date(date);
    if (isNaN(parsed.getTime())) return '';
    const year = parsed.getFullYear();
    const month = String(parsed.getMonth() + 1).padStart(2, '0');
    const day = String(parsed.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  useEffect(() => {
    const handler = setTimeout(async () => {
      const query = ownerQuery.trim();
      if (query.length < 2) {
        setOwnerSuggestions([]);
        return;
      }
      try {
        setOwnerLoading(true);
        const response = await adUsersApi.search(query);
        const users = response.data?.users || response.data?.data || [];
        setOwnerSuggestions(users.map((u: any) => ({ email: u.email, name: u.name || u.full_name || u.displayName || u.email })));
      } catch (err) {
        console.error('Error searching users:', err);
        setOwnerSuggestions([]);
      } finally {
        setOwnerLoading(false);
      }
    }, 300);
    return () => clearTimeout(handler);
  }, [ownerQuery]);

  const handleAddNew = () => {
    setEditingProject(null);
    setFormData({
      project_name: '',
      start_date: '',
      end_date: '',
      tenure_years: 0,
      tenure_months: 0,
      project_type: 'Cloud',
      billing_partner_id: undefined,
      billing_model: '',
      state: '',
      city: '',
      project_reference: '',
      owner_name: '',
      owner_email: '',
    });
    setOwnerQuery('');
    setOwnerSuggestions([]);
    setShowForm(true);
  };

  const handleAddPartner = async () => {
    if (!newPartnerName.trim()) return;
    try {
      const res = await partnersApi.create({ name: newPartnerName });
      setPartners([...partners, res.data.data]);
      setFormData({ ...formData, billing_partner_id: res.data.data.id });
      setNewPartnerName('');
      setShowNewPartnerForm(false);
    } catch (e) {
      console.error('Error creating partner:', e);
      alert('Failed to create partner');
    }
  };

  const handleEdit = (project: Project) => {
    setEditingProject(project);
    setFormData({
      project_name: project.project_name,
      start_date: formatDateForInput(project.start_date),
      end_date: formatDateForInput(project.end_date),
      tenure_years: project.tenure_years,
      tenure_months: project.tenure_months,
      project_type: 'Cloud',
      billing_partner_id: project.billing_partner_id || undefined,
      billing_model: project.billing_model || '',
      state: project.state || '',
      city: project.city || '',
      project_reference: project.project_reference || '',
      owner_name: project.owner_name,
      owner_email: project.owner_email,
    });
    setOwnerQuery(project.owner_name);
    setOwnerSuggestions([]);
    setShowForm(true);
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm('Are you sure you want to delete this project?')) return;
    try {
      await projectsApi.delete(id);
      await loadProjects();
    } catch (error: any) {
      alert(error.response?.data?.message || 'Failed to delete project.');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setError(null);
      if (!formData.owner_email) {
        setError('Please select a valid project owner.');
        return;
      }
      console.log('Submitting project data:', editingProject ? 'UPDATE' : 'CREATE', formData);
      if (editingProject) {
        console.log('Updating project ID:', editingProject.id);
        const res = await projectsApi.update(editingProject.id, formData);
        console.log('Update response:', res.data);
        if (!res.data?.success && res.data?.success !== undefined) {
          setError(res.data.message || 'Failed to update project');
          return;
        }
      } else {
        const res = await projectsApi.create(formData);
        console.log('Create response:', res.data);
        if (!res.data?.success && res.data?.success !== undefined) {
          setError(res.data.message || 'Failed to create project');
          return;
        }
      }
      setShowForm(false);
      setEditingProject(null);
      await loadProjects();
    } catch (error: any) {
      console.error('Error saving project:', error);
      console.error('Error details:', error.response?.data);
      const errorMsg = error.response?.data?.message || error.message || 'Failed to save project.';
      setError(errorMsg);
      alert(errorMsg);
    }
  };

  const handleDateChange = (field: 'start_date' | 'end_date', value: string) => {
    const newData = { ...formData, [field]: value };
    if (newData.start_date && newData.end_date) {
      const tenure = computeTenure(newData.start_date, newData.end_date);
      newData.tenure_years = tenure.years;
      newData.tenure_months = tenure.months;
    }
    setFormData(newData);
  };

  const selectOwner = (email: string, name: string) => {
    setFormData({ ...formData, owner_email: email, owner_name: name });
    setOwnerQuery(name);
    setOwnerSuggestions([]);
  };

  const filteredProjects = projects.filter(p =>
    p.project_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.owner_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.owner_email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const stats = {
    total: projects.length,
    active: projects.filter(p => new Date(p.end_date) > new Date()).length,
    expired: projects.filter(p => new Date(p.end_date) <= new Date()).length,
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (selectedProjectId) {
    const selectedProject = allProjects.find(p => Number(p.id) === Number(selectedProjectId));
    if (selectedProject) {
      return <CloudProjectDetail project={selectedProject} onBack={() => setSelectedProjectId(null)} />;
    }
  }

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-gradient-to-br from-blue-500 to-cyan-600 rounded-xl shadow-lg">
            <Cloud className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Cloud Projects</h1>
            <p className="text-sm text-gray-500">Cloud subscription & service projects</p>
          </div>
        </div>
        <button
          onClick={handleAddNew}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition shadow-md"
        >
          <Plus className="w-4 h-4" />
          Add Cloud Project
        </button>
      </div>

      {error && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700">
          {error}
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
          <div className="text-sm text-gray-500 mb-1">Total Projects</div>
          <div className="text-3xl font-bold text-blue-600">{stats.total}</div>
        </div>
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
          <div className="text-sm text-gray-500 mb-1">Active</div>
          <div className="text-3xl font-bold text-green-600">{stats.active}</div>
        </div>
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
          <div className="text-sm text-gray-500 mb-1">Expired</div>
          <div className="text-3xl font-bold text-orange-600">{stats.expired}</div>
        </div>
      </div>

      {/* Search */}
      <div className="mb-6">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
          <input
            type="text"
            placeholder="Search cloud projects by name, owner..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>
      </div>

      {/* Projects Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredProjects.length === 0 ? (
          <div className="col-span-full bg-white rounded-xl shadow-sm border border-gray-200 p-12 text-center">
            <Cloud className="w-12 h-12 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-500">
              {searchTerm ? 'No cloud projects found matching your search.' : 'No cloud projects yet. Click "Add Cloud Project" to create one.'}
            </p>
          </div>
        ) : (
          filteredProjects.map((project) => (
            <div
              key={project.id}
              onClick={() => setSelectedProjectId(project.id)}
              className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 hover:shadow-lg hover:border-blue-300 transition group cursor-pointer"
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex-1">
                  <h3 className="text-lg font-semibold text-gray-900 group-hover:text-blue-600 transition mb-1">
                    {project.project_name}
                  </h3>
                  {project.project_reference && (
                    <div className="text-xs text-gray-500">Ref: {project.project_reference}</div>
                  )}
                </div>
                <span className="inline-flex px-3 py-1 text-xs font-medium bg-blue-100 text-blue-700 rounded-full">
                  Cloud
                </span>
              </div>

              <div className="space-y-2 mb-4">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-500">Duration:</span>
                  <span className="font-medium text-gray-900">
                    {project.tenure_years}Y {project.tenure_months}M
                  </span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-500">Billing:</span>
                  <span className="font-medium text-gray-900">{project.billing_model || 'N/A'}</span>
                </div>
                {project.city && project.state && (
                  <div className="flex items-center gap-1 text-sm text-gray-600">
                    <MapPin className="w-3 h-3" />
                    <span>{project.city}, {project.state}</span>
                  </div>
                )}
              </div>

              <div className="pt-4 border-t border-gray-200">
                <div className="flex items-center gap-2 text-sm text-gray-600 mb-2">
                  <Mail className="w-3 h-3" />
                  <span className="font-medium">{project.owner_name}</span>
                </div>
                <div className="text-xs text-gray-500">{project.owner_email}</div>
              </div>

              <div className="mt-4 pt-4 border-t border-gray-200 flex items-center justify-end">
                <div className="flex items-center gap-2">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleEdit(project);
                    }}
                    className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition"
                    title="Edit"
                  >
                    <Edit className="w-4 h-4" />
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDelete(project.id);
                    }}
                    className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition"
                    title="Delete"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Form Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
              <h2 className="text-xl font-bold text-gray-900">
                {editingProject ? 'Edit Cloud Project' : 'Add New Cloud Project'}
              </h2>
              <button
                onClick={() => setShowForm(false)}
                className="p-2 hover:bg-gray-100 rounded-lg transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">Project Name *</label>
                  <input
                    type="text"
                    required
                    value={formData.project_name}
                    onChange={(e) => setFormData({ ...formData, project_name: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Start Date *</label>
                  <input
                    type="date"
                    required
                    value={formData.start_date}
                    onChange={(e) => handleDateChange('start_date', e.target.value)}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">End Date *</label>
                  <input
                    type="date"
                    required
                    value={formData.end_date}
                    onChange={(e) => handleDateChange('end_date', e.target.value)}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Tenure Years</label>
                  <input
                    type="number"
                    readOnly
                    value={formData.tenure_years}
                    className="w-full px-4 py-2 bg-gray-50 border border-gray-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Tenure Months</label>
                  <input
                    type="number"
                    readOnly
                    value={formData.tenure_months}
                    className="w-full px-4 py-2 bg-gray-50 border border-gray-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Billing Model *</label>
                  <select
                    required
                    value={formData.billing_model}
                    onChange={(e) => setFormData({ ...formData, billing_model: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="">Select Billing Model</option>
                    {billingModels.map((model) => (
                      <option key={model} value={model}>{model}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Billing Partner</label>
                  <div className="flex gap-2">
                    <select
                      value={formData.billing_partner_id || ''}
                      onChange={(e) => {
                        const val = e.target.value;
                        if (val === 'new') {
                          setShowNewPartnerForm(true);
                        } else {
                          setFormData({ ...formData, billing_partner_id: val ? parseInt(val) : undefined });
                        }
                      }}
                      className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    >
                      <option value="">Select Partner</option>
                      {partners.map((partner) => (
                        <option key={partner.id} value={partner.id}>{partner.name}</option>
                      ))}
                      <option value="new">+ Add New Partner</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">State</label>
                  <select
                    value={formData.state}
                    onChange={(e) => setFormData({ ...formData, state: e.target.value, city: '' })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="">Select State</option>
                    {Object.keys(stateCities).map((state) => (
                      <option key={state} value={state}>{state}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">City</label>
                  <select
                    value={formData.city}
                    onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    disabled={!formData.state}
                  >
                    <option value="">Select City</option>
                    {formData.state && stateCities[formData.state]?.map((city) => (
                      <option key={city} value={city}>{city}</option>
                    ))}
                  </select>
                </div>
                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">Project Reference</label>
                  <input
                    type="text"
                    value={formData.project_reference}
                    onChange={(e) => setFormData({ ...formData, project_reference: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="PO number, contract ID, etc."
                  />
                </div>
                <div className="md:col-span-2 relative">
                  <label className="block text-sm font-medium text-gray-700 mb-1">Project Owner *</label>
                  <input
                    type="text"
                    required
                    value={ownerQuery}
                    onChange={(e) => setOwnerQuery(e.target.value)}
                    placeholder="Search by name or email..."
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                  {ownerLoading && <div className="text-sm text-gray-500 mt-1">Searching...</div>}
                  {ownerSuggestions.length > 0 && (
                    <div className="absolute z-10 w-full mt-1 bg-white border border-gray-300 rounded-lg shadow-lg max-h-48 overflow-y-auto">
                      {ownerSuggestions.map((user, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => selectOwner(user.email, user.name)}
                          className="w-full px-4 py-2 text-left hover:bg-blue-50 flex items-center gap-2"
                        >
                          <Mail className="w-4 h-4 text-gray-400" />
                          <div>
                            <div className="font-medium">{user.name}</div>
                            <div className="text-xs text-gray-500">{user.email}</div>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                  {formData.owner_email && (
                    <div className="text-sm text-green-600 mt-1">
                      Selected: {formData.owner_name} ({formData.owner_email})
                    </div>
                  )}
                </div>
              </div>
              <div className="flex items-center justify-end gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="px-6 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition shadow-md"
                >
                  {editingProject ? 'Update Project' : 'Create Project'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* New Partner Form Modal */}
      {showNewPartnerForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-2xl max-w-md w-full">
            <div className="border-b border-gray-200 px-6 py-4 flex items-center justify-between">
              <h2 className="text-lg font-bold text-gray-900">Add New Billing Partner</h2>
              <button
                onClick={() => {
                  setShowNewPartnerForm(false);
                  setNewPartnerName('');
                }}
                className="p-2 hover:bg-gray-100 rounded-lg transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleAddPartner();
              }}
              className="p-6 space-y-4"
            >
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Partner Name *</label>
                <input
                  type="text"
                  required
                  value={newPartnerName}
                  onChange={(e) => setNewPartnerName(e.target.value)}
                  placeholder="Enter partner name..."
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  autoFocus
                />
              </div>
              <div className="flex items-center justify-end gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setShowNewPartnerForm(false);
                    setNewPartnerName('');
                  }}
                  className="px-6 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition shadow-md"
                >
                  Create Partner
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
