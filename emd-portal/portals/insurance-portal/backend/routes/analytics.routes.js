const express = require('express');
const router = express.Router();
const analyticsController = require('../controllers/analytics.controller');
const authMiddleware = require('../middleware/auth.middleware');
const insurancePermission = require('../middleware/insurance-permission.middleware');
const roleMiddleware = require('../middleware/role.middleware');

// All routes require authentication
router.use(authMiddleware, insurancePermission);

router.get('/dashboard', analyticsController.getDashboardAnalytics);
router.get('/policy-holders', analyticsController.getPolicyHolders);
router.get('/trends', roleMiddleware('admin'), analyticsController.getPolicyTrends);
router.get('/user-stats', roleMiddleware('admin'), analyticsController.getUserStats);
router.get('/policies-by-category', analyticsController.getPoliciesByCategory);
router.get('/upcoming-renewals-by-category', analyticsController.getUpcomingRenewalsByCategory);
router.get('/category-details/:category', analyticsController.getCategoryDetails);

module.exports = router;
