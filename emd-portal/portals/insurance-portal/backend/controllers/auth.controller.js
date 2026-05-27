const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const db = require('../config/database');

class AuthController {
  // User Login
  async login(req, res) {
    try {
      const { email, password } = req.body;

      // Validate input
      if (!email || !password) {
        return res.status(400).json({ error: 'Email and password are required' });
      }

      // Validate email format
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email)) {
        return res.status(400).json({ error: 'Invalid email format' });
      }

      // Check if user exists
      const [users] = await db.query(
        'SELECT u.*, r.role_name FROM users u JOIN roles r ON u.role_id = r.id WHERE u.email = ?',
        [email]
      );

      if (users.length === 0) {
        return res.status(401).json({ error: 'Invalid email or password' });
      }

      const user = users[0];

      // Check if user is active
      if (!user.is_active) {
        return res.status(403).json({ error: 'Your account has been deactivated. Please contact the administrator.' });
      }

      // Verify password
      const isPasswordValid = await bcrypt.compare(password, user.password);
      if (!isPasswordValid) {
        return res.status(401).json({ error: 'Invalid email or password' });
      }

      // Generate JWT token
      const token = jwt.sign(
        {
          id: user.id,
          email: user.email,
          role: user.role_name,
          familyGroupId: user.family_group_id
        },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRE }
      );

      // Return user data and token
      res.json({
        message: 'Login successful',
        token,
        user: {
          id: user.id,
          email: user.email,
          fullName: user.full_name,
          firstName: user.first_name,
          lastName: user.last_name,
          dateOfBirth: user.date_of_birth,
          gender: user.gender,
          role: user.role_name,
          familyGroupId: user.family_group_id,
          mustResetPassword: user.must_reset_password
        }
      });
    } catch (error) {
      console.error('[Auth Controller] Login error:', error);
      res.status(500).json({ error: 'Login failed. Please try again later.' });
    }
  }

  // Get current user info
  async getCurrentUser(req, res) {
    try {
      console.log('[Auth Controller] Getting user for ID:', req.user.id);
      
      const [users] = await db.query(
        `SELECT u.id, u.email, u.full_name, u.first_name, u.last_name, u.phone, u.date_of_birth, u.gender, u.is_active, u.must_reset_password,
                r.role_name, u.family_group_id, fg.family_name
         FROM users u 
         JOIN roles r ON u.role_id = r.id
         LEFT JOIN family_groups fg ON u.family_group_id = fg.id
         WHERE u.id = ?`,
        [req.user.id]
      );

      if (users.length === 0) {
        console.log('[Auth Controller] User not found in insurance DB, returning minimal user from token');
        // User authenticated via main app token but not in insurance DB yet
        // Return user data from the JWT token instead of the database
        return res.json({
          id: req.user.id,
          email: req.user.email,
          fullName: req.user.name || req.user.email,
          firstName: req.user.name?.split(' ')[0] || '',
          lastName: req.user.name?.split(' ').slice(1).join(' ') || '',
          phone: null,
          dateOfBirth: null,
          gender: null,
          role: req.user.role || 'user',
          familyGroupId: req.user.familyGroupId,
          familyName: null,
          isActive: true,
          mustResetPassword: false
        });
      }

      const user = users[0];
      console.log('[Auth Controller] User found in DB:', user.email);
      res.json({
        id: user.id,
        email: user.email,
        fullName: user.full_name,
        firstName: user.first_name,
        lastName: user.last_name,
        phone: user.phone,
        dateOfBirth: user.date_of_birth,
        gender: user.gender,
        role: user.role_name,
        familyGroupId: user.family_group_id,
        familyName: user.family_name,
        isActive: user.is_active,
        mustResetPassword: user.must_reset_password
      });
    } catch (error) {
      console.error('[Auth Controller] Get current user error:', error);
      res.status(500).json({ error: 'Server error' });
    }
  }

  // Get all users' name fields (for profile name resolution in frontend)
  async getAllUserNames(req, res) {
    try {
      const [users] = await db.query(
        `SELECT id, email, full_name, first_name, last_name
         FROM users
         WHERE COALESCE(is_active, 1) = 1
         ORDER BY id ASC`
      );

      res.json(users.map((u) => ({
        id: u.id,
        email: u.email,
        fullName: u.full_name,
        firstName: u.first_name,
        lastName: u.last_name,
      })));
    } catch (error) {
      console.error('[Auth Controller] Get all user names error:', error);
      res.status(500).json({ error: 'Failed to fetch user names' });
    }
  }

  // Change password
  async changePassword(req, res) {
    try {
      const { currentPassword, newPassword } = req.body;
      const userId = req.user.id;

      if (!currentPassword || !newPassword) {
        return res.status(400).json({ error: 'Current and new password are required' });
      }

      if (newPassword.length < 6) {
        return res.status(400).json({ error: 'New password must be at least 6 characters' });
      }

      // Get current user
      const [users] = await db.query('SELECT password FROM users WHERE id = ?', [userId]);
      if (users.length === 0) {
        return res.status(404).json({ error: 'User not found' });
      }

      // Verify current password
      const isPasswordValid = await bcrypt.compare(currentPassword, users[0].password);
      if (!isPasswordValid) {
        return res.status(401).json({ error: 'Current password is incorrect' });
      }

      // Hash new password
      const hashedPassword = await bcrypt.hash(newPassword, 10);

      // Update password and clear must_reset_password flag
      await db.query('UPDATE users SET password = ?, must_reset_password = FALSE WHERE id = ?', [hashedPassword, userId]);

      res.json({ message: 'Password changed successfully' });
    } catch (error) {
      console.error('Change password error:', error);
      res.status(500).json({ error: 'Server error' });
    }
  }
}

module.exports = new AuthController();
