import { Request, Response } from 'express';
import pool from '../config/database';
import { ResultSetHeader, RowDataPacket } from 'mysql2';

type ProjectWritePayload = Record<string, any>;

const getProjectTableColumns = async (): Promise<Set<string>> => {
  const [rows] = await pool.query<RowDataPacket[]>('SHOW COLUMNS FROM projects');
  return new Set(rows.map((r: any) => String(r.Field)));
};

const buildProjectWritePayload = (body: any): ProjectWritePayload => ({
  project_name: body.project_name,
  start_date: body.start_date,
  end_date: body.end_date,
  tenure_years: body.tenure_years || 0,
  tenure_months: body.tenure_months || 0,
  project_type: body.project_type || 'License',
  billing_partner_id: body.billing_partner_id || null,
  billing_model: body.billing_model || null,
  state: body.state || null,
  city: body.city || null,
  project_reference: body.project_reference || null,
  owner_name: body.owner_name,
  owner_email: body.owner_email,
  monthly_purchasing_value: body.monthly_purchasing_value || 0,
  monthly_sales_value: body.monthly_sales_value || 0,
  license_list_price: body.license_list_price || null,
  vendor_discount_percent: body.vendor_discount_percent || null,
  pricing_model: body.pricing_model || null,
  billing_frequency: body.billing_frequency || 'Monthly',
});

// Get all projects
export const getAllProjects = async (req: Request, res: Response) => {
  try {
    const [rows] = await pool.query<RowDataPacket[]>(
      'SELECT * FROM projects ORDER BY created_at DESC'
    );
    res.json({ success: true, data: rows });
  } catch (error) {
    console.error('Error fetching projects:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch projects' });
  }
};

// Get project by ID
export const getProjectById = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const [rows] = await pool.query<RowDataPacket[]>(
      'SELECT * FROM projects WHERE id = ?',
      [id]
    );
    
    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Project not found' });
    }
    
    res.json({ success: true, data: rows[0] });
  } catch (error) {
    console.error('Error fetching project:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch project' });
  }
};

// Create new project
export const createProject = async (req: Request, res: Response) => {
  try {
    const tableColumns = await getProjectTableColumns();
    const payload = buildProjectWritePayload(req.body);
    const writeColumns = Object.keys(payload).filter((col) => tableColumns.has(col));

    if (writeColumns.length === 0) {
      return res.status(500).json({ success: false, message: 'No writable project columns found in database' });
    }

    const placeholders = writeColumns.map(() => '?').join(', ');
    const sql = `INSERT INTO projects (${writeColumns.join(', ')}) VALUES (${placeholders})`;
    const values = writeColumns.map((col) => payload[col]);

    const [result] = await pool.query<ResultSetHeader>(sql, values);

    res.status(201).json({
      success: true,
      message: 'Project created successfully',
      data: { id: result.insertId },
    });
  } catch (error) {
    console.error('Error creating project:', error);
    res.status(500).json({ success: false, message: 'Failed to create project' });
  }
};

// Update project
export const updateProject = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const tableColumns = await getProjectTableColumns();
    const payload = buildProjectWritePayload(req.body);
    const writeColumns = Object.keys(payload).filter((col) => tableColumns.has(col));

    if (writeColumns.length === 0) {
      return res.status(500).json({ success: false, message: 'No updatable project columns found in database' });
    }

    const setClause = writeColumns.map((col) => `${col} = ?`).join(', ');
    const sql = `UPDATE projects SET ${setClause} WHERE id = ?`;
    const values = [...writeColumns.map((col) => payload[col]), id];

    const [result] = await pool.query<ResultSetHeader>(sql, values);

    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Project not found' });
    }

    res.json({ success: true, message: 'Project updated successfully' });
  } catch (error) {
    console.error('Error updating project:', error);
    res.status(500).json({ success: false, message: 'Failed to update project' });
  }
};

// Delete project
export const deleteProject = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const [result] = await pool.query<ResultSetHeader>(
      'DELETE FROM projects WHERE id = ?',
      [id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Project not found' });
    }

    res.json({ success: true, message: 'Project deleted successfully' });
  } catch (error) {
    console.error('Error deleting project:', error);
    res.status(500).json({ success: false, message: 'Failed to delete project' });
  }
};
