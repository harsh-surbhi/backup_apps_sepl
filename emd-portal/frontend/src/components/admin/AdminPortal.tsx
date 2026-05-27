import React, { useEffect, useState } from 'react';
import { Shield, Users, Save, Loader, AlertCircle, CheckCircle, Search, RefreshCw } from 'lucide-react';
import { adminApi } from '../../services/api';
import { useAuth } from '../../context/AuthContext';

interface AdminUser {
  id: number;
  azure_oid?: string;
  email: string;
  name: string;
  can_create_products: boolean;
  can_view_products: boolean;
  can_delete_products: boolean;
  can_create_tasks: boolean;
  can_view_tasks: boolean;
  can_delete_tasks: boolean;
  can_create_emd: boolean;
  can_view_emd: boolean;
  can_delete_emd: boolean;
  can_create_sepl?: boolean;
  can_view_sepl?: boolean;
  can_delete_sepl?: boolean;
  can_create_insurance: boolean;
  can_view_insurance: boolean;
  can_delete_insurance: boolean;
  can_view_billing_portal?: boolean;
  can_create_billing_portal?: boolean;
  can_delete_billing_portal?: boolean;
  can_view_hr_recruitment?: boolean;
  can_create_hr_recruitment?: boolean;
  can_delete_hr_recruitment?: boolean;
  can_view_letters?: boolean;
  can_create_letters?: boolean;
  can_delete_letters?: boolean;
  can_view_tasktracker?: boolean;
  can_create_tasktracker?: boolean;
  can_delete_tasktracker?: boolean;
  is_admin: boolean;
  is_active?: boolean;
  last_login?: string;
  created_at?: string;
}

interface CurrentUser {
  id: number;
  email: string;
  name: string;
  is_admin: boolean;
}

export function AdminPortal() {
  const { fetchPermissions } = useAuth();
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [currentUser, setCurrentUser] = useState<CurrentUser | null>(null);
  const [activeTab, setActiveTab] = useState<'permissions' | 'active'>('permissions');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [updatingUserId, setUpdatingUserId] = useState<number | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [changes, setChanges] = useState<Record<number, Partial<AdminUser>>>({});

  useEffect(() => {
    fetchAdminStatus();
    fetchUsers();
  }, []);

  const fetchAdminStatus = async () => {
    try {
      const response = await adminApi.getStatus();
      
      // Check if user is actually admin
      if (!response.data.is_admin) {
        setError('You are not an admin user');
        setCurrentUser(null);
        return;
      }
      
      setCurrentUser(response.data);
      setError('');
    } catch (err: any) {
      const errorMsg = err.response?.data?.error || err.message || 'Unable to verify admin access';
      setError(errorMsg);
      setCurrentUser(null);
    }
  };

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const response = await adminApi.listUsers();
      const normalized = (response.data || []).map((user: any) => ({
        ...user,
        is_active: user.is_active === true || user.is_active === 1,
        can_view_sepl: user.can_view_sepl === true || user.can_view_sepl === 1,
        can_create_sepl: user.can_create_sepl === true || user.can_create_sepl === 1,
        can_delete_sepl: user.can_delete_sepl === true || user.can_delete_sepl === 1,
        can_view_billing_portal: user.can_view_billing_portal === true || user.can_view_billing_portal === 1,
        can_create_billing_portal: user.can_create_billing_portal === true || user.can_create_billing_portal === 1,
        can_delete_billing_portal: user.can_delete_billing_portal === true || user.can_delete_billing_portal === 1,
        can_view_hr_recruitment: user.can_view_hr_recruitment === true || user.can_view_hr_recruitment === 1,
        can_create_hr_recruitment: user.can_create_hr_recruitment === true || user.can_create_hr_recruitment === 1,
        can_delete_hr_recruitment: user.can_delete_hr_recruitment === true || user.can_delete_hr_recruitment === 1,
        can_view_letters: user.can_view_letters === true || user.can_view_letters === 1,
        can_create_letters: user.can_view_letters === true || user.can_view_letters === 1,
        can_delete_letters: user.can_view_letters === true || user.can_view_letters === 1,
        can_view_tasktracker: user.can_view_tasktracker === true || user.can_view_tasktracker === 1,
        can_create_tasktracker: user.can_create_tasktracker === true || user.can_create_tasktracker === 1,
        can_delete_tasktracker: user.can_delete_tasktracker === true || user.can_delete_tasktracker === 1,
      }));
      setUsers(normalized);
      setError('');
      // Also refresh current user's permissions
      await fetchPermissions();
    } catch (err: any) {
      const errorMsg = err.response?.data?.error || 'Failed to load users';
      setError(errorMsg);
      setUsers([]);
    } finally {
      setLoading(false);
    }
  };

  const handlePermissionChange = (userId: number, field: keyof AdminUser, value: boolean) => {
    if (field === 'can_view_letters') {
      setChanges({
        ...changes,
        [userId]: {
          ...changes[userId],
          can_view_letters: value,
          can_create_letters: value,
          can_delete_letters: value,
        },
      });
      return;
    }

    setChanges({
      ...changes,
      [userId]: {
        ...changes[userId],
        [field]: value,
      },
    });
  };

  const handleActivationToggle = async (userId: number, makeActive: boolean) => {
    try {
      setUpdatingUserId(userId);
      setError('');
      setSuccess('');
      await adminApi.updateUserPermissions(userId, { is_active: makeActive });
      setUsers((prev) => prev.map((u) => (u.id === userId ? { ...u, is_active: makeActive } : u)));
      await fetchPermissions();
      setSuccess(makeActive ? 'User activated' : 'User deactivated');
      setTimeout(() => setSuccess(''), 3000);
    } catch (err: any) {
      const errorMsg = err.response?.data?.error || 'Failed to update user status';
      setError(errorMsg);
    } finally {
      setUpdatingUserId(null);
    }
  };

  const saveChanges = async () => {
    try {
      setSaving(true);
      setError('');
      setSuccess('');

      // Build save promises with full permission objects (not just changed fields)
      const savePromises = Object.entries(changes).map(([userId, _updates]) => {
        const user = users.find(u => u.id === parseInt(userId, 10));
        if (!user) return Promise.resolve();
        
        // Merge the original user permissions with the changes
        const updatedUser = { ...user, ...changes[userId] };
        
        // Send all permission fields to prevent overwriting
        const permissionData = {
          can_create_products: updatedUser.can_create_products,
          can_view_products: updatedUser.can_view_products,
          can_delete_products: updatedUser.can_delete_products,
          can_create_tasks: updatedUser.can_create_tasks,
          can_view_tasks: updatedUser.can_view_tasks,
          can_delete_tasks: updatedUser.can_delete_tasks,
          can_create_emd: updatedUser.can_create_emd,
          can_view_emd: updatedUser.can_view_emd,
          can_delete_emd: updatedUser.can_delete_emd,
          can_create_sepl: updatedUser.can_create_sepl,
          can_view_sepl: updatedUser.can_view_sepl,
          can_delete_sepl: updatedUser.can_delete_sepl,
          can_create_insurance: updatedUser.can_create_insurance,
          can_view_insurance: updatedUser.can_view_insurance,
          can_delete_insurance: updatedUser.can_delete_insurance,
          can_view_billing_portal: updatedUser.can_view_billing_portal,
          can_create_billing_portal: updatedUser.can_create_billing_portal,
          can_delete_billing_portal: updatedUser.can_delete_billing_portal,
          can_view_hr_recruitment: updatedUser.can_view_hr_recruitment,
          can_create_hr_recruitment: updatedUser.can_create_hr_recruitment,
          can_delete_hr_recruitment: updatedUser.can_delete_hr_recruitment,
          can_view_letters: updatedUser.can_view_letters,
          can_create_letters: updatedUser.can_view_letters,
          can_delete_letters: updatedUser.can_view_letters,
          can_view_tasktracker: updatedUser.can_view_tasktracker,
          can_create_tasktracker: updatedUser.can_create_tasktracker,
          can_delete_tasktracker: updatedUser.can_delete_tasktracker,
          is_active: updatedUser.is_active,
          is_admin: updatedUser.is_admin,
        };
        
        
        return adminApi.updateUserPermissions(parseInt(userId, 10), permissionData)
          .then(response => {
            if (response.status >= 400) {
              throw new Error(`HTTP ${response.status}: ${response.data?.error || 'Update failed'}`);
            }
            return response;
          })
          .catch(error => {
            throw error;
          });
      });

      await Promise.all(savePromises);

      // Update local state
      const updatedUsers = users.map((user) => {
        if (changes[user.id]) {
          return { ...user, ...changes[user.id] };
        }
        return user;
      });
      setUsers(updatedUsers);
      setChanges({});
      
      // Refresh permissions for all logged-in users to see immediate updates
      await fetchPermissions();
      
      setSuccess('Permissions updated successfully!');
      setTimeout(() => setSuccess(''), 3000);
    } catch (err: any) {
      const errorMsg = err.response?.data?.error || 'Failed to save changes';
      setError(errorMsg);
    } finally {
      setSaving(false);
    }
  };

  const syncAzureUsers = async () => {
    try {
      setSyncing(true);
      setError('');
      setSuccess('');

      const response = await adminApi.syncAzureUsers();

      setSuccess(`Synced! Imported: ${response.data.imported}, Updated: ${response.data.updated}, Total: ${response.data.total}`);
      setTimeout(() => setSuccess(''), 5000);
      
      // Refresh user list
      await fetchUsers();
    } catch (err: any) {
      const errorMsg = err.response?.data?.error || 'Failed to sync Azure AD users';
      setError(errorMsg);
    } finally {
      setSyncing(false);
    }
  };

  const filteredUsers = users.filter(
    (user) =>
      user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const hasChanges = Object.keys(changes).length > 0;

  if (!currentUser) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
        <div className="bg-white border border-red-200 rounded-lg p-6 text-center max-w-md shadow-sm">
          <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
          <p className="text-red-700 font-semibold">Access Denied</p>
          <p className="text-red-600 text-sm mt-2">You don't have permission to access this portal.</p>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="text-center">
          <Loader className="w-12 h-12 text-blue-500 animate-spin mx-auto mb-4" />
          <p className="text-gray-600 font-semibold">Loading users...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <Shield className="w-8 h-8 text-blue-600" />
              <div>
                <h1 className="text-4xl font-bold text-gray-800">Admin Portal</h1>
                <p className="text-gray-600 mt-1">Manage user access and permissions</p>
              </div>
            </div>
            <div className="flex gap-3">
              <button
                onClick={fetchUsers}
                disabled={loading}
                className="inline-flex items-center gap-2 px-5 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition shadow-sm hover:shadow-md font-semibold disabled:opacity-50"
              >
                <RefreshCw className={`w-5 h-5 ${loading ? 'animate-spin' : ''}`} />
                {loading ? 'Loading...' : 'Refresh'}
              </button>
              <button
                onClick={syncAzureUsers}
                disabled={syncing}
                className="inline-flex items-center gap-2 px-6 py-3 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition shadow-sm hover:shadow-md font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <RefreshCw className={`w-5 h-5 ${syncing ? 'animate-spin' : ''}`} />
                {syncing ? 'Syncing...' : 'Sync Azure AD Users'}
              </button>
            </div>
          </div>
          <p className="text-sm text-gray-600">Logged in as: <span className="text-blue-600 font-semibold">{currentUser.name}</span></p>
          <p className="text-sm text-gray-500 mt-1">💡 Click "Sync Azure AD Users" to import all users from your organization</p>
          <div className="mt-4 flex gap-3">
            <button
              onClick={() => setActiveTab('permissions')}
              className={`px-4 py-2 rounded-lg text-sm font-semibold transition ${activeTab === 'permissions' ? 'bg-blue-600 text-white shadow-sm' : 'bg-white text-gray-700 hover:bg-gray-50 border border-gray-200'}`}
            >
              Permissions
            </button>
            <button
              onClick={() => setActiveTab('active')}
              className={`px-4 py-2 rounded-lg text-sm font-semibold transition ${activeTab === 'active' ? 'bg-blue-600 text-white shadow-sm' : 'bg-white text-gray-700 hover:bg-gray-50 border border-gray-200'}`}
            >
              Active users
            </button>
          </div>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="mb-6 bg-red-50 border border-red-200 rounded-lg p-4 flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-red-700">Error</p>
              <p className="text-red-600 text-sm">{error}</p>
            </div>
          </div>
        )}

        {/* Success Alert */}
        {success && (
          <div className="mb-6 bg-green-50 border border-green-200 rounded-lg p-4 flex items-start gap-3">
            <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
            <p className="text-green-700 font-semibold">{success}</p>
          </div>
        )}

        {/* Search Bar */}
        <div className="mb-6">
          <div className="relative">
            <Search className="absolute left-4 top-3.5 w-5 h-5 text-gray-400" />
            <input
              type="text"
              placeholder="Search users by name or email..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-12 pr-4 py-3 bg-white border border-gray-300 rounded-lg text-gray-800 placeholder-gray-500 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition"
            />
          </div>
        </div>

        {activeTab === 'permissions' && (
          <>
            {/* View/Admin Toggles */}
            <div className="bg-white rounded-lg shadow-sm overflow-hidden border border-gray-200">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-100 border-b border-gray-200">
                    <tr>
                      <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700">User</th>
                      <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700">Email</th>
                      <th className="px-6 py-4 text-center text-sm font-semibold text-gray-700">
                        <span className="inline-flex items-center gap-2">
                          <span>Products</span>
                        </span>
                      </th>
                      <th className="px-6 py-4 text-center text-sm font-semibold text-gray-700">
                        <span className="inline-flex items-center gap-2">
                          <span>Tasks</span>
                        </span>
                      </th>
                      <th className="px-6 py-4 text-center text-sm font-semibold text-gray-700">
                        <span className="inline-flex items-center gap-2">
                          <span>EMD/ePBG</span>
                        </span>
                      </th>
                      <th className="px-6 py-4 text-center text-sm font-semibold text-gray-700">
                        <span className="inline-flex items-center gap-2">
                          <span>SEPL Funnel</span>
                        </span>
                      </th>
                      <th className="px-6 py-4 text-center text-sm font-semibold text-gray-700">
                        <span className="inline-flex items-center gap-2">
                          <span>Insurance</span>
                        </span>
                      </th>
                      <th className="px-6 py-4 text-center text-sm font-semibold text-gray-700">
                        <span className="inline-flex items-center gap-2">
                          <span>Billing Portal</span>
                        </span>
                      </th>
                      <th className="px-6 py-4 text-center text-sm font-semibold text-gray-700">
                        <span className="inline-flex items-center gap-2">
                          <span>HR Recruitement</span>
                        </span>
                      </th>
                      <th className="px-6 py-4 text-center text-sm font-semibold text-gray-700">
                        <span className="inline-flex items-center gap-2">
                          <span>Letters Module</span>
                        </span>
                      </th>
                      <th className="px-6 py-4 text-center text-sm font-semibold text-gray-700">
                        <span className="inline-flex items-center gap-2">
                          <span>Task Tracker</span>
                        </span>
                      </th>
                      <th className="px-6 py-4 text-center text-sm font-semibold text-gray-700">Admin</th>
                      <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700">Last Login</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {filteredUsers.map((user) => {
                      const userChanges = changes[user.id] || {};
                      const canViewProducts = userChanges.can_view_products ?? user.can_view_products;
                      const canViewTasks = userChanges.can_view_tasks ?? user.can_view_tasks;
                      const canViewEmd = userChanges.can_view_emd ?? user.can_view_emd;
                      const canViewSepl = userChanges.can_view_sepl ?? user.can_view_sepl;
                      const canViewInsurance = userChanges.can_view_insurance ?? user.can_view_insurance;
                      const canViewBillingPortal = userChanges.can_view_billing_portal ?? user.can_view_billing_portal;
                      const canViewHrRecruitment = userChanges.can_view_hr_recruitment ?? user.can_view_hr_recruitment;
                      const canViewLetters = userChanges.can_view_letters ?? user.can_view_letters;
                      const canViewTaskTracker = userChanges.can_view_tasktracker ?? user.can_view_tasktracker;
                      const isAdmin = userChanges.is_admin ?? user.is_admin;

                      return (
                        <tr key={user.id} className="hover:bg-blue-50 transition">
                          <td className="px-6 py-4">
                            <p className="font-semibold text-gray-800">{user.name}</p>
                          </td>
                          <td className="px-6 py-4 text-gray-600 text-sm">{user.email}</td>
                          <td className="px-6 py-4 text-center">
                            <input
                              type="checkbox"
                              checked={canViewProducts}
                              onChange={(e) =>
                                handlePermissionChange(user.id, 'can_view_products', e.target.checked)
                              }
                              className="w-5 h-5 rounded border-gray-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                            />
                          </td>
                          <td className="px-6 py-4 text-center">
                            <input
                              type="checkbox"
                              checked={canViewTasks}
                              onChange={(e) =>
                                handlePermissionChange(user.id, 'can_view_tasks', e.target.checked)
                              }
                              className="w-5 h-5 rounded border-gray-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                            />
                          </td>
                          <td className="px-6 py-4 text-center">
                            <input
                              type="checkbox"
                              checked={canViewEmd}
                              onChange={(e) =>
                                handlePermissionChange(user.id, 'can_view_emd', e.target.checked)
                              }
                              className="w-5 h-5 rounded border-gray-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                            />
                          </td>
                          <td className="px-6 py-4 text-center">
                            <input
                              type="checkbox"
                              checked={!!canViewSepl}
                              onChange={(e) =>
                                handlePermissionChange(user.id, 'can_view_sepl', e.target.checked)
                              }
                              className="w-5 h-5 rounded border-gray-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                            />
                          </td>
                          <td className="px-6 py-4 text-center">
                            <input
                              type="checkbox"
                              checked={canViewInsurance}
                              onChange={(e) =>
                                handlePermissionChange(user.id, 'can_view_insurance', e.target.checked)
                              }
                              className="w-5 h-5 rounded border-gray-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                            />
                          </td>
                          <td className="px-6 py-4 text-center">
                            <input
                              type="checkbox"
                              checked={canViewBillingPortal}
                              onChange={(e) =>
                                handlePermissionChange(user.id, 'can_view_billing_portal', e.target.checked)
                              }
                              className="w-5 h-5 rounded border-gray-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                            />
                          </td>
                          <td className="px-6 py-4 text-center">
                            <input
                              type="checkbox"
                              checked={!!canViewHrRecruitment}
                              onChange={(e) =>
                                handlePermissionChange(user.id, 'can_view_hr_recruitment', e.target.checked)
                              }
                              className="w-5 h-5 rounded border-gray-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                            />
                          </td>
                          <td className="px-6 py-4 text-center">
                            <input
                              type="checkbox"
                              checked={!!canViewLetters}
                              onChange={(e) =>
                                handlePermissionChange(user.id, 'can_view_letters', e.target.checked)
                              }
                              className="w-5 h-5 rounded border-gray-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                            />
                          </td>
                          <td className="px-6 py-4 text-center">
                            <input
                              type="checkbox"
                              checked={!!canViewTaskTracker}
                              onChange={(e) =>
                                handlePermissionChange(user.id, 'can_view_tasktracker', e.target.checked)
                              }
                              className="w-5 h-5 rounded border-gray-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                            />
                          </td>
                          <td className="px-6 py-4 text-center">
                            <input
                              type="checkbox"
                              checked={isAdmin}
                              onChange={(e) =>
                                handlePermissionChange(user.id, 'is_admin', e.target.checked)
                              }
                              className="w-5 h-5 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                            />
                          </td>
                          <td className="px-6 py-4 text-gray-500 text-sm">
                            {user.last_login
                              ? new Date(user.last_login).toLocaleDateString('en-US', {
                                  month: 'short',
                                  day: 'numeric',
                                  year: 'numeric',
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })
                              : 'Never'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* User Count */}
            <div className="mt-4 text-gray-600 text-sm">
              Showing {filteredUsers.length} of {users.length} users
            </div>

            {/* Save Button */}
            {hasChanges && (
              <div className="fixed bottom-6 right-6 flex items-center gap-4">
                <div className="bg-yellow-50 border border-yellow-300 rounded-lg p-4 shadow-sm">
                  <p className="text-yellow-800 font-semibold text-sm">
                    {Object.keys(changes).length} user(s) modified
                  </p>
                </div>
                <button
                  onClick={saveChanges}
                  disabled={saving}
                  className="inline-flex items-center gap-2 px-8 py-4 bg-green-600 text-white rounded-lg hover:bg-green-700 transition shadow-md hover:shadow-lg font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Save className="w-5 h-5" />
                  {saving ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            )}
          </>
        )}

        {activeTab === 'active' && (
          <div className="bg-white rounded-lg shadow-sm overflow-hidden border border-gray-200">
            <div className="px-6 py-4 border-b border-gray-200 bg-gray-50 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-semibold text-gray-800">Active users</h2>
                <p className="text-sm text-gray-600">Only active users can sign in. Deactivated users see a blocked message.</p>
              </div>
              <div className="text-xs text-gray-500">
                vikas@surbhi is active by default
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-100 border-b border-gray-200">
                  <tr>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700">User</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700">Email</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700">Status</th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700">Last login</th>
                    <th className="px-6 py-4 text-center text-sm font-semibold text-gray-700">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {filteredUsers.map((user) => (
                    <tr key={`active-${user.id}`} className="hover:bg-blue-50 transition">
                      <td className="px-6 py-4 text-gray-800 font-semibold">{user.name}</td>
                      <td className="px-6 py-4 text-gray-600 text-sm">{user.email}</td>
                      <td className="px-6 py-4">
                        <span className={`px-3 py-1 text-xs font-semibold rounded-full ${user.is_active ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                          {user.is_active ? 'Active' : 'Deactivated'}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-gray-500 text-sm">
                        {user.last_login
                          ? new Date(user.last_login).toLocaleDateString('en-US', {
                              month: 'short',
                              day: 'numeric',
                              year: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit',
                            })
                          : 'Never'}
                      </td>
                      <td className="px-6 py-4 text-center">
                        <button
                          onClick={() => handleActivationToggle(user.id, !user.is_active)}
                          disabled={updatingUserId === user.id}
                          className={`px-4 py-2 rounded-lg text-sm font-semibold transition ${user.is_active ? 'bg-red-50 text-red-600 hover:bg-red-100 border border-red-200' : 'bg-green-50 text-green-600 hover:bg-green-100 border border-green-200'} disabled:opacity-60 disabled:cursor-not-allowed`}
                        >
                          {updatingUserId === user.id ? 'Working...' : user.is_active ? 'Deactivate' : 'Activate'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
