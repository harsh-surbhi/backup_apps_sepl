import { Response } from 'express';
import jwt from 'jsonwebtoken';
import { executeQuery } from '../config/database';
import { sendWelcomeEmail } from '../services/email';
import { AuthenticatedRequest } from '../middleware/auth';

const jwtSecret = process.env.JWT_SECRET || 'your-super-secret-key-change-in-production';

export async function handleAzureCallback(req: AuthenticatedRequest, res: Response) {
  try {
    const { id_token, email, name, oid } = req.body;

    // Verify token (in production, verify with Azure)
    // For now, trust the client

    // Check if user exists
    const users: any[] = await executeQuery(
      'SELECT * FROM users WHERE azure_oid = ?',
      [oid]
    );

    let userId: string;

    if (users.length === 0) {
      // Create new user
      const result: any = await executeQuery(
        'INSERT INTO users (azure_oid, email, name) VALUES (?, ?, ?)',
        [oid, email, name]
      );
      userId = result.insertId.toString();

      // Create user_permissions record - only vikas is active by default
      const isVikas = email === 'vikas@surbhi.net';
      await executeQuery(
        `INSERT INTO user_permissions (user_id, is_admin, is_active) VALUES (?, ?, ?)`,
        [userId, isVikas ? 1 : 0, isVikas ? 1 : 0]
      );

      // Send welcome email
      try {
        await sendWelcomeEmail(email, name);
      } catch (error) {
        console.error('Error sending welcome email:', error);
      }
    } else {
      userId = users[0].id;
      // Update last login
      await executeQuery('UPDATE users SET last_login = NOW() WHERE id = ?', [userId]);

      // Ensure user has permissions record
      const permRows: any[] = await executeQuery(
        'SELECT id FROM user_permissions WHERE user_id = ?',
        [userId]
      );
      if (permRows.length === 0) {
        const isVikas = email === 'vikas@surbhi.net';
        await executeQuery(
          `INSERT INTO user_permissions (user_id, is_admin, is_active) VALUES (?, ?, ?)`,
          [userId, isVikas ? 1 : 0, isVikas ? 1 : 0]
        );
      }
    }

    // Check if user is active before allowing login
    const statusRows: any[] = await executeQuery(
      'SELECT is_active FROM user_permissions WHERE user_id = ?',
      [userId]
    );

    const isActive = statusRows.length > 0 ? Boolean(statusRows[0].is_active) : false;

    if (!isActive) {
      console.log(`Login denied for inactive user: ${email}`);
      return res.status(403).json({ 
        error: 'Your account is not activated. Please contact an administrator to activate your account.',
        code: 'USER_INACTIVE'
      });
    }

    // Generate JWT token
    const token = jwt.sign(
      {
        id: userId,
        email,
        name,
        oid,
      },
      jwtSecret,
      { expiresIn: '7d' }
    );

    res.json({ token, user: { id: userId, email, name } });
  } catch (error) {
    console.error('Error in Azure callback:', error);
    res.status(500).json({ error: 'Authentication failed' });
  }
}

export async function demoLogin(req: AuthenticatedRequest, res: Response) {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    // Check if demo user exists
    let users: any[] = await executeQuery(
      'SELECT * FROM users WHERE email = ?',
      [email]
    );

    let userId: string;
    let name: string;

    if (users.length === 0) {
      // Create demo user
      name = email.split('@')[0];
      const result: any = await executeQuery(
        'INSERT INTO users (email, name, azure_oid) VALUES (?, ?, ?)',
        [email, name, `demo-${Date.now()}`]
      );
      userId = result.insertId.toString();

      // Create user_permissions record - only vikas is active by default
      const isVikas = email === 'vikas@surbhi.net';
      await executeQuery(
        `INSERT INTO user_permissions (user_id, is_admin, is_active) VALUES (?, ?, ?)`,
        [userId, isVikas ? 1 : 0, isVikas ? 1 : 0]
      );
    } else {
      userId = users[0].id.toString();
      name = users[0].name;

      // Ensure user has permissions record
      const permRows: any[] = await executeQuery(
        'SELECT id FROM user_permissions WHERE user_id = ?',
        [userId]
      );
      if (permRows.length === 0) {
        const isVikas = email === 'vikas@surbhi.net';
        await executeQuery(
          `INSERT INTO user_permissions (user_id, is_admin, is_active) VALUES (?, ?, ?)`,
          [userId, isVikas ? 1 : 0, isVikas ? 1 : 0]
        );
      }
    }

    // Check if user is active before allowing login
    const statusRows: any[] = await executeQuery(
      'SELECT is_active FROM user_permissions WHERE user_id = ?',
      [userId]
    );

    const isActive = statusRows.length > 0 ? Boolean(statusRows[0].is_active) : false;

    if (!isActive) {
      console.log(`Login denied for inactive user: ${email}`);
      return res.status(403).json({ 
        error: 'Your account is not activated. Please contact an administrator to activate your account.',
        code: 'USER_INACTIVE'
      });
    }

    // Generate JWT token
    const oid = users[0]?.azure_oid || `demo-${Date.now()}`;
    const token = jwt.sign(
      {
        id: userId,
        email,
        name,
        oid,
      },
      jwtSecret,
      { expiresIn: '7d' }
    );

    res.json({ token, user: { id: userId, email, name } });
  } catch (error) {
    console.error('Error in demo login:', error);
    res.status(500).json({ error: 'Authentication failed' });
  }
}

export async function getCurrentUser(req: AuthenticatedRequest, res: Response) {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const users: any[] = await executeQuery(
      'SELECT id, email, name FROM users WHERE id = ?',
      [req.user.id]
    );

    if (users.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json(users[0]);
  } catch (error) {
    console.error('Error getting user:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
}
