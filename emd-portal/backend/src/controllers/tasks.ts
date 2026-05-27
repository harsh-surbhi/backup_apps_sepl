import { Response } from 'express';
import { executeQuery } from '../config/database';
import { AuthenticatedRequest } from '../middleware/auth';
import { sendTaskCreatedEmail, sendTaskAssignedEmail, sendBulkTaskEmails, getEmailDeliveryStatus, retryFailedEmails, logEmail } from '../services/azureEmail';

// Check if user can view all tasks (admin or has task view permission)
async function canViewAllTasks(req: AuthenticatedRequest): Promise<boolean> {
  if (!req.user) return false;
  try {
    const rows: any[] = await executeQuery(
      'SELECT is_admin, can_view_tasks FROM user_permissions WHERE user_id = ?',
      [req.user.id]
    );
    if (rows.length === 0) return false;
    const rec = rows[0];
    return (
      rec.is_admin === true ||
      rec.is_admin === 1 ||
      rec.can_view_tasks === true ||
      rec.can_view_tasks === 1
    );
  } catch (err) {
    console.error('Error checking task permissions:', err);
    return false;
  }
}

export async function listAllTasks(req: AuthenticatedRequest, res: Response) {
  try {
    if (!req.user) return res.status(401).json({ error: 'Unauthorized' });

    const allowed = await canViewAllTasks(req);
    if (!allowed) {
      return res.status(403).json({ error: 'Insufficient permissions to view all tasks' });
    }

    const rows: any[] = await executeQuery(
      `SELECT DISTINCT t.*, u.email AS owner_email, u.name AS owner_name, GROUP_CONCAT(te.email) AS emails
       FROM tasks t
       LEFT JOIN users u ON u.id = t.user_id
       LEFT JOIN task_notification_emails te ON te.task_id = t.id
       GROUP BY t.id
       ORDER BY t.due_at ASC`,
      []
    );

    const tasks = rows.map((r) => ({
      ...r,
      notification_emails: r.emails ? r.emails.split(',') : [],
    }));

    res.json(tasks);
  } catch (err) {
    console.error('Error listing all tasks:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
}

export async function listTasks(req: AuthenticatedRequest, res: Response) {
  try {
    if (!req.user) return res.status(401).json({ error: 'Unauthorized' });

    // Return tasks where user is owner OR user email is in notification list (shared)
    const rows: any[] = await executeQuery(
      `SELECT DISTINCT t.*, GROUP_CONCAT(te.email) AS emails
       FROM tasks t
       LEFT JOIN task_notification_emails te ON te.task_id = t.id
       WHERE t.user_id = ? OR te.email = ?
       GROUP BY t.id
       ORDER BY t.due_at ASC`,
      [req.user.id, req.user.email]
    );

    const tasks = rows.map((r) => ({
      ...r,
      notification_emails: r.emails ? r.emails.split(',') : [],
    }));

    res.json(tasks);
  } catch (err) {
    console.error('Error listing tasks:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
}

export async function getTask(req: AuthenticatedRequest, res: Response) {
  try {
    if (!req.user) return res.status(401).json({ error: 'Unauthorized' });
    const { id } = req.params;

    const rows: any[] = await executeQuery(
      `SELECT t.*, GROUP_CONCAT(te.email) AS emails
       FROM tasks t
       LEFT JOIN task_notification_emails te ON te.task_id = t.id
       WHERE t.id = ? AND (t.user_id = ? OR te.email = ?)
       GROUP BY t.id`,
      [id, req.user.id, req.user.email]
    );

    if (rows.length === 0) return res.status(404).json({ error: 'Task not found or not authorized' });

    const task = rows[0];
    task.notification_emails = task.emails ? task.emails.split(',') : [];
    res.json(task);
  } catch (err) {
    console.error('Error getting task:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
}

export async function createTask(req: AuthenticatedRequest, res: Response) {
  try {
    if (!req.user) return res.status(401).json({ error: 'Unauthorized' });
    const { title, description, due_at, notify, frequency, notification_emails, notification_email, severity } = req.body;

    if (!title || !due_at) return res.status(400).json({ error: 'Title and due date are required' });

    // Convert ISO datetime to MySQL format
    const formatDateTime = (dt: string) => {
      if (!dt) return null;
      try {
        const date = new Date(dt);
        const pad = (n: number) => String(n).padStart(2, '0');
        return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
      } catch {
        return dt;
      }
    };

    const formattedDueAt = formatDateTime(due_at);
    const freq = frequency || 'once';
    
    // Validate and clean notification_email
    let validNotificationEmail = null;
    if (notification_email && typeof notification_email === 'string') {
      const email = notification_email.trim();
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (emailRegex.test(email)) {
        validNotificationEmail = email;
      }
    }

    // Validate severity
    const validSeverity = ['High', 'Medium', 'Low'].includes(severity) ? severity : 'Medium';

    const result: any = await executeQuery(
      `INSERT INTO tasks (user_id, title, description, due_at, notify, frequency, notification_email, severity)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)` ,
      [req.user.id, title, description || null, formattedDueAt, notify ?? true, freq, validNotificationEmail, validSeverity]
    );

    const taskId = result.insertId;

    if (Array.isArray(notification_emails)) {
      // Clean and validate notification_emails array, remove duplicates
      const uniqueEmails = new Set<string>();
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      
      for (const email of notification_emails) {
        if (email && typeof email === 'string') {
          const cleanEmail = email.trim();
          if (emailRegex.test(cleanEmail)) {
            uniqueEmails.add(cleanEmail);
          }
        }
      }

      for (const email of uniqueEmails) {
        await executeQuery(
          'INSERT INTO task_notification_emails (task_id, email) VALUES (?, ?)',
          [taskId, email]
        );
      }
    }

    // seed notification record
    await executeQuery(
      `INSERT INTO task_notifications (task_id, user_id, status, frequency, scheduled_for)
       VALUES (?, ?, 'scheduled', ?, ?)` ,
      [taskId, req.user.id, freq, formattedDueAt]
    );

    // Send email notifications to all assigned users (both notification_email and notification_emails)
    const emailsToNotify = new Set<string>();
    if (validNotificationEmail) {
      emailsToNotify.add(validNotificationEmail);
    }
    if (Array.isArray(notification_emails)) {
      notification_emails.forEach((email: string) => {
        const cleanEmail = email?.trim();
        if (cleanEmail && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
          emailsToNotify.add(cleanEmail);
        }
      });
    }

    // Send emails asynchronously (non-blocking)
    let emailStatus: { sent: number; failed: number; details: any[] } = { sent: 0, failed: 0, details: [] };
    
    if (emailsToNotify.size > 0) {
      const taskDetails = {
        title,
        description: description || '',
        dueDate: due_at,
        severity: validSeverity,
        taskId,
        createdAt: new Date().toISOString(),
      };
      
      // Non-blocking email sending with detailed tracking
      sendBulkTaskEmails(Array.from(emailsToNotify), taskDetails, req.user.name || req.user.email, 'created', typeof req.user.id === 'string' ? parseInt(req.user.id) : req.user.id)
        .then((result) => {
          console.log(`📧 [TASK-CREATION] Email sending complete:`, {
            taskId,
            successCount: result.successCount,
            failedCount: result.failedCount,
            total: result.successCount + result.failedCount
          });
        })
        .catch((err) => {
          console.error('❌ [TASK-CREATION] Error in bulk email sending:', err);
        });
    }

    res.status(201).json({ 
      id: taskId, 
      message: 'Task created',
      emailNotification: {
        recipients: Array.from(emailsToNotify),
        status: 'queued',
        note: 'Email notifications queued for sending'
      }
    });
  } catch (err) {
    console.error('Error creating task:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
}

export async function updateTask(req: AuthenticatedRequest, res: Response) {
  try {
    if (!req.user) return res.status(401).json({ error: 'Unauthorized' });
    const { id } = req.params;
    const { title, description, due_at, notify, frequency, status, notification_emails, notification_email, severity } = req.body;

    // Convert ISO datetime to MySQL format
    const formatDateTime = (dt: string) => {
      if (!dt) return null;
      try {
        const date = new Date(dt);
        const pad = (n: number) => String(n).padStart(2, '0');
        return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
      } catch {
        return dt; // Return as-is if parsing fails
      }
    };

    // Helper to normalize dates for comparison (ignore time seconds, just compare date/hour/minute)
    const normalizeDateForComparison = (dt: string | null) => {
      if (!dt) return null;
      try {
        const date = new Date(dt);
        const pad = (n: number) => String(n).padStart(2, '0');
        return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
      } catch {
        return dt;
      }
    };

    const formattedDueAt = formatDateTime(due_at);

    // Check if user is owner OR in shared email list
    const rows: any[] = await executeQuery(
      `SELECT t.* FROM tasks t
       LEFT JOIN task_notification_emails te ON te.task_id = t.id
       WHERE t.id = ? AND (t.user_id = ? OR te.email = ?)
       LIMIT 1`,
      [id, req.user.id, req.user.email]
    );
    
    if (rows.length === 0) return res.status(404).json({ error: 'Task not found or not authorized' });

    const oldTask = rows[0];

    // Prevent editing if task is already done (only owner can change status)
    if (oldTask.status === 'done' && req.user.id !== oldTask.user_id) {
      return res.status(403).json({ error: 'Cannot edit completed task' });
    }

    // Validate and clean notification_email if provided
    let validNotificationEmail = oldTask.notification_email;
    if (notification_email !== undefined) {
      if (notification_email && typeof notification_email === 'string') {
        const email = notification_email.trim();
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        validNotificationEmail = emailRegex.test(email) ? email : null;
      } else {
        validNotificationEmail = null;
      }
    }

    // Validate severity if provided
    let validSeverity = oldTask.severity;
    if (severity !== undefined) {
      validSeverity = ['High', 'Medium', 'Low'].includes(severity) ? severity : 'Medium';
    }

    // Track what changed (only actual task fields, not email list)
    const changes: any = {};
    
    // Only track changes for fields that were explicitly provided and actually changed
    if (title !== undefined && oldTask.title !== title) {
      changes.title = { from: oldTask.title, to: title };
    }
    if (description !== undefined && oldTask.description !== description) {
      changes.description = { from: oldTask.description, to: description };
    }
    // For due_at, normalize both dates to compare (ignore seconds)
    if (due_at !== undefined && normalizeDateForComparison(oldTask.due_at) !== normalizeDateForComparison(formattedDueAt)) {
      changes.due_at = { from: oldTask.due_at, to: formattedDueAt };
    }
    if (status !== undefined && oldTask.status !== status) {
      changes.status = {
        from: oldTask.status,
        to: status,
        // Capture who performed the status change for timeline context
        updated_by: req.user.name || req.user.email,
      };
    }
    if (notify !== undefined && oldTask.notify !== notify) {
      changes.notify = { from: oldTask.notify, to: notify };
    }
    if (frequency !== undefined && oldTask.frequency !== frequency) {
      changes.frequency = { from: oldTask.frequency, to: frequency };
    }

    await executeQuery(
      `UPDATE tasks SET title = ?, description = ?, due_at = ?, notify = ?, frequency = ?, status = ?, notification_email = ?, severity = ?, updated_at = NOW()
       WHERE id = ?`,
      [title, description || null, formattedDueAt, notify ?? true, frequency || 'once', status || 'pending', validNotificationEmail, validSeverity, id]
    );

    // Log to history ONLY if actual task fields changed (not for email list changes)
    if (Object.keys(changes).length > 0) {
      await executeQuery(
        `INSERT INTO task_history (task_id, user_id, action, changed_fields) VALUES (?, ?, 'updated', ?)`,
        [id, req.user.id, JSON.stringify(changes)]
      );
    }

    // Update notification emails and track changes
    // ALWAYS process emails update - build combined email list from both notification_email (singular) and notification_emails (array)
    const allNewEmails = new Set<string>();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    
    // Add the singular notification_email if it exists
    if (validNotificationEmail && emailRegex.test(validNotificationEmail)) {
      allNewEmails.add(validNotificationEmail);
    }
    
    // Add all emails from notification_emails array
    if (Array.isArray(notification_emails)) {
      for (const email of notification_emails) {
        if (email && typeof email === 'string') {
          const cleanEmail = email.trim();
          if (emailRegex.test(cleanEmail)) {
            allNewEmails.add(cleanEmail);
          }
        }
      }
    }

    // Get old email list for comparison
    const oldEmailRows: any[] = await executeQuery(
      'SELECT email FROM task_notification_emails WHERE task_id = ?',
      [id]
    );
    const oldEmails = oldEmailRows.map(r => r.email).sort();
    const newEmails = Array.from(allNewEmails).sort();

    // Track added and removed emails
    const addedEmails = newEmails.filter(email => !oldEmails.includes(email));
    const removedEmails = oldEmails.filter(email => !newEmails.includes(email));

    // ALWAYS update the task_notification_emails table if there are changes or if emails were explicitly provided
    const emailsWereExplicitlyUpdated = notification_email !== undefined || Array.isArray(notification_emails);
    
    if (addedEmails.length > 0 || removedEmails.length > 0) {
      const emailChanges: any = {};
      if (addedEmails.length > 0) {
        emailChanges.added_users = addedEmails.join(', ');
      }
      if (removedEmails.length > 0) {
        emailChanges.removed_users = removedEmails.join(', ');
      }
      
      await executeQuery(
        `INSERT INTO task_history (task_id, user_id, action, changed_fields) VALUES (?, ?, 'collaborators_updated', ?)`,
        [id, req.user.id, JSON.stringify(emailChanges)]
      );

      // Send assignment emails ONLY to newly added users (not to existing users)
      if (addedEmails.length > 0) {
        const taskDetails = {
          title: title || oldTask.title,
          description: description || oldTask.description || '',
          dueDate: formattedDueAt || oldTask.due_at,
          severity: validSeverity || oldTask.severity,
          taskId: parseInt(id as string),
          createdAt: oldTask.created_at,
        };

        logEmail('INFO', `Sending assignment email to newly added collaborators only`, {
          taskId: id,
          newlyAddedEmails: addedEmails,
          existingUsers: oldEmails.length,
          note: 'NOT sending email to existing collaborators'
        });

        // Non-blocking email sending for newly assigned users with tracking
        sendBulkTaskEmails(addedEmails, taskDetails, req.user.name || req.user.email, 'assigned', typeof req.user.id === 'string' ? parseInt(req.user.id) : req.user.id)
          .then((result) => {
            console.log(`📧 [TASK-ASSIGNMENT] Email sending complete to NEW collaborators only:`, {
              taskId: id,
              newlyAddedCount: addedEmails.length,
              existingUsersSkipped: oldEmails.length,
              successCount: result.successCount,
              failedCount: result.failedCount,
              successRate: `${Math.round((result.successCount / addedEmails.length) * 100)}%`
            });
          })
          .catch((err) => {
            console.error('❌ [TASK-ASSIGNMENT] Error in bulk email sending:', err);
          });
      } else {
        logEmail('INFO', `Task updated but NO new collaborators added - skipping email sending`, {
          taskId: id,
          totalCollaborators: oldEmails.length,
          note: 'Existing collaborators are NOT notified'
        });
      }
    }

    // Update the task_notification_emails table with all new emails (both singular and array)
    // ONLY do this if emails were explicitly provided in the request
    if (emailsWereExplicitlyUpdated) {
      await executeQuery('DELETE FROM task_notification_emails WHERE task_id = ?', [id]);
      for (const email of newEmails) {
        await executeQuery('INSERT INTO task_notification_emails (task_id, email) VALUES (?, ?)', [id, email]);
      }
    }

    await executeQuery(
      `INSERT INTO task_notifications (task_id, user_id, status, frequency, scheduled_for)
       VALUES (?, ?, 'scheduled', ?, ?)
       ON DUPLICATE KEY UPDATE frequency = VALUES(frequency), scheduled_for = VALUES(scheduled_for)`,
      [id, req.user.id, frequency || 'once', formattedDueAt]
    );

    res.json({ 
      message: 'Task updated',
      emailNotification: Array.isArray(notification_emails) && notification_emails.length > 0 ? {
        status: 'queued',
        note: 'Assignment emails queued for newly added collaborators'
      } : undefined
    });
  } catch (err) {
    console.error('Error updating task:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
}

export async function deleteTask(req: AuthenticatedRequest, res: Response) {
  try {
    if (!req.user) return res.status(401).json({ error: 'Unauthorized' });
    const { id } = req.params;

    const rows: any[] = await executeQuery('SELECT id FROM tasks WHERE id = ? AND user_id = ?', [id, req.user.id]);
    if (rows.length === 0) return res.status(404).json({ error: 'Task not found' });

    await executeQuery('DELETE FROM tasks WHERE id = ?', [id]);
    res.json({ message: 'Task deleted' });
  } catch (err) {
    console.error('Error deleting task:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
}

export async function listTaskNotifications(req: AuthenticatedRequest, res: Response) {
  try {
    if (!req.user) return res.status(401).json({ error: 'Unauthorized' });

    const rows: any[] = await executeQuery(
      `SELECT tn.*, t.title as taskTitle, GROUP_CONCAT(te.email) AS emails
       FROM task_notifications tn
       JOIN tasks t ON t.id = tn.task_id AND t.user_id = ?
       LEFT JOIN task_notification_emails te ON te.task_id = t.id
       WHERE tn.user_id = ?
       GROUP BY tn.id
       ORDER BY tn.scheduled_for ASC`,
      [req.user.id, req.user.id]
    );

    const notifications = rows.map((r) => ({
      id: r.id,
      task_id: r.task_id,
      taskTitle: r.taskTitle,
      emails: r.emails ? r.emails.split(',') : [],
      scheduledFor: r.scheduled_for,
      frequency: r.frequency,
      status: r.status,
    }));

    res.json(notifications);
  } catch (err) {
    console.error('Error listing task notifications:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
}

export async function getTaskHistory(req: AuthenticatedRequest, res: Response) {
  try {
    if (!req.user) return res.status(401).json({ error: 'Unauthorized' });
    const { id } = req.params;

    // Verify user has access to task
    const taskRows: any[] = await executeQuery(
      `SELECT t.id FROM tasks t
       LEFT JOIN task_notification_emails te ON te.task_id = t.id
       WHERE t.id = ? AND (t.user_id = ? OR te.email = ?)
       LIMIT 1`,
      [id, req.user.id, req.user.email]
    );

    if (taskRows.length === 0) return res.status(404).json({ error: 'Task not found or not authorized' });

    const history: any[] = await executeQuery(
      `SELECT th.*, u.email, u.name
       FROM task_history th
       LEFT JOIN users u ON u.id = th.user_id
       WHERE th.task_id = ?
       ORDER BY th.created_at DESC`,
      [id]
    );

    res.json(history.map(h => ({
      ...h,
      changed_fields: typeof h.changed_fields === 'string' ? JSON.parse(h.changed_fields) : h.changed_fields
    })));
  } catch (err) {
    console.error('Error fetching task history:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
}

export async function addTaskUpdate(req: AuthenticatedRequest, res: Response) {
  try {
    if (!req.user) return res.status(401).json({ error: 'Unauthorized' });
    const { id } = req.params;
    const { comment, action = 'progress_update' } = req.body;

    if (!comment || comment.trim() === '') {
      return res.status(400).json({ error: 'Comment is required' });
    }

    // Verify user has access to task and get task status
    const taskRows: any[] = await executeQuery(
      `SELECT t.id, t.status FROM tasks t
       LEFT JOIN task_notification_emails te ON te.task_id = t.id
       WHERE t.id = ? AND (t.user_id = ? OR te.email = ?)
       LIMIT 1`,
      [id, req.user.id, req.user.email]
    );

    if (taskRows.length === 0) {
      return res.status(404).json({ error: 'Task not found or not authorized' });
    }

    // Prevent adding updates to completed tasks
    if (taskRows[0].status === 'done') {
      return res.status(403).json({ error: 'Cannot add updates to completed task. Task is submitted and locked.' });
    }

    // Add update to task history
    await executeQuery(
      `INSERT INTO task_history (task_id, user_id, action, comment) VALUES (?, ?, ?, ?)`,
      [id, req.user.id, action, comment.trim()]
    );

    // Update task's updated_at timestamp
    await executeQuery(
      `UPDATE tasks SET updated_at = NOW() WHERE id = ?`,
      [id]
    );

    res.status(201).json({ message: 'Update added successfully' });
  } catch (err) {
    console.error('Error adding task update:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
}

// Get email delivery status for a task
export async function getTaskEmailStatus(req: AuthenticatedRequest, res: Response) {
  try {
    if (!req.user) return res.status(401).json({ error: 'Unauthorized' });
    const { id } = req.params;

    // Verify user has access to this task
    const taskRows: any[] = await executeQuery(
      `SELECT t.* FROM tasks t
       LEFT JOIN task_notification_emails te ON te.task_id = t.id
       WHERE t.id = ? AND (t.user_id = ? OR te.email = ?)
       LIMIT 1`,
      [id, req.user.id, req.user.email]
    );

    if (taskRows.length === 0) {
      return res.status(404).json({ error: 'Task not found or not authorized' });
    }

    const emailStatus = await getEmailDeliveryStatus(parseInt(id as string));
    
    res.json({
      taskId: id,
      emailDeliveryStatus: emailStatus,
      summary: {
        total: emailStatus.reduce((sum: number, row: any) => sum + row.count, 0),
        sent: emailStatus.filter((row: any) => row.status === 'sent').reduce((sum: number, row: any) => sum + row.count, 0),
        failed: emailStatus.filter((row: any) => row.status === 'failed').reduce((sum: number, row: any) => sum + row.count, 0),
        pending: emailStatus.filter((row: any) => row.status === 'pending').reduce((sum: number, row: any) => sum + row.count, 0)
      }
    });
  } catch (err) {
    console.error('Error retrieving email status:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
}

// Retry failed emails for a task
export async function retryTaskEmails(req: AuthenticatedRequest, res: Response) {
  try {
    if (!req.user) return res.status(401).json({ error: 'Unauthorized' });
    const { id } = req.params;

    // Verify user is admin or owner
    const taskRows: any[] = await executeQuery(
      'SELECT * FROM tasks WHERE id = ? AND user_id = ?',
      [id, req.user.id]
    );

    if (taskRows.length === 0) {
      return res.status(403).json({ error: 'Only task owner can retry email sending' });
    }

    const retriedCount = await retryFailedEmails(parseInt(id as string), 3);
    
    res.json({
      message: 'Email retry initiated',
      taskId: id,
      retriedEmailCount: retriedCount,
      note: 'Failed emails are being retried in the background'
    });
  } catch (err) {
    console.error('Error retrying emails:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
}
