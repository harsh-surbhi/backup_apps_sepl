import { Router } from 'express';
import { authMiddleware } from '../middleware/auth';
import {
  listAllUsers,
  getUser,
  updateUserPermissions,
  getAdminStatus,
  syncAzureUsers,
  getADUsers,
  getOrgStructure,
  addUserToOrgNode,
  removeUserFromOrgNode,
  addOrgNode,
  saveOrgStructureHandler,
} from '../controllers/admin';

const router = Router();

// All admin routes require authentication
router.use(authMiddleware);

// Get admin status for current user
router.get('/status', getAdminStatus);

// Sync Azure AD users (admin only)
router.post('/sync-azure-users', syncAzureUsers);

// List all users (admin only)
router.get('/users', listAllUsers);

// Get specific user (admin only)
router.get('/users/:id', getUser);

// Update user permissions (admin only)
router.put('/users/:id/permissions', updateUserPermissions);

// Organization hierarchy endpoints (vikas@surbhi.net only)
router.get('/ad-users', getADUsers);
router.get('/org-structure', getOrgStructure);
router.post('/org-structure/save', saveOrgStructureHandler);
router.post('/org-structure/:nodeId/users', addUserToOrgNode);
router.delete('/org-structure/:nodeId/users/:userId', removeUserFromOrgNode);
router.post('/org-structure/:parentNodeId/nodes', addOrgNode);

export default router;
