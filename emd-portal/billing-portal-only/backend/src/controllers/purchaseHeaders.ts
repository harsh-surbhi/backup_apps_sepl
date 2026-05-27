import { Request, Response } from 'express';
import pool from '../config/database';

export const getAllPurchaseHeaders = async (req: Request, res: Response) => {
  try {
    const [rows]: any = await pool.query(
      `SELECT ph.*, p.project_name 
       FROM purchase_headers ph
       LEFT JOIN projects p ON ph.project_id = p.id
       ORDER BY ph.created_at DESC`
    );
    res.json({ success: true, data: rows });
  } catch (error) {
    console.error('Error fetching purchase headers:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch purchase headers' });
  }
};

export const getPurchaseHeaderById = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const [rows]: any = await pool.query(
      `SELECT ph.*, p.project_name 
       FROM purchase_headers ph
       LEFT JOIN projects p ON ph.project_id = p.id
       WHERE ph.id = ?`,
      [id]
    );
    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Purchase header not found' });
    }
    res.json({ success: true, data: rows[0] });
  } catch (error) {
    console.error('Error fetching purchase header:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch purchase header' });
  }
};

export const createPurchaseHeader = async (req: Request, res: Response) => {
  try {
    const { header_name, project_id } = req.body;

    if (!header_name || header_name.trim() === '') {
      return res.status(400).json({ success: false, message: 'Header name is required' });
    }

    const [result]: any = await pool.query(
      'INSERT INTO purchase_headers (header_name, project_id) VALUES (?, ?)',
      [header_name.trim(), project_id || null]
    );

    res.status(201).json({
      success: true,
      data: {
        id: result.insertId,
        header_name: header_name.trim(),
        project_id: project_id || null,
      },
    });
  } catch (error: any) {
    console.error('Error creating purchase header:', error);
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({ success: false, message: 'Header name already exists' });
    }
    res.status(500).json({ success: false, message: 'Failed to create purchase header' });
  }
};

export const updatePurchaseHeader = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { header_name, project_id } = req.body;

    if (!header_name || header_name.trim() === '') {
      return res.status(400).json({ success: false, message: 'Header name is required' });
    }

    const [result]: any = await pool.query(
      'UPDATE purchase_headers SET header_name = ?, project_id = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      [header_name.trim(), project_id || null, id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Purchase header not found' });
    }

    res.json({
      success: true,
      data: {
        id,
        header_name: header_name.trim(),
        project_id: project_id || null,
      },
    });
  } catch (error: any) {
    console.error('Error updating purchase header:', error);
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({ success: false, message: 'Header name already exists' });
    }
    res.status(500).json({ success: false, message: 'Failed to update purchase header' });
  }
};

export const deletePurchaseHeader = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const [result]: any = await pool.query('DELETE FROM purchase_headers WHERE id = ?', [id]);

    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Purchase header not found' });
    }

    res.json({ success: true, message: 'Purchase header deleted successfully' });
  } catch (error) {
    console.error('Error deleting purchase header:', error);
    res.status(500).json({ success: false, message: 'Failed to delete purchase header' });
  }
};
