const express = require('express');
const router = express.Router();
const insurerController = require('../controllers/insurer.controller');
const authMiddleware = require('../middleware/auth.middleware');
const insurancePermission = require('../middleware/insurance-permission.middleware');
const roleMiddleware = require('../middleware/role.middleware');

// All routes require authentication
router.use(authMiddleware, insurancePermission);

// Public to all authenticated users
router.get('/', insurerController.getAllInsurers);
router.get('/:id', insurerController.getInsurerById);

// Admin only routes
router.post('/', roleMiddleware('admin'), insurerController.createInsurer);
router.put('/:id', roleMiddleware('admin'), insurerController.updateInsurer);
router.delete('/:id', roleMiddleware('admin'), insurerController.deleteInsurer);

module.exports = router;
