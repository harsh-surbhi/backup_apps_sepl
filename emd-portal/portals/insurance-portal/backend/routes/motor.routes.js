const express = require('express');
const motorController = require('../controllers/motor.controller');
const authMiddleware = require('../middleware/auth.middleware');
const insurancePermission = require('../middleware/insurance-permission.middleware');

const router = express.Router();

// All routes require authentication
router.use(authMiddleware, insurancePermission);

// Get all motor policies
router.get('/', motorController.getAllMotorPolicies);

// Get specific motor policy
router.get('/:id', motorController.getMotorPolicyById);

// Create new motor policy
router.post('/', motorController.createMotorPolicy);

// Update motor policy
router.put('/:id', motorController.updateMotorPolicy);

// Delete motor policy
router.delete('/:id', motorController.deleteMotorPolicy);

module.exports = router;
