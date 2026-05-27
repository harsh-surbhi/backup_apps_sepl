import { Request, Response } from 'express';
import pool from '../config/database';
import { ResultSetHeader, RowDataPacket } from 'mysql2';

interface SalesHeader {
  id: number;
  project_id: number;
  header_name: string;
  quantity: number;
  description: string | null;
  display_order: number;
  is_expanded: boolean;
  created_at: Date;
  updated_at: Date;
}

// Get all sales headers for a project
export const listSalesHeaders = async (req: Request, res: Response) => {
  try {
    const { projectId } = req.params;
    const [rows] = await pool.query<(SalesHeader & RowDataPacket)[]>(
      'SELECT * FROM sales_headers WHERE project_id = ? ORDER BY display_order, id',
      [projectId]
    );
    res.json({ data: rows });
  } catch (error) {
    console.error('Error listing sales headers:', error);
    res.status(500).json({ error: 'Failed to list sales headers' });
  }
};

// Create a sales header
export const createSalesHeader = async (req: Request, res: Response) => {
  try {
    const { projectId } = req.params;
    const { header_name, quantity, description, display_order } = req.body;

    if (!header_name || !quantity) {
      return res.status(400).json({ error: 'Header name and quantity are required' });
    }

    const [result] = await pool.query<ResultSetHeader>(
      `INSERT INTO sales_headers (project_id, header_name, quantity, description, display_order) 
       VALUES (?, ?, ?, ?, ?)`,
      [projectId, header_name, quantity, description || null, display_order || 0]
    );

    const [newHeader] = await pool.query<(SalesHeader & RowDataPacket)[]>(
      'SELECT * FROM sales_headers WHERE id = ?',
      [result.insertId]
    );

    res.status(201).json({ data: newHeader[0] });
  } catch (error) {
    console.error('Error creating sales header:', error);
    res.status(500).json({ error: 'Failed to create sales header' });
  }
};

// Update a sales header
export const updateSalesHeader = async (req: Request, res: Response) => {
  try {
    const { projectId, headerId } = req.params;
    const { header_name, quantity, description, display_order, is_expanded } = req.body;

    const updates: string[] = [];
    const values: any[] = [];

    if (header_name !== undefined) {
      updates.push('header_name = ?');
      values.push(header_name);
    }
    if (quantity !== undefined) {
      updates.push('quantity = ?');
      values.push(quantity);
    }
    if (description !== undefined) {
      updates.push('description = ?');
      values.push(description);
    }
    if (display_order !== undefined) {
      updates.push('display_order = ?');
      values.push(display_order);
    }
    if (is_expanded !== undefined) {
      updates.push('is_expanded = ?');
      values.push(is_expanded);
    }

    if (updates.length === 0) {
      return res.status(400).json({ error: 'No fields to update' });
    }

    values.push(headerId, projectId);

    await pool.query(
      `UPDATE sales_headers SET ${updates.join(', ')} WHERE id = ? AND project_id = ?`,
      values
    );

    const [updated] = await pool.query<(SalesHeader & RowDataPacket)[]>(
      'SELECT * FROM sales_headers WHERE id = ? AND project_id = ?',
      [headerId, projectId]
    );

    if (updated.length === 0) {
      return res.status(404).json({ error: 'Sales header not found' });
    }

    res.json({ data: updated[0] });
  } catch (error) {
    console.error('Error updating sales header:', error);
    res.status(500).json({ error: 'Failed to update sales header' });
  }
};

// Delete a sales header
export const deleteSalesHeader = async (req: Request, res: Response) => {
  try {
    const { projectId, headerId } = req.params;

    const [result] = await pool.query<ResultSetHeader>(
      'DELETE FROM sales_headers WHERE id = ? AND project_id = ?',
      [headerId, projectId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Sales header not found' });
    }

    res.json({ message: 'Sales header deleted successfully' });
  } catch (error) {
    console.error('Error deleting sales header:', error);
    res.status(500).json({ error: 'Failed to delete sales header' });
  }
};
