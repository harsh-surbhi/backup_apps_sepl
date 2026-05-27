import React, { useState } from 'react';
import { FaLock, FaKey, FaCheckCircle } from 'react-icons/fa';
import { authService } from '../services/auth.service';
import { useNotification } from '../context/NotificationContext';

const ChangePasswordModal = ({ isOpen, onClose, mustReset = false }) => {
  const notify = useNotification();
  const [formData, setFormData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (formData.newPassword.length < 6) {
      setError('New password must be at least 6 characters');
      return;
    }

    if (formData.newPassword !== formData.confirmPassword) {
      setError('New passwords do not match');
      return;
    }

    setLoading(true);
    try {
      await authService.changePassword(formData.currentPassword, formData.newPassword);
      notify.success('Password changed successfully!');
      onClose(true); // Pass true to indicate success
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to change password');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-50 p-4 animate-fadeIn">
      <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl transform transition-all animate-scaleIn">
        <div className="p-6">
          {/* Header */}
          <div className="flex items-center justify-center mb-6">
            <div className="p-4 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full shadow-lg">
              <FaKey className="text-3xl text-white" />
            </div>
          </div>

          <h2 className="text-2xl font-bold text-center mb-2 text-gray-900">
            {mustReset ? 'Reset Your Password' : 'Change Password'}
          </h2>
          
          {mustReset && (
            <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4 mb-4">
              <p className="text-sm text-yellow-800">
                <strong>🔒 Security Notice:</strong> You must change your password before continuing.
              </p>
            </div>
          )}

          {error && (
            <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg mb-4 animate-slideDown">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="animate-slideRight" style={{animationDelay: '0.1s'}}>
              <label className="label">Current Password</label>
              <div className="relative group">
                <FaLock className="absolute left-4 top-3.5 text-gray-400 transition-colors group-hover:text-blue-500" />
                <input
                  type="password"
                  value={formData.currentPassword}
                  onChange={(e) => setFormData({...formData, currentPassword: e.target.value})}
                  className="input pl-12"
                  placeholder="Enter current password"
                  required
                />
              </div>
            </div>

            <div className="animate-slideRight" style={{animationDelay: '0.2s'}}>
              <label className="label">New Password</label>
              <div className="relative group">
                <FaCheckCircle className="absolute left-4 top-3.5 text-gray-400 transition-colors group-hover:text-blue-500" />
                <input
                  type="password"
                  value={formData.newPassword}
                  onChange={(e) => setFormData({...formData, newPassword: e.target.value})}
                  className="input pl-12"
                  placeholder="Enter new password (min 6 characters)"
                  required
                  minLength={6}
                />
              </div>
            </div>

            <div className="animate-slideRight" style={{animationDelay: '0.3s'}}>
              <label className="label">Confirm New Password</label>
              <div className="relative group">
                <FaCheckCircle className="absolute left-4 top-3.5 text-gray-400 transition-colors group-hover:text-blue-500" />
                <input
                  type="password"
                  value={formData.confirmPassword}
                  onChange={(e) => setFormData({...formData, confirmPassword: e.target.value})}
                  className="input pl-12"
                  placeholder="Confirm new password"
                  required
                />
              </div>
            </div>

            <div className="flex space-x-4 pt-4 animate-slideUp" style={{animationDelay: '0.4s'}}>
              {!mustReset && (
                <button
                  type="button"
                  onClick={() => onClose(false)}
                  className="btn btn-secondary flex-1"
                  disabled={loading}
                >
                  Cancel
                </button>
              )}
              <button
                type="submit"
                disabled={loading}
                className={`btn btn-primary ${mustReset ? 'w-full' : 'flex-1'}`}
              >
                {loading ? (
                  <span className="flex items-center justify-center">
                    <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Changing...
                  </span>
                ) : 'Change Password'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default ChangePasswordModal;
