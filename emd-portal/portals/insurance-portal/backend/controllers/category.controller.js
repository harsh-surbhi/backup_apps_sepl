const db = require('../config/database');

class CategoryController {
  async getAllCategories(req, res) {
    try {
      const [categories] = await db.query(
        'SELECT id, name, description FROM policy_categories ORDER BY name'
      );
      res.json(categories);
    } catch (error) {
      console.error('Error fetching categories:', error);
      res.status(500).json({ error: 'Failed to fetch categories' });
    }
  }

  async getCategoryWithSubcategories(req, res) {
    try {
      const { categoryId } = req.params;
      const [subcategories] = await db.query(
        'SELECT id, name, description FROM policy_subcategories WHERE category_id = ? ORDER BY name',
        [categoryId]
      );
      res.json(subcategories);
    } catch (error) {
      console.error('Error fetching subcategories:', error);
      res.status(500).json({ error: 'Failed to fetch subcategories' });
    }
  }

  async getAllCategoriesWithSubcategories(req, res) {
    try {
      const [categories] = await db.query(`
        SELECT 
          pc.id as categoryId,
          pc.name as categoryName,
          pc.description as categoryDescription,
          ps.id as subcategoryId,
          ps.name as subcategoryName,
          ps.description as subcategoryDescription
        FROM policy_categories pc
        LEFT JOIN policy_subcategories ps ON pc.id = ps.category_id
        ORDER BY pc.name, ps.name
      `);

      // Transform flat data into nested structure
      const categoriesMap = {};
      categories.forEach(row => {
        if (!categoriesMap[row.categoryId]) {
          categoriesMap[row.categoryId] = {
            id: row.categoryId,
            name: row.categoryName,
            description: row.categoryDescription,
            subcategories: []
          };
        }
        if (row.subcategoryId) {
          categoriesMap[row.categoryId].subcategories.push({
            id: row.subcategoryId,
            name: row.subcategoryName,
            description: row.subcategoryDescription
          });
        }
      });

      const result = Object.values(categoriesMap);
      res.json(result);
    } catch (error) {
      console.error('Error fetching categories with subcategories:', error);
      res.status(500).json({ error: 'Failed to fetch categories with subcategories' });
    }
  }
}

module.exports = new CategoryController();
