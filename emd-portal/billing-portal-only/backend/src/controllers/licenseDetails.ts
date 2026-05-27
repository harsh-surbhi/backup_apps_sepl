import { Request, Response } from 'express';
import pool from '../config/database';
import { ResultSetHeader, RowDataPacket } from 'mysql2';

// Update license details for a project
export const updateLicenseDetails = async (req: Request, res: Response) => {
  try {
    const { projectId } = req.params;
    const { license_list_price, vendor_discount_percent, pricing_model, billing_frequency } = req.body;

    // Validate required fields
    if (!license_list_price || vendor_discount_percent === undefined || !pricing_model || !billing_frequency) {
      return res.status(400).json({
        success: false,
        message: 'License List Price, Vendor Discount, Pricing Model, and Billing Frequency are required',
      });
    }

    const [result] = await pool.query<ResultSetHeader>(
      `UPDATE projects 
       SET license_list_price = ?, vendor_discount_percent = ?, pricing_model = ?, billing_frequency = ?
       WHERE id = ?`,
      [license_list_price, vendor_discount_percent, pricing_model, billing_frequency, projectId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Project not found' });
    }

    res.json({ success: true, message: 'License details updated successfully' });
  } catch (error) {
    console.error('Error updating license details:', error);
    res.status(500).json({ success: false, message: 'Failed to update license details' });
  }
};

// Get billing statistics for a project
export const getBillingStats = async (req: Request, res: Response) => {
  try {
    const { projectId } = req.params;

    // Get project details
    const [projectRows] = await pool.query<RowDataPacket[]>(
      'SELECT tenure_years, tenure_months, billing_frequency FROM projects WHERE id = ?',
      [projectId]
    );

    if (projectRows.length === 0) {
      return res.status(404).json({ success: false, message: 'Project not found' });
    }

    const { tenure_years, tenure_months, billing_frequency } = projectRows[0];
    
    // Calculate total expected billing entries
    let totalBillingEntries = 0;
    const totalMonths = tenure_years * 12 + tenure_months;

    if (billing_frequency === 'Monthly') {
      totalBillingEntries = totalMonths;
    } else if (billing_frequency === 'Quarterly') {
      totalBillingEntries = Math.ceil(totalMonths / 3);
    } else if (billing_frequency === 'Yearly') {
      totalBillingEntries = Math.ceil(totalMonths / 12);
    } else if (billing_frequency === 'Perpetual') {
      totalBillingEntries = 1;
    }

    // Get billing entries
    const [billingRows] = await pool.query<RowDataPacket[]>(
      'SELECT * FROM billing_entries WHERE project_id = ? ORDER BY billing_year, billing_month',
      [projectId]
    );

    const completedBillings = billingRows.filter(
      (entry) => entry.purchase_billing > 0 || entry.sales_billing > 0
    ).length;

    const pendingBillings = totalBillingEntries - completedBillings;

    res.json({
      success: true,
      data: {
        totalBillingEntries,
        completedBillings,
        pendingBillings,
      },
    });
  } catch (error) {
    console.error('Error fetching billing stats:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch billing stats' });
  }
};

// Get all billing entries for a project
export const getBillingEntries = async (req: Request, res: Response) => {
  try {
    const { projectId } = req.params;

    const [rows] = await pool.query<RowDataPacket[]>(
      'SELECT * FROM billing_entries WHERE project_id = ? ORDER BY billing_year, billing_month',
      [projectId]
    );

    if (rows.length === 0) {
      return res.json({ success: true, data: [] });
    }

    const entryIds = rows.map((row) => Number(row.id)).filter((id) => !Number.isNaN(id));
    const placeholders = entryIds.map(() => '?').join(',');
    const [itemRows] = await pool.query<RowDataPacket[]>(
      `SELECT billing_entry_id, billing_type, project_item_id, price_entered
       FROM billing_entry_items
       WHERE billing_entry_id IN (${placeholders})`,
      entryIds
    );

    const pricesByEntry: Record<number, Record<string, Record<string, number>>> = {};
    itemRows.forEach((item) => {
      const entryId = Number(item.billing_entry_id);
      const billingType = String(item.billing_type);
      const projectItemId = String(item.project_item_id);
      const amount = Number(item.price_entered || 0);

      if (!pricesByEntry[entryId]) pricesByEntry[entryId] = {};
      if (!pricesByEntry[entryId][billingType]) pricesByEntry[entryId][billingType] = {};
      pricesByEntry[entryId][billingType][projectItemId] = amount;
    });

    const enrichedRows = rows.map((row) => ({
      ...row,
      billing_item_prices: pricesByEntry[Number(row.id)] || {},
    }));

    res.json({ success: true, data: enrichedRows });
  } catch (error) {
    console.error('Error fetching billing entries:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch billing entries' });
  }
};

// Upsert billing entry (create or update)
export const upsertBillingEntry = async (req: Request, res: Response) => {
  let connection;
  try {
    const { projectId } = req.params;
    const { billing_year, billing_month, portal_billing, purchase_billing, sales_billing, billing_type, item_prices } = req.body;

    if (!billing_year || !billing_month) {
      return res.status(400).json({
        success: false,
        message: 'Billing Year and Month are required',
      });
    }

    connection = await pool.getConnection();
    await connection.beginTransaction();

    await connection.query<ResultSetHeader>(
      `INSERT INTO billing_entries (project_id, billing_year, billing_month, portal_billing, purchase_billing, sales_billing)
       VALUES (?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
       portal_billing = VALUES(portal_billing),
       purchase_billing = VALUES(purchase_billing),
       sales_billing = VALUES(sales_billing)`,
      [projectId, billing_year, billing_month, portal_billing || 0, purchase_billing || 0, sales_billing || 0]
    );

    const [entryRows] = await connection.query<RowDataPacket[]>(
      `SELECT id FROM billing_entries
       WHERE project_id = ? AND billing_year = ? AND billing_month = ?
       LIMIT 1`,
      [projectId, billing_year, billing_month]
    );

    const billingEntryId = Number(entryRows[0]?.id);
    if (!billingEntryId) {
      throw new Error('Unable to resolve billing entry id after upsert');
    }

    const normalizedType = ['portal', 'sales', 'purchase'].includes(String(billing_type))
      ? String(billing_type)
      : null;

    if (normalizedType) {
      await connection.query<ResultSetHeader>(
        'DELETE FROM billing_entry_items WHERE billing_entry_id = ? AND billing_type = ?',
        [billingEntryId, normalizedType]
      );

      const incomingPrices = Array.isArray(item_prices) ? item_prices : [];
      const validPrices = incomingPrices
        .map((row: any) => ({
          project_item_id: Number(row?.project_item_id),
          amount: Number(row?.amount),
        }))
        .filter((row: any) => Number.isFinite(row.project_item_id) && Number.isFinite(row.amount) && row.amount >= 0);

      if (validPrices.length > 0) {
        const valuesSql = validPrices.map(() => '(?, ?, ?, ?)').join(', ');
        const values: Array<number | string> = [];
        validPrices.forEach((row: any) => {
          values.push(billingEntryId, row.project_item_id, normalizedType, row.amount);
        });

        await connection.query<ResultSetHeader>(
          `INSERT INTO billing_entry_items (billing_entry_id, project_item_id, billing_type, price_entered)
           VALUES ${valuesSql}`,
          values
        );
      }
    }

    await connection.commit();

    res.json({
      success: true,
      message: 'Billing entry saved successfully',
      data: { id: billingEntryId },
    });
  } catch (error) {
    if (connection) {
      await connection.rollback();
    }
    console.error('Error saving billing entry:', error);
    res.status(500).json({ success: false, message: 'Failed to save billing entry' });
  } finally {
    if (connection) {
      connection.release();
    }
  }
};

// Delete billing entry
export const deleteBillingEntry = async (req: Request, res: Response) => {
  try {
    const { projectId, entryId } = req.params;

    const [result] = await pool.query<ResultSetHeader>(
      'DELETE FROM billing_entries WHERE id = ? AND project_id = ?',
      [entryId, projectId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Billing entry not found' });
    }

    res.json({ success: true, message: 'Billing entry deleted successfully' });
  } catch (error) {
    console.error('Error deleting billing entry:', error);
    res.status(500).json({ success: false, message: 'Failed to delete billing entry' });
  }
};

export const deleteBillingEntryType = async (req: Request, res: Response) => {
  let connection;
  try {
    const { projectId, entryId, billingType } = req.params;
    const normalizedType = ['portal', 'sales', 'purchase'].includes(String(billingType))
      ? String(billingType)
      : null;

    if (!normalizedType) {
      return res.status(400).json({ success: false, message: 'Invalid billing type' });
    }

    connection = await pool.getConnection();
    await connection.beginTransaction();

    const [rows] = await connection.query<RowDataPacket[]>(
      'SELECT * FROM billing_entries WHERE id = ? AND project_id = ? LIMIT 1',
      [entryId, projectId]
    );

    if (rows.length === 0) {
      await connection.rollback();
      return res.status(404).json({ success: false, message: 'Billing entry not found' });
    }

    const fieldName = normalizedType === 'portal'
      ? 'portal_billing'
      : normalizedType === 'sales'
        ? 'sales_billing'
        : 'purchase_billing';

    await connection.query<ResultSetHeader>(
      `UPDATE billing_entries SET ${fieldName} = 0 WHERE id = ? AND project_id = ?`,
      [entryId, projectId]
    );

    await connection.query<ResultSetHeader>(
      'DELETE FROM billing_entry_items WHERE billing_entry_id = ? AND billing_type = ?',
      [entryId, normalizedType]
    );

    const [updatedRows] = await connection.query<RowDataPacket[]>(
      'SELECT portal_billing, sales_billing, purchase_billing FROM billing_entries WHERE id = ? AND project_id = ? LIMIT 1',
      [entryId, projectId]
    );

    const updated = updatedRows[0];
    if (updated && Number(updated.portal_billing || 0) <= 0 && Number(updated.sales_billing || 0) <= 0 && Number(updated.purchase_billing || 0) <= 0) {
      await connection.query<ResultSetHeader>(
        'DELETE FROM billing_entries WHERE id = ? AND project_id = ?',
        [entryId, projectId]
      );
    }

    await connection.commit();
    res.json({ success: true, message: `${normalizedType} billing deleted successfully` });
  } catch (error) {
    if (connection) {
      await connection.rollback();
    }
    console.error('Error deleting billing type:', error);
    res.status(500).json({ success: false, message: 'Failed to delete billing type' });
  } finally {
    if (connection) {
      connection.release();
    }
  }
};

export const getProjectInvoices = async (req: Request, res: Response) => {
  try {
    const { projectId } = req.params;
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT * FROM project_invoices
       WHERE project_id = ?
       ORDER BY billing_year, billing_month, invoice_date, id`,
      [projectId]
    );

    res.json({ success: true, data: rows });
  } catch (error) {
    console.error('Error fetching project invoices:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch project invoices' });
  }
};

export const upsertProjectInvoice = async (req: Request, res: Response) => {
  try {
    const { projectId } = req.params;
    const {
      id,
      billing_year,
      billing_month,
      invoice_reference_number,
      invoice_total_amount_excl_gst,
      invoice_type,
      invoice_date,
      description,
    } = req.body;

    if (!billing_year || !billing_month || !invoice_reference_number || invoice_total_amount_excl_gst === undefined || !invoice_type || !invoice_date) {
      return res.status(400).json({ success: false, message: 'Missing required invoice fields' });
    }

    if (!['PAYG', 'RI'].includes(String(invoice_type))) {
      return res.status(400).json({ success: false, message: 'Invalid invoice type' });
    }

    let invoiceId = Number(id || 0);

    if (invoiceId > 0) {
      const [result] = await pool.query<ResultSetHeader>(
        `UPDATE project_invoices
         SET billing_year = ?, billing_month = ?, invoice_reference_number = ?,
             invoice_total_amount_excl_gst = ?, invoice_type = ?, invoice_date = ?, description = ?,
             updated_at = CURRENT_TIMESTAMP
         WHERE id = ? AND project_id = ?`,
        [
          billing_year,
          billing_month,
          invoice_reference_number,
          invoice_total_amount_excl_gst,
          invoice_type,
          invoice_date,
          description || null,
          invoiceId,
          projectId,
        ]
      );

      if (result.affectedRows === 0) {
        return res.status(404).json({ success: false, message: 'Invoice not found' });
      }
    } else {
      const [result] = await pool.query<ResultSetHeader>(
        `INSERT INTO project_invoices (
          project_id, billing_year, billing_month, invoice_reference_number,
          invoice_total_amount_excl_gst, invoice_type, invoice_date, description
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          projectId,
          billing_year,
          billing_month,
          invoice_reference_number,
          invoice_total_amount_excl_gst,
          invoice_type,
          invoice_date,
          description || null,
        ]
      );
      invoiceId = Number(result.insertId);
    }

    const [rows] = await pool.query<RowDataPacket[]>(
      'SELECT * FROM project_invoices WHERE id = ? AND project_id = ? LIMIT 1',
      [invoiceId, projectId]
    );

    res.json({ success: true, message: 'Invoice saved successfully', data: rows[0] || null });
  } catch (error) {
    console.error('Error saving project invoice:', error);
    res.status(500).json({ success: false, message: 'Failed to save invoice' });
  }
};

export const deleteProjectInvoice = async (req: Request, res: Response) => {
  try {
    const { projectId, invoiceId } = req.params;
    const [result] = await pool.query<ResultSetHeader>(
      'DELETE FROM project_invoices WHERE id = ? AND project_id = ?',
      [invoiceId, projectId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Invoice not found' });
    }

    res.json({ success: true, message: 'Invoice deleted successfully' });
  } catch (error) {
    console.error('Error deleting project invoice:', error);
    res.status(500).json({ success: false, message: 'Failed to delete invoice' });
  }
};
