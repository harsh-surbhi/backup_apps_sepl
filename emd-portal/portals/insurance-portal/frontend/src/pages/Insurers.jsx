import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { insurerService } from '../services/insurer.service';
import { useNotification } from '../context/NotificationContext';
import { validatePhoneNumber, getCountryCodes } from '../utils/helpers';
import { FaPlus, FaEdit, FaTrash, FaArrowLeft } from 'react-icons/fa';

const Insurers = () => {
  const navigate = useNavigate();
  const notify = useNotification();
  const [insurers, setInsurers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingInsurer, setEditingInsurer] = useState(null);
  const [phoneError, setPhoneError] = useState('');

  const [formData, setFormData] = useState({
    name: '',
    website: '',
    phone: '',
    countryCode: 'IN',
    email: '',
  });

  useEffect(() => {
    loadInsurers();
  }, []);

  const loadInsurers = async () => {
    try {
      const data = await insurerService.getAllInsurers();
      setInsurers(data);
    } catch (error) {
      console.error('Error loading insurers:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Validate phone number if provided
    if (formData.phone) {
      const validation = validatePhoneNumber(formData.countryCode, formData.phone);
      if (!validation.valid) {
        setPhoneError(validation.error);
        notify.error(validation.error);
        return;
      }
      setPhoneError('');
    }
    
    try {
      if (editingInsurer) {
        await insurerService.updateInsurer(editingInsurer.id, {
          ...formData,
          phone: formData.phone ? validatePhoneNumber(formData.countryCode, formData.phone).formatted : null,
        });
        notify.success('Insurer updated successfully!');
      } else {
        await insurerService.createInsurer({
          ...formData,
          phone: formData.phone ? validatePhoneNumber(formData.countryCode, formData.phone).formatted : null,
        });
        notify.success('Insurer created successfully!');
      }
      setShowModal(false);
      resetForm();
      loadInsurers();
    } catch (error) {
      console.error('Error saving insurer:', error);
      notify.error(error.message || error.response?.data?.error || 'Error saving insurer');
    }
  };

  const handleEdit = (insurer) => {
    setEditingInsurer(insurer);
    setPhoneError('');
    setFormData({
      name: insurer.name,
      website: insurer.website || '',
      phone: insurer.phone || '',
      countryCode: 'IN',
      email: insurer.email || '',
    });
    setShowModal(true);
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this insurer?')) {
      try {
        await insurerService.deleteInsurer(id);
        notify.success('Insurer deleted successfully!');
        loadInsurers();
      } catch (error) {
        console.error('Error deleting insurer:', error);
        notify.error(error.message || error.response?.data?.error || 'Error deleting insurer');
      }
    }
  };

  const resetForm = () => {
    setEditingInsurer(null);
    setPhoneError('');
    setFormData({
      name: '',
      website: '',
      phone: '',
      countryCode: 'IN',
      email: '',
    });
  };

  if (loading) {
    return (
      <Layout>
        <div className="flex items-center justify-center h-64">
          <div className="text-xl">Loading...</div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex justify-between items-center">
          <div>
            <button
              onClick={() => navigate('/dashboard')}
              className="flex items-center text-blue-600 hover:text-blue-700 mb-3 font-semibold transition-colors"
            >
              <FaArrowLeft className="mr-2" />
              Back to Dashboard
            </button>
            <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">Insurance Companies</h1>
            <p className="text-gray-600 mt-2 text-lg">Manage insurance providers</p>
          </div>
          <button
            onClick={() => {
              resetForm();
              setShowModal(true);
            }}
            className="btn btn-primary flex items-center space-x-2"
          >
            <FaPlus />
            <span>Add Insurer</span>
          </button>
        </div>

        {/* Insurers Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {insurers.map((insurer) => (
            <div key={insurer.id} className="card">
              <div className="flex justify-between items-start mb-4">
                <h3 className="text-lg font-semibold text-gray-900">{insurer.name}</h3>
                <div className="flex space-x-2">
                  <button
                    onClick={() => handleEdit(insurer)}
                    className="text-primary-600 hover:text-primary-900"
                  >
                    <FaEdit />
                  </button>
                  <button
                    onClick={() => handleDelete(insurer.id)}
                    className="text-red-600 hover:text-red-900"
                  >
                    <FaTrash />
                  </button>
                </div>
              </div>
              <div className="space-y-2 text-sm text-gray-600">
                {insurer.website && (
                  <p>
                    <span className="font-medium">Website:</span>{' '}
                    <a
                      href={insurer.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-primary-600 hover:underline"
                    >
                      {insurer.website}
                    </a>
                  </p>
                )}
                {insurer.phone && (
                  <p>
                    <span className="font-medium">Phone:</span> {insurer.phone}
                  </p>
                )}
                {insurer.email && (
                  <p>
                    <span className="font-medium">Email:</span> {insurer.email}
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>

        {insurers.length === 0 && (
          <div className="card text-center py-12 text-gray-500">
            No insurers found
          </div>
        )}
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-md w-full">
            <div className="p-6">
              <h2 className="text-2xl font-bold mb-4">
                {editingInsurer ? 'Edit Insurer' : 'Add New Insurer'}
              </h2>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="label">Company Name</label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="input"
                    required
                  />
                </div>

                <div>
                  <label className="label">Website</label>
                  <input
                    type="url"
                    value={formData.website}
                    onChange={(e) => setFormData({ ...formData, website: e.target.value })}
                    className="input"
                    placeholder="https://"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="label">Country Code</label>
                    <select
                      value={formData.countryCode}
                      onChange={(e) => { setFormData({ ...formData, countryCode: e.target.value }); setPhoneError(''); }}
                      className="input"
                    >
                      {getCountryCodes().map(c => (
                        <option key={c.code} value={c.code}>{c.display}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="label">Phone</label>
                    <input
                      type="tel"
                      placeholder="10-digit number"
                      value={formData.phone}
                      onChange={(e) => { setFormData({ ...formData, phone: e.target.value.replace(/\D/g, '') }); if (phoneError) setPhoneError(''); }}
                      onBlur={() => { if (formData.phone) { const validation = validatePhoneNumber(formData.countryCode, formData.phone); if (!validation.valid) setPhoneError(validation.error); } }}
                      className="input"
                    />
                  </div>
                </div>
                {phoneError && <p className="text-red-500 text-xs mt-1 animate-fadeIn">{phoneError}</p>}

                <div>
                  <label className="label">Email</label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="input"
                  />
                </div>

                <div className="flex space-x-4 pt-4">
                  <button type="submit" className="btn btn-primary flex-1">
                    {editingInsurer ? 'Update Insurer' : 'Add Insurer'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowModal(false);
                      resetForm();
                    }}
                    className="btn btn-secondary flex-1"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
};

export default Insurers;
