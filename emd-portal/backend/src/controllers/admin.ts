import { Response } from 'express';
import { executeQuery } from '../config/database';
import { AuthenticatedRequest } from '../middleware/auth';
import { syncAzureADUsers } from '../services/azureSync';

interface OrgNode {
  id: string;
  name: string;
  email?: string;
  role: string;
  children: OrgNode[];
}

const DEFAULT_ADMIN_EMAIL = 'agarwal@surbhi.net';
const DEFAULT_ADMIN_NAME = 'Mukesh Agarwal';

const buildDefaultOrgStructure = (): OrgNode => ({
  id: 'director',
  name: DEFAULT_ADMIN_NAME,
  email: DEFAULT_ADMIN_EMAIL,
  role: 'director',
  children: [
    { id: 'manager-1', name: 'Manager 1', role: 'manager', children: [] },
    { id: 'manager-2', name: 'Manager 2', role: 'manager', children: [] },
    { id: 'manager-3', name: 'Manager 3', role: 'manager', children: [] },
  ],
});

const getStoredOrgStructure = async (): Promise<OrgNode> => {
  const rows: any[] = await executeQuery('SELECT data FROM admin_org_structure WHERE id = 1');
  if (rows.length > 0 && rows[0].data) {
    return typeof rows[0].data === 'string' ? JSON.parse(rows[0].data) : rows[0].data;
  }

  const defaultStructure = buildDefaultOrgStructure();
  await executeQuery('INSERT INTO admin_org_structure (id, data) VALUES (1, ?) ON DUPLICATE KEY UPDATE data = VALUES(data)', [
    JSON.stringify(defaultStructure),
  ]);
  return defaultStructure;
};

const saveOrgStructure = async (structure: OrgNode) => {
  await executeQuery('INSERT INTO admin_org_structure (id, data) VALUES (1, ?) ON DUPLICATE KEY UPDATE data = VALUES(data)', [
    JSON.stringify(structure),
  ]);
};

const addUserToTree = (node: OrgNode, targetNodeId: string, userId: string, name: string, email: string): OrgNode => {
  if (node.id === targetNodeId) {
    const exists = node.children.find(child => child.id === userId);
    if (exists) return node;
    return {
      ...node,
      children: [
        ...node.children,
        { id: userId, name, email, role: 'member', children: [] },
      ],
    };
  }

  return {
    ...node,
    children: node.children.map(child => addUserToTree(child, targetNodeId, userId, name, email)),
  };
};

const removeNodeFromTree = (node: OrgNode, nodeId: string): OrgNode => ({
  ...node,
  children: node.children
    .filter(child => child.id !== nodeId)
    .map(child => removeNodeFromTree(child, nodeId)),
});

const addRoleToTree = (node: OrgNode, parentNodeId: string, roleName: string, roleType: string): OrgNode => {
  if (node.id === parentNodeId) {
    return {
      ...node,
      children: [
        ...node.children,
        { id: `${roleType}-${Date.now()}`, name: roleName, role: roleType, children: [] },
      ],
    };
  }

  return {
    ...node,
    children: node.children.map(child => addRoleToTree(child, parentNodeId, roleName, roleType)),
  };
};

// Middleware to check if user is admin
export async function isAdmin(req: AuthenticatedRequest, res: Response): Promise<boolean> {
  if (!req.user) {
    console.log('isAdmin: No user found in request');
    return false;
  }
  
  try {
    const userId = parseInt(req.user.id, 10);
    console.log(`isAdmin: Checking admin status for user ID: ${userId}, Email: ${req.user.email}`);
    const rows: any[] = await executeQuery(
      'SELECT is_admin FROM user_permissions WHERE user_id = ?',
      [userId]
    );
    console.log(`isAdmin: Query result for user ${userId}:`, rows);
    const isAdminUser = rows.length > 0 && (rows[0].is_admin === true || rows[0].is_admin === 1);
    console.log(`isAdmin: Result = ${isAdminUser}`);
    return isAdminUser;
  } catch (err) {
    console.error('Error checking admin status:', err);
    return false;
  }
}

export async function listAllUsers(req: AuthenticatedRequest, res: Response) {
  try {
    if (!req.user) return res.status(401).json({ error: 'Unauthorized' });
    
    // Check if user is admin
    const adminCheck = await isAdmin(req, res);
    if (!adminCheck) {
      return res.status(403).json({ error: 'Admin access required' });
    }

    // Auto-sync Azure AD users to ensure complete user list
    try {
      await syncAzureADUsers();
      console.log('✓ Auto-synced Azure AD users for listAllUsers');
    } catch (syncErr) {
      console.warn('Warning: Failed to auto-sync AD users, continuing with existing data:', syncErr);
      // Don't fail the request if sync fails - still return existing users
    }

    // Get all users with their permissions
    const users: any[] = await executeQuery(
      `SELECT 
        u.id,
        u.azure_oid,
        u.email,
        u.name,
        u.last_login,
        u.created_at,
        COALESCE(up.can_create_products, FALSE) as can_create_products,
        COALESCE(up.can_view_products, FALSE) as can_view_products,
        COALESCE(up.can_delete_products, FALSE) as can_delete_products,
        COALESCE(up.can_create_tasks, FALSE) as can_create_tasks,
        COALESCE(up.can_view_tasks, FALSE) as can_view_tasks,
        COALESCE(up.can_delete_tasks, FALSE) as can_delete_tasks,
        COALESCE(up.can_create_emd, FALSE) as can_create_emd,
        COALESCE(up.can_view_emd, FALSE) as can_view_emd,
        COALESCE(up.can_delete_emd, FALSE) as can_delete_emd,
        COALESCE(up.can_create_sepl, FALSE) as can_create_sepl,
        COALESCE(up.can_view_sepl, FALSE) as can_view_sepl,
        COALESCE(up.can_delete_sepl, FALSE) as can_delete_sepl,
        COALESCE(up.can_create_insurance, FALSE) as can_create_insurance,
        COALESCE(up.can_view_insurance, FALSE) as can_view_insurance,
        COALESCE(up.can_delete_insurance, FALSE) as can_delete_insurance,
        COALESCE(up.can_view_billing_portal, FALSE) as can_view_billing_portal,
        COALESCE(up.can_create_billing_portal, FALSE) as can_create_billing_portal,
        COALESCE(up.can_delete_billing_portal, FALSE) as can_delete_billing_portal,
        COALESCE(up.can_view_hr_recruitment, FALSE) as can_view_hr_recruitment,
        COALESCE(up.can_create_hr_recruitment, FALSE) as can_create_hr_recruitment,
        COALESCE(up.can_delete_hr_recruitment, FALSE) as can_delete_hr_recruitment,
        COALESCE(up.can_create_letters, FALSE) as can_create_letters,
        COALESCE(up.can_view_letters, FALSE) as can_view_letters,
        COALESCE(up.can_delete_letters, FALSE) as can_delete_letters,
        COALESCE(up.is_authorized_signatory, FALSE) as is_authorized_signatory,
        COALESCE(up.can_view_tasktracker, FALSE) as can_view_tasktracker,
        COALESCE(up.can_create_tasktracker, FALSE) as can_create_tasktracker,
        COALESCE(up.can_delete_tasktracker, FALSE) as can_delete_tasktracker,
        COALESCE(up.is_admin, FALSE) as is_admin,
        COALESCE(up.is_active, FALSE) as is_active
       FROM users u
       LEFT JOIN user_permissions up ON up.user_id = u.id
       ORDER BY u.name ASC`
    );

    res.json(users);
  } catch (err) {
    console.error('Error listing users:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
}

export async function getUser(req: AuthenticatedRequest, res: Response) {
  try {
    if (!req.user) return res.status(401).json({ error: 'Unauthorized' });
    const { id } = req.params;

    const adminCheck = await isAdmin(req, res);
    if (!adminCheck) {
      return res.status(403).json({ error: 'Admin access required' });
    }

    const rows: any[] = await executeQuery(
      `SELECT 
        u.id,
        u.azure_oid,
        u.email,
        u.name,
        u.last_login,
        u.created_at,
        COALESCE(up.can_create_products, FALSE) as can_create_products,
        COALESCE(up.can_view_products, FALSE) as can_view_products,
        COALESCE(up.can_delete_products, FALSE) as can_delete_products,
        COALESCE(up.can_create_tasks, FALSE) as can_create_tasks,
        COALESCE(up.can_view_tasks, FALSE) as can_view_tasks,
        COALESCE(up.can_delete_tasks, FALSE) as can_delete_tasks,
        COALESCE(up.can_create_emd, FALSE) as can_create_emd,
        COALESCE(up.can_view_emd, FALSE) as can_view_emd,
        COALESCE(up.can_delete_emd, FALSE) as can_delete_emd,
        COALESCE(up.can_create_sepl, FALSE) as can_create_sepl,
        COALESCE(up.can_view_sepl, FALSE) as can_view_sepl,
        COALESCE(up.can_delete_sepl, FALSE) as can_delete_sepl,
        COALESCE(up.can_create_insurance, FALSE) as can_create_insurance,
        COALESCE(up.can_view_insurance, FALSE) as can_view_insurance,
        COALESCE(up.can_delete_insurance, FALSE) as can_delete_insurance,
        COALESCE(up.can_view_billing_portal, FALSE) as can_view_billing_portal,
        COALESCE(up.can_create_billing_portal, FALSE) as can_create_billing_portal,
        COALESCE(up.can_delete_billing_portal, FALSE) as can_delete_billing_portal,
        COALESCE(up.can_view_hr_recruitment, FALSE) as can_view_hr_recruitment,
        COALESCE(up.can_create_hr_recruitment, FALSE) as can_create_hr_recruitment,
        COALESCE(up.can_delete_hr_recruitment, FALSE) as can_delete_hr_recruitment,
        COALESCE(up.can_create_letters, FALSE) as can_create_letters,
        COALESCE(up.can_view_letters, FALSE) as can_view_letters,
        COALESCE(up.can_delete_letters, FALSE) as can_delete_letters,
        COALESCE(up.is_authorized_signatory, FALSE) as is_authorized_signatory,
        COALESCE(up.can_view_tasktracker, FALSE) as can_view_tasktracker,
        COALESCE(up.can_create_tasktracker, FALSE) as can_create_tasktracker,
        COALESCE(up.can_delete_tasktracker, FALSE) as can_delete_tasktracker,
        COALESCE(up.is_admin, FALSE) as is_admin,
        COALESCE(up.is_active, FALSE) as is_active
       FROM users u
       LEFT JOIN user_permissions up ON up.user_id = u.id
       WHERE u.id = ?`,
      [id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json(rows[0]);
  } catch (err) {
    console.error('Error getting user:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
}

export async function updateUserPermissions(req: AuthenticatedRequest, res: Response) {
  try {
    if (!req.user) return res.status(401).json({ error: 'Unauthorized' });
    const { id } = req.params;
    const {
      can_create_products,
      can_view_products,
      can_delete_products,
      can_create_tasks,
      can_view_tasks,
      can_delete_tasks,
      can_create_emd,
      can_view_emd,
      can_delete_emd,
      can_create_sepl,
      can_view_sepl,
      can_delete_sepl,
      can_create_insurance,
      can_view_insurance,
      can_delete_insurance,
      can_view_billing_portal,
      can_create_billing_portal,
      can_delete_billing_portal,
      can_view_hr_recruitment,
      can_create_hr_recruitment,
      can_delete_hr_recruitment,
      can_create_letters,
      can_view_letters,
      can_delete_letters,
      is_authorized_signatory,
      can_view_tasktracker,
      can_create_tasktracker,
      can_delete_tasktracker,
      is_admin,
      is_active,
    } = req.body;

    const adminCheck = await isAdmin(req, res);
    if (!adminCheck) {
      return res.status(403).json({ error: 'Admin access required' });
    }

    // Verify user exists
    const userRows: any[] = await executeQuery(
      'SELECT id FROM users WHERE id = ?',
      [id]
    );

    if (userRows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Check if permissions record exists
    const permRows: any[] = await executeQuery(
      'SELECT id FROM user_permissions WHERE user_id = ?',
      [id]
    );

    if (permRows.length > 0) {
      // Update existing - only update fields that were explicitly provided
      // This prevents overwriting other permissions when only one is being changed
      const updates: any[] = [];
      const values: any[] = [];
      
      if (can_create_products !== undefined && can_create_products !== null) {
        updates.push('can_create_products = ?');
        values.push(can_create_products ? 1 : 0);
      }
      if (can_view_products !== undefined && can_view_products !== null) {
        updates.push('can_view_products = ?');
        values.push(can_view_products ? 1 : 0);
      }
      if (can_delete_products !== undefined && can_delete_products !== null) {
        updates.push('can_delete_products = ?');
        values.push(can_delete_products ? 1 : 0);
      }
      if (can_create_tasks !== undefined && can_create_tasks !== null) {
        updates.push('can_create_tasks = ?');
        values.push(can_create_tasks ? 1 : 0);
      }
      if (can_view_tasks !== undefined && can_view_tasks !== null) {
        updates.push('can_view_tasks = ?');
        values.push(can_view_tasks ? 1 : 0);
      }
      if (can_delete_tasks !== undefined && can_delete_tasks !== null) {
        updates.push('can_delete_tasks = ?');
        values.push(can_delete_tasks ? 1 : 0);
      }
      if (can_create_emd !== undefined && can_create_emd !== null) {
        updates.push('can_create_emd = ?');
        values.push(can_create_emd ? 1 : 0);
      }
      if (can_view_emd !== undefined && can_view_emd !== null) {
        updates.push('can_view_emd = ?');
        values.push(can_view_emd ? 1 : 0);
      }
      if (can_delete_emd !== undefined && can_delete_emd !== null) {
        updates.push('can_delete_emd = ?');
        values.push(can_delete_emd ? 1 : 0);
      }
      if (can_create_sepl !== undefined && can_create_sepl !== null) {
        updates.push('can_create_sepl = ?');
        values.push(can_create_sepl ? 1 : 0);
      }
      if (can_view_sepl !== undefined && can_view_sepl !== null) {
        updates.push('can_view_sepl = ?');
        values.push(can_view_sepl ? 1 : 0);
      }
      if (can_delete_sepl !== undefined && can_delete_sepl !== null) {
        updates.push('can_delete_sepl = ?');
        values.push(can_delete_sepl ? 1 : 0);
      }
      if (can_create_insurance !== undefined && can_create_insurance !== null) {
        updates.push('can_create_insurance = ?');
        values.push(can_create_insurance ? 1 : 0);
      }
      if (can_view_insurance !== undefined && can_view_insurance !== null) {
        updates.push('can_view_insurance = ?');
        values.push(can_view_insurance ? 1 : 0);
      }
      if (can_delete_insurance !== undefined && can_delete_insurance !== null) {
        updates.push('can_delete_insurance = ?');
        values.push(can_delete_insurance ? 1 : 0);
      }
      if (can_view_billing_portal !== undefined && can_view_billing_portal !== null) {
        updates.push('can_view_billing_portal = ?');
        values.push(can_view_billing_portal ? 1 : 0);
      }
      if (can_create_billing_portal !== undefined && can_create_billing_portal !== null) {
        updates.push('can_create_billing_portal = ?');
        values.push(can_create_billing_portal ? 1 : 0);
      }
      if (can_delete_billing_portal !== undefined && can_delete_billing_portal !== null) {
        updates.push('can_delete_billing_portal = ?');
        values.push(can_delete_billing_portal ? 1 : 0);
      }
      if (can_view_hr_recruitment !== undefined && can_view_hr_recruitment !== null) {
        updates.push('can_view_hr_recruitment = ?');
        values.push(can_view_hr_recruitment ? 1 : 0);
      }
      if (can_create_hr_recruitment !== undefined && can_create_hr_recruitment !== null) {
        updates.push('can_create_hr_recruitment = ?');
        values.push(can_create_hr_recruitment ? 1 : 0);
      }
      if (can_delete_hr_recruitment !== undefined && can_delete_hr_recruitment !== null) {
        updates.push('can_delete_hr_recruitment = ?');
        values.push(can_delete_hr_recruitment ? 1 : 0);
      }
      if (can_create_letters !== undefined && can_create_letters !== null) {
        updates.push('can_create_letters = ?');
        values.push(can_create_letters ? 1 : 0);
      }
      if (can_view_letters !== undefined && can_view_letters !== null) {
        updates.push('can_view_letters = ?');
        values.push(can_view_letters ? 1 : 0);
      }
      if (can_delete_letters !== undefined && can_delete_letters !== null) {
        updates.push('can_delete_letters = ?');
        values.push(can_delete_letters ? 1 : 0);
      }
      if (is_authorized_signatory !== undefined && is_authorized_signatory !== null) {
        updates.push('is_authorized_signatory = ?');
        values.push(is_authorized_signatory ? 1 : 0);
      }
      if (can_view_tasktracker !== undefined && can_view_tasktracker !== null) {
        updates.push('can_view_tasktracker = ?');
        values.push(can_view_tasktracker ? 1 : 0);
      }
      if (can_create_tasktracker !== undefined && can_create_tasktracker !== null) {
        updates.push('can_create_tasktracker = ?');
        values.push(can_create_tasktracker ? 1 : 0);
      }
      if (can_delete_tasktracker !== undefined && can_delete_tasktracker !== null) {
        updates.push('can_delete_tasktracker = ?');
        values.push(can_delete_tasktracker ? 1 : 0);
      }
      if (is_admin !== undefined && is_admin !== null) {
        updates.push('is_admin = ?');
        values.push(is_admin ? 1 : 0);
      }
      if (is_active !== undefined && is_active !== null) {
        updates.push('is_active = ?');
        values.push(is_active ? 1 : 0);
      }
      
      if (updates.length > 0) {
        updates.push('updated_at = NOW()');
        values.push(id);
        
        await executeQuery(
          `UPDATE user_permissions SET ${updates.join(', ')} WHERE user_id = ?`,
          values
        );
      }
    } else {
      // Create new
      await executeQuery(
        `INSERT INTO user_permissions (
          user_id,
          can_create_products,
          can_view_products,
          can_delete_products,
          can_create_tasks,
          can_view_tasks,
          can_delete_tasks,
          can_create_emd,
          can_view_emd,
          can_delete_emd,
          can_create_sepl,
          can_view_sepl,
          can_delete_sepl,
          can_create_insurance,
          can_view_insurance,
          can_delete_insurance,
          can_view_billing_portal,
          can_create_billing_portal,
          can_delete_billing_portal,
          can_view_hr_recruitment,
          can_create_hr_recruitment,
          can_delete_hr_recruitment,
          can_create_letters,
          can_view_letters,
          can_delete_letters,
          is_authorized_signatory,
          can_view_tasktracker,
          can_create_tasktracker,
          can_delete_tasktracker,
          is_admin,
          is_active
        )
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        ,[
          id,
          can_create_products ? 1 : 0,
          can_view_products ? 1 : 0,
          can_delete_products ? 1 : 0,
          can_create_tasks ? 1 : 0,
          can_view_tasks ? 1 : 0,
          can_delete_tasks ? 1 : 0,
          can_create_emd ? 1 : 0,
          can_view_emd ? 1 : 0,
          can_delete_emd ? 1 : 0,
          can_create_sepl ? 1 : 0,
          can_view_sepl ? 1 : 0,
          can_delete_sepl ? 1 : 0,
          can_create_insurance ? 1 : 0,
          can_view_insurance ? 1 : 0,
          can_delete_insurance ? 1 : 0,
          can_view_billing_portal ? 1 : 0,
          can_create_billing_portal ? 1 : 0,
          can_delete_billing_portal ? 1 : 0,
          can_view_hr_recruitment ? 1 : 0,
          can_create_hr_recruitment ? 1 : 0,
          can_delete_hr_recruitment ? 1 : 0,
          can_create_letters ? 1 : 0,
          can_view_letters ? 1 : 0,
          can_delete_letters ? 1 : 0,
          is_authorized_signatory ? 1 : 0,
          can_view_tasktracker ? 1 : 0,
          can_create_tasktracker ? 1 : 0,
          can_delete_tasktracker ? 1 : 0,
          is_admin ? 1 : 0,
          is_active ? 1 : 0,
        ]
      );
    }

    res.json({ message: 'User permissions updated successfully' });
  } catch (err) {
    console.error('Error updating user permissions:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
}

export async function getAdminStatus(req: AuthenticatedRequest, res: Response) {
  try {
    if (!req.user) return res.status(401).json({ error: 'Unauthorized' });

    const userId = parseInt(req.user.id, 10);
    const rows: any[] = await executeQuery(
      `SELECT 
        u.id,
        u.email,
        u.name,
        COALESCE(up.can_create_products, FALSE) as can_create_products,
        COALESCE(up.can_view_products, FALSE) as can_view_products,
        COALESCE(up.can_delete_products, FALSE) as can_delete_products,
        COALESCE(up.can_create_tasks, FALSE) as can_create_tasks,
        COALESCE(up.can_view_tasks, FALSE) as can_view_tasks,
        COALESCE(up.can_delete_tasks, FALSE) as can_delete_tasks,
        COALESCE(up.can_create_emd, FALSE) as can_create_emd,
        COALESCE(up.can_view_emd, FALSE) as can_view_emd,
        COALESCE(up.can_delete_emd, FALSE) as can_delete_emd,
        COALESCE(up.can_create_sepl, FALSE) as can_create_sepl,
        COALESCE(up.can_view_sepl, FALSE) as can_view_sepl,
        COALESCE(up.can_delete_sepl, FALSE) as can_delete_sepl,
        COALESCE(up.can_create_insurance, FALSE) as can_create_insurance,
        COALESCE(up.can_view_insurance, FALSE) as can_view_insurance,
        COALESCE(up.can_delete_insurance, FALSE) as can_delete_insurance,
        COALESCE(up.can_view_billing_portal, FALSE) as can_view_billing_portal,
        COALESCE(up.can_create_billing_portal, FALSE) as can_create_billing_portal,
        COALESCE(up.can_delete_billing_portal, FALSE) as can_delete_billing_portal,
        COALESCE(up.can_view_hr_recruitment, FALSE) as can_view_hr_recruitment,
        COALESCE(up.can_create_hr_recruitment, FALSE) as can_create_hr_recruitment,
        COALESCE(up.can_delete_hr_recruitment, FALSE) as can_delete_hr_recruitment,
        COALESCE(up.can_create_letters, FALSE) as can_create_letters,
        COALESCE(up.can_view_letters, FALSE) as can_view_letters,
        COALESCE(up.can_delete_letters, FALSE) as can_delete_letters,
        COALESCE(up.is_authorized_signatory, FALSE) as is_authorized_signatory,
        COALESCE(up.can_view_tasktracker, FALSE) as can_view_tasktracker,
        COALESCE(up.can_create_tasktracker, FALSE) as can_create_tasktracker,
        COALESCE(up.can_delete_tasktracker, FALSE) as can_delete_tasktracker,
        COALESCE(up.is_admin, FALSE) as is_admin,
        COALESCE(up.is_active, FALSE) as is_active
       FROM users u
       LEFT JOIN user_permissions up ON up.user_id = u.id
       WHERE u.id = ?`,
      [userId]
    );

    if (rows.length === 0) {
      return res.json({
        id: userId,
        email: req.user.email,
        name: req.user.name,
        can_create_products: false,
        can_view_products: false,
        can_delete_products: false,
        can_create_tasks: false,
        can_view_tasks: false,
        can_delete_tasks: false,
        can_create_emd: false,
        can_view_emd: false,
        can_delete_emd: false,
        can_create_sepl: false,
        can_view_sepl: false,
        can_delete_sepl: false,
        can_create_insurance: false,
        can_view_insurance: false,
        can_delete_insurance: false,
        can_view_billing_portal: false,
        can_create_billing_portal: false,
        can_delete_billing_portal: false,
        can_view_hr_recruitment: false,
        can_create_hr_recruitment: false,
        can_delete_hr_recruitment: false,
        can_create_letters: false,
        can_view_letters: false,
        can_delete_letters: false,
        is_authorized_signatory: false,
        can_view_tasktracker: false,
        can_create_tasktracker: false,
        can_delete_tasktracker: false,
        is_admin: false,
        is_active: false,
      });
    }

    // Convert MySQL 0/1 to boolean
    const result = {
      ...rows[0],
      can_create_products: Boolean(rows[0].can_create_products),
      can_view_products: Boolean(rows[0].can_view_products),
      can_delete_products: Boolean(rows[0].can_delete_products),
      can_create_tasks: Boolean(rows[0].can_create_tasks),
      can_view_tasks: Boolean(rows[0].can_view_tasks),
      can_delete_tasks: Boolean(rows[0].can_delete_tasks),
      can_create_emd: Boolean(rows[0].can_create_emd),
      can_view_emd: Boolean(rows[0].can_view_emd),
      can_delete_emd: Boolean(rows[0].can_delete_emd),
      can_create_sepl: Boolean(rows[0].can_create_sepl),
      can_view_sepl: Boolean(rows[0].can_view_sepl),
      can_delete_sepl: Boolean(rows[0].can_delete_sepl),
      can_create_insurance: Boolean(rows[0].can_create_insurance),
      can_view_insurance: Boolean(rows[0].can_view_insurance),
      can_delete_insurance: Boolean(rows[0].can_delete_insurance),
      can_view_billing_portal: Boolean(rows[0].can_view_billing_portal),
      can_create_billing_portal: Boolean(rows[0].can_create_billing_portal),
      can_delete_billing_portal: Boolean(rows[0].can_delete_billing_portal),
      can_view_hr_recruitment: Boolean(rows[0].can_view_hr_recruitment),
      can_create_hr_recruitment: Boolean(rows[0].can_create_hr_recruitment),
      can_delete_hr_recruitment: Boolean(rows[0].can_delete_hr_recruitment),
      can_create_letters: Boolean(rows[0].can_create_letters),
      can_view_letters: Boolean(rows[0].can_view_letters),
      can_delete_letters: Boolean(rows[0].can_delete_letters),
      is_authorized_signatory: Boolean(rows[0].is_authorized_signatory),
      can_view_tasktracker: Boolean(rows[0].can_view_tasktracker),
      can_create_tasktracker: Boolean(rows[0].can_create_tasktracker),
      can_delete_tasktracker: Boolean(rows[0].can_delete_tasktracker),
      is_admin: Boolean(rows[0].is_admin),
      is_active: Boolean(rows[0].is_active),
    };
    
    console.log(`Admin status for user ${userId} (${req.user.email}):`, result);
    res.json(result);
  } catch (err) {
    console.error('Error getting admin status:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
}

export async function syncAzureUsers(req: AuthenticatedRequest, res: Response) {
  try {
    if (!req.user) return res.status(401).json({ error: 'Unauthorized' });

    const adminCheck = await isAdmin(req, res);
    if (!adminCheck) {
      return res.status(403).json({ error: 'Admin access required' });
    }

    console.log(`Admin ${req.user.email} initiated Azure AD user sync`);
    const result = await syncAzureADUsers();
    
    res.json({
      message: 'Azure AD sync completed successfully',
      ...result,
    });
  } catch (err: any) {
    console.error('Error syncing Azure users:', err);
    res.status(500).json({ 
      error: 'Failed to sync Azure AD users',
      details: err.message 
    });
  }
}

// Get all AD users
export async function getADUsers(req: AuthenticatedRequest, res: Response) {
  try {
    if (!req.user) return res.status(401).json({ error: 'Unauthorized' });
    
    // Allow local admin, vikas@surbhi.net, or insurance portal admins
    const userEmail = req.user.email?.toLowerCase();
    const isLocalAdmin = await isAdmin(req, res);

    if (!isLocalAdmin && userEmail !== 'vikas@surbhi.net') {
      // Check if user is admin in insurance portal
      try {
        const result: any[] = await executeQuery(
          `SELECT r.role_name FROM family_insurance_db.users u 
           JOIN family_insurance_db.roles r ON u.role_id = r.id 
           WHERE u.email = ? AND r.role_name = 'admin' LIMIT 1`,
          [userEmail]
        );
        
        if (!result || result.length === 0) {
          return res.status(403).json({ error: 'Access denied. Only admins can view AD users.' });
        }
      } catch (dbErr) {
        console.error('Error checking insurance portal admin status:', dbErr);
        return res.status(403).json({ error: 'Access denied' });
      }
    }

    // Get all users from the database
    const users: any[] = await executeQuery(
      `SELECT 
        id,
        azure_oid,
        email,
        name,
        u.created_at
       FROM users u
       ORDER BY name ASC`
    );

    // Extract given name and surname if available
    const formattedUsers = users.map(u => ({
      id: u.azure_oid || u.id,
      email: u.email,
      name: u.name,
      givenName: (u.name || '').split(' ')[0],
      surname: (u.name || '').split(' ').slice(1).join(' '),
    }));

    res.json(formattedUsers);
  } catch (err) {
    console.error('Error getting AD users:', err);
    res.status(500).json({ error: 'Failed to fetch AD users' });
  }
}

// Get organization structure
export async function getOrgStructure(req: AuthenticatedRequest, res: Response) {
  try {
    if (!req.user) return res.status(401).json({ error: 'Unauthorized' });
    
    // Allow all authenticated users to view org structure (read-only access)
    // Edit permissions are still restricted to vikas@surbhi.net in other endpoints

    const orgStructure = await getStoredOrgStructure();
    res.json(orgStructure);
  } catch (err) {
    console.error('Error getting org structure:', err);
    res.status(500).json({ error: 'Failed to fetch org structure' });
  }
}

// Add user to organization node
export async function addUserToOrgNode(req: AuthenticatedRequest, res: Response) {
  try {
    if (!req.user) return res.status(401).json({ error: 'Unauthorized' });
    
    // Check if user is vikas@surbhi.net
    if (req.user.email?.toLowerCase() !== 'vikas@surbhi.net') {
      return res.status(403).json({ error: 'Access denied' });
    }

    const { nodeId } = req.params;
    const { userId, email, name } = req.body;

    if (!nodeId || !userId || !email) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const current = await getStoredOrgStructure();
    const updated = addUserToTree(current, nodeId, userId, name, email);
    await saveOrgStructure(updated);

    res.json({ 
      success: true, 
      message: `Added ${name} to ${nodeId}`,
      data: updated,
    });
  } catch (err) {
    console.error('Error adding user to org node:', err);
    res.status(500).json({ error: 'Failed to add user to organization' });
  }
}

// Remove user from organization node
export async function removeUserFromOrgNode(req: AuthenticatedRequest, res: Response) {
  try {
    if (!req.user) return res.status(401).json({ error: 'Unauthorized' });
    
    // Check if user is vikas@surbhi.net
    if (req.user.email?.toLowerCase() !== 'vikas@surbhi.net') {
      return res.status(403).json({ error: 'Access denied' });
    }

    const { nodeId, userId } = req.params;

    if (!nodeId || !userId) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const current = await getStoredOrgStructure();
    const updated = removeNodeFromTree(current, userId);
    await saveOrgStructure(updated);

    res.json({ 
      success: true, 
      message: 'Removed user from organization',
      data: updated,
    });
  } catch (err) {
    console.error('Error removing user from org node:', err);
    res.status(500).json({ error: 'Failed to remove user from organization' });
  }
}

// Add organization node
export async function addOrgNode(req: AuthenticatedRequest, res: Response) {
  try {
    if (!req.user) return res.status(401).json({ error: 'Unauthorized' });
    
    // Check if user is vikas@surbhi.net
    if (req.user.email?.toLowerCase() !== 'vikas@surbhi.net') {
      return res.status(403).json({ error: 'Access denied' });
    }

    const { parentNodeId } = req.params;
    const { roleName, roleType } = req.body;

    if (!parentNodeId || !roleName) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const current = await getStoredOrgStructure();
    const updated = addRoleToTree(current, parentNodeId, roleName, roleType || 'member');
    await saveOrgStructure(updated);

    res.json({ 
      success: true, 
      message: `Added ${roleName} under ${parentNodeId}`,
      data: updated,
    });
  } catch (err) {
    console.error('Error adding org node:', err);
    res.status(500).json({ error: 'Failed to add organization node' });
  }
}

// Save full organization structure
export async function saveOrgStructureHandler(req: AuthenticatedRequest, res: Response) {
  try {
    if (!req.user) return res.status(401).json({ error: 'Unauthorized' });
    if (req.user.email?.toLowerCase() !== 'vikas@surbhi.net') {
      return res.status(403).json({ error: 'Access denied' });
    }

    const { orgStructure } = req.body;
    if (!orgStructure) {
      return res.status(400).json({ error: 'Missing orgStructure' });
    }

    await saveOrgStructure(orgStructure);
    res.json({ success: true, message: 'Hierarchy saved' });
  } catch (err) {
    console.error('Error saving org structure:', err);
    res.status(500).json({ error: 'Failed to save organization structure' });
  }
}
