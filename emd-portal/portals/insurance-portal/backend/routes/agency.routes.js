const express = require('express');
const router = express.Router();
const agencyController = require('../controllers/agency.controller');
const authMiddleware = require('../middleware/auth.middleware');
const insurancePermission = require('../middleware/insurance-permission.middleware');
const roleMiddleware = require('../middleware/role.middleware');

// All routes require authentication
router.use(authMiddleware, insurancePermission);

// Get all agencies (accessible to all authenticated users)
router.get('/', agencyController.getAllAgencies);

// Get agency by ID (accessible to all authenticated users)
router.get('/:id', agencyController.getAgencyById);

// Admin-only routes
router.post('/', roleMiddleware('admin'), agencyController.createAgency);
router.put('/:id', roleMiddleware('admin'), agencyController.updateAgency);
router.delete('/:id', roleMiddleware('admin'), agencyController.deleteAgency);

module.exports = router;
