import { Response } from 'express';
import { executeQuery } from '../config/database';
import { AuthenticatedRequest } from '../middleware/auth';

// EMD Management
export async function listEMDs(req: AuthenticatedRequest, res: Response) {
  try {
    if (!req.user) return res.status(401).json({ error: 'Unauthorized' });

    const rows: any[] = await executeQuery(
      `SELECT * FROM emd ORDER BY expiry_date ASC`,
      []
    );

    res.json(rows);
  } catch (err) {
    console.error('Error listing EMDs:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
}

export async function getEMD(req: AuthenticatedRequest, res: Response) {
  try {
    if (!req.user) return res.status(401).json({ error: 'Unauthorized' });
    const { id } = req.params;

    const rows: any[] = await executeQuery(
      `SELECT * FROM emd WHERE id = ?`,
      [id]
    );

    if (rows.length === 0) return res.status(404).json({ error: 'EMD not found' });
    res.json(rows[0]);
  } catch (err) {
    console.error('Error getting EMD:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
}

export async function createEMD(req: AuthenticatedRequest, res: Response) {
  try {
    if (!req.user) return res.status(401).json({ error: 'Unauthorized' });
    
    const {
      title,
      project_reference_number,
      project_domain,
      value,
      created_date,
      expiry_date,
      payment_format,
      reference_number,
      issuing_bank,
      sepl_entry_number,
      remarks,
      status,
    } = req.body;

    if (!title || !project_reference_number || !project_domain || !value || !created_date || !expiry_date || !payment_format) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    // Check for duplicate reference number
    const existing: any[] = await executeQuery(
      'SELECT id FROM emd WHERE project_reference_number = ?',
      [project_reference_number]
    );

    if (existing.length > 0) {
      return res.status(400).json({ error: 'Project reference number already exists' });
    }

    // Check for duplicate title
    const existingTitle: any[] = await executeQuery(
      'SELECT id FROM emd WHERE LOWER(TRIM(title)) = LOWER(TRIM(?))',
      [title]
    );

    if (existingTitle.length > 0) {
      return res.status(400).json({ error: `An EMD entry with the title "${title}" already exists.` });
    }

    // Determine initial status - if expired and has bank/reference info, use "To Be Released"
    const initialStatus = status || 'To Be Created';

    const result: any = await executeQuery(
      `INSERT INTO emd (user_id, title, project_reference_number, project_domain, value, created_date, expiry_date, payment_format, reference_number, issuing_bank, sepl_entry_number, remarks, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [req.user.id, title, project_reference_number, project_domain, value, created_date, expiry_date, payment_format, reference_number || null, issuing_bank || null, sepl_entry_number || null, remarks || null, initialStatus]
    );

    // Log initial status
    await executeQuery(
      `INSERT INTO emd_status_history (emd_id, user_id, old_status, new_status, reason)
       VALUES (?, ?, NULL, ?, 'EMD created')`,
      [result.insertId, req.user.id, initialStatus]
    );

    // Log creation to audit trail
    await executeQuery(
      `INSERT INTO emd_audit (emd_id, user_id, user_email, user_name, action, field_name, old_value, new_value)
       VALUES (?, ?, ?, ?, 'create', 'record', 'none', 'created')`,
      [result.insertId, req.user.id, req.user.email, req.user.name]
    );

    res.status(201).json({ id: result.insertId, message: 'EMD created successfully' });
  } catch (err) {
    console.error('Error creating EMD:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
}

export async function updateEMD(req: AuthenticatedRequest, res: Response) {
  try {
    if (!req.user) return res.status(401).json({ error: 'Unauthorized' });
    const { id } = req.params;
    const { title, project_reference_number, project_domain, value, created_date, expiry_date, payment_format, reference_number, issuing_bank, sepl_entry_number, remarks, status, delivery_date, receiving_reference } = req.body;

    console.log('updateEMD received:', { id, status, delivery_date, receiving_reference, project_reference_number });

    // Get existing EMD (without user_id filter to check existence first)
    const existing: any[] = await executeQuery(
      'SELECT * FROM emd WHERE id = ?',
      [id]
    );

    if (existing.length === 0) return res.status(404).json({ error: 'EMD not found' });

    const emd = existing[0];

    // Track changes for audit trail
    const auditEntries: Array<{field: string, oldVal: any, newVal: any}> = [];

    // Normalize status names for backward compatibility and lenient matching
    const normalizeStatus = (s: string | undefined): string => {
      if (!s) return '';
      const val = s.trim().toLowerCase();
      if (val === 'in process') return 'Live EMD / ePBG';
      if (val.startsWith('live emd') || val.startsWith('live epbg') || val.includes('live emd / epbg')) return 'Live EMD / ePBG';
      if (val.startsWith('to be released')) return 'To Be Released (Expiry)';
      if (val === 'received (sepl)' || val.startsWith('received')) return 'Received (SEPL)';
      if (val === 'to be created') return 'To Be Created';
      return s.trim();
    };

    let currentStatus = normalizeStatus(emd.status);
    let newStatus = status ? normalizeStatus(status) : undefined;
    // Force canonical live status name to avoid transition mismatches
    if (newStatus && newStatus.toLowerCase().startsWith('live emd')) newStatus = 'Live EMD / ePBG';
    if (newStatus && newStatus.toLowerCase().startsWith('live epbg')) newStatus = 'Live EMD / ePBG';

    // Fallback canonical mapping in case normalizeStatus produced variants
    const canonicalize = (s: string | undefined): string | undefined => {
      if (!s) return s;
      const v = s.trim().toLowerCase();
      if (v === 'live emd' || v === 'live epbg' || v === 'live emd / epbg') return 'Live EMD / ePBG';
      if (v.startsWith('to be released')) return 'To Be Released (Expiry)';
      if (v === 'received (sepl)' || v.startsWith('received')) return 'Received (SEPL)';
      if (v === 'to be created') return 'To Be Created';
      return s;
    };

    currentStatus = canonicalize(currentStatus) || currentStatus;
    newStatus = canonicalize(newStatus) || newStatus;

    console.log('Status validation:', {
      dbStatus: emd.status,
      currentStatus,
      requestStatus: status,
      newStatus,
    });

    // Validate status transition (bidirectional allowed)
    const validTransitions: { [key: string]: string[] } = {
      'To Be Created': ['Live EMD / ePBG', 'To Be Released (Expiry)'], // Allow direct transition to To Be Released for expired EMDs
      'Live EMD / ePBG': ['To Be Created', 'To Be Released (Expiry)'],
      'Live EMD': ['To Be Created', 'To Be Released (Expiry)'],
      'Live ePBG': ['To Be Created', 'To Be Released (Expiry)'],
      'To Be Released (Expiry)': ['Live EMD / ePBG', 'Received (SEPL)'],
      'Received (SEPL)': ['To Be Released (Expiry)'],
    };

    // Only validate if status is being changed
    if (newStatus && newStatus !== currentStatus) {
      console.log('Checking transition from', currentStatus, 'to', newStatus, 'Valid transitions:', validTransitions[currentStatus]);
      if (!validTransitions[currentStatus]?.includes(newStatus)) {
        console.warn('Invalid transition detected', { currentStatus, newStatus, valid: validTransitions[currentStatus] });
        return res.status(400).json({ error: `Invalid status transition from ${currentStatus} to ${newStatus}` });
      }
    }

    // Helper function to format date for MySQL (YYYY-MM-DD)
    const formatDate = (dateValue: any): string | null => {
      if (!dateValue) return null;
      if (typeof dateValue === 'string') {
        // If already in YYYY-MM-DD format, return as is
        if (/^\d{4}-\d{2}-\d{2}$/.test(dateValue)) {
          return dateValue;
        }
        // Parse ISO format and extract date part
        const parsed = new Date(dateValue);
        if (!isNaN(parsed.getTime())) {
          return parsed.toISOString().split('T')[0];
        }
      }
      return null;
    };

    // Build update query dynamically to only update provided fields
    const updates: string[] = [];
    const values: any[] = [];

    if (title !== undefined && title !== null) {
      updates.push('title = ?');
      values.push(title);
    }
    if (project_reference_number !== undefined && project_reference_number !== null) {
      updates.push('project_reference_number = ?');
      values.push(project_reference_number);
    }
    if (project_domain !== undefined && project_domain !== null) {
      updates.push('project_domain = ?');
      values.push(project_domain);
    }
    if (value !== undefined && value !== null) {
      updates.push('value = ?');
      values.push(value);
    }
    if (created_date !== undefined && created_date !== null) {
      updates.push('created_date = ?');
      values.push(formatDate(created_date));
    }
    if (expiry_date !== undefined && expiry_date !== null) {
      updates.push('expiry_date = ?');
      values.push(formatDate(expiry_date));
    }
    if (payment_format !== undefined && payment_format !== null) {
      updates.push('payment_format = ?');
      values.push(payment_format);
    }
    if (reference_number !== undefined) {
      updates.push('reference_number = ?');
      values.push(reference_number || null);
    }
    if (issuing_bank !== undefined) {
      updates.push('issuing_bank = ?');
      values.push(issuing_bank || null);
    }
    if (sepl_entry_number !== undefined) {
      updates.push('sepl_entry_number = ?');
      values.push(sepl_entry_number || null);
    }
    if (remarks !== undefined) {
      updates.push('remarks = ?');
      values.push(remarks || null);
    }
    if (status !== undefined && status !== null) {
      updates.push('status = ?');
      values.push(newStatus);
      console.log('Status added to updates:', newStatus);
    } else {
      console.log('Status NOT added. status value:', status, 'typeof:', typeof status);
    }
    if (delivery_date !== undefined) {
      updates.push('delivery_date = ?');
      values.push(delivery_date ? formatDate(delivery_date) : null);
    }
    if (receiving_reference !== undefined) {
      updates.push('receiving_reference = ?');
      values.push(receiving_reference || null);
    }

    console.log('Final updates array:', updates);
    console.log('Final values array before adding id:', values);

    updates.push('updated_at = NOW()');

    await executeQuery(
      `UPDATE emd SET ${updates.join(', ')} WHERE id = ?`,
      [...values, id]
    );

    // Log status change
    if (status && status !== emd.status) {
      await executeQuery(
        `INSERT INTO emd_status_history (emd_id, user_id, old_status, new_status, reason)
         VALUES (?, ?, ?, ?, 'Status updated')`,
        [id, req.user.id, currentStatus, newStatus]
      );
      auditEntries.push({ field: 'status', oldVal: currentStatus, newVal: newStatus });
    }

    // Track all field changes
    const fieldsToTrack = ['title', 'project_reference_number', 'project_domain', 'value', 'created_date', 'expiry_date', 'payment_format', 'reference_number', 'issuing_bank', 'sepl_entry_number', 'remarks', 'delivery_date', 'receiving_reference'];
    fieldsToTrack.forEach(field => {
      const reqField = req.body[field];
      if (reqField !== undefined && String(reqField) !== String(emd[field])) {
        auditEntries.push({ field, oldVal: emd[field], newVal: reqField });
      }
    });

    // Insert audit entries
    for (const entry of auditEntries) {
      await executeQuery(
        `INSERT INTO emd_audit (emd_id, user_id, user_email, user_name, action, field_name, old_value, new_value)
         VALUES (?, ?, ?, ?, 'update', ?, ?, ?)`,
        [id, req.user.id, req.user.email, req.user.name, entry.field, String(entry.oldVal || ''), String(entry.newVal || '')]
      );
    }

    res.json({ message: 'EMD updated successfully' });
  } catch (err) {
    console.error('Error updating EMD:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
}

export async function deleteEMD(req: AuthenticatedRequest, res: Response) {
  try {
    if (!req.user) return res.status(401).json({ error: 'Unauthorized' });
    const { id } = req.params;

    // Check if record exists
    const rows: any[] = await executeQuery(
      'SELECT id, user_id FROM emd WHERE id = ?',
      [id]
    );

    if (rows.length === 0) return res.status(404).json({ error: 'EMD not found' });

    const emd = rows[0];

    // Log deletion to audit trail
    await executeQuery(
      `INSERT INTO emd_audit (emd_id, user_id, user_email, user_name, action, field_name, old_value, new_value)
       VALUES (?, ?, ?, ?, 'delete', 'record', 'exists', 'deleted')`,
      [id, req.user.id, req.user.email, req.user.name]
    );

    await executeQuery('DELETE FROM emd WHERE id = ?', [id]);
    res.json({ message: 'EMD deleted successfully' });
  } catch (err) {
    console.error('Error deleting EMD:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
}

export async function getEMDDashboard(req: AuthenticatedRequest, res: Response) {
  try {
    if (!req.user) return res.status(401).json({ error: 'Unauthorized' });

    const result: any[] = await executeQuery(
      `SELECT 
        status,
        COUNT(*) as count,
        SUM(value) as total_value
       FROM emd
       GROUP BY status`,
      []
    );

    const dashboard = {
      'To Be Created': { count: 0, total_value: 0 },
      'Live EMD / ePBG': { count: 0, total_value: 0 },
      'To Be Released (Expiry)': { count: 0, total_value: 0 },
      'Received (SEPL)': { count: 0, total_value: 0 },
    };

    result.forEach((row: any) => {
      // Handle both old and new status names for backward compatibility
      let statusKey = row.status;
      if (row.status === 'In Process') statusKey = 'Live EMD / ePBG';
      if (row.status === 'To Be Released') statusKey = 'To Be Released (Expiry)';
      
      if (dashboard[statusKey as keyof typeof dashboard]) {
        dashboard[statusKey as keyof typeof dashboard].count = row.count;
        dashboard[statusKey as keyof typeof dashboard].total_value = parseFloat(row.total_value || 0);
      }
    });

    res.json(dashboard);
  } catch (err) {
    console.error('Error getting EMD dashboard:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
}

// ePBG Management (Same structure as EMD)
export async function listEPBGs(req: AuthenticatedRequest, res: Response) {
  try {
    if (!req.user) return res.status(401).json({ error: 'Unauthorized' });

    const rows: any[] = await executeQuery(
      `SELECT * FROM epbg ORDER BY expiry_date ASC`,
      []
    );

    res.json(rows);
  } catch (err) {
    console.error('Error listing ePBGs:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
}

export async function getEPBG(req: AuthenticatedRequest, res: Response) {
  try {
    if (!req.user) return res.status(401).json({ error: 'Unauthorized' });
    const { id } = req.params;

    const rows: any[] = await executeQuery(
      `SELECT * FROM epbg WHERE id = ?`,
      [id]
    );

    if (rows.length === 0) return res.status(404).json({ error: 'ePBG not found' });
    res.json(rows[0]);
  } catch (err) {
    console.error('Error getting ePBG:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
}

export async function createEPBG(req: AuthenticatedRequest, res: Response) {
  try {
    if (!req.user) return res.status(401).json({ error: 'Unauthorized' });
    
    const {
      title,
      project_reference_number,
      project_domain,
      value,
      created_date,
      expiry_date,
      payment_format,
      reference_number,
      issuing_bank,
      sepl_entry_number,
      remarks,
      status,
    } = req.body;

    if (!title || !project_reference_number || !project_domain || !value || !created_date || !expiry_date || !payment_format) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    // Check for duplicate reference number
    const existing: any[] = await executeQuery(
      'SELECT id FROM epbg WHERE project_reference_number = ?',
      [project_reference_number]
    );

    if (existing.length > 0) {
      return res.status(400).json({ error: 'Project reference number already exists' });
    }

    // Check for duplicate title
    const existingTitle: any[] = await executeQuery(
      'SELECT id FROM epbg WHERE LOWER(TRIM(title)) = LOWER(TRIM(?))',
      [title]
    );

    if (existingTitle.length > 0) {
      return res.status(400).json({ error: `An ePBG entry with the title "${title}" already exists.` });
    }

    // Determine initial status - if expired and has bank/reference info, use "To Be Released"
    const initialStatus = status || 'To Be Created';

    const result: any = await executeQuery(
      `INSERT INTO epbg (user_id, title, project_reference_number, project_domain, value, created_date, expiry_date, payment_format, reference_number, issuing_bank, sepl_entry_number, remarks, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [req.user.id, title, project_reference_number, project_domain, value, created_date, expiry_date, payment_format, reference_number || null, issuing_bank || null, sepl_entry_number || null, remarks || null, initialStatus]
    );

    // Log initial status
    await executeQuery(
      `INSERT INTO epbg_status_history (epbg_id, user_id, old_status, new_status, reason)
       VALUES (?, ?, NULL, ?, 'ePBG created')`,
      [result.insertId, req.user.id, initialStatus]
    );

    // Log creation to audit trail
    await executeQuery(
      `INSERT INTO epbg_audit (epbg_id, user_id, user_email, user_name, action, field_name, old_value, new_value)
       VALUES (?, ?, ?, ?, 'create', 'record', 'none', 'created')`,
      [result.insertId, req.user.id, req.user.email, req.user.name]
    );

    res.status(201).json({ id: result.insertId, message: 'ePBG created successfully' });
  } catch (err) {
    console.error('Error creating ePBG:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
}

export async function updateEPBG(req: AuthenticatedRequest, res: Response) {
  try {
    if (!req.user) return res.status(401).json({ error: 'Unauthorized' });
    const { id } = req.params;
    const { title, project_reference_number, project_domain, value, created_date, expiry_date, payment_format, reference_number, issuing_bank, sepl_entry_number, remarks, status, delivery_date, receiving_reference } = req.body;
    console.log('=== EMD UPDATE REQUEST ===');
    console.log('ID:', id);
    console.log('Received status:', status);
    console.log('Full body:', JSON.stringify(req.body, null, 2));
    // Get existing ePBG (without user_id filter to check existence first)
    const existing: any[] = await executeQuery(
      'SELECT * FROM epbg WHERE id = ?',
      [id]
    );

    if (existing.length === 0) return res.status(404).json({ error: 'ePBG not found' });

    const epbg = existing[0];

    // Track changes for audit trail
    const auditEntries: Array<{field: string, oldVal: any, newVal: any}> = [];

    // Normalize status names for backward compatibility and lenient matching
    const normalizeStatus = (s: string | undefined): string => {
      if (!s) return '';
      const val = s.trim().toLowerCase();
      if (val === 'in process') return 'Live EMD / ePBG';
      if (val.startsWith('live emd') || val.startsWith('live epbg') || val.includes('live emd / epbg')) return 'Live EMD / ePBG';
      if (val.startsWith('to be released')) return 'To Be Released (Expiry)';
      if (val === 'received (sepl)' || val.startsWith('received')) return 'Received (SEPL)';
      if (val === 'to be created') return 'To Be Created';
      return s.trim();
    };

    const canonicalize = (s: string | undefined): string | undefined => {
      if (!s) return s;
      const v = s.trim().toLowerCase();
      if (v === 'live emd' || v === 'live epbg' || v === 'live emd / epbg') return 'Live EMD / ePBG';
      if (v.startsWith('to be released')) return 'To Be Released (Expiry)';
      if (v === 'received (sepl)' || v.startsWith('received')) return 'Received (SEPL)';
      if (v === 'to be created') return 'To Be Created';
      return s;
    };

    let currentStatus = normalizeStatus(epbg.status);
    let newStatus = status ? normalizeStatus(status) : undefined;
    if (newStatus && newStatus.toLowerCase().startsWith('live emd')) newStatus = 'Live EMD / ePBG';
    if (newStatus && newStatus.toLowerCase().startsWith('live epbg')) newStatus = 'Live EMD / ePBG';
    currentStatus = canonicalize(currentStatus) || currentStatus;
    newStatus = canonicalize(newStatus) || newStatus;

    console.log('ePBG Status validation:', { dbStatus: epbg.status, currentStatus, requestStatus: status, newStatus });

    const validTransitions: { [key: string]: string[] } = {
      'To Be Created': ['Live EMD / ePBG', 'To Be Released (Expiry)'], // Allow direct transition to To Be Released for expired ePBGs
      'Live EMD / ePBG': ['To Be Created', 'To Be Released (Expiry)'],
      'Live EMD': ['To Be Created', 'To Be Released (Expiry)'],
      'Live ePBG': ['To Be Created', 'To Be Released (Expiry)'],
      'To Be Released (Expiry)': ['Live EMD / ePBG', 'Received (SEPL)'],
      'Received (SEPL)': ['To Be Released (Expiry)'],
    };

    // Only validate if status is being changed
    if (newStatus && newStatus !== currentStatus) {
      console.log('Checking transition from', currentStatus, 'to', newStatus, 'Valid transitions:', validTransitions[currentStatus]);
      if (!validTransitions[currentStatus]?.includes(newStatus)) {
        console.warn('Invalid transition detected (ePBG)', { currentStatus, newStatus, valid: validTransitions[currentStatus] });
        return res.status(400).json({ error: `Invalid status transition from ${currentStatus} to ${newStatus}` });
      }
    }

    // Helper function to format date for MySQL (YYYY-MM-DD)
    const formatDate = (dateValue: any): string | null => {
      if (!dateValue) return null;
      if (typeof dateValue === 'string') {
        // If already in YYYY-MM-DD format, return as is
        if (/^\d{4}-\d{2}-\d{2}$/.test(dateValue)) {
          return dateValue;
        }
        // Parse ISO format and extract date part
        const parsed = new Date(dateValue);
        if (!isNaN(parsed.getTime())) {
          return parsed.toISOString().split('T')[0];
        }
      }
      return null;
    };

    // Build update query dynamically to only update provided fields
    const updates: string[] = ['updated_at = NOW()'];
    const values: any[] = [];

    if (title !== undefined && title !== null) {
      updates.push('title = ?');
      values.push(title);
    }
    if (project_reference_number !== undefined && project_reference_number !== null) {
      updates.push('project_reference_number = ?');
      values.push(project_reference_number);
    }
    if (project_domain !== undefined && project_domain !== null) {
      updates.push('project_domain = ?');
      values.push(project_domain);
    }
    if (value !== undefined && value !== null) {
      updates.push('value = ?');
      values.push(value);
    }
    if (created_date !== undefined && created_date !== null) {
      updates.push('created_date = ?');
      values.push(formatDate(created_date));
    }
    if (expiry_date !== undefined && expiry_date !== null) {
      updates.push('expiry_date = ?');
      values.push(formatDate(expiry_date));
    }
    if (payment_format !== undefined && payment_format !== null) {
      updates.push('payment_format = ?');
      values.push(payment_format);
    }
    if (reference_number !== undefined) {
      updates.push('reference_number = ?');
      values.push(reference_number || null);
    }
    if (issuing_bank !== undefined) {
      updates.push('issuing_bank = ?');
      values.push(issuing_bank || null);
    }
    if (sepl_entry_number !== undefined) {
      updates.push('sepl_entry_number = ?');
      values.push(sepl_entry_number || null);
    }
    if (remarks !== undefined) {
      updates.push('remarks = ?');
      values.push(remarks || null);
    }
    if (status !== undefined && status !== null) {
      updates.push('status = ?');
      values.push(newStatus);
    }
    if (delivery_date !== undefined) {
      updates.push('delivery_date = ?');
      values.push(delivery_date ? formatDate(delivery_date) : null);
    }
    if (receiving_reference !== undefined) {
      updates.push('receiving_reference = ?');
      values.push(receiving_reference || null);
    }

    updates.push('updated_at = NOW()');

    await executeQuery(
      `UPDATE epbg SET ${updates.join(', ')} WHERE id = ?`,
      [...values, id]
    );

    if (status && status !== epbg.status) {
      await executeQuery(
        `INSERT INTO epbg_status_history (epbg_id, user_id, old_status, new_status, reason)
         VALUES (?, ?, ?, ?, 'Status updated')`,
        [id, req.user.id, currentStatus, newStatus]
      );
      auditEntries.push({ field: 'status', oldVal: currentStatus, newVal: newStatus });
    }

    // Track all field changes
    const fieldsToTrack = ['title', 'project_reference_number', 'project_domain', 'value', 'created_date', 'expiry_date', 'payment_format', 'reference_number', 'issuing_bank', 'sepl_entry_number', 'remarks', 'delivery_date', 'receiving_reference'];
    fieldsToTrack.forEach(field => {
      const reqField = req.body[field];
      if (reqField !== undefined && String(reqField) !== String(epbg[field])) {
        auditEntries.push({ field, oldVal: epbg[field], newVal: reqField });
      }
    });

    // Insert audit entries
    for (const entry of auditEntries) {
      await executeQuery(
        `INSERT INTO epbg_audit (epbg_id, user_id, user_email, user_name, action, field_name, old_value, new_value)
         VALUES (?, ?, ?, ?, 'update', ?, ?, ?)`,
        [id, req.user.id, req.user.email, req.user.name, entry.field, String(entry.oldVal || ''), String(entry.newVal || '')]
      );
    }

    res.json({ message: 'ePBG updated successfully' });
  } catch (err) {
    console.error('Error updating ePBG:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
}

export async function deleteEPBG(req: AuthenticatedRequest, res: Response) {
  try {
    if (!req.user) return res.status(401).json({ error: 'Unauthorized' });
    const { id } = req.params;

    // Check if record exists
    const rows: any[] = await executeQuery(
      'SELECT id, user_id FROM epbg WHERE id = ?',
      [id]
    );

    if (rows.length === 0) return res.status(404).json({ error: 'ePBG not found' });

    const epbg = rows[0];

    // Log deletion to audit trail
    await executeQuery(
      `INSERT INTO epbg_audit (epbg_id, user_id, user_email, user_name, action, field_name, old_value, new_value)
       VALUES (?, ?, ?, ?, 'delete', 'record', 'exists', 'deleted')`,
      [id, req.user.id, req.user.email, req.user.name]
    );

    await executeQuery('DELETE FROM epbg WHERE id = ?', [id]);
    res.json({ message: 'ePBG deleted successfully' });
  } catch (err) {
    console.error('Error deleting ePBG:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
}

export async function getEPBGDashboard(req: AuthenticatedRequest, res: Response) {
  try {
    if (!req.user) return res.status(401).json({ error: 'Unauthorized' });

    const result: any[] = await executeQuery(
      `SELECT 
        status,
        COUNT(*) as count,
        SUM(value) as total_value
       FROM epbg
       GROUP BY status`,
      []
    );

    const dashboard = {
      'To Be Created': { count: 0, total_value: 0 },
      'Live EMD / ePBG': { count: 0, total_value: 0 },
      'To Be Released (Expiry)': { count: 0, total_value: 0 },
      'Received (SEPL)': { count: 0, total_value: 0 },
    };

    result.forEach((row: any) => {
      // Handle both old and new status names for backward compatibility
      let statusKey = row.status;
      if (row.status === 'In Process') statusKey = 'Live EMD / ePBG';
      if (row.status === 'To Be Released') statusKey = 'To Be Released (Expiry)';
      
      if (dashboard[statusKey as keyof typeof dashboard]) {
        dashboard[statusKey as keyof typeof dashboard].count = row.count;
        dashboard[statusKey as keyof typeof dashboard].total_value = parseFloat(row.total_value || 0);
      }
    });

    res.json(dashboard);
  } catch (err) {
    console.error('Error getting ePBG dashboard:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
}

// Get EMD audit logs
export async function getEMDAudit(req: AuthenticatedRequest, res: Response) {
  try {
    if (!req.user) return res.status(401).json({ error: 'Unauthorized' });
    const { id } = req.params;

    const logs: any[] = await executeQuery(
      `SELECT 
        ea.id,
        ea.emd_id,
        ea.user_id,
        ea.user_email,
        ea.user_name,
        ea.action,
        ea.field_name,
        ea.old_value,
        ea.new_value,
        ea.created_at
       FROM emd_audit ea
       WHERE ea.emd_id = ?
       ORDER BY ea.created_at DESC`,
      [id]
    );

    res.json(logs);
  } catch (err) {
    console.error('Error getting EMD audit logs:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
}

// Get ePBG audit logs
export async function getEPBGAudit(req: AuthenticatedRequest, res: Response) {
  try {
    if (!req.user) return res.status(401).json({ error: 'Unauthorized' });
    const { id } = req.params;

    const logs: any[] = await executeQuery(
      `SELECT 
        ea.id,
        ea.epbg_id,
        ea.user_id,
        ea.user_email,
        ea.user_name,
        ea.action,
        ea.field_name,
        ea.old_value,
        ea.new_value,
        ea.created_at
       FROM epbg_audit ea
       WHERE ea.epbg_id = ?
       ORDER BY ea.created_at DESC`,
      [id]
    );

    res.json(logs);
  } catch (err) {
    console.error('Error getting ePBG audit logs:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
}
