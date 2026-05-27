const express = require('express');
const router = express.Router();
const paymentController = require('../controllers/payment.controller');
const authMiddleware = require('../middleware/auth.middleware');
const insurancePermission = require('../middleware/insurance-permission.middleware');

// All routes require authentication
router.use(authMiddleware, insurancePermission);

// Get payment analytics
router.get('/analytics', paymentController.getPaymentAnalytics);

// Get payments by category summary
router.get('/category/summary/all', paymentController.getPaymentsByCategory);

// Get detailed payments for a specific category
router.get('/category/details/:categoryId', paymentController.getPaymentsByCategoryDetail);

// Get all payments
router.get('/', paymentController.getAllPayments);

// Get payments for specific policy
router.get('/policy/:policyId', paymentController.getPaymentsByPolicy);

// Create new payment
router.post('/', paymentController.createPayment);

// Update payment
router.put('/:id', paymentController.updatePayment);

// Delete payment
router.delete('/:id', paymentController.deletePayment);

module.exports = router;
