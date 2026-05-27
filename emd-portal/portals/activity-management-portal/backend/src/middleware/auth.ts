import jwt from 'jsonwebtoken';
import { Request, Response, NextFunction } from 'express';
import axios from 'axios';
import pool from '../database';

export interface AuthenticatedRequest extends Request {
  user?: {
    id: number;
    email: string;
    name: string;
    role: string;
  };
}

// Helper function to ensure user exists in Task Tracker database
async function ensureUserExists(userData: any): Promise<number> {
  const conn = await pool.getConnection();
  try {
    // Check if user exists by email
    const [users] = await conn.query('SELECT id FROM users WHERE email = ?', [userData.email]);
    
    if (Array.isArray(users) && users.length > 0) {
      // User exists, return their Task Tracker ID
      return (users as any)[0].id;
    }
    
    // User doesn't exist, create them
    const role = userData.role || 'sales_executive';
    const validRole = ['sales_executive', 'admin', 'manager'].includes(role) ? role : 'sales_executive';
    
    const [result] = await conn.query(
      'INSERT INTO users (email, name, role, is_active) VALUES (?, ?, ?, 1)',
      [userData.email, userData.name || userData.email, validRole]
    );
    
    return (result as any).insertId;
  } finally {
    conn.release();
  }
}

export const authMiddleware = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  const token = req.headers.authorization?.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'No token provided' });
  }

  try {
    let decoded: any = null;
    
    // First, try to verify with Task Tracker's secret
    const taskTrackerSecret = process.env.JWT_SECRET || 'secret';
    try {
      decoded = jwt.verify(token, taskTrackerSecret) as any;
    } catch (err) {
      // If that fails, try main app's secret
      const mainAppSecret = process.env.MAIN_APP_JWT_SECRET || 'your-super-secret-key-change-in-production';
      try {
        decoded = jwt.verify(token, mainAppSecret) as any;
      } catch (err2) {
        // If both fail, try to validate with main app API
        const baseUrl = process.env.MAIN_APP_API || 'http://localhost:5001/api';
        try {
          const response = await axios.get(`${baseUrl}/auth/me`, {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          });
          decoded = response.data;
        } catch (err3) {
          return res.status(401).json({ error: 'Invalid token' });
        }
      }
    }

    // Ensure user exists in Task Tracker database and get their local ID
    const taskTrackerUserId = await ensureUserExists(decoded);
    
    // Update the user object with Task Tracker's user ID
    req.user = {
      id: taskTrackerUserId,
      email: decoded.email,
      name: decoded.name || decoded.email,
      role: decoded.role || 'sales_executive',
    };
    
    return next();
  } catch (err) {
    console.error('Auth middleware error:', err);
    return res.status(401).json({ error: 'Authentication failed' });
  }
};

export const roleMiddleware = (allowedRoles: string[]) => {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Access denied' });
    }
    next();
  };
};

export const generateToken = (user: any): string => {
  const secret = process.env.JWT_SECRET || 'secret';
  const options: jwt.SignOptions = { 
    expiresIn: process.env.JWT_EXPIRY as any || '7d' 
  };
  return jwt.sign(
    {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
    },
    secret,
    options
  );
};
