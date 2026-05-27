import { Request, Response } from 'express';
import pool from '../config/database';
import { ResultSetHeader, RowDataPacket } from 'mysql2';

// Get all products with OEM details
export const getAllProducts = async (req: Request, res: Response) => {
  try {
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT p.*, o.oem_name 
       FROM products p
       LEFT JOIN oems o ON p.oem_id = o.id
       ORDER BY p.product_category ASC, p.product_name ASC`
    );
    res.json({ success: true, data: rows });
  } catch (error) {
    console.error('Error fetching products:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch products' });
  }
};

// Get product by ID
export const getProductById = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT p.*, o.oem_name 
       FROM products p
       LEFT JOIN oems o ON p.oem_id = o.id
       WHERE p.id = ?`,
      [id]
    );
    
    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }
    
    res.json({ success: true, data: rows[0] });
  } catch (error) {
    console.error('Error fetching product:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch product' });
  }
};

// Create new product
export const createProduct = async (req: Request, res: Response) => {
  try {
    const { oem_id, product_category, product_type, product_name } = req.body;

    if (!oem_id || !product_category || !product_type || !product_name) {
      return res.status(400).json({ success: false, message: 'All fields are required' });
    }

    const [result] = await pool.query<ResultSetHeader>(
      `INSERT INTO products (oem_id, product_category, product_type, product_name) 
       VALUES (?, ?, ?, ?)`,
      [oem_id, product_category, product_type, product_name]
    );

    res.status(201).json({
      success: true,
      message: 'Product created successfully',
      data: { id: result.insertId },
    });
  } catch (error: any) {
    console.error('Error creating product:', error);
    res.status(500).json({ success: false, message: 'Failed to create product' });
  }
};

// Update product
export const updateProduct = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { oem_id, product_category, product_type, product_name } = req.body;

    if (!oem_id || !product_category || !product_type || !product_name) {
      return res.status(400).json({ success: false, message: 'All fields are required' });
    }

    const [result] = await pool.query<ResultSetHeader>(
      `UPDATE products 
       SET oem_id = ?, product_category = ?, product_type = ?, product_name = ?
       WHERE id = ?`,
      [oem_id, product_category, product_type, product_name, id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    res.json({ success: true, message: 'Product updated successfully' });
  } catch (error: any) {
    console.error('Error updating product:', error);
    res.status(500).json({ success: false, message: 'Failed to update product' });
  }
};

// Delete product
export const deleteProduct = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const [result] = await pool.query<ResultSetHeader>(
      'DELETE FROM products WHERE id = ?',
      [id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    res.json({ success: true, message: 'Product deleted successfully' });
  } catch (error) {
    console.error('Error deleting product:', error);
    res.status(500).json({ success: false, message: 'Failed to delete product' });
  }
};
