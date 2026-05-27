import { Request, Response } from 'express';
import pool from '../config/database';
import { ResultSetHeader, RowDataPacket } from 'mysql2';

// Get all OEMs
export const getAllOEMs = async (req: Request, res: Response) => {
  try {
    const [rows] = await pool.query<RowDataPacket[]>(
      'SELECT * FROM oems ORDER BY oem_name ASC'
    );
    res.json({ success: true, data: rows });
  } catch (error) {
    console.error('Error fetching OEMs:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch OEMs' });
  }
};

// Get OEM by ID
export const getOEMById = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const [rows] = await pool.query<RowDataPacket[]>(
      'SELECT * FROM oems WHERE id = ?',
      [id]
    );
    
    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'OEM not found' });
    }
    
    res.json({ success: true, data: rows[0] });
  } catch (error) {
    console.error('Error fetching OEM:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch OEM' });
  }
};

// Create new OEM
export const createOEM = async (req: Request, res: Response) => {
  try {
    const { oem_name, partnership_status } = req.body;

    const [result] = await pool.query<ResultSetHeader>(
      'INSERT INTO oems (oem_name, partnership_status) VALUES (?, ?)',
      [oem_name, partnership_status || 'Active']
    );

    res.status(201).json({
      success: true,
      message: 'OEM created successfully',
      data: { id: result.insertId },
    });
  } catch (error: any) {
    console.error('Error creating OEM:', error);
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({ success: false, message: 'OEM name already exists' });
    }
    res.status(500).json({ success: false, message: 'Failed to create OEM' });
  }
};

// Update OEM
export const updateOEM = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { oem_name, partnership_status } = req.body;

    const [result] = await pool.query<ResultSetHeader>(
      'UPDATE oems SET oem_name = ?, partnership_status = ? WHERE id = ?',
      [oem_name, partnership_status, id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'OEM not found' });
    }

    res.json({ success: true, message: 'OEM updated successfully' });
  } catch (error: any) {
    console.error('Error updating OEM:', error);
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({ success: false, message: 'OEM name already exists' });
    }
    res.status(500).json({ success: false, message: 'Failed to update OEM' });
  }
};

// Delete OEM
export const deleteOEM = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const [result] = await pool.query<ResultSetHeader>(
      'DELETE FROM oems WHERE id = ?',
      [id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'OEM not found' });
    }

    res.json({ success: true, message: 'OEM deleted successfully' });
  } catch (error) {
    console.error('Error deleting OEM:', error);
    res.status(500).json({ success: false, message: 'Failed to delete OEM' });
  }
};
