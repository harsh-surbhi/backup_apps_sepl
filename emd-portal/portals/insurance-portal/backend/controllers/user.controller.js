const bcrypt = require('bcrypt');
const db = require('../config/database');

// Split a full name into first and last parts for backward compatibility
const splitFullName = (fullName = '', fallbackFirst = '', fallbackLast = '') => {
  const name = fullName ? fullName.trim() : '';

  if (name) {
    const parts = name.split(/\s+/);
    const first = parts.shift() || '';
    const last = parts.join(' ');
    return { first, last };
  }

  return { first: fallbackFirst || '', last: fallbackLast || '' };
};

class UserController {
  // Get all family members (Admin only)
  async getAllUsers(req, res) {
    try {
      const familyGroupId = req.user.familyGroupId;

      if (!familyGroupId) {
        return res.status(400).json({ error: 'Invalid family group' });
      }

      const [users] = await db.query(
        `SELECT u.id, u.email, u.full_name, u.first_name, u.last_name, u.phone, u.date_of_birth, u.gender, u.is_active, 
                r.role_name, u.created_at
         FROM users u 
         JOIN roles r ON u.role_id = r.id
         WHERE u.family_group_id = ?
         ORDER BY u.created_at DESC`,
        [familyGroupId]
      );

      res.json(users);
    } catch (error) {
      console.error('[User Controller] Get all users error:', error);
      res.status(500).json({ error: 'Failed to fetch users. Please try again later.' });
    }
  }

  // Get single user
  async getUserById(req, res) {
    try {
      const { id } = req.params;
      const familyGroupId = req.user.familyGroupId;

      if (!id || isNaN(id)) {
        return res.status(400).json({ error: 'Invalid user ID' });
      }

      // Admin can view any user in family, regular user can only view self
      let query = `
        SELECT u.id, u.email, u.full_name, u.first_name, u.last_name, u.phone, u.date_of_birth, u.gender, u.is_active, 
               r.role_name, u.family_group_id, u.created_at
        FROM users u 
        JOIN roles r ON u.role_id = r.id
        WHERE u.id = ? AND u.family_group_id = ?
      `;

      if (req.user.role !== 'admin') {
        if (parseInt(id) !== req.user.id) {
          return res.status(403).json({ error: 'Access denied. You can only view your own profile.' });
        }
      }

      const [users] = await db.query(query, [id, familyGroupId]);

      if (users.length === 0) {
        return res.status(404).json({ error: 'User not found' });
      }

      res.json(users[0]);
    } catch (error) {
      console.error('[User Controller] Get user error:', error);
      res.status(500).json({ error: 'Failed to fetch user details. Please try again later.' });
    }
  }

  // Create new family member (Admin only)
  async createUser(req, res) {
    try {
      const { email, password, fullName, firstName, lastName, phone, dateOfBirth, gender, roleId } = req.body;
      const familyGroupId = req.user.familyGroupId;

      // Validate required fields
      if (!email || (!fullName && !(firstName && lastName))) {
        return res.status(400).json({ error: 'Email and full name are required' });
      }

      // Validate email format
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email)) {
        return res.status(400).json({ error: 'Invalid email format' });
      }

      const tempPassword = password || `Temp@${Math.random().toString(36).slice(-8)}`;
      // Validate password strength
      if (tempPassword.length < 6) {
        return res.status(400).json({ error: 'Password must be at least 6 characters long' });
      }

      // Check if email already exists in this family group
      const [existingUsers] = await db.query(
        'SELECT id FROM users WHERE email = ? AND family_group_id = ?',
        [email, familyGroupId]
      );
      if (existingUsers.length > 0) {
        return res.status(400).json({ error: 'Email already exists in your family group. Please use a different email.' });
      }

      // Hash password
      const hashedPassword = await bcrypt.hash(tempPassword, 10);

      // Derive first/last for compatibility and ensure full_name is stored
      const { first, last } = splitFullName(fullName, firstName, lastName);
      const fullNameValue = fullName ? fullName.trim() : [first, last].filter(Boolean).join(' ').trim();

      // Insert new user (default to user role if not specified)
      const [result] = await db.query(
        `INSERT INTO users (email, password, full_name, first_name, last_name, phone, date_of_birth, gender, role_id, family_group_id, is_active) 
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, true)`,
        [email, hashedPassword, fullNameValue, first, last, phone || null, dateOfBirth || null, gender || null, roleId || 2, familyGroupId]
      );

      res.status(201).json({
        message: 'User created successfully',
        userId: result.insertId,
        temporaryPassword: password ? undefined : tempPassword
      });
    } catch (error) {
      console.error('[User Controller] Create user error:', error);
      if (error.code === 'ER_DUP_ENTRY') {
        return res.status(400).json({ error: 'Email already exists' });
      }
      res.status(500).json({ error: 'Failed to create user. Please try again later.' });
    }
  }

  // Update user (Admin can update any, user can update self)
  async updateUser(req, res) {
    try {
      const { id } = req.params;
      const { fullName, firstName, lastName, phone, dateOfBirth, gender, isActive, roleId } = req.body;
      const familyGroupId = req.user.familyGroupId;

      // Check access rights
      if (req.user.role !== 'admin' && parseInt(id) !== req.user.id) {
        return res.status(403).json({ error: 'Access denied' });
      }

      // Verify user belongs to same family
      const [users] = await db.query(
        'SELECT id FROM users WHERE id = ? AND family_group_id = ?',
        [id, familyGroupId]
      );

      if (users.length === 0) {
        return res.status(404).json({ error: 'User not found' });
      }

      // Build update query
      const updates = [];
      const values = [];

      if (fullName !== undefined) {
        const { first, last } = splitFullName(fullName, firstName, lastName);
        const fullNameValue = fullName ? fullName.trim() : [first, last].filter(Boolean).join(' ').trim();
        updates.push('full_name = ?');
        values.push(fullNameValue);
        updates.push('first_name = ?');
        values.push(first);
        updates.push('last_name = ?');
        values.push(last);
      } else {
        if (firstName !== undefined) {
          updates.push('first_name = ?');
          values.push(firstName);
        }
        if (lastName !== undefined) {
          updates.push('last_name = ?');
          values.push(lastName);
        }
      }
      if (phone !== undefined) {
        updates.push('phone = ?');
        values.push(phone);
      }
      if (dateOfBirth !== undefined) {
        updates.push('date_of_birth = ?');
        values.push(dateOfBirth);
      }
      if (gender !== undefined) {
        updates.push('gender = ?');
        values.push(gender);
      }
      // Only admin can change active status
      if (isActive !== undefined && req.user.role === 'admin') {
        updates.push('is_active = ?');
        values.push(isActive);
      }
      // Only admin can change role
      if (roleId !== undefined && req.user.role === 'admin') {
        updates.push('role_id = ?');
        values.push(roleId);
      }

      if (updates.length === 0) {
        return res.status(400).json({ error: 'No fields to update' });
      }

      values.push(id);
      await db.query(
        `UPDATE users SET ${updates.join(', ')} WHERE id = ?`,
        values
      );

      res.json({ message: 'User updated successfully' });
    } catch (error) {
      console.error('Update user error:', error);
      res.status(500).json({ error: 'Server error' });
    }
  }

  // Delete user permanently (Admin only)
  // This will CASCADE delete all associated data: policies and payments
  async deleteUser(req, res) {
    try {
      const { id } = req.params;
      const familyGroupId = req.user.familyGroupId;

      // Prevent admin from deleting themselves
      if (parseInt(id) === req.user.id) {
        return res.status(400).json({ error: 'Cannot delete your own account' });
      }

      // Verify user exists and belongs to family
      const [users] = await db.query(
        'SELECT id, email FROM users WHERE id = ? AND family_group_id = ?',
        [id, familyGroupId]
      );

      if (users.length === 0) {
        return res.status(404).json({ error: 'User not found' });
      }

      // Hard delete - will CASCADE delete all policies and payments
      await db.query('DELETE FROM users WHERE id = ?', [id]);

      res.json({ 
        message: 'User and all associated data deleted successfully',
        deletedUser: users[0].email
      });
    } catch (error) {
      console.error('Delete user error:', error);
      res.status(500).json({ error: 'Server error' });
    }
  }

  // Reset user password (Admin only)
  async resetPassword(req, res) {
    try {
      const { id } = req.params;
      const familyGroupId = req.user.familyGroupId;

      // Prevent admin from resetting their own password through this endpoint
      if (parseInt(id) === req.user.id) {
        return res.status(400).json({ error: 'Cannot reset your own password through this method' });
      }

      // Verify user exists and belongs to family
      const [users] = await db.query(
        'SELECT id, email, full_name, first_name FROM users WHERE id = ? AND family_group_id = ?',
        [id, familyGroupId]
      );

      if (users.length === 0) {
        return res.status(404).json({ error: 'User not found' });
      }

      // Generate temporary password (simple: Temp + random 6 digits)
      const tempPassword = 'Temp' + Math.floor(100000 + Math.random() * 900000);
      
      // Hash the temporary password
      const hashedPassword = await bcrypt.hash(tempPassword, 10);

      // Update user password and set must_reset_password flag
      await db.query('UPDATE users SET password = ?, must_reset_password = TRUE WHERE id = ?', [hashedPassword, id]);

      res.json({ 
        message: 'Password reset successfully',
        email: users[0].email,
        temporaryPassword: tempPassword,
        firstName: users[0].first_name,
        fullName: users[0].full_name || users[0].first_name
      });
    } catch (error) {
      console.error('Reset password error:', error);
      res.status(500).json({ error: 'Server error' });
    }
  }
}

module.exports = new UserController();
