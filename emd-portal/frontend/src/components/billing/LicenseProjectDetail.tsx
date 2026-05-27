import { useState, useEffect, useMemo } from 'react';
import { ArrowLeft, AlertCircle, CheckCircle2, Clock, DollarSign, Edit2, X } from 'lucide-react';
import { projectsApi, billingApi } from '../../services/billingPortalApi';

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
  license_list_price?: number | null;
  vendor_discount_percent?: number | null;
  pricing_model?: string | null;
  billing_frequency?: string;
}

interface BillingEntry {
  id: number;
  project_id: number;
  billing_year: number;
  billing_month: number;
  purchase_billing: number;
  sales_billing: number;
}

interface BillingStats {
  totalBillingEntries: number;
  completedBillings: number;
  pendingBillings: number;
}

export function LicenseProjectDetail({ projectId, onBack }: { projectId: number; onBack: () => void }) {
  const [project, setProject] = useState<Project | null>(null);
  const [stats, setStats] = useState<BillingStats | null>(null);
  const [billingEntries, setBillingEntries] = useState<BillingEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [editingLicense, setEditingLicense] = useState(false);
  const [showMissingDetailsModal, setShowMissingDetailsModal] = useState(false);

  // License details form state
  const [licenseForm, setLicenseForm] = useState({
    license_list_price: '',
    vendor_discount_percent: '',
    pricing_model: '',
    billing_frequency: 'Monthly',
  });

  // Billing entry form state
  const [billingForm, setBillingForm] = useState({
    billing_year: new Date().getFullYear(),
    billing_month: new Date().getMonth() + 1,
    purchase_billing: '',
    sales_billing: '',
  });

  useEffect(() => {
    loadProjectDetails();
  }, [projectId]);

  const loadProjectDetails = async () => {
    try {
      setError(null);
      const [projectRes, statsRes, billingRes] = await Promise.all([
        projectsApi.getById(projectId),
        billingApi.getStats(projectId),
        billingApi.getEntries(projectId),
      ]);

      setProject(projectRes.data.data);
      setStats(statsRes.data.data);
      setBillingEntries(billingRes.data.data);

      // Check if license details are missing
      const p = projectRes.data.data;
      if (!p.license_list_price || !p.vendor_discount_percent || !p.pricing_model) {
        setShowMissingDetailsModal(true);
      }

      // Set initial license form values
      if (p) {
        setLicenseForm({
          license_list_price: p.license_list_price || '',
          vendor_discount_percent: p.vendor_discount_percent || '',
          pricing_model: p.pricing_model || '',
          billing_frequency: p.billing_frequency || 'Monthly',
        });
      }

      // Set initial billing form to project start date
      if (p) {
        const startDate = new Date(p.start_date);
        setBillingForm({
          billing_year: startDate.getFullYear(),
          billing_month: startDate.getMonth() + 1,
          purchase_billing: '',
          sales_billing: '',
        });
      }
    } catch (err: any) {
      console.error('Error loading project details:', err);
      setError(err.response?.data?.message || 'Failed to load project details');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveLicenseDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!licenseForm.license_list_price || !licenseForm.vendor_discount_percent || !licenseForm.pricing_model) {
      setError('All license details are required');
      return;
    }
    try {
      setSaving(true);
      setError(null);
      await projectsApi.updateLicenseDetails(projectId, {
        license_list_price: parseFloat(licenseForm.license_list_price),
        vendor_discount_percent: parseFloat(licenseForm.vendor_discount_percent),
        pricing_model: licenseForm.pricing_model,
        billing_frequency: licenseForm.billing_frequency,
      });
      await loadProjectDetails();
    } catch (err: any) {
      console.error('Error saving license details:', err);
      setError(err.response?.data?.message || 'Failed to save license details');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveBillingEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSaving(true);
      setError(null);
      await billingApi.upsertEntry(projectId, {
        billing_year: billingForm.billing_year,
        billing_month: billingForm.billing_month,
        purchase_billing: parseFloat(billingForm.purchase_billing) || 0,
        sales_billing: parseFloat(billingForm.sales_billing) || 0,
      });
      setBillingForm({
        billing_year: billingForm.billing_year,
        billing_month: billingForm.billing_month + 1 > 12 
          ? (billingForm.billing_year + 1, 1) 
          : billingForm.billing_month + 1,
        purchase_billing: '',
        sales_billing: '',
      });
      await loadProjectDetails();
    } catch (err: any) {
      console.error('Error saving billing entry:', err);
      setError(err.response?.data?.message || 'Failed to save billing entry');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteEntry = async (entryId: number) => {
    if (!window.confirm('Delete this billing entry?')) return;
    try {
      setError(null);
      await billingApi.deleteEntry(projectId, entryId);
      await loadProjectDetails();
    } catch (err: any) {
      console.error('Error deleting entry:', err);
      setError(err.response?.data?.message || 'Failed to delete entry');
    }
  };

  // Calculate financial summaries
  const financialSummary = useMemo(() => {
    let totalProjectValue = 0;
    let totalSalesInvoices = 0;

    billingEntries.forEach((entry) => {
      if (entry.sales_billing > 0) {
        totalProjectValue += entry.sales_billing;
        totalSalesInvoices += 1;
      }
    });

    return {
      totalProjectValue,
      totalSalesInvoices,
    };
  }, [billingEntries]);

  const years = useMemo(() => {
    if (!project) return [];
    const startYear = new Date(project.start_date).getFullYear();
    const endYear = new Date(project.end_date).getFullYear();
    return Array.from({ length: endYear - startYear + 1 }, (_, i) => startYear + i);
  }, [project]);

  const months = useMemo(() => {
    if (!project) return [];
    const startDate = new Date(project.start_date);
    const endDate = new Date(project.end_date);
    const result = [];
    let current = new Date(startDate);
    while (current <= endDate) {
      result.push({ year: current.getFullYear(), month: current.getMonth() + 1 });
      current.setMonth(current.getMonth() + 1);
    }
    return result;
  }, [project]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-gray-600 text-lg">Loading project details...</div>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-gray-600 text-lg">Project not found</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Missing License Details Modal */}
      {showMissingDetailsModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-2xl w-full p-8">
            <div className="flex items-center gap-3 mb-6">
              <AlertCircle className="w-8 h-8 text-orange-500" />
              <h2 className="text-2xl font-bold text-gray-900">License Details Required</h2>
            </div>

            <p className="text-gray-700 mb-6">
              This license project requires essential billing information before you can manage billing entries. 
              Please complete the license details below to proceed.
            </p>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!licenseForm.license_list_price || !licenseForm.vendor_discount_percent || !licenseForm.pricing_model) {
                  setError('All license details are required');
                  return;
                }
                try {
                  setSaving(true);
                  setError(null);
                  await projectsApi.updateLicenseDetails(projectId, {
                    license_list_price: parseFloat(licenseForm.license_list_price),
                    vendor_discount_percent: parseFloat(licenseForm.vendor_discount_percent),
                    pricing_model: licenseForm.pricing_model,
                    billing_frequency: licenseForm.billing_frequency,
                  });
                  setShowMissingDetailsModal(false);
                  await loadProjectDetails();
                } catch (err: any) {
                  setError(err.response?.data?.message || 'Failed to save license details');
                } finally {
                  setSaving(false);
                }
              }}
              className="space-y-6"
            >
              <div className="grid md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    License List Price (₹) *
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    required
                    value={licenseForm.license_list_price}
                    onChange={(e) => setLicenseForm({ ...licenseForm, license_list_price: e.target.value })}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                    placeholder="e.g., 50000"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Vendor Discount (%) *
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="0.01"
                    required
                    value={licenseForm.vendor_discount_percent}
                    onChange={(e) => setLicenseForm({ ...licenseForm, vendor_discount_percent: e.target.value })}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                    placeholder="e.g., 15"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Pricing Model *
                  </label>
                  <select
                    required
                    value={licenseForm.pricing_model}
                    onChange={(e) => setLicenseForm({ ...licenseForm, pricing_model: e.target.value })}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                  >
                    <option value="">Select Pricing Model</option>
                    <option value="Subscription">Subscription</option>
                    <option value="Perpetual">Perpetual</option>
                    <option value="Usage-based">Usage-based</option>
                    <option value="Hybrid">Hybrid</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Billing Frequency *
                  </label>
                  <select
                    required
                    value={licenseForm.billing_frequency}
                    onChange={(e) => setLicenseForm({ ...licenseForm, billing_frequency: e.target.value })}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                  >
                    <option value="Monthly">Monthly</option>
                    <option value="Quarterly">Quarterly</option>
                    <option value="Yearly">Yearly</option>
                    <option value="Perpetual">Perpetual</option>
                  </select>
                </div>
              </div>

              {error && (
                <div className="bg-red-50 border border-red-200 p-4 rounded-lg">
                  <p className="text-sm text-red-700">{error}</p>
                </div>
              )}

              <div className="flex gap-3 pt-4">
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 px-6 py-3 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition font-semibold disabled:opacity-50"
                >
                  {saving ? 'Saving...' : 'Continue to Project'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Header */}
      <div className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <button
            onClick={onBack}
            className="flex items-center gap-2 text-emerald-600 hover:text-emerald-700 font-semibold mb-4"
          >
            <ArrowLeft className="w-5 h-5" /> Back to Projects
          </button>
          <div>
            <h1 className="text-3xl font-bold text-gray-900">{project.project_name}</h1>
            <p className="text-gray-600 mt-1">License Project Details • {project.project_reference}</p>
          </div>
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div className="max-w-7xl mx-auto px-6 mt-6">
          <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded-lg shadow-sm">
            <div className="flex items-start">
              <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
              <p className="text-sm text-red-700 font-medium ml-3">{error}</p>
            </div>
          </div>
        </div>
      )}

      <div className="max-w-7xl mx-auto px-6 py-8 space-y-8">
        {/* License Details Display */}
        {project && project.license_list_price && (
          <div className="bg-gradient-to-r from-emerald-50 to-green-50 rounded-xl shadow-lg border border-emerald-200 overflow-hidden">
            <div className="px-8 py-6 flex items-center justify-between">
              <h2 className="text-2xl font-bold text-gray-900">License Configuration</h2>
              <button
                onClick={() => setEditingLicense(!editingLicense)}
                className="flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition"
              >
                <Edit2 className="w-4 h-4" />
                {editingLicense ? 'Cancel' : 'Edit'}
              </button>
            </div>

            {!editingLicense ? (
              <div className="px-8 pb-6">
                <div className="grid md:grid-cols-2 gap-6">
                  <div className="bg-white rounded-lg p-4">
                    <p className="text-xs text-gray-500 font-semibold">License List Price</p>
                    <p className="text-2xl font-bold text-emerald-600 mt-1">
                      ₹{project.license_list_price.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                    </p>
                  </div>
                  <div className="bg-white rounded-lg p-4">
                    <p className="text-xs text-gray-500 font-semibold">Vendor Discount</p>
                    <p className="text-2xl font-bold text-emerald-600 mt-1">{project.vendor_discount_percent}%</p>
                  </div>
                  <div className="bg-white rounded-lg p-4">
                    <p className="text-xs text-gray-500 font-semibold">Pricing Model</p>
                    <p className="text-xl font-bold text-emerald-600 mt-1">{project.pricing_model}</p>
                  </div>
                  <div className="bg-white rounded-lg p-4">
                    <p className="text-xs text-gray-500 font-semibold">Billing Frequency</p>
                    <p className="text-xl font-bold text-emerald-600 mt-1">{project.billing_frequency}</p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="px-8 pb-6">
                <form
                  onSubmit={(e) => handleSaveLicenseDetails(e)}
                  className="space-y-6"
                >
                  <div className="grid md:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">
                        License List Price (₹) *
                      </label>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        required
                        value={licenseForm.license_list_price}
                        onChange={(e) => setLicenseForm({ ...licenseForm, license_list_price: e.target.value })}
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">
                        Vendor Discount (%) *
                      </label>
                      <input
                        type="number"
                        min="0"
                        max="100"
                        step="0.01"
                        required
                        value={licenseForm.vendor_discount_percent}
                        onChange={(e) => setLicenseForm({ ...licenseForm, vendor_discount_percent: e.target.value })}
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">
                        Pricing Model *
                      </label>
                      <select
                        required
                        value={licenseForm.pricing_model}
                        onChange={(e) => setLicenseForm({ ...licenseForm, pricing_model: e.target.value })}
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                      >
                        <option value="">Select Pricing Model</option>
                        <option value="Subscription">Subscription</option>
                        <option value="Perpetual">Perpetual</option>
                        <option value="Usage-based">Usage-based</option>
                        <option value="Hybrid">Hybrid</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">
                        Billing Frequency *
                      </label>
                      <select
                        required
                        value={licenseForm.billing_frequency}
                        onChange={(e) => setLicenseForm({ ...licenseForm, billing_frequency: e.target.value })}
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                      >
                        <option value="Monthly">Monthly</option>
                        <option value="Quarterly">Quarterly</option>
                        <option value="Yearly">Yearly</option>
                        <option value="Perpetual">Perpetual</option>
                      </select>
                    </div>
                  </div>

                  <div className="flex gap-3 pt-4">
                    <button
                      type="button"
                      onClick={() => setEditingLicense(false)}
                      className="flex-1 px-4 py-3 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition font-semibold"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={saving}
                      className="flex-1 px-4 py-3 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition font-semibold disabled:opacity-50"
                    >
                      {saving ? 'Saving...' : 'Save Changes'}
                    </button>
                  </div>
                </form>
              </div>
            )}
          </div>
        )}

        {/* Financial Summary */}
        <div className="grid md:grid-cols-2 gap-6">
          <div className="bg-white rounded-xl shadow-lg p-6 border-l-4 border-purple-500">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm font-semibold">Total Project Value</p>
                <p className="text-4xl font-bold text-gray-900 mt-2">
                  ₹{financialSummary.totalProjectValue.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                </p>
                <p className="text-xs text-gray-500 mt-2">Based on sales billing entries</p>
              </div>
              <DollarSign className="w-12 h-12 text-purple-100" />
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-lg p-6 border-l-4 border-indigo-500">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm font-semibold">Total Sales Invoices</p>
                <p className="text-4xl font-bold text-gray-900 mt-2">{financialSummary.totalSalesInvoices}</p>
                <p className="text-xs text-gray-500 mt-2">Number of sales billing entries</p>
              </div>
              <CheckCircle2 className="w-12 h-12 text-indigo-100" />
            </div>
          </div>
        </div>

        {/* Billing Statistics */}
        {stats && (
          <div className="grid md:grid-cols-3 gap-6">
            <div className="bg-white rounded-xl shadow-lg p-6 border-l-4 border-blue-500">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-600 text-sm font-semibold">Total Expected Billings</p>
                  <p className="text-4xl font-bold text-gray-900 mt-2">{stats.totalBillingEntries}</p>
                  <p className="text-xs text-gray-500 mt-2">Based on {project.tenure_years}Y {project.tenure_months}M tenure</p>
                </div>
                <DollarSign className="w-12 h-12 text-blue-100" />
              </div>
            </div>

            <div className="bg-white rounded-xl shadow-lg p-6 border-l-4 border-green-500">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-600 text-sm font-semibold">Completed Billings</p>
                  <p className="text-4xl font-bold text-gray-900 mt-2">{stats.completedBillings}</p>
                  <p className="text-xs text-gray-500 mt-2">
                    {stats.totalBillingEntries > 0
                      ? `${Math.round((stats.completedBillings / stats.totalBillingEntries) * 100)}% Complete`
                      : 'N/A'}
                  </p>
                </div>
                <CheckCircle2 className="w-12 h-12 text-green-100" />
              </div>
            </div>

            <div className="bg-white rounded-xl shadow-lg p-6 border-l-4 border-orange-500">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-600 text-sm font-semibold">Pending Billings</p>
                  <p className="text-4xl font-bold text-gray-900 mt-2">{stats.pendingBillings}</p>
                  <p className="text-xs text-gray-500 mt-2">Remaining to complete</p>
                </div>
                <Clock className="w-12 h-12 text-orange-100" />
              </div>
            </div>
          </div>
        )}

        {/* Month-wise Billing Entry Form */}
        <div className="bg-white rounded-xl shadow-lg p-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">Add Billing Entry</h2>
          <form onSubmit={handleSaveBillingEntry} className="space-y-6">
            <div className="grid md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Billing Year *
                </label>
                <select
                  required
                  value={billingForm.billing_year}
                  onChange={(e) => setBillingForm({ ...billingForm, billing_year: parseInt(e.target.value) })}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                >
                  {years.map((year) => (
                    <option key={year} value={year}>
                      {year}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Billing Month *
                </label>
                <select
                  required
                  value={billingForm.billing_month}
                  onChange={(e) => setBillingForm({ ...billingForm, billing_month: parseInt(e.target.value) })}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                >
                  {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((month) => (
                    <option key={month} value={month}>
                      {new Date(2000, month - 1).toLocaleDateString('en-US', { month: 'long' })}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Purchase Billing (₹)
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={billingForm.purchase_billing}
                  onChange={(e) => setBillingForm({ ...billingForm, purchase_billing: e.target.value })}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                  placeholder="0"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Sales Billing (₹)
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={billingForm.sales_billing}
                  onChange={(e) => setBillingForm({ ...billingForm, sales_billing: e.target.value })}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                  placeholder="0"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="px-8 py-3 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition font-semibold disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Add Billing Entry'}
            </button>
          </form>
        </div>

        {/* Billing Entries Table */}
        <div className="bg-white rounded-xl shadow-lg overflow-hidden">
          <div className="px-8 py-6 border-b border-gray-200">
            <h2 className="text-2xl font-bold text-gray-900">Billing Entries</h2>
          </div>
          {billingEntries.length === 0 ? (
            <div className="px-8 py-12 text-center text-gray-500">
              No billing entries yet. Add your first entry above.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gradient-to-r from-green-600 to-teal-600 text-white">
                  <tr>
                    <th className="px-6 py-4 text-left text-sm font-semibold">Year</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold">Month</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold">Purchase Billing (₹)</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold">Sales Billing (₹)</th>
                    <th className="px-6 py-4 text-center text-sm font-semibold">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {billingEntries.map((entry, idx) => (
                    <tr key={entry.id} className={idx % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                      <td className="px-6 py-4 text-sm font-semibold text-gray-900">{entry.billing_year}</td>
                      <td className="px-6 py-4 text-sm text-gray-700">
                        {new Date(2000, entry.billing_month - 1).toLocaleDateString('en-US', { month: 'long' })}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-700">
                        ₹{entry.purchase_billing.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-700">
                        ₹{entry.sales_billing.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                      </td>
                      <td className="px-6 py-4 text-center">
                        <button
                          onClick={() => handleDeleteEntry(entry.id)}
                          className="text-red-600 hover:text-red-800 font-semibold text-sm"
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
