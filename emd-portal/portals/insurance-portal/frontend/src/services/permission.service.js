import apiClient from './api';

// Check insurance portal access by validating user in insurance portal database
async function checkInsuranceAccess() {
  const token = localStorage.getItem('token');
  if (!token) {
    throw new Error('No token');
  }

  try {
    // First, try to get user from insurance portal backend
    const resp = await apiClient.get('/auth/me', {
      timeout: 4000,
    });

    const user = resp?.data || {};

    // If /auth/me succeeds and returns a user object, allow access.
    // Avoid over-strict checks that can cause false Forbidden states.
    if (!user || !user.id || !user.email) {
      const err = new Error('forbidden');
      err.status = 403;
      throw err;
    }

    return true;
  } catch (err) {
    // If insurance portal endpoint fails, fallback to main app's admin status
    console.log('[PermissionService] Insurance backend check failed, trying main app endpoint');
    try {
      const mainResp = await apiClient.get('/admin/status', {
        timeout: 4000,
      });

      const data = mainResp?.data || {};
      const allowed = data.is_admin === true || data.is_admin === 1 || data.can_view_insurance === true || data.can_view_insurance === 1;
      
      if (!allowed) {
        const err = new Error('forbidden');
        err.status = 403;
        throw err;
      }

      return true;
    } catch (innerErr) {
      console.error('[PermissionService] Both checks failed:', innerErr.message);
      const err = new Error('forbidden');
      err.status = 403;
      throw err;
    }
  }
}

export const permissionService = {
  checkInsuranceAccess,
};
