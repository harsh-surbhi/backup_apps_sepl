import { Request, Response } from 'express';
import pool from '../config/database';
import { ResultSetHeader, RowDataPacket } from 'mysql2';

const getCloudDiscountColumns = async (): Promise<Set<string>> => {
  const [rows] = await pool.query<RowDataPacket[]>('SHOW COLUMNS FROM cloud_discounts');
  return new Set(rows.map((r: any) => String(r.Field)));
};

const normalizeFinancialYear = (raw: string): string => {
  const value = String(raw || '').trim();
  if (!value) return value;

  const monthMap: Record<string, string> = {
    jan: '01', feb: '02', mar: '03', apr: '04', may: '05', jun: '06',
    jul: '07', aug: '08', sep: '09', oct: '10', nov: '11', dec: '12',
  };

  // Preferred compact format: YYMM-YYMM
  if (/^\d{2}\d{2}-\d{2}\d{2}$/.test(value)) {
    return value;
  }

  // Already short format: 2025-26
  if (/^\d{4}-\d{2}$/.test(value)) {
    return value;
  }

  // Long format example: "Feb 2023 - Mar 2026" -> "2302-2603"
  const long = value.match(/^([A-Za-z]{3})\s+(\d{4})\s*-\s*([A-Za-z]{3})\s+(\d{4})$/);
  if (long) {
    const fromMonth = monthMap[long[1].toLowerCase()] || '01';
    const fromYear = long[2].slice(-2);
    const toMonth = monthMap[long[3].toLowerCase()] || '12';
    const toYear = long[4].slice(-2);
    return `${fromYear}${fromMonth}-${toYear}${toMonth}`;
  }

  // Fallback long-ish values -> short year range
  const years = value.match(/\d{4}/g);
  if (years && years.length >= 2) {
    const startYear = years[0];
    const endShort = years[1].slice(-2);
    return `${startYear}-${endShort}`;
  }

  // Fallback to max column-safe length
  return value.slice(0, 9);
};

export const listDiscounts = async (req: Request, res: Response) => {
  try {
    const { projectId } = req.params;
    const columns = await getCloudDiscountColumns();
    const hasLspPartnerId = columns.has('lsp_partner_id');

    const sql = hasLspPartnerId
      ? `SELECT d.*, p.name as lsp_partner_name
         FROM cloud_discounts d
         LEFT JOIN billing_partners p ON d.lsp_partner_id = p.id
         WHERE d.project_id = ?
         ORDER BY financial_year DESC, discount_type ASC`
      : `SELECT d.*, NULL as lsp_partner_name
         FROM cloud_discounts d
         WHERE d.project_id = ?
         ORDER BY financial_year DESC, discount_type ASC`;

    const [rows] = await pool.query<RowDataPacket[]>(sql, [projectId]);
    res.json({ success: true, data: rows });
  } catch (error) {
    console.error('Error fetching discounts:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch discounts' });
  }
};

export const upsertDiscount = async (req: Request, res: Response) => {
  try {
    const { projectId } = req.params;
    const { discount_type, financial_year, discount_percent, lsp_partner_id } = req.body;
    const normalizedFinancialYear = normalizeFinancialYear(financial_year);
    if (!discount_type || !financial_year || discount_percent === undefined) {
      return res.status(400).json({ success: false, message: 'Type, Financial Year and Discount % are required' });
    }
    const columns = await getCloudDiscountColumns();
    const hasLspPartnerId = columns.has('lsp_partner_id');

    const insertColumns = ['project_id', 'discount_type', 'financial_year', 'discount_percent'];
    const values: any[] = [projectId, discount_type, normalizedFinancialYear, discount_percent];

    if (hasLspPartnerId) {
      insertColumns.push('lsp_partner_id');
      values.push(lsp_partner_id || null);
    }

    const placeholders = insertColumns.map(() => '?').join(', ');
    const updateClause = hasLspPartnerId
      ? 'discount_percent = VALUES(discount_percent), lsp_partner_id = VALUES(lsp_partner_id)'
      : 'discount_percent = VALUES(discount_percent)';

    const [result] = await pool.query<ResultSetHeader>(
      `INSERT INTO cloud_discounts (${insertColumns.join(', ')})
       VALUES (${placeholders})
       ON DUPLICATE KEY UPDATE ${updateClause}`,
      values
    );
    res.json({ success: true, message: 'Discount saved successfully', data: { id: result.insertId } });
  } catch (error) {
    console.error('Error saving discount:', error);
    res.status(500).json({ success: false, message: 'Failed to save discount' });
  }
};

export const deleteDiscount = async (req: Request, res: Response) => {
  try {
    const { projectId, id } = req.params;
    const [result] = await pool.query<ResultSetHeader>(
      'DELETE FROM cloud_discounts WHERE id = ? AND project_id = ?',
      [id, projectId]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Discount not found' });
    }
    res.json({ success: true, message: 'Discount deleted successfully' });
  } catch (error) {
    console.error('Error deleting discount:', error);
    res.status(500).json({ success: false, message: 'Failed to delete discount' });
  }
};
