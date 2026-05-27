import { Request, Response } from 'express';
import pool from '../config/database';
import { ResultSetHeader, RowDataPacket } from 'mysql2';

interface ProjectItem {
  id: number;
  sales_header_id: number;
  project_id: number;
  product: string;
  type?: string;
  distributor?: string;
  quoted_price?: number;
  unit_measure?: string;
  quantity: number;
  model?: string;
  deployed_on?: string;
  status?: string;
  deactivation_date?: string;
  discovery_status?: string;
  purchase_header?: string;
  description?: string;
  resource_id?: string;
  is_active: boolean;
}

// Get all project items for a sales header
export const listProjectItems = async (req: Request, res: Response) => {
  try {
    const { projectId, headerId } = req.params;
    const [rows] = await pool.query<(ProjectItem & RowDataPacket)[]>(
      'SELECT * FROM project_items WHERE project_id = ? AND sales_header_id = ? ORDER BY id',
      [projectId, headerId]
    );
    res.json({ data: rows });
  } catch (error) {
    console.error('Error listing project items:', error);
    res.status(500).json({ error: 'Failed to list project items' });
  }
};

// Create a project item
export const createProjectItem = async (req: Request, res: Response) => {
  try {
    const { projectId, headerId } = req.params;
    const { 
      product, type, distributor, quoted_price, unit_measure, quantity,
      model, deployed_on, status, deactivation_date, discovery_status,
      purchase_header, description, resource_id
    } = req.body;

    if (!product) {
      return res.status(400).json({ error: 'Product is required' });
    }

    const [result] = await pool.query<ResultSetHeader>(
      `INSERT INTO project_items (
        sales_header_id, project_id, product, type, distributor, quoted_price, 
        unit_measure, quantity, model, deployed_on, status, deactivation_date,
        discovery_status, purchase_header, description, resource_id
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        headerId, projectId, product, type, distributor, quoted_price,
        unit_measure, quantity || 1, model, deployed_on, status, deactivation_date,
        discovery_status, purchase_header, description, resource_id
      ]
    );

    const [newItem] = await pool.query<(ProjectItem & RowDataPacket)[]>(
      'SELECT * FROM project_items WHERE id = ?',
      [result.insertId]
    );

    res.status(201).json({ data: newItem[0] });
  } catch (error) {
    console.error('Error creating project item:', error);
    res.status(500).json({ error: 'Failed to create project item' });
  }
};

// Update a project item
export const updateProjectItem = async (req: Request, res: Response) => {
  try {
    const { projectId, headerId, itemId } = req.params;
    const updates: string[] = [];
    const values: any[] = [];

    const allowedFields = [
      'product', 'type', 'distributor', 'quoted_price', 'unit_measure', 'quantity',
      'model', 'deployed_on', 'status', 'deactivation_date', 'discovery_status',
      'purchase_header', 'description', 'resource_id', 'is_active'
    ];

    allowedFields.forEach(field => {
      if (req.body[field] !== undefined) {
        updates.push(`${field} = ?`);
        values.push(req.body[field]);
      }
    });

    if (updates.length === 0) {
      return res.status(400).json({ error: 'No fields to update' });
    }

    values.push(itemId, projectId, headerId);

    await pool.query(
      `UPDATE project_items SET ${updates.join(', ')} 
       WHERE id = ? AND project_id = ? AND sales_header_id = ?`,
      values
    );

    const [updated] = await pool.query<(ProjectItem & RowDataPacket)[]>(
      'SELECT * FROM project_items WHERE id = ? AND project_id = ? AND sales_header_id = ?',
      [itemId, projectId, headerId]
    );

    if (updated.length === 0) {
      return res.status(404).json({ error: 'Project item not found' });
    }

    res.json({ data: updated[0] });
  } catch (error) {
    console.error('Error updating project item:', error);
    res.status(500).json({ error: 'Failed to update project item' });
  }
};

// Delete a project item
export const deleteProjectItem = async (req: Request, res: Response) => {
  try {
    const { projectId, headerId, itemId } = req.params;

    const [result] = await pool.query<ResultSetHeader>(
      'DELETE FROM project_items WHERE id = ? AND project_id = ? AND sales_header_id = ?',
      [itemId, projectId, headerId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Project item not found' });
    }

    res.json({ message: 'Project item deleted successfully' });
  } catch (error) {
    console.error('Error deleting project item:', error);
    res.status(500).json({ error: 'Failed to delete project item' });
  }
};

// Disable/Enable a project item
export const toggleProjectItem = async (req: Request, res: Response) => {
  try {
    const { projectId, headerId, itemId } = req.params;
    const { is_active } = req.body;

    await pool.query(
      'UPDATE project_items SET is_active = ? WHERE id = ? AND project_id = ? AND sales_header_id = ?',
      [is_active, itemId, projectId, headerId]
    );

    const [updated] = await pool.query<(ProjectItem & RowDataPacket)[]>(
      'SELECT * FROM project_items WHERE id = ? AND project_id = ? AND sales_header_id = ?',
      [itemId, projectId, headerId]
    );

    res.json({ data: updated[0] });
  } catch (error) {
    console.error('Error toggling project item:', error);
    res.status(500).json({ error: 'Failed to toggle project item' });
  }
};
