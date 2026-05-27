const axios = require('axios');

// Verifies insurance access against the main EasyReminder API using the caller's token
module.exports = async function insurancePermission(req, res, next) {
  try {
    const authHeader = req.header('Authorization');
    if (!authHeader) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const apiBase = process.env.MAIN_API_URL || 'http://localhost:5001/api';
    const url = `${apiBase}/admin/status`;

    const response = await axios.get(url, {
      headers: { Authorization: authHeader },
      timeout: 4000,
    });

    const data = response?.data || {};
    const allowed = data.is_admin === true || data.is_admin === 1 || data.can_view_insurance === true || data.can_view_insurance === 1;
    if (!allowed) {
      return res.status(403).json({ error: 'Access denied. Insurance portal permission required.' });
    }

    return next();
  } catch (err) {
    const status = err.response?.status || 500;
    if (status === 401) {
      return res.status(401).json({ error: 'Authentication required. Please login again.' });
    }
    if (status === 403) {
      return res.status(403).json({ error: 'Access denied. Insurance portal permission required.' });
    }
    console.error('[Insurance Permission] Failed to validate access:', err.message);
    return res.status(500).json({ error: 'Unable to validate insurance permissions. Please try again later.' });
  }
};
