const express = require('express');
const categoryController = require('../controllers/category.controller');
const authMiddleware = require('../middleware/auth.middleware');
const insurancePermission = require('../middleware/insurance-permission.middleware');

const router = express.Router();

// Public endpoints - no auth required
// Get all categories
router.get('/', categoryController.getAllCategories);

// Get all categories with their subcategories
router.get('/all-with-subcategories', categoryController.getAllCategoriesWithSubcategories);

// Protected endpoints - auth required
router.use(authMiddleware, insurancePermission);

// Get subcategories for a specific category
router.get('/:categoryId/subcategories', categoryController.getCategoryWithSubcategories);

module.exports = router;
