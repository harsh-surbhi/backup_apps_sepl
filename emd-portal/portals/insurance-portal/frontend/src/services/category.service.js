import apiClient from './api';

export const categoryService = {
  getAllCategories: async () => {
    try {
      const response = await apiClient.get('/categories');
      return response.data;
    } catch (error) {
      console.error('Error fetching categories:', error);
      throw error;
    }
  },

  getCategoryWithSubcategories: async (categoryId) => {
    try {
      const response = await apiClient.get(`/categories/${categoryId}/subcategories`);
      return response.data;
    } catch (error) {
      console.error('Error fetching subcategories:', error);
      throw error;
    }
  },

  getAllCategoriesWithSubcategories: async () => {
    try {
      const response = await apiClient.get('/categories/all-with-subcategories');
      return response.data;
    } catch (error) {
      console.error('Error fetching categories with subcategories:', error);
      throw error;
    }
  }
};
