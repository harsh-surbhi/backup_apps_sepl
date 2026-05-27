import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { motorInsuranceService } from '../services/motor.service';
import { insurerService } from '../services/insurer.service';
import { agencyService } from '../services/agency.service';
import { userService } from '../services/user.service';
import { useAuth } from '../context/AuthContext';
import { useNotification } from '../context/NotificationContext';
import { formatCurrency, formatDate, validatePhoneNumber, getCountryCodes, formatPolicyNumberWithVehicle, formatUserDisplayName } from '../utils/helpers';
import { FaPlus, FaEdit, FaTrash, FaSearch, FaCopy, FaArrowLeft } from 'react-icons/fa';
import Select from 'react-select';

const MotorInsurance = () => {
  const navigate = useNavigate();
  const { isAdmin, user: currentUser } = useAuth();
  const notify = useNotification();
  const [policies, setPolicies] = useState([]);
  const [users, setUsers] = useState([]);
  const [insurers, setInsurers] = useState([]);
  const [agencies, setAgencies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingPolicy, setEditingPolicy] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [phoneError, setPhoneError] = useState('');

  const initialForm = {
    userId: currentUser?.id || '',
    policy_number: '',
    insurer_name: '',
    agency_name: '',
    policy_holder_name: '',
    vehicle_make: '',
    vehicle_model: '',
    registration_number: '',
    chassis_number: '',
    engine_number: '',
    manufacture_year: new Date().getFullYear(),
    registration_date: '',
    insurable_value: '',
    own_damage_cover: '',
    third_party_cover: '',
    premium_amount: '',
    start_date: '',
    end_date: '',
    payment_method: 'upi',
    contact_number: '',
    contact_country_code: 'IN',
    documents: null,
  };

  const [formData, setFormData] = useState(initialForm);

  useEffect(() => {
    loadData();
  }, []);

  // Prefill policy holder name for self when not admin creating a new policy
  useEffect(() => {
    if (!isAdmin() && currentUser && !editingPolicy) {
      const name = currentUser.fullName || `${currentUser.firstName || ''} ${currentUser.lastName || ''}`.trim();
      if (name) setFormData(prev => ({ ...prev, policy_holder_name: prev.policy_holder_name || name }));
    }
  }, [currentUser, isAdmin, editingPolicy]);

  const loadData = async () => {
    try {
      const [policiesData, insurersData, agenciesData] = await Promise.all([
        motorInsuranceService.getAllMotorPolicies(),
        insurerService.getAllInsurers(),
        agencyService.getAllAgencies()
      ]);
      setPolicies(policiesData);
      setInsurers(insurersData || []);
      setAgencies(agenciesData || []);
      if (isAdmin()) {
        const usersData = await userService.getAllUsers();
        setUsers(usersData);
      }
    } catch (error) {
      console.error('Error loading data:', error);
      notify.error('Failed to load motor policies');
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setFormData({ ...initialForm, userId: isAdmin() ? '' : currentUser?.id || '' });
    setEditingPolicy(null);
    setPhoneError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Validate phone number if provided
    if (formData.contact_number) {
      const validation = validatePhoneNumber(formData.contact_country_code, formData.contact_number);
      if (!validation.valid) {
        setPhoneError(validation.error);
        notify.error(validation.error);
        return;
      }
      setPhoneError('');
    }

    try {
      const payload = {
        userId: isAdmin() ? formData.userId : currentUser?.id,
        policy_number: formData.policy_number,
        insurer_name: formData.insurer_name,
        agency_name: formData.agency_name,
        policy_holder_name: formData.policy_holder_name,
        vehicle_make: formData.vehicle_make,
        vehicle_model: formData.vehicle_model,
        registration_number: formData.registration_number,
        chassis_number: formData.chassis_number,
        engine_number: formData.engine_number,
        manufacture_year: parseInt(formData.manufacture_year),
        registration_date: formData.registration_date,
        insurable_value: parseFloat(formData.insurable_value),
        own_damage_cover: formData.own_damage_cover,
        third_party_cover: formData.third_party_cover,
        premium_amount: parseFloat(formData.premium_amount),
        start_date: formData.start_date,
        end_date: formData.end_date,
        payment_method: formData.payment_method,
        contact_number: formData.contact_number ? validatePhoneNumber(formData.contact_country_code, formData.contact_number).formatted : null,
        documents: formData.documents ? formData.documents.name : null,
      };

      if (editingPolicy) {
        await motorInsuranceService.updateMotorPolicy(editingPolicy.id, payload);
        notify.success('Motor policy updated successfully!');
      } else {
        await motorInsuranceService.createMotorPolicy(payload);
        notify.success('Motor policy created successfully!');
      }

      setShowModal(false);
      resetForm();
      await loadData();
    } catch (error) {
      console.error('Error saving motor policy:', error);
      notify.error(error.response?.data?.error || 'Error saving motor policy');
    }
  };

  const handleEdit = (policy) => {
    setEditingPolicy(policy);
    setFormData({
      userId: policy.user_id,
      policy_number: policy.policy_number,
      insurer_name: policy.insurer_name,
      agency_name: policy.agency_name || '',
      policy_holder_name: policy.policy_holder_name,
      vehicle_make: policy.vehicle_make,
      vehicle_model: policy.vehicle_model,
      registration_number: policy.registration_number,
      chassis_number: policy.chassis_number,
      engine_number: policy.engine_number,
      manufacture_year: policy.manufacture_year,
      registration_date: policy.registration_date ? policy.registration_date.split('T')[0] : '',
      insurable_value: policy.insurable_value,
      own_damage_cover: policy.own_damage_cover || '',
      third_party_cover: policy.third_party_cover || '',
      premium_amount: policy.premium_amount,
      start_date: policy.start_date ? policy.start_date.split('T')[0] : '',
      end_date: policy.end_date ? policy.end_date.split('T')[0] : '',
      payment_method: policy.payment_method || 'upi',
      contact_number: policy.contact_number || '',
      contact_country_code: 'IN',
      documents: null,
    });
    setShowModal(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this motor policy?')) return;
    try {
      await motorInsuranceService.deleteMotorPolicy(id);
      notify.success('Motor policy deleted successfully!');
      await loadData();
    } catch (error) {
      console.error('Error deleting motor policy:', error);
      notify.error(error.response?.data?.error || 'Error deleting motor policy');
    }
  };

  const filteredPolicies = policies.filter(p => {
    const q = searchTerm.toLowerCase();
    return (
      p.policy_number?.toLowerCase().includes(q) ||
      p.vehicle_make?.toLowerCase().includes(q) ||
      p.vehicle_model?.toLowerCase().includes(q) ||
      p.registration_number?.toLowerCase().includes(q) ||
      p.policy_holder_name?.toLowerCase().includes(q)
    );
  });

  if (loading) {
    return (
      <Layout>
        <div className="flex justify-center items-center py-12">
          <div className="relative">
            <div className="w-16 h-16 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin"></div>
            <div className="w-16 h-16 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin absolute top-0 left-0" style={{animationDirection: 'reverse', animationDuration: '1.5s'}}></div>
          </div>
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
          <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">Motor Insurance</h1>
          <p className="text-gray-600 mt-2 text-lg">Manage vehicle and motor insurance policies</p>
        </div>
        <button
          onClick={() => { resetForm(); setShowModal(true); }}
          className="btn btn-primary flex items-center space-x-2 animate-slideRight"
        >
          <FaPlus />
          <span>{editingPolicy ? 'Edit Policy' : 'Add Motor Policy'}</span>
        </button>
      </div>

      {/* Search Bar */}
      <div className="card mb-6 animate-slideUp">
        <div className="flex items-center space-x-2">
          <FaSearch className="text-gray-400" />
          <input
            type="text"
            placeholder="Search by policy number, vehicle, registration, or holder name..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="input flex-1"
          />
        </div>
      </div>

      {/* Policies Table */}
      {filteredPolicies.length > 0 ? (
        <div className="card overflow-x-auto animate-slideUp">
          <table className="w-full">
            <thead className="bg-gradient-to-r from-blue-50 to-indigo-50 border-b-2 border-blue-200">
              <tr>
                <th className="px-6 py-3 text-left text-sm font-bold text-gray-900">Policy Number</th>
                <th className="px-6 py-3 text-left text-sm font-bold text-gray-900">Vehicle Make</th>
                <th className="px-6 py-3 text-left text-sm font-bold text-gray-900">Vehicle Model</th>
                <th className="px-6 py-3 text-left text-sm font-bold text-gray-900">Registration</th>
                <th className="px-6 py-3 text-left text-sm font-bold text-gray-900">Premium</th>
                <th className="px-6 py-3 text-left text-sm font-bold text-gray-900">Valid Until</th>
                <th className="px-6 py-3 text-center text-sm font-bold text-gray-900">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {filteredPolicies.map((policy, idx) => (
                <tr key={policy.id} className={`hover:bg-gray-50 transition-colors ${idx % 2 === 0 ? 'bg-white' : 'bg-gray-50'}`}>
                  <td className="px-6 py-4 text-sm font-semibold text-blue-600">{formatPolicyNumberWithVehicle(policy)}</td>
                  <td className="px-6 py-4 text-sm text-gray-700">{policy.vehicle_make || '-'}</td>
                  <td className="px-6 py-4 text-sm text-gray-700">{policy.vehicle_model || '-'}</td>
                  <td className="px-6 py-4 text-sm text-gray-700">{policy.registration_number}</td>
                  <td className="px-6 py-4 text-sm font-semibold text-green-600">{formatCurrency(policy.premium_amount)}</td>
                  <td className="px-6 py-4 text-sm text-gray-700">{formatDate(policy.end_date)}</td>
                  <td className="px-6 py-4 text-center space-x-2 flex justify-center">
                    <button
                      onClick={() => handleEdit(policy)}
                      className="btn-icon btn-primary text-sm py-1 px-3 flex items-center space-x-1"
                    >
                      <FaEdit />
                      <span>Edit</span>
                    </button>
                    <button
                      onClick={() => handleDelete(policy.id)}
                      className="btn-icon bg-red-100 text-red-600 hover:bg-red-200 text-sm py-1 px-3 flex items-center space-x-1"
                    >
                      <FaTrash />
                      <span>Delete</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="card text-center py-12 animate-fadeIn">
          <p className="text-gray-500 text-lg">No motor insurance policies found. Create one to get started!</p>
        </div>
      )}

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4 animate-fadeIn">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl transform transition-all animate-scaleIn">
            <form onSubmit={handleSubmit} className="p-6">
              <h2 className="text-3xl font-bold text-gray-900 mb-2">{editingPolicy ? 'Edit Motor Policy' : 'Add Motor Insurance Policy'}</h2>
              <p className="text-gray-600 mb-6">Complete all required fields to save your motor insurance policy</p>

              {isAdmin() && (
                <div className="mb-6 bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <label className="block text-sm font-semibold text-blue-900 mb-2">Select Member</label>
                  <Select
                    options={users.map(u => ({ value: u.id, label: formatUserDisplayName(u.full_name || `${u.first_name || ''} ${u.last_name || ''}`.trim()) }))}
                    value={formData.userId ? (() => { const u = users.find(u => u.id === parseInt(formData.userId)); return u ? { value: formData.userId, label: formatUserDisplayName(u.full_name || `${u.first_name || ''} ${u.last_name || ''}`.trim()) } : null; })() : null}
                    onChange={(option) => {
                      const selectedId = option?.value || '';
                      const u = users.find(us => us.id === parseInt(selectedId));
                      setFormData({
                        ...formData,
                        userId: selectedId,
                        policy_holder_name: u ? (u.full_name || `${u.first_name || ''} ${u.last_name || ''}`.trim()) : formData.policy_holder_name,
                      });
                    }}
                    placeholder="Search and select member..."
                    isClearable
                    isSearchable
                    styles={{
                      control: (base) => ({
                        ...base,
                        borderRadius: '0.5rem',
                        borderColor: '#d1d5db',
                        padding: '0.25rem'
                      })
                    }}
                    required
                  />
                </div>
              )}

              <div className="space-y-6">
                {/* Basic Information */}
                <div className="border-t pt-6">
                  <h3 className="text-xl font-semibold text-gray-900 mb-4">Basic Information</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="label">Policy Number *</label>
                      <input
                        type="text"
                        value={formData.policy_number}
                        onChange={(e) => setFormData({ ...formData, policy_number: e.target.value })}
                        className="input"
                        required
                        placeholder="e.g., POL-2024-001"
                      />
                    </div>
                    <div>
                      <label className="label">Insurer Name *</label>
                      <Select
                        options={insurers.map(i => ({ value: i.name, label: i.name }))}
                        value={formData.insurer_name ? { value: formData.insurer_name, label: formData.insurer_name } : null}
                        onChange={(option) => setFormData({ ...formData, insurer_name: option?.value || '' })}
                        placeholder="Select or type insurer..."
                        isClearable
                        isSearchable
                        menuPortalTarget={document.body}
                        styles={{
                          control: (base) => ({
                            ...base,
                            borderRadius: '0.5rem',
                            borderColor: '#d1d5db',
                            padding: '0.25rem'
                          }),
                          menuPortal: (base) => ({
                            ...base,
                            zIndex: 99999
                          })
                        }}
                        required
                      />
                    </div>
                    <div>
                      <label className="label">Agency Name</label>
                      <Select
                        options={agencies.map(a => ({ value: a.id, label: a.name, data: a }))}
                        value={formData.agency_name ? (() => {
                          const agency = agencies.find(a => a.name === formData.agency_name);
                          return agency ? { value: agency.id, label: agency.name } : { value: formData.agency_name, label: formData.agency_name };
                        })() : null}
                        onChange={(option) => {
                          const agency = option?.data;
                          if (agency) {
                            setFormData({ ...formData, agency_name: agency.name });
                          } else {
                            setFormData({ ...formData, agency_name: '' });
                          }
                        }}
                        placeholder="Select agency..."
                        isClearable
                        isSearchable
                        menuPortalTarget={document.body}
                        styles={{
                          control: (base) => ({
                            ...base,
                            borderRadius: '0.5rem',
                            borderColor: '#d1d5db',
                            padding: '0.25rem'
                          }),
                          menuPortal: (base) => ({
                            ...base,
                            zIndex: 99999
                          })
                        }}
                      />
                    </div>
                    <div>
                      <label className="label">Policy Holder Name *</label>
                      <input
                        type="text"
                        value={formData.policy_holder_name}
                        onChange={(e) => setFormData({ ...formData, policy_holder_name: e.target.value })}
                        className="input"
                        required
                      />
                    </div>
                  </div>
                </div>

                {/* Vehicle Information */}
                <div className="border-t pt-6">
                  <h3 className="text-xl font-semibold text-gray-900 mb-4">Vehicle Information</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="label">Vehicle Make *</label>
                      <input
                        type="text"
                        value={formData.vehicle_make}
                        onChange={(e) => setFormData({ ...formData, vehicle_make: e.target.value })}
                        className="input"
                        required
                        placeholder="e.g., Maruti"
                      />
                    </div>
                    <div>
                      <label className="label">Vehicle Model *</label>
                      <input
                        type="text"
                        value={formData.vehicle_model}
                        onChange={(e) => setFormData({ ...formData, vehicle_model: e.target.value })}
                        className="input"
                        required
                        placeholder="e.g., Swift"
                      />
                    </div>
                    <div>
                      <label className="label">Registration Number *</label>
                      <input
                        type="text"
                        value={formData.registration_number}
                        onChange={(e) => setFormData({ ...formData, registration_number: e.target.value.toUpperCase() })}
                        className="input"
                        required
                        placeholder="e.g., MH01AB1234"
                      />
                    </div>
                    <div>
                      <label className="label">Chassis Number *</label>
                      <input
                        type="text"
                        value={formData.chassis_number}
                        onChange={(e) => setFormData({ ...formData, chassis_number: e.target.value.toUpperCase() })}
                        className="input"
                        required
                      />
                    </div>
                    <div>
                      <label className="label">Engine Number *</label>
                      <input
                        type="text"
                        value={formData.engine_number}
                        onChange={(e) => setFormData({ ...formData, engine_number: e.target.value.toUpperCase() })}
                        className="input"
                        required
                      />
                    </div>
                    <div>
                      <label className="label">Manufacture Year *</label>
                      <input
                        type="number"
                        value={formData.manufacture_year}
                        onChange={(e) => setFormData({ ...formData, manufacture_year: parseInt(e.target.value) })}
                        className="input"
                        required
                        min="1990"
                        max={new Date().getFullYear() + 1}
                      />
                    </div>
                    <div>
                      <label className="label">Registration Date *</label>
                      <input
                        type="date"
                        value={formData.registration_date}
                        onChange={(e) => setFormData({ ...formData, registration_date: e.target.value })}
                        className="input"
                        required
                      />
                    </div>
                    <div>
                      <label className="label">Insurable Value *</label>
                      <input
                        type="number"
                        step="0.01"
                        value={formData.insurable_value}
                        onChange={(e) => setFormData({ ...formData, insurable_value: e.target.value })}
                        className="input"
                        required
                        placeholder="Vehicle value in INR"
                      />
                    </div>
                  </div>
                </div>

                {/* Coverage Information */}
                <div className="border-t pt-6">
                  <h3 className="text-xl font-semibold text-gray-900 mb-4">Coverage</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="label">Own Damage Cover</label>
                      <select
                        value={formData.own_damage_cover}
                        onChange={(e) => setFormData({ ...formData, own_damage_cover: e.target.value })}
                        className="input"
                      >
                        <option value="">Select Coverage</option>
                        <option value="Comprehensive">Comprehensive</option>
                        <option value="Third Party Only">Third Party Only</option>
                        <option value="Not Covered">Not Covered</option>
                      </select>
                    </div>
                    <div>
                      <label className="label">Third Party Cover</label>
                      <select
                        value={formData.third_party_cover}
                        onChange={(e) => setFormData({ ...formData, third_party_cover: e.target.value })}
                        className="input"
                      >
                        <option value="">Select Coverage</option>
                        <option value="Standard">Standard</option>
                        <option value="Enhanced">Enhanced</option>
                        <option value="Basic">Basic</option>
                      </select>
                    </div>
                  </div>
                </div>

                {/* Premium and Payment */}
                <div className="border-t pt-6">
                  <h3 className="text-xl font-semibold text-gray-900 mb-4">Premium & Payment</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="label">Premium Amount *</label>
                      <input
                        type="number"
                        step="0.01"
                        value={formData.premium_amount}
                        onChange={(e) => setFormData({ ...formData, premium_amount: e.target.value })}
                        className="input"
                        required
                        placeholder="Premium in INR"
                      />
                    </div>
                    <div>
                      <label className="label">Payment Method *</label>
                      <select
                        value={formData.payment_method}
                        onChange={(e) => setFormData({ ...formData, payment_method: e.target.value })}
                        className="input"
                        required
                      >
                        <option value="upi">UPI</option>
                        <option value="credit_card">Credit Card</option>
                        <option value="debit_card">Debit Card</option>
                        <option value="net_banking">Net Banking</option>
                        <option value="cheque">Cheque</option>
                        <option value="cash">Cash</option>
                      </select>
                    </div>
                    <div>
                      <label className="label">Start Date *</label>
                      <input
                        type="date"
                        value={formData.start_date}
                        onChange={(e) => setFormData({ ...formData, start_date: e.target.value })}
                        className="input"
                        required
                      />
                    </div>
                    <div>
                      <label className="label">End Date (Expiry) *</label>
                      <input
                        type="date"
                        value={formData.end_date}
                        onChange={(e) => setFormData({ ...formData, end_date: e.target.value })}
                        className="input"
                        required
                      />
                    </div>
                  </div>
                </div>

                {/* Contact Information */}
                <div className="border-t pt-6">
                  <h3 className="text-xl font-semibold text-gray-900 mb-4">Contact Information</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="md:col-span-2">
                      <label className="label">Contact Number</label>
                      <div className="grid grid-cols-3 gap-2">
                        <div>
                          <select
                            value={formData.contact_country_code}
                            onChange={(e) => { setFormData({ ...formData, contact_country_code: e.target.value }); setPhoneError(''); }}
                            className="input"
                          >
                            {getCountryCodes().map(c => (
                              <option key={c.code} value={c.code}>{c.display}</option>
                            ))}
                          </select>
                        </div>
                        <div className="col-span-2">
                          <input
                            type="tel"
                            placeholder="10-digit number"
                            value={formData.contact_number}
                            onChange={(e) => { setFormData({ ...formData, contact_number: e.target.value.replace(/\D/g, '') }); if (phoneError) setPhoneError(''); }}
                            onBlur={() => { if (formData.contact_number) { const validation = validatePhoneNumber(formData.contact_country_code, formData.contact_number); if (!validation.valid) setPhoneError(validation.error); } }}
                            className="input"
                          />
                        </div>
                      </div>
                      {phoneError && <p className="text-red-500 text-xs mt-1 animate-fadeIn">{phoneError}</p>}
                    </div>
                  </div>
                </div>

                {/* Document Upload */}
                <div className="border-t pt-6">
                  <h3 className="text-xl font-semibold text-gray-900 mb-4">Documents</h3>
                  <div>
                    <label className="label">Upload Documents</label>
                    <input
                      type="file"
                      onChange={(e) => setFormData({ ...formData, documents: e.target.files[0] })}
                      className="input"
                      accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                    />
                    <p className="text-xs text-gray-500 mt-2">Accepted formats: PDF, DOC, DOCX, JPG, JPEG, PNG</p>
                  </div>
                </div>
              </div>

              {/* Form Actions */}
              <div className="flex justify-end space-x-3 mt-8 border-t pt-6">
                <button
                  type="button"
                  onClick={() => { setShowModal(false); resetForm(); }}
                  className="btn btn-secondary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                >
                  {editingPolicy ? 'Update Policy' : 'Create Policy'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </Layout>
  );
};

export default MotorInsurance;
