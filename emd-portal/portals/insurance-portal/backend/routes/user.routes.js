const express = require('express');
const router = express.Router();
const userController = require('../controllers/user.controller');
const authMiddleware = require('../middleware/auth.middleware');
const insurancePermission = require('../middleware/insurance-permission.middleware');
const roleMiddleware = require('../middleware/role.middleware');

// All routes require authentication
router.use(authMiddleware, insurancePermission);

// Admin only routes
router.get('/', roleMiddleware('admin'), userController.getAllUsers);
router.post('/', roleMiddleware('admin'), userController.createUser);
router.delete('/:id', roleMiddleware('admin'), userController.deleteUser);
router.post('/:id/reset-password', roleMiddleware('admin'), userController.resetPassword);

// Routes accessible by admin and user (with restrictions in controller)
router.get('/:id', userController.getUserById);
router.put('/:id', userController.updateUser);

module.exports = router;
