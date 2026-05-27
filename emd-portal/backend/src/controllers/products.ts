import { Response } from 'express';
import { executeQuery } from '../config/database';
import { AuthenticatedRequest } from '../middleware/auth';
import { sendProductCreatedEmail } from '../services/azureEmail';

interface Product {
  id: number;
  name: string;
  vendor: string;
  purchase_date: string;
  expiry_date: string;
  price: number;
  notes: string;
  created_at: string;
  updated_at: string;
}

export async function getProducts(req: AuthenticatedRequest, res: Response) {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    // Check if user has permission to view products
    const userCheck: any[] = await executeQuery(
      'SELECT can_view_products FROM user_permissions WHERE user_id = ?',
      [req.user.id]
    );

    if (!userCheck.length || !userCheck[0].can_view_products) {
      return res.status(403).json({ error: 'You do not have access to products' });
    }

    const { filter, search } = req.query;

    // Show products created by user OR where user's email is in notification list
    let query = `
      SELECT
        p.*,
        GROUP_CONCAT(DISTINCT n.email) as notification_emails
      FROM products p
      LEFT JOIN notification_emails n ON p.id = n.product_id
      WHERE (p.user_id = ? OR LOWER(n.email) = LOWER(?))
    `;
    const params: any[] = [req.user.id, req.user.email];

    // Apply filters
    if (filter === 'expiring-soon') {
      query += ` AND DATE_SUB(p.expiry_date, INTERVAL 30 DAY) <= NOW() AND p.expiry_date > NOW()`;
    } else if (filter === 'expired') {
      query += ` AND p.expiry_date < NOW()`;
    } else if (filter === 'active') {
      query += ` AND p.expiry_date > NOW()`;
    }

    // Apply search
    if (search) {
      query += ` AND (p.name LIKE ? OR p.vendor LIKE ?)`;
      params.push(`%${search}%`, `%${search}%`);
    }

    query += ' GROUP BY p.id ORDER BY p.created_at DESC';

    const products: any[] = await executeQuery(query, params);

    const mappedProducts = products.map((p) => ({
      ...p,
      notification_emails: p.notification_emails ? String(p.notification_emails).split(',') : [],
    }));

    res.json(mappedProducts);
  } catch (error) {
    console.error('Error fetching products:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
}

export async function getProduct(req: AuthenticatedRequest, res: Response) {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    // Check if user has permission to view products
    const userCheck: any[] = await executeQuery(
      'SELECT can_view_products FROM user_permissions WHERE user_id = ?',
      [req.user.id]
    );

    if (!userCheck.length || !userCheck[0].can_view_products) {
      return res.status(403).json({ error: 'You do not have access to products' });
    }

    const { id } = req.params;

    const products: any[] = await executeQuery(
      `SELECT p.*, GROUP_CONCAT(DISTINCT n.email) as notification_emails
       FROM products p
       LEFT JOIN notification_emails n ON p.id = n.product_id
       WHERE p.id = ?
         AND (p.user_id = ? OR p.id IN (
           SELECT ne.product_id FROM notification_emails ne WHERE LOWER(ne.email) = LOWER(?)
         ))
       GROUP BY p.id`,
      [id, req.user.id, req.user.email]
    );

    if (products.length === 0) {
      return res.status(404).json({ error: 'Product not found' });
    }

    const product = products[0];
    product.notification_emails = product.notification_emails ? product.notification_emails.split(',') : [];

    res.json(product);
  } catch (error) {
    console.error('Error fetching product:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
}

export async function createProduct(req: AuthenticatedRequest, res: Response) {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const { name, vendor, purchase_date, expiry_date, price, notes, notification_emails } = req.body;

    // Validation
    if (!name || !expiry_date) {
      return res.status(400).json({ error: 'Name and expiry date are required' });
    }

    const result: any = await executeQuery(
      'INSERT INTO products (user_id, name, vendor, purchase_date, expiry_date, price, notes) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [
        req.user.id, 
        name, 
        vendor || null, 
        purchase_date || null, 
        expiry_date, 
        price !== undefined ? price : null, 
        notes || null
      ]
    );

    const productId = result.insertId;

    // Add notification emails
    const recipients: string[] = [];
    if (notification_emails && Array.isArray(notification_emails)) {
      for (const email of notification_emails) {
        if (email && email.trim()) {
          const normalized = email.trim();
          recipients.push(normalized);
          await executeQuery(
            'INSERT INTO notification_emails (product_id, email) VALUES (?, ?)',
            [productId, normalized]
          );
        }
      }
    }

    // Create product notification record
    await executeQuery(
      `INSERT INTO product_notifications (product_id, user_id) VALUES (?, ?)`,
      [productId, req.user.id]
    );

    // Send immediate product creation email (non-blocking)
    if (recipients.length > 0) {
      sendProductCreatedEmail(recipients, {
        productId,
        productName: name,
        vendor: vendor || null,
        purchaseDate: purchase_date || null,
        expiryDate: expiry_date,
        price: price !== undefined ? Number(price) : null,
        notes: notes || null,
      }).catch((emailErr) => {
        console.error('Failed to send product-created email:', emailErr);
      });
    }

    res.status(201).json({ id: productId, message: 'Product created successfully' });
  } catch (error) {
    console.error('Error creating product:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
}

export async function updateProduct(req: AuthenticatedRequest, res: Response) {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    // Check if user has permission to modify products
    const userCheck: any[] = await executeQuery(
      'SELECT can_view_products FROM user_permissions WHERE user_id = ?',
      [req.user.id]
    );

    if (!userCheck.length || !userCheck[0].can_view_products) {
      return res.status(403).json({ error: 'You do not have access to modify products' });
    }

    const { id } = req.params;
    const { name, vendor, purchase_date, expiry_date, price, notes, notification_emails } = req.body;

    // Convert ISO date to MySQL format
    const formatDate = (dt: string) => {
      if (!dt) return null;
      try {
        const date = new Date(dt);
        const pad = (n: number) => String(n).padStart(2, '0');
        return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
      } catch {
        return dt;
      }
    };

    const formattedPurchaseDate = formatDate(purchase_date);
    const formattedExpiryDate = formatDate(expiry_date);

    // Verify product exists
    const products: any[] = await executeQuery(
      `SELECT p.* FROM products p WHERE p.id = ? LIMIT 1`,
      [id]
    );

    if (products.length === 0) {
      return res.status(404).json({ error: 'Product not found' });
    }

    // Track changes
    const oldProduct = products[0];
    const changes: any = {};
    if (oldProduct.name !== name) changes.name = { from: oldProduct.name, to: name };
    if (oldProduct.vendor !== vendor) changes.vendor = { from: oldProduct.vendor, to: vendor };
    if (oldProduct.expiry_date !== formattedExpiryDate) changes.expiry_date = { from: oldProduct.expiry_date, to: formattedExpiryDate };
    if (oldProduct.price !== price) changes.price = { from: oldProduct.price, to: price };
    if (oldProduct.notes !== notes) changes.notes = { from: oldProduct.notes, to: notes };

    // Update product
    await executeQuery(
      'UPDATE products SET name = ?, vendor = ?, purchase_date = ?, expiry_date = ?, price = ?, notes = ?, updated_at = NOW() WHERE id = ?',
      [
        name, 
        vendor || null, 
        formattedPurchaseDate || null, 
        formattedExpiryDate, 
        price !== undefined ? price : null, 
        notes || null, 
        id
      ]
    );

    // Log to history
    if (Object.keys(changes).length > 0) {
      await executeQuery(
        `INSERT INTO product_history (product_id, user_id, action, changed_fields) VALUES (?, ?, 'updated', ?)`,
        [id, req.user.id, JSON.stringify(changes)]
      );
    }

    // Update notification emails
    if (notification_emails && Array.isArray(notification_emails)) {
      await executeQuery('DELETE FROM notification_emails WHERE product_id = ?', [id]);
      for (const email of notification_emails) {
        if (email && email.trim()) {
          await executeQuery(
            'INSERT INTO notification_emails (product_id, email) VALUES (?, ?)',
            [id, email.trim()]
          );
        }
      }
    }

    // Ensure product notification record exists
    const existingNotif: any[] = await executeQuery(
      'SELECT id FROM product_notifications WHERE product_id = ? AND user_id = ?',
      [id, req.user.id]
    );
    if (existingNotif.length === 0) {
      await executeQuery(
        `INSERT INTO product_notifications (product_id, user_id) VALUES (?, ?)`,
        [id, req.user.id]
      );
    }

    res.json({ message: 'Product updated successfully' });
  } catch (error) {
    console.error('Error updating product:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
}

export async function deleteProduct(req: AuthenticatedRequest, res: Response) {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const { id } = req.params;

    // Verify ownership
    const products: any[] = await executeQuery(
      'SELECT * FROM products WHERE id = ? AND user_id = ?',
      [id, req.user.id]
    );

    if (products.length === 0) {
      return res.status(404).json({ error: 'Product not found' });
    }

    // Delete notification emails
    await executeQuery('DELETE FROM notification_emails WHERE product_id = ?', [id]);

    // Delete product
    await executeQuery('DELETE FROM products WHERE id = ?', [id]);

    res.json({ message: 'Product deleted successfully' });
  } catch (error) {
    console.error('Error deleting product:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
}

export async function getDashboardStats(req: AuthenticatedRequest, res: Response) {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const stats: any = {};

    // Total products
    const totalResult: any = await executeQuery(
      'SELECT COUNT(*) as count FROM products WHERE user_id = ?',
      [req.user.id]
    );
    stats.totalProducts = totalResult[0].count;

    // Expiring soon (within 30 days)
    const expiringResult: any = await executeQuery(
      'SELECT COUNT(*) as count FROM products WHERE user_id = ? AND DATE_SUB(expiry_date, INTERVAL 30 DAY) <= NOW() AND expiry_date > NOW()',
      [req.user.id]
    );
    stats.expiringProducts = expiringResult[0].count;

    // Expired products
    const expiredResult: any = await executeQuery(
      'SELECT COUNT(*) as count FROM products WHERE user_id = ? AND expiry_date < NOW()',
      [req.user.id]
    );
    stats.expiredProducts = expiredResult[0].count;

    // Active notifications
    const notificationResult: any = await executeQuery(
      'SELECT COUNT(*) as count FROM notifications WHERE user_id = ? AND status = "pending"',
      [req.user.id]
    );
    stats.activeNotifications = notificationResult[0].count;

    res.json(stats);
  } catch (error) {
    console.error('Error fetching dashboard stats:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
}
export async function getProductHistory(req: AuthenticatedRequest, res: Response) {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    const { id } = req.params;

    // Verify user has access to product
    const productRows: any[] = await executeQuery(
      `SELECT p.id FROM products p
       LEFT JOIN notification_emails n ON p.id = n.product_id
       WHERE p.id = ? AND (p.user_id = ? OR n.email = ?)
       LIMIT 1`,
      [id, req.user.id, req.user.email]
    );

    if (productRows.length === 0) return res.status(404).json({ error: 'Product not found or not authorized' });

    const history: any[] = await executeQuery(
      `SELECT ph.*, u.email, u.name
       FROM product_history ph
       LEFT JOIN users u ON u.id = ph.user_id
       WHERE ph.product_id = ?
       ORDER BY ph.created_at DESC`,
      [id]
    );

    res.json(history.map(h => ({
      ...h,
      changed_fields: typeof h.changed_fields === 'string' ? JSON.parse(h.changed_fields) : h.changed_fields
    })));
  } catch (err) {
    console.error('Error fetching product history:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
}