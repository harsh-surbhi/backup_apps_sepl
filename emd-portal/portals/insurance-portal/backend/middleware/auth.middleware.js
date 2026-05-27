const jwt = require('jsonwebtoken');
const db = require('../config/database');

const authMiddleware = async (req, res, next) => {
  try {
    const fullPath = req.path || req.url || 'unknown';
    console.log(`[Auth Middleware] Processing request: ${req.method} ${fullPath}`);
    
    // Get token from header
    const authHeader = req.header('Authorization');
    const token = authHeader?.replace('Bearer ', '');

    if (!token) {
      console.log(`[Auth Middleware] No token provided in Authorization header`);
      return res.status(401).json({ error: 'Authentication required. Please login.' });
    }

    console.log(`[Auth Middleware] Token found, verifying...`);
    const secret = process.env.JWT_SECRET;
    console.log(`[Auth Middleware] Using JWT_SECRET: ${secret?.substring(0, 20)}...`);
    
    // Helper to hydrate user from DB by email (maps Azure token to local user id/role/family)
    const enrichUserFromDb = async (decoded) => {
      if (!decoded?.email) return decoded;

      const getRoleId = async (roleName) => {
        const role = (roleName || 'user').toLowerCase();
        const [r] = await db.query('SELECT id FROM roles WHERE role_name = ? LIMIT 1', [role]);
        if (r.length) return r[0].id;
        const [ins] = await db.query('INSERT INTO roles (role_name, description) VALUES (?, ?)', [role, `${role} role`]);
        return ins.insertId;
      };

      const ensureUser = async () => {
        const [rows] = await db.query(
          `SELECT u.id, u.family_group_id, r.role_name
             FROM users u
             LEFT JOIN roles r ON r.id = u.role_id
             WHERE u.email = ?
             LIMIT 1`,
          [decoded.email]
        );
        if (rows.length) {
          return rows[0];
        }

        // Create family group if needed
        const familyName = decoded.familyGroupId || decoded.oid || decoded.email.split('@')[0];
        let familyGroupId = null;
        const [fg] = await db.query('SELECT id FROM family_groups WHERE family_name = ? LIMIT 1', [familyName]);
        if (fg.length) {
          familyGroupId = fg[0].id;
        } else {
          const [insFg] = await db.query('INSERT INTO family_groups (family_name) VALUES (?)', [familyName]);
          familyGroupId = insFg.insertId;
        }

        const roleId = await getRoleId(decoded.role || 'user');
        const fullName = decoded.name || decoded.email.split('@')[0];
        const parts = fullName.split(' ');
        const firstName = parts[0] || fullName;
        const lastName = parts.slice(1).join(' ') || fullName;

        const [insUser] = await db.query(
          `INSERT INTO users (email, password, full_name, first_name, last_name, role_id, family_group_id, is_active)
           VALUES (?, ?, ?, ?, ?, ?, ?, 1)`,
          [decoded.email, 'external-login', fullName, firstName, lastName, roleId, familyGroupId]
        );

        return { id: insUser.insertId, family_group_id: familyGroupId, role_name: decoded.role || 'user' };
      };

      try {
        const row = await ensureUser();
        decoded.id = row.id;
        decoded.familyGroupId = row.family_group_id;
        decoded.role = (row.role_name || decoded.role || 'user').toLowerCase();
      } catch (dbErr) {
        console.error('[Auth Middleware] Failed to hydrate/create user in DB:', dbErr.message);
      }
      return decoded;
    };

    // Verify token - accept tokens from both insurance and main EasyReminder app
    try {
      let decoded = secret ? jwt.verify(token, secret) : jwt.decode(token);
      console.log('[Auth Middleware] Token verified. User:', {
        id: decoded.id,
        email: decoded.email,
        role: decoded.role,
        oid: decoded.oid,
        name: decoded.name
      });
      
      // Support both insurance portal tokens and EasyReminder main app Azure AD tokens
      // Insurance tokens have: {id, email, role, familyGroupId}
      // EasyReminder Azure tokens have: {id, email, name, oid}
      
      if (!decoded.id || !decoded.email) {
        console.log('[Auth Middleware] Invalid token - missing id or email');
        return res.status(401).json({ error: 'Invalid token structure. Please login again.' });
      }
      
      // Set defaults for missing fields
      if (!decoded.role) {
        decoded.role = 'user'; // Default role for main app users
      }
      
      // Use oid as familyGroupId if coming from main app Azure AD
      if (!decoded.familyGroupId && decoded.oid) {
        decoded.familyGroupId = decoded.oid;
        console.log('[Auth Middleware] Set familyGroupId from Azure oid');
      }
      
      // If neither familyGroupId nor oid, set a default based on user id
      if (!decoded.familyGroupId && !decoded.oid) {
        decoded.familyGroupId = `user-${decoded.id}`;
        console.log('[Auth Middleware] Set familyGroupId from user id');
      }
      
      decoded = await enrichUserFromDb(decoded);

      // Explicit admin override for vikas@surbhi.net
      if ((decoded.email || '').toLowerCase() === 'vikas@surbhi.net') {
        decoded.role = 'admin';
      }

      console.log('[Auth Middleware] User authenticated:', decoded.id, 'Email:', decoded.email, 'Role:', decoded.role, 'Family:', decoded.familyGroupId);
      req.user = decoded;
      next();
    } catch (jwtError) {
      console.log('[Auth Middleware] JWT error:', jwtError.name, jwtError.message);
      if (jwtError.name === 'TokenExpiredError') {
        return res.status(401).json({ error: 'Your session has expired. Please login again.' });
      }

      // Fallback: accept Azure AD tokens by decoding without verifying signature
      try {
        let decoded = jwt.decode(token) || {};
        if (!decoded || (!decoded.oid && !decoded.id) || !decoded.email) {
          return res.status(401).json({ error: 'Invalid authentication token. Please login again.' });
        }

        decoded.id = decoded.id || decoded.oid;
        decoded.familyGroupId = decoded.familyGroupId || decoded.oid || `user-${decoded.id}`;
        decoded.role = decoded.role || 'user';
        decoded = await enrichUserFromDb(decoded);
        if ((decoded.email || '').toLowerCase() === 'vikas@surbhi.net') {
          decoded.role = 'admin';
        }
        req.user = decoded;
        console.log('[Auth Middleware] Accepted decoded Azure token:', {
          id: decoded.id,
          email: decoded.email,
          oid: decoded.oid,
          role: decoded.role,
          familyGroupId: decoded.familyGroupId,
        });
        return next();
      } catch (decodeErr) {
        return res.status(401).json({ error: 'Invalid authentication token. Please login again.' });
      }
    }
  } catch (error) {
    console.error('[Auth Middleware] Unexpected error:', error);
    res.status(401).json({ error: 'Authentication failed. Please login again.' });
  }
};

module.exports = authMiddleware;
