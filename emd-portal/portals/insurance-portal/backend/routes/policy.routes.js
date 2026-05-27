const express = require('express');
const router = express.Router();
const policyController = require('../controllers/policy.controller');
const authMiddleware = require('../middleware/auth.middleware');
const insurancePermission = require('../middleware/insurance-permission.middleware');

// All routes require authentication
router.use(authMiddleware, insurancePermission);

router.get('/', policyController.getAllPolicies);
router.get('/:id', policyController.getPolicyById);
router.post('/', policyController.createPolicy);
router.put('/:id', policyController.updatePolicy);
router.delete('/:id', policyController.deletePolicy);

module.exports = router;
