import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { userService } from '../services/user.service';
import { useNotification } from '../context/NotificationContext';
import { validatePhoneNumber, getCountryCodes, formatUserDisplayName } from '../utils/helpers';
import { FaPlus, FaEdit, FaTrash, FaCheck, FaTimes, FaKey, FaCopy, FaArrowLeft } from 'react-icons/fa';

const FamilyMembers = () => {
  const navigate = useNavigate();
  const notify = useNotification();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [resetPasswordInfo, setResetPasswordInfo] = useState(null);
  const [editingUser, setEditingUser] = useState(null);
  const [phoneError, setPhoneError] = useState('');
  const [showAdModal, setShowAdModal] = useState(false);
  const [adUsers, setAdUsers] = useState([]);
  const [adLoading, setAdLoading] = useState(false);
  const [adError, setAdError] = useState('');
  const [adSearch, setAdSearch] = useState('');

  const [formData, setFormData] = useState({
    email: '',
    fullName: '',
    dateOfBirth: '',
    gender: '',
    phone: '',
    countryCode: 'IN',
    roleId: '2', // Default to user role
  });

  const toTitleCase = (value = '') =>
    String(value || '')
      .toLowerCase()
      .split(' ')
      .filter(Boolean)
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(' ')
      .trim();

  const resolveAdUserDisplayName = (adUser = {}) => {
    const rawName = String(adUser.name || `${adUser.givenName || ''} ${adUser.surname || ''}` || '').trim();
    if (rawName && rawName.toLowerCase() !== 'user') {
      return rawName;
    }

    const email = String(adUser.email || '').trim().toLowerCase();
    if (!email) return 'User';

    const local = email.split('@')[0] || '';
    const cleaned = local
      .replace(/^cert[._-]*/i, '')
      .replace(/^sepl[._-]*/i, '')
      .replace(/[._-]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    return toTitleCase(cleaned || local) || 'User';
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const fetchAdUsers = async () => {
    try {
      setAdLoading(true);
      setAdError('');
      const token = localStorage.getItem('token');
      const response = await axios.get(`${window.location.origin}/api/admin/ad-users`, {
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      });
      setAdUsers(response.data || []);
    } catch (error) {
      console.error('Error loading AD users:', error);
      setAdError('Failed to load AD users');
    } finally {
      setAdLoading(false);
    }
  };

  const handleAddFromAd = async (adUser) => {
    try {
      const resolvedName = resolveAdUserDisplayName(adUser);
      await userService.createUser({
        email: adUser.email,
        fullName: resolvedName,
        roleId: formData.roleId,
      });
      notify.success('User created successfully!');
      loadUsers();
    } catch (error) {
      console.error('Error creating user from AD:', error);
      notify.error(error.message || error.response?.data?.error || 'Error creating user');
    }
  };

  const loadUsers = async () => {
    try {
      const data = await userService.getAllUsers();
      setUsers(data);
    } catch (error) {
      console.error('Error loading users:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const trimmedName = formData.fullName.trim();
    if (!trimmedName) {
      notify.error('Full name is required');
      return;
    }
    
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
      await userService.updateUser(editingUser.id, {
        fullName: trimmedName,
        roleId: formData.roleId,
        phone: formData.phone ? validatePhoneNumber(formData.countryCode, formData.phone).formatted : null,
        dateOfBirth: formData.dateOfBirth || null,
        gender: formData.gender || null,
      });
      notify.success('User updated successfully!');
      setShowModal(false);
      resetForm();
      loadUsers();
    } catch (error) {
      console.error('Error saving user:', error);
      notify.error(error.response?.data?.error || 'Error saving user');
    }
  };

  const handleEdit = (user) => {
    setEditingUser(user);
    setFormData({
      email: user.email,
      fullName: user.full_name || `${user.first_name || ''} ${user.last_name || ''}`.trim(),
      phone: user.phone || '',
      dateOfBirth: user.date_of_birth ? String(user.date_of_birth).split('T')[0] : '',
      gender: user.gender || '',
      countryCode: 'IN',
      roleId: user.role_id,
    });
    setShowModal(true);
  };

  const handleToggleActive = async (id, currentStatus) => {
    try {
      await userService.updateUser(id, { isActive: !currentStatus });
      notify.success('User status updated successfully!');
      loadUsers();
    } catch (error) {
      console.error('Error updating user status:', error);
      notify.error(error.response?.data?.error || 'Error updating user status');
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm('⚠️ WARNING: This will permanently delete the user and ALL associated data (policies, payments). This action cannot be undone. Are you sure?')) {
      try {
        await userService.deleteUser(id);
        notify.success('User and all associated data deleted successfully');
        loadUsers();
      } catch (error) {
        console.error('Error deleting user:', error);
        notify.error(error.response?.data?.error || 'Error deleting user');
      }
    }
  };

  const handleResetPassword = async (id) => {
    if (window.confirm('Are you sure you want to reset this user\'s password? A temporary password will be generated.')) {
      try {
        const response = await userService.resetPassword(id);
        setResetPasswordInfo(response);
        setShowPasswordModal(true);
        notify.success('Password reset successfully!');
      } catch (error) {
        console.error('Error resetting password:', error);
        notify.error(error.response?.data?.error || 'Error resetting password');
      }
    }
  };

  const resetForm = () => {
    setEditingUser(null);
    setPhoneError('');
    setFormData({
      email: '',
      fullName: '',
      dateOfBirth: '',
      gender: '',
      phone: '',
      countryCode: 'IN',
      roleId: '2',
    });
  };

  if (loading) {
    return (
      <Layout>
        <div className="flex items-center justify-center h-64">
          <div className="flex flex-col items-center space-y-4">
            <div className="w-16 h-16 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin"></div>
            <p className="text-xl font-semibold text-gray-700 animate-pulse">Loading members...</p>
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex justify-between items-center animate-slideDown">
          <div>
            <button
              onClick={() => navigate('/dashboard')}
              className="flex items-center text-blue-600 hover:text-blue-700 mb-3 font-semibold transition-colors"
            >
              <FaArrowLeft className="mr-2" />
              Back to Dashboard
            </button>
            <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">Policy Holders</h1>
            <p className="text-gray-600 mt-2 text-lg">Manage policy holder accounts</p>
          </div>
          <button
            onClick={() => {
              setShowAdModal(true);
              if (adUsers.length === 0) {
                fetchAdUsers();
              }
            }}
            className="btn btn-primary flex items-center space-x-2"
          >
            <FaPlus />
            <span>Add from AD</span>
          </button>
        </div>

        {/* Users Table */}
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Name</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Email</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Phone</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Role</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {users.map((user) => (
                  <tr key={user.id}>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      {String(user.full_name || `${user.first_name || ''} ${user.last_name || ''}`.trim() || 'User')}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {user.email}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {user.phone || 'N/A'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      <span className={`px-2 py-1 text-xs font-semibold rounded-full ${
                        user.role_name === 'admin' ? 'bg-purple-100 text-purple-800' : 'bg-blue-100 text-blue-800'
                      }`}>
                        {user.role_name}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <button
                        onClick={() => handleToggleActive(user.id, user.is_active)}
                        className={`px-2 py-1 text-xs font-semibold rounded-full ${
                          user.is_active ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                        }`}
                      >
                        {user.is_active ? <FaCheck className="inline mr-1" /> : <FaTimes className="inline mr-1" />}
                        {user.is_active ? 'Active' : 'Inactive'}
                      </button>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
                      <button
                        onClick={() => handleEdit(user)}
                        className="text-primary-600 hover:text-primary-900 transition-transform hover:scale-110"
                        title="Edit user"
                      >
                        <FaEdit />
                      </button>
                      <button
                        onClick={() => handleDelete(user.id)}
                        className="text-red-600 hover:text-red-900 transition-transform hover:scale-110"
                        title="Delete user"
                      >
                        <FaTrash />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Edit Modal */}
      {showModal && editingUser && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4 animate-fadeIn">
          <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl transform transition-all animate-scaleIn">
            <div className="p-6">
              <h2 className="text-2xl font-bold mb-4">Edit Policy Holder</h2>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="label">Full Name</label>
                  <input
                    type="text"
                    value={formData.fullName}
                    onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                    className="input"
                    required
                  />
                </div>

                <div>
                  <label className="label">Role</label>
                  <select
                    value={formData.roleId}
                    onChange={(e) => setFormData({ ...formData, roleId: e.target.value })}
                    className="input"
                    required
                  >
                    <option value="2">User</option>
                    <option value="1">Admin</option>
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="label">Date of Birth</label>
                    <input
                      type="date"
                      value={formData.dateOfBirth}
                      onChange={(e) => setFormData({ ...formData, dateOfBirth: e.target.value })}
                      className="input"
                    />
                  </div>
                  <div>
                    <label className="label">Gender</label>
                    <select
                      value={formData.gender}
                      onChange={(e) => setFormData({ ...formData, gender: e.target.value })}
                      className="input"
                    >
                      <option value="">Select</option>
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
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

                <div className="flex space-x-4 pt-4">
                  <button type="submit" className="btn btn-primary flex-1">
                    Update Policy Holder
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

      {/* AD Users Modal */}
      {showAdModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-2xl w-full">
            <div className="p-6 border-b flex items-center justify-between">
              <h2 className="text-2xl font-bold">Add Users from AD</h2>
              <button
                onClick={() => setShowAdModal(false)}
                className="text-gray-500 hover:text-gray-700"
              >
                ✕
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="label">Role for new users</label>
                <select
                  value={formData.roleId}
                  onChange={(e) => setFormData({ ...formData, roleId: e.target.value })}
                  className="input"
                >
                  <option value="2">User</option>
                  <option value="1">Admin</option>
                </select>
              </div>
              <input
                type="text"
                placeholder="Search AD users..."
                value={adSearch}
                onChange={(e) => setAdSearch(e.target.value)}
                className="input"
              />

              {adLoading && (
                <div className="text-center py-6 text-gray-600">Loading AD users...</div>
              )}

              {!adLoading && adError && (
                <div className="text-center py-4 text-red-600">{adError}</div>
              )}

              {!adLoading && !adError && (
                <div className="max-h-80 overflow-auto border rounded-lg">
                  {(adUsers || [])
                    .filter((user) => {
                      const term = adSearch.toLowerCase();
                      const displayName = resolveAdUserDisplayName(user).toLowerCase();
                      return (
                        displayName.includes(term) ||
                        user.name?.toLowerCase().includes(term) ||
                        user.email?.toLowerCase().includes(term)
                      );
                    })
                    .map((user) => (
                      <div key={user.id} className="flex items-center justify-between px-4 py-3 border-b last:border-b-0">
                        <div>
                          <div className="font-medium text-gray-900">{resolveAdUserDisplayName(user)}</div>
                          <div className="text-sm text-gray-600">{user.email}</div>
                        </div>
                        <button
                          onClick={() => handleAddFromAd(user)}
                          className="btn btn-primary"
                        >
                          Add
                        </button>
                      </div>
                    ))}

                  {(adUsers || []).filter((user) => {
                    const term = adSearch.toLowerCase();
                    const displayName = resolveAdUserDisplayName(user).toLowerCase();
                    return (
                      displayName.includes(term) ||
                      user.name?.toLowerCase().includes(term) ||
                      user.email?.toLowerCase().includes(term)
                    );
                  }).length === 0 && (
                    <div className="text-center py-6 text-gray-500">No AD users found</div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Password Reset Modal */}
      {showPasswordModal && resetPasswordInfo && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4 animate-fadeIn">
          <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl transform transition-all animate-scaleIn">
            <div className="p-6">
              <div className="flex items-center justify-center mb-4">
                <div className="p-4 bg-green-100 rounded-full">
                  <FaKey className="text-4xl text-green-600" />
                </div>
              </div>
              
              <h2 className="text-2xl font-bold text-center mb-4 text-gray-900">Password Reset Successful</h2>
              
              <div className="bg-blue-50 border-2 border-blue-200 rounded-xl p-4 mb-4">
                <p className="text-sm text-gray-600 mb-3">The password has been reset for:</p>
                <p className="font-semibold text-gray-900 mb-1">{formatUserDisplayName(resetPasswordInfo.fullName || resetPasswordInfo.firstName)}</p>
                <p className="text-sm text-gray-600 mb-4">{resetPasswordInfo.email}</p>
                
                <div className="bg-white rounded-lg p-4 border-2 border-orange-300">
                  <p className="text-xs text-gray-600 mb-2 uppercase font-semibold">Temporary Password:</p>
                  <div className="flex items-center justify-between bg-gray-100 p-3 rounded-lg">
                    <code className="text-xl font-mono font-bold text-blue-600">
                      {resetPasswordInfo.temporaryPassword}
                    </code>
                    <button
                      onClick={() => {
                        navigator.clipboard.writeText(resetPasswordInfo.temporaryPassword);
                        notify.success('Password copied to clipboard!');
                      }}
                      className="btn btn-secondary text-xs py-1 px-3 flex items-center space-x-1"
                    >
                      <FaCopy />
                      <span>Copy</span>
                    </button>
                  </div>
                </div>
              </div>

              <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4 mb-4">
                <p className="text-sm text-yellow-800">
                  <strong>⚠️ Important:</strong> Please share this temporary password with the user securely. 
                  They should change it immediately after logging in.
                </p>
              </div>

              <button
                onClick={() => {
                  setShowPasswordModal(false);
                  setResetPasswordInfo(null);
                }}
                className="btn btn-primary w-full"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
};

export default FamilyMembers;
