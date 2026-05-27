import { Router, Response } from 'express';
import pool from '../database';
import { AuthenticatedRequest, authMiddleware, roleMiddleware, generateToken } from '../middleware/auth';
import axios from 'axios';

const router = Router();

// Sync user from main app
export async function syncUserFromMainApp(email: string): Promise<any> {
  try {
    const response = await axios.get(`${process.env.MAIN_APP_API}/users/by-email/${email}`);
    return response.data;
  } catch (err) {
    return null;
  }
}

async function getMainAppUserFromToken(token: string): Promise<any> {
  try {
    const baseUrl = process.env.MAIN_APP_API || 'http://localhost:5001/api';
    const response = await axios.get(`${baseUrl}/auth/me`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
    return response.data;
  } catch (err) {
    return null;
  }
}

// Get or create user
async function getOrCreateUser(email: string, mainAppUser: any) {
  const conn = await pool.getConnection();
  
  try {
    // Check if user exists
    const [existing] = await conn.query('SELECT * FROM users WHERE email = ?', [email]);
    
    if (Array.isArray(existing) && existing.length > 0) {
      const existingUser = (existing as any)[0];
      const updatedName = mainAppUser?.name || existingUser.name || email.split('@')[0];
      const updatedRole = mainAppUser?.is_admin === 1 || mainAppUser?.is_admin === true ? 'admin' : (existingUser.role || 'sales_executive');

      if (updatedName !== existingUser.name || updatedRole !== existingUser.role) {
        await conn.query(
          'UPDATE users SET name = ?, role = ? WHERE id = ?',
          [updatedName, updatedRole, existingUser.id]
        );
        return { ...existingUser, name: updatedName, role: updatedRole };
      }

      return existingUser;
    }

    // Create new user from main app data
    const name = mainAppUser?.name || email.split('@')[0];
    const role = mainAppUser?.is_admin === 1 || mainAppUser?.is_admin === true || mainAppUser?.role === 'admin'
      ? 'admin'
      : 'sales_executive';
    
    const [result] = await conn.query(
      'INSERT INTO users (email, name, role, is_active) VALUES (?, ?, ?, TRUE)',
      [email, name, role]
    );

    return {
      id: (result as any).insertId,
      email,
      name,
      role,
    };
  } finally {
    conn.release();
  }
}

// Login/Authenticate endpoint
router.post('/login', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const email = req.body.email || req.user?.email;

    if (!email) {
      return res.status(400).json({ error: 'Email is required' });
    }

    // Get user from main app
    const mainAppUser = await syncUserFromMainApp(email);
    
    // Get or create user in task tracker
    const user = await getOrCreateUser(email, mainAppUser);

    const token = generateToken(user);

    res.json({
      token,
      user,
    });
  } catch (err) {
    res.status(500).json({ error: 'Login failed' });
  }
});

// SSO login using main app token
router.post('/sso', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.split(' ')[1] : '';

    if (!token) {
      return res.status(401).json({ error: 'Missing token' });
    }

    const mainAppUser = await getMainAppUserFromToken(token);
    if (!mainAppUser?.email) {
      return res.status(401).json({ error: 'Invalid token' });
    }

    const user = await getOrCreateUser(mainAppUser.email, mainAppUser);
    const taskTrackerToken = generateToken(user);

    res.json({
      token: taskTrackerToken,
      user,
    });
  } catch (err) {
    res.status(500).json({ error: 'SSO login failed' });
  }
});

// Get current user
router.get('/me', authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    res.json(req.user);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch user' });
  }
});

// Get all users (admin only)
router.get('/users', authMiddleware, roleMiddleware(['admin', 'manager']), async (req: AuthenticatedRequest, res: Response) => {
  try {
    const conn = await pool.getConnection();
    const [users] = await conn.query('SELECT id, email, name, role, department, is_active FROM users ORDER BY name');
    conn.release();

    res.json(users);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch users' });
  }
});

// Get user by ID
router.get('/users/:id', authMiddleware, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const conn = await pool.getConnection();
    const [users] = await conn.query('SELECT id, email, name, role, department FROM users WHERE id = ?', [req.params.id]);
    conn.release();

    if (Array.isArray(users) && users.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json((users as any)[0]);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch user' });
  }
});

export default router;
