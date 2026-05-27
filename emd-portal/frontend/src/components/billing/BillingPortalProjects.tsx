import { useState, useEffect, useMemo } from 'react';
import { FolderKanban, Plus, Edit, Trash2, Search, X, MapPin, Mail } from 'lucide-react';
import { adUsersApi, projectsApi } from '../../services/billingPortalApi';
import { LicenseProjectDetail } from './LicenseProjectDetail';

interface Project {
  id: number;
  project_name: string;
  start_date: string;
  end_date: string;
  tenure_years: number;
  tenure_months: number;
  project_type: string;
  billing_model?: string | null;
  state?: string | null;
  city?: string | null;
  project_reference?: string | null;
  owner_name: string;
  owner_email: string;
}

export function BillingPortalProjects() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [selectedProjectId, setSelectedProjectId] = useState<number | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [ownerQuery, setOwnerQuery] = useState('');
  const [ownerSuggestions, setOwnerSuggestions] = useState<{ email: string; name: string }[]>([]);
  const [ownerLoading, setOwnerLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    project_name: '',
    start_date: '',
    end_date: '',
    tenure_years: 0,
    tenure_months: 0,
    project_type: '',
    billing_model: '',
    state: '',
    city: '',
    project_reference: '',
    owner_name: '',
    owner_email: '',
  });

  const projectTypes = ['License', 'Hardware', 'Cloud', 'Services'];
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

  useEffect(() => {
    loadProjects();
  }, []);

  const loadProjects = async () => {
    try {
      setError(null);
      const response = await projectsApi.getAll();
      setProjects(response.data.data || []);
    } catch (error: any) {
      console.error('Error loading projects:', error);
      setError(error.response?.data?.message || 'Failed to load projects. Please try again.');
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

  useEffect(() => {
    const handler = setTimeout(async () => {
      const query = ownerQuery.trim();
      if (query.length === 0) {
        setOwnerSuggestions([]);
        return;
      }
      if (query.length < 2) {
        return;
      }
      try {
        setOwnerLoading(true);
        const resp = await adUsersApi.search(query);
        // Handle response format: { users: [...] } or { data: { users: [...] } }
        const users = resp.data?.users || resp.data || [];
        setOwnerSuggestions(users);
      } catch (err) {
        console.error('AD search failed', err);
        setOwnerSuggestions([]);
      } finally {
        setOwnerLoading(false);
      }
    }, 300);

    return () => clearTimeout(handler);
  }, [ownerQuery]);

  const handleCreate = () => {
    setEditingProject(null);
    setFormData({
      project_name: '',
      start_date: '',
      end_date: '',
      tenure_years: 0,
      tenure_months: 0,
      project_type: '',
      billing_model: '',
      state: '',
      city: '',
      project_reference: '',
      owner_name: '',
      owner_email: '',
    });
    setShowForm(true);
  };

  const handleEdit = (project: Project) => {
    setEditingProject(project);
    setFormData({
      project_name: project.project_name,
      start_date: project.start_date.split('T')[0],
      end_date: project.end_date.split('T')[0],
      tenure_years: project.tenure_years,
      tenure_months: project.tenure_months,
      project_type: project.project_type,
      billing_model: project.billing_model || '',
      state: project.state || '',
      city: project.city || '',
      project_reference: project.project_reference || '',
      owner_name: project.owner_name,
      owner_email: project.owner_email,
    });
    setShowForm(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setError(null);
      const { years, months } = computeTenure(formData.start_date, formData.end_date);
      const payload = {
        ...formData,
        tenure_years: years,
        tenure_months: months,
      };
      if (editingProject) {
        await projectsApi.update(editingProject.id, payload);
      } else {
        await projectsApi.create(payload);
      }
      setShowForm(false);
      loadProjects();
    } catch (error: any) {
      console.error('Error saving project:', error);
      setError(error.response?.data?.message || 'Failed to save project. Please check all fields and try again.');
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm('Are you sure you want to delete this project?')) return;
    try {
      setError(null);
      await projectsApi.delete(id);
      loadProjects();
    } catch (error: any) {
      console.error('Error deleting project:', error);
      setError(error.response?.data?.message || 'Failed to delete project. Please try again.');
    }
  };

  const filteredProjects = projects.filter(
    (project) =>
      project.project_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (project.owner_name || '').toLowerCase().includes(searchTerm.toLowerCase())
  );

  const groupedProjects = useMemo(() => {
    return filteredProjects.reduce<Record<string, Project[]>>((groups, proj) => {
      const key = proj.project_type || 'Other';
      if (!groups[key]) groups[key] = [];
      groups[key].push(proj);
      return groups;
    }, {});
  }, [filteredProjects]);

  return (
    <>
      {/* Show License Project Detail if selected */}
      {selectedProjectId && (
        <LicenseProjectDetail 
          projectId={selectedProjectId} 
          onBack={() => setSelectedProjectId(null)} 
        />
      )}

      {/* Show Projects List if not in detail view */}
      {!selectedProjectId && (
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
            <div className="p-3 rounded-lg bg-emerald-600 text-white">
              <FolderKanban className="w-7 h-7" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Manage Projects</h1>
              <p className="text-gray-600 mt-1">Add and maintain project details</p>
            </div>
          </div>
          <button
            onClick={handleCreate}
            className="flex items-center gap-2 px-6 py-3 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition shadow-sm font-semibold"
          >
            <Plus className="w-5 h-5" />
            Add Project
          </button>
        </div>

        {/* Search Bar */}
        <div className="mb-6">
          <div className="relative">
            <Search className="absolute left-3 top-3 w-5 h-5 text-gray-400" />
            <input
              type="text"
              placeholder="Search projects..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 bg-white shadow-sm"
            />
          </div>
        </div>

        {/* Projects Cards by Type */}
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="text-gray-600 text-lg">Loading projects...</div>
          </div>
        ) : (
          <div className="space-y-6">
            {Object.keys(groupedProjects).length === 0 ? (
              <div className="bg-white rounded-xl shadow-sm p-8 text-center text-gray-500">
                No projects found
              </div>
            ) : (
              Object.entries(groupedProjects).map(([type, list]) => (
                <div key={type} className="bg-white rounded-xl shadow-lg p-6">
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <p className="text-xs uppercase tracking-wide text-emerald-600 font-semibold">Project Type</p>
                      <h3 className="text-xl font-bold text-gray-900">{type}</h3>
                    </div>
                    <span className="px-3 py-1 text-sm bg-emerald-50 text-emerald-700 rounded-full font-semibold">
                      {list.length} {list.length === 1 ? 'Project' : 'Projects'}
                    </span>
                  </div>
                  <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
                    {list.map((project) => (
                      <div 
                        key={project.id} 
                        className={`border border-gray-200 rounded-lg p-4 shadow-sm hover:shadow-md transition bg-gradient-to-br from-white to-gray-50 ${
                          type === 'License' ? 'cursor-pointer hover:border-emerald-500' : ''
                        }`}
                        onClick={() => type === 'License' && setSelectedProjectId(project.id)}
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <p className="text-xs text-gray-500">Project</p>
                            <h4 className="text-lg font-semibold text-gray-900">{project.project_name}</h4>
                            {project.project_reference && (
                              <p className="text-xs text-gray-600 mt-1">Ref: {project.project_reference}</p>
                            )}
                            {type === 'License' && (
                              <p className="text-xs text-emerald-600 mt-2 font-semibold">Click to manage billing →</p>
                            )}
                          </div>
                          <div className="flex gap-2 flex-shrink-0">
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
                        <div className="mt-3 grid grid-cols-2 gap-3 text-sm text-gray-700">
                          <div>
                            <p className="text-xs text-gray-500">Start</p>
                            <p className="font-semibold">{new Date(project.start_date).toLocaleDateString()}</p>
                          </div>
                          <div>
                            <p className="text-xs text-gray-500">End</p>
                            <p className="font-semibold">{new Date(project.end_date).toLocaleDateString()}</p>
                          </div>
                          <div>
                            <p className="text-xs text-gray-500">Tenure</p>
                            <p className="font-semibold">{project.tenure_years}Y {project.tenure_months}M</p>
                          </div>
                          <div>
                            <p className="text-xs text-gray-500">Owner</p>
                            <p className="font-semibold">{project.owner_name}</p>
                            <p className="text-xs text-gray-500">{project.owner_email}</p>
                          </div>
                          {project.state && (
                            <div>
                              <p className="text-xs text-gray-500">State</p>
                              <p className="font-semibold">{project.state}</p>
                            </div>
                          )}
                          {project.city && (
                            <div>
                              <p className="text-xs text-gray-500">City</p>
                              <p className="font-semibold">{project.city}</p>
                            </div>
                          )}
                          {project.billing_model && (
                            <div>
                              <p className="text-xs text-gray-500">Billing Model</p>
                              <p className="font-semibold">{project.billing_model}</p>
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* Form Modal */}
        {showForm && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4 overflow-y-auto">
            <div className="bg-white rounded-xl shadow-2xl max-w-2xl w-full p-6 my-8">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-2xl font-bold text-gray-800">
                  {editingProject ? 'Edit Project' : 'Add New Project'}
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
                    Project Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.project_name}
                    onChange={(e) => setFormData({ ...formData, project_name: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      State (India)
                    </label>
                    <div className="relative">
                      <MapPin className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
                      <select
                        value={formData.state}
                        onChange={(e) => setFormData({ ...formData, state: e.target.value, city: '' })}
                        className="w-full pl-9 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                      >
                        <option value="">Select State</option>
                        {Object.keys(stateCities).map((state) => (
                          <option key={state} value={state}>{state}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      City
                    </label>
                    <select
                      value={formData.city}
                      onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                      disabled={!formData.state}
                    >
                      <option value="">Select City</option>
                      {(stateCities[formData.state] || []).map((city) => (
                        <option key={city} value={city}>{city}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      Project Reference Name / Number
                    </label>
                    <input
                      type="text"
                      value={formData.project_reference}
                      onChange={(e) => setFormData({ ...formData, project_reference: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                      placeholder="e.g., PRJ-2026-001"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      Project Type *
                    </label>
                    <select
                      required
                      value={formData.project_type}
                      onChange={(e) => setFormData({ ...formData, project_type: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                    >
                      <option value="">Select Type</option>
                      {projectTypes.map((type) => (
                        <option key={type} value={type}>{type}</option>
                      ))}
                    </select>
                  </div>
                </div>

                {formData.project_type && (
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Billing Model</label>
                    <select
                      value={formData.billing_model}
                      onChange={(e) => setFormData({ ...formData, billing_model: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                    >
                      <option value="">Select Billing Model</option>
                      {billingModels.map((model) => (
                        <option key={model} value={model}>{model}</option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      Start Date *
                    </label>
                    <input
                      type="date"
                      required
                      value={formData.start_date}
                      onChange={(e) => {
                        const start_date = e.target.value;
                        const { years, months } = computeTenure(start_date, formData.end_date);
                        setFormData({ ...formData, start_date, tenure_years: years, tenure_months: months });
                      }}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      End Date *
                    </label>
                    <input
                      type="date"
                      required
                      value={formData.end_date}
                      onChange={(e) => {
                        const end_date = e.target.value;
                        const { years, months } = computeTenure(formData.start_date, end_date);
                        setFormData({ ...formData, end_date, tenure_years: years, tenure_months: months });
                      }}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1">Tenure</label>
                    <p className="px-4 py-3 bg-gray-50 border border-gray-200 rounded-lg text-sm text-gray-800">
                      {formData.tenure_years} years {formData.tenure_months} months (auto-calculated)
                    </p>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2 flex items-center gap-2">
                    <Mail className="w-4 h-4 text-gray-500" /> Project Owner Email (AD) *
                  </label>
                  <input
                    type="email"
                    required
                    value={formData.owner_email}
                    onChange={(e) => {
                      setFormData({ ...formData, owner_email: e.target.value });
                      setOwnerQuery(e.target.value);
                    }}
                    onFocus={() => {
                      if (!formData.owner_email) {
                        setOwnerQuery('');
                      }
                    }}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                    placeholder="Type to search Active Directory (min 2 chars)"
                  />
                  {ownerLoading && <p className="text-xs text-gray-500 mt-1">Searching AD...</p>}
                  {ownerQuery.length > 0 && ownerQuery.length < 2 && (
                    <p className="text-xs text-amber-600 mt-1">Type at least 2 characters to search</p>
                  )}
                  {ownerSuggestions.length > 0 && (
                    <div className="mt-2 border border-gray-200 rounded-lg bg-white shadow-sm max-h-48 overflow-y-auto">
                      {ownerSuggestions.map((u) => (
                        <button
                          type="button"
                          key={u.email}
                          onClick={() => {
                            setFormData({ ...formData, owner_email: u.email, owner_name: u.name });
                            setOwnerSuggestions([]);
                          }}
                          className="w-full text-left px-4 py-2 hover:bg-emerald-50"
                        >
                          <p className="text-sm font-semibold text-gray-800">{u.name}</p>
                          <p className="text-xs text-gray-500">{u.email}</p>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Project Owner Name
                  </label>
                  <input
                    type="text"
                    value={formData.owner_name}
                    onChange={(e) => setFormData({ ...formData, owner_name: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                    placeholder="Auto-filled from AD selection"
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
                    className="flex-1 px-4 py-3 bg-gradient-to-r from-green-600 to-teal-600 text-white rounded-lg hover:from-green-700 hover:to-teal-700 transition font-semibold"
                  >
                    {editingProject ? 'Update' : 'Create'} Project
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
      )}
    </>
  );
}
