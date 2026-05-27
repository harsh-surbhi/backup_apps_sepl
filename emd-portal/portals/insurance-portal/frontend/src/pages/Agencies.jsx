import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { agencyService } from '../services/agency.service';
import { useAuth } from '../context/AuthContext';
import { useNotification } from '../context/NotificationContext';
import { getCountryCodes, validatePhoneNumber } from '../utils/helpers';
import { FaPlus, FaEdit, FaTrash, FaArrowLeft } from 'react-icons/fa';

const Agencies = () => {
  const navigate = useNavigate();
  const { isAdmin } = useAuth();
  const notify = useNotification();
  const [agencies, setAgencies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingAgency, setEditingAgency] = useState(null);
  const [phoneError, setPhoneError] = useState('');

  const initialForm = {
    name: '',
    agentName: '',
    agentCountryCode: 'IN',
    agentNumber: '',
    agentEmail: '',
  };
  const [formData, setFormData] = useState(initialForm);

  useEffect(() => {
    loadAgencies();
  }, []);

  const loadAgencies = async () => {
    try {
      setLoading(true);
      const data = await agencyService.getAllAgencies();
      setAgencies(data);
    } catch (error) {
      console.error('Error loading agencies:', error);
      notify.error('Failed to load agencies');
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setEditingAgency(null);
    setFormData(initialForm);
    setPhoneError('');
  };

  const handleEdit = (agency) => {
    setEditingAgency(agency);
    setFormData({
      name: agency.name || '',
      agentName: agency.agent_name || '',
      agentCountryCode: agency.agent_country_code || 'IN',
      agentNumber: agency.agent_number || '',
      agentEmail: agency.agent_email || '',
    });
    setShowModal(true);
  };

  const handleDelete = async (agency) => {
    if (!window.confirm(`Are you sure you want to delete agency "${agency.name}"?`)) return;
    try {
      await agencyService.deleteAgency(agency.id);
      notify.success('Agency deleted successfully!');
      await loadAgencies();
    } catch (error) {
      console.error('Error deleting agency:', error);
      notify.error(error.message || 'Error deleting agency');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Validate phone if provided
    if (formData.agentNumber) {
      const validation = validatePhoneNumber(formData.agentCountryCode, formData.agentNumber);
      if (!validation.valid) {
        setPhoneError(validation.error);
        return;
      }
    }

    const payload = {
      name: formData.name,
      agentName: formData.agentName || null,
      agentCountryCode: formData.agentCountryCode || 'IN',
      agentNumber: formData.agentNumber || null,
      agentEmail: formData.agentEmail || null,
    };

    try {
      if (editingAgency) {
        await agencyService.updateAgency(editingAgency.id, payload);
        notify.success('Agency updated successfully!');
      } else {
        await agencyService.createAgency(payload);
        notify.success('Agency created successfully!');
      }
      resetForm();
      setShowModal(false);
      await loadAgencies();
    } catch (error) {
      console.error('Error saving agency:', error);
      notify.error(error.message || 'Error saving agency');
    }
  };

  if (!isAdmin()) {
    return (
      <Layout>
        <div className="card">
          <h2 className="text-2xl font-bold text-red-600 mb-4">Access Denied</h2>
          <p className="text-gray-600">You don't have permission to access this page.</p>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="flex justify-between items-center mb-6 animate-slideDown">
        <div>
          <button
            onClick={() => navigate('/dashboard')}
            className="flex items-center text-blue-600 hover:text-blue-700 mb-3 font-semibold transition-colors"
          >
            <FaArrowLeft className="mr-2" />
            Back to Dashboard
          </button>
          <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
            Agencies Management
          </h1>
          <p className="text-gray-600 mt-2 text-lg">Manage insurance agencies and their agent details.</p>
        </div>
        <button
          onClick={() => { resetForm(); setShowModal(true); }}
          className="btn btn-primary flex items-center space-x-2 animate-slideRight"
        >
          <FaPlus />
          <span>Add Agency</span>
        </button>
      </div>

      <div className="card overflow-hidden animate-slideUp">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Agency Name</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Agent Name</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Agent Contact</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Agent Email</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {agencies.map((agency) => (
                <tr key={agency.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{agency.name}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{agency.agent_name || '-'}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {agency.agent_number ? `+${agency.agent_country_code || 'IN'} ${agency.agent_number}` : '-'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{agency.agent_email || '-'}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                    <button className="btn btn-secondary mr-2" onClick={() => handleEdit(agency)}>
                      <FaEdit />
                    </button>
                    <button className="btn btn-danger" onClick={() => handleDelete(agency)}>
                      <FaTrash />
                    </button>
                  </td>
                </tr>
              ))}
              {agencies.length === 0 && !loading && (
                <tr>
                  <td className="px-6 py-4 text-center text-sm text-gray-500" colSpan="5">
                    No agencies found. Add your first agency to get started.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add/Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 animate-fadeIn">
          <div className="bg-white rounded-lg shadow-xl p-6 max-w-2xl w-full mx-4 animate-slideUp">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">
              {editingAgency ? 'Edit Agency' : 'Add New Agency'}
            </h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="md:col-span-2">
                  <label className="block text-sm font-semibold text-gray-800 mb-2">Agency Name *</label>
                  <input
                    className="input"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    required
                  />
                </div>
                
                <div className="md:col-span-2">
                  <label className="block text-sm font-semibold text-gray-800 mb-2">Agent Name</label>
                  <input
                    className="input"
                    value={formData.agentName}
                    onChange={(e) => setFormData({ ...formData, agentName: e.target.value })}
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-800 mb-2">Country Code</label>
                  <select
                    className="input"
                    value={formData.agentCountryCode}
                    onChange={(e) => { setFormData({ ...formData, agentCountryCode: e.target.value }); setPhoneError(''); }}
                  >
                    {getCountryCodes().map(c => (
                      <option key={c.code} value={c.code}>{c.display}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-800 mb-2">Agent Number</label>
                  <input
                    className="input"
                    type="tel"
                    placeholder="10-digit number"
                    value={formData.agentNumber}
                    onChange={(e) => {
                      setFormData({ ...formData, agentNumber: e.target.value.replace(/\D/g, '') });
                      if (phoneError) setPhoneError('');
                    }}
                    onBlur={() => {
                      if (formData.agentNumber) {
                        const validation = validatePhoneNumber(formData.agentCountryCode, formData.agentNumber);
                        if (!validation.valid) setPhoneError(validation.error);
                      }
                    }}
                  />
                  {phoneError && <p className="text-red-500 text-xs mt-1">{phoneError}</p>}
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-semibold text-gray-800 mb-2">Agent Email</label>
                  <input
                    className="input"
                    type="email"
                    value={formData.agentEmail}
                    onChange={(e) => setFormData({ ...formData, agentEmail: e.target.value })}
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4">
                <button
                  type="button"
                  className="btn bg-gray-300 text-gray-900 hover:bg-gray-400"
                  onClick={() => { resetForm(); setShowModal(false); }}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {editingAgency ? 'Update Agency' : 'Create Agency'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {loading && (
        <div className="flex justify-center items-center py-12">
          <div className="relative">
            <div className="w-16 h-16 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin"></div>
          </div>
        </div>
      )}
    </Layout>
  );
};

export default Agencies;
