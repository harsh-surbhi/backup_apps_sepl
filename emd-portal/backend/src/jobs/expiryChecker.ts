import cron from 'node-cron';
import { executeQuery } from '../config/database';
import { sendProductExpiryReminderEmail } from '../services/azureEmail';

export function startExpiryCheckJob() {
  // Run every day at 9 AM
  cron.schedule('0 9 * * *', async () => {
    console.log('Starting expiry check job...');
    try {
      const query = `
        SELECT 
          p.id,
          p.name,
          p.vendor,
          p.purchase_date,
          p.expiry_date,
          p.price,
          p.notes,
          p.user_id,
          GROUP_CONCAT(n.email) as notification_emails,
          DATEDIFF(DATE(p.expiry_date), CURDATE()) as days_remaining
        FROM products p
        LEFT JOIN notification_emails n ON p.id = n.product_id
        WHERE 
          DATEDIFF(DATE(p.expiry_date), CURDATE()) = 7
        GROUP BY p.id
      `;

      const expiringProducts: any[] = await executeQuery(query);

      for (const product of expiringProducts) {
        if (product.notification_emails) {
          const emails = product.notification_emails.split(',');
          const daysRemaining = product.days_remaining;

          await sendProductExpiryReminderEmail(
            emails,
            {
              productId: Number(product.id),
              productName: product.name,
              vendor: product.vendor || null,
              purchaseDate: product.purchase_date ? new Date(product.purchase_date).toLocaleDateString() : null,
              expiryDate: new Date(product.expiry_date).toLocaleDateString(),
              price: product.price != null ? Number(product.price) : null,
              notes: product.notes || null,
            },
            daysRemaining
          );

          // Log notification
          await executeQuery(
            'INSERT INTO notifications (user_id, product_id, status, created_at) VALUES (?, ?, "sent", NOW())',
            [product.user_id, product.id]
          );
        }
      }

      console.log(`✓ Expiry check job completed. Processed ${expiringProducts.length} products.`);
    } catch (error) {
      console.error('✗ Error in expiry check job:', error);
    }
  });

  console.log('✓ Expiry check job scheduled (runs daily at 9 AM)');
}

export function startCleanupJob() {
  // Clean up old notifications every week
  cron.schedule('0 2 * * 0', async () => {
    console.log('Starting cleanup job...');
    try {
      const result: any = await executeQuery(
        'DELETE FROM notifications WHERE created_at < DATE_SUB(NOW(), INTERVAL 90 DAY)'
      );
      console.log(`✓ Cleanup job completed. Deleted ${result.affectedRows || 0} old notifications.`);
    } catch (error) {
      console.error('✗ Error in cleanup job:', error);
    }
  });

  console.log('✓ Cleanup job scheduled (runs weekly on Sunday at 2 AM)');
}
