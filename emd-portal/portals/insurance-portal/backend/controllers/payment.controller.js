const db = require('../config/database');

const VALID_FILTERS = new Set(['7_DAYS', 'LAST_MONTH', 'MONTHLY', 'QUARTERLY', 'YEARLY', 'CUSTOM']);

const toDateOnlyString = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const parseCustomDate = (value) => {
  if (!value) return null;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return null;
  parsed.setHours(0, 0, 0, 0);
  return parsed;
};

const resolveDateFilter = (query = {}) => {
  const selectedFilter = String(query.filter || '7_DAYS').toUpperCase();
  const filter = VALID_FILTERS.has(selectedFilter) ? selectedFilter : '7_DAYS';

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  let startDate = new Date(today);
  let endDate = new Date(today);

  if (filter === '7_DAYS') {
    startDate.setDate(today.getDate() - 6);
  } else if (filter === 'LAST_MONTH') {
    startDate = new Date(today.getFullYear(), today.getMonth() - 1, 1);
    endDate = new Date(today.getFullYear(), today.getMonth(), 0);
  } else if (filter === 'MONTHLY') {
    startDate = new Date(today.getFullYear(), today.getMonth(), 1);
    endDate = new Date(today.getFullYear(), today.getMonth() + 1, 0);
  } else if (filter === 'QUARTERLY') {
    const quarterStartMonth = Math.floor(today.getMonth() / 3) * 3;
    startDate = new Date(today.getFullYear(), quarterStartMonth, 1);
    endDate = new Date(today.getFullYear(), quarterStartMonth + 3, 0);
  } else if (filter === 'YEARLY') {
    startDate = new Date(today.getFullYear(), 0, 1);
    endDate = new Date(today.getFullYear(), 11, 31);
  } else if (filter === 'CUSTOM') {
    const parsedFrom = parseCustomDate(query.fromDate);
    const parsedTo = parseCustomDate(query.toDate);

    if (!parsedFrom || !parsedTo) {
      return { error: 'From Date and To Date are required for custom filter.' };
    }

    if (parsedFrom > parsedTo) {
      return { error: 'From Date cannot be after To Date.' };
    }

    startDate = parsedFrom;
    endDate = parsedTo;
  }

  return {
    filter,
    startDate: toDateOnlyString(startDate),
    endDate: toDateOnlyString(endDate),
    error: null
  };
};

class PaymentController {
  // Get all payments for a policy
  async getPaymentsByPolicy(req, res) {
    try {
      const { policyId } = req.params;
      const userId = req.user.id;
      const isAdmin = req.user.role === 'admin';
      const familyGroupId = req.user.familyGroupId;

      // First verify the policy belongs to the user's family
      const [policyCheck] = await db.query(
        `SELECT p.id FROM insurance_policies p
         JOIN users u ON p.user_id = u.id
         WHERE p.id = ? AND u.family_group_id = ?`,
        [policyId, familyGroupId]
      );

      if (policyCheck.length === 0) {
        return res.status(404).json({ error: 'Policy not found' });
      }

      // Get payment history
      const [payments] = await db.query(
        `SELECT ph.*, p.policy_number, p.policy_type, ph.payment_type
         FROM payment_history ph
         JOIN insurance_policies p ON ph.policy_id = p.id
         WHERE ph.policy_id = ?
         ORDER BY ph.payment_date DESC`,
        [policyId]
      );

      res.json(payments);
    } catch (error) {
      console.error('Error fetching payments:', error);
      res.status(500).json({ error: 'Failed to fetch payment history' });
    }
  }

  // Get all payments for user or family
  async getAllPayments(req, res) {
    try {
      const hasDateFilter = Boolean(req.query?.filter);
      let startDate;
      let endDate;

      if (hasDateFilter) {
        const resolved = resolveDateFilter(req.query);
        if (resolved.error) {
          return res.status(400).json({ error: resolved.error });
        }
        startDate = resolved.startDate;
        endDate = resolved.endDate;
      }

      const userId = req.user.id;
      const isAdmin = req.user.role === 'admin';
      const familyGroupId = req.user.familyGroupId;

      const useFamilyScope = Boolean(familyGroupId);
      const whereClauseAdmin = 'u.family_group_id = ?';
      const whereClauseUser = 'p.user_id = ?';
      const whereClause = (isAdmin && useFamilyScope) ? whereClauseAdmin : whereClauseUser;
      const whereValue = (isAdmin && useFamilyScope) ? familyGroupId : userId;
      const dateClause = hasDateFilter ? ' AND DATE(ph.payment_date) BETWEEN ? AND ?' : '';
      const queryParams = hasDateFilter ? [whereValue, startDate, endDate] : [whereValue];

      const [payments] = await db.query(
        `SELECT 
           ph.id,
           ph.policy_id,
           ph.policy_source,
           ph.amount,
           ph.payment_date,
           ph.payment_mode,
           ph.transaction_id,
           ph.account_number,
           ph.notes,
           ph.payment_type,
           p.policy_number,
           p.policy_type,
            p.vehicle_make,
            p.vehicle_model,
           p.insurer_name,
           p.user_id,
           CONCAT(u.first_name, ' ', u.last_name) as member_name
         FROM payment_history ph
         JOIN insurance_policies p ON ph.policy_id = p.id AND ph.policy_source = 'regular'
         JOIN users u ON p.user_id = u.id
         WHERE ${whereClause}
           ${dateClause}
         ORDER BY ph.payment_date DESC`,
        queryParams
      );

      res.json(payments);
    } catch (error) {
      console.error('Error fetching all payments:', error);
      res.status(500).json({ error: 'Failed to fetch payment history' });
    }
  }

  // Get payment analytics
  async getPaymentAnalytics(req, res) {
    try {
      const hasDateFilter = Boolean(req.query?.filter);
      let filter = null;
      let startDate = null;
      let endDate = null;

      if (hasDateFilter) {
        const resolved = resolveDateFilter(req.query);
        if (resolved.error) {
          return res.status(400).json({ error: resolved.error });
        }
        filter = resolved.filter;
        startDate = resolved.startDate;
        endDate = resolved.endDate;
      }

      const userId = req.user.id;
      const isAdmin = req.user.role === 'admin';
      const familyGroupId = req.user.familyGroupId;

      const useFamilyScope = Boolean(familyGroupId);
      const whereFilter = (isAdmin && useFamilyScope)
        ? 'u.family_group_id = ?'
        : 'p.user_id = ?';
      const whereValues = (isAdmin && useFamilyScope) ? [familyGroupId] : [userId];
      const dateClause = hasDateFilter ? ' AND DATE(ph.payment_date) BETWEEN ? AND ?' : '';
      const whereValuesWithDate = hasDateFilter ? [...whereValues, startDate, endDate] : whereValues;
      const dedupedPaymentScopeSql = `
        SELECT DISTINCT
          ph.id,
          ph.payment_mode,
          ph.payment_date,
          ph.amount,
          ph.payment_type
        FROM payment_history ph
        LEFT JOIN insurance_policies p ON ph.policy_id = p.id AND ph.policy_source = 'regular'
        LEFT JOIN users u ON p.user_id = u.id
        WHERE ${whereFilter}${dateClause}
      `;

      // Get payment by mode (only 'pay' type, exclude refunds)
      const [paymentsByMode] = await db.query(
        `SELECT 
           ph.payment_mode,
           COUNT(*) as count,
           SUM(ph.amount) as total_amount
         FROM (${dedupedPaymentScopeSql}) ph
         WHERE 1=1
           AND LOWER(COALESCE(ph.payment_type, 'pay')) = 'pay'
         GROUP BY ph.payment_mode
         ORDER BY total_amount DESC`,
        whereValuesWithDate
      );

      // Get monthly payment trends (last 12 months, only 'pay' type)
      const [monthlyTrends] = await db.query(
        `SELECT 
           DATE_FORMAT(ph.payment_date, '%Y-%m') as month,
           COUNT(*) as count,
           SUM(ph.amount) as total_amount
         FROM (${dedupedPaymentScopeSql}) ph
         WHERE 1=1
           AND LOWER(COALESCE(ph.payment_type, 'pay')) = 'pay'
         GROUP BY DATE_FORMAT(ph.payment_date, '%Y-%m')
         ORDER BY month ASC`,
        whereValuesWithDate
      );

      // Get total payments (only 'pay' type, exclude refunds)
      const [totals] = await db.query(
        `SELECT 
           COUNT(*) as total_payments,
           SUM(ph.amount) as total_amount
         FROM (${dedupedPaymentScopeSql}) ph
         WHERE 1=1
           AND LOWER(COALESCE(ph.payment_type, 'pay')) = 'pay'`,
        whereValuesWithDate
      );

      // Get total bonus received (only 'bonus' type, exclude 'received')
      const [bonusTotals] = await db.query(
        `SELECT
           COUNT(*) as total_bonus_payments,
           SUM(ph.amount) as total_bonus_amount
         FROM (${dedupedPaymentScopeSql}) ph
         WHERE 1=1
           AND LOWER(COALESCE(ph.payment_type, '')) = 'bonus'`,
        whereValuesWithDate
      );

      res.json({
        paymentsByMode,
        monthlyTrends,
        totalPayments: totals[0].total_payments,
        totalAmount: parseFloat(totals[0].total_amount || 0),
        totalBonusPayments: bonusTotals[0].total_bonus_payments,
        totalBonusAmount: parseFloat(bonusTotals[0].total_bonus_amount || 0),
        selectedFilter: filter,
        fromDate: startDate,
        toDate: endDate
      });
    } catch (error) {
      console.error('Error fetching payment analytics:', error);
      res.status(500).json({ error: 'Failed to fetch payment analytics' });
    }
  }

  // Create new payment
  async createPayment(req, res) {
    try {
      const { policyId, amount, paymentDate, paymentMode, transactionId, accountNumber, notes, paymentType } = req.body;
      const userId = req.user.id;
      const isAdmin = req.user.role === 'admin';
      const familyGroupId = req.user.familyGroupId;

      const policySource = 'regular';
      const actualPolicyId = parseInt(policyId);

      // Verify regular policy belongs to user's family
      const [policyCheck] = await db.query(
        `SELECT p.id, p.user_id FROM insurance_policies p
         JOIN users u ON p.user_id = u.id
         WHERE p.id = ? AND u.family_group_id = ?`,
        [actualPolicyId, familyGroupId]
      );

      if (policyCheck.length === 0) {
        return res.status(404).json({ error: 'Policy not found' });
      }

      // Non-admin users can only add payments for their own policies
      if (!isAdmin && policyCheck[0].user_id !== userId) {
        return res.status(403).json({ error: 'Not authorized to add payment for this policy' });
      }

      const [result] = await db.query(
        `INSERT INTO payment_history (policy_id, policy_source, amount, payment_date, payment_mode, transaction_id, account_number, notes, payment_type)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          actualPolicyId,
          policySource,
          amount,
          paymentDate,
          paymentMode,
          transactionId,
          accountNumber || null,
          notes,
          paymentType || 'pay'
        ]
      );

      res.status(201).json({
        message: 'Payment added successfully',
        id: result.insertId
      });
    } catch (error) {
      console.error('Error creating payment:', error);
      res.status(500).json({ error: 'Failed to create payment' });
    }
  }

  // Update payment
  async updatePayment(req, res) {
    try {
      const { id } = req.params;
      const { policyId, amount, paymentDate, paymentMode, transactionId, accountNumber, notes, paymentType } = req.body;
      const userId = req.user.id;
      const isAdmin = req.user.role === 'admin';
      const familyGroupId = req.user.familyGroupId;

      console.log('[Payment Update] Updating payment:', { id, policyId, amount, paymentDate, paymentMode, paymentType });

      // Verify the payment belongs to the user's family
      const [paymentCheck] = await db.query(
        `SELECT ph.id, p.user_id 
         FROM payment_history ph
         JOIN insurance_policies p ON ph.policy_id = p.id
         JOIN users u ON p.user_id = u.id
         WHERE ph.id = ? AND u.family_group_id = ?`,
        [id, familyGroupId]
      );

      if (paymentCheck.length === 0) {
        return res.status(404).json({ error: 'Payment not found' });
      }

      // Non-admin users can only update payments for their own policies
      if (!isAdmin && paymentCheck[0].user_id !== userId) {
        return res.status(403).json({ error: 'Not authorized to update this payment' });
      }

      let newPolicyId = null;
      if (policyId !== undefined && policyId !== null && String(policyId).trim() !== '') {
        newPolicyId = parseInt(policyId, 10);
        if (Number.isNaN(newPolicyId)) {
          return res.status(400).json({ error: 'Invalid policy ID' });
        }

        const [policyCheck] = await db.query(
          `SELECT p.id, p.user_id FROM insurance_policies p
           JOIN users u ON p.user_id = u.id
           WHERE p.id = ? AND u.family_group_id = ?`,
          [newPolicyId, familyGroupId]
        );

        if (policyCheck.length === 0) {
          return res.status(404).json({ error: 'Policy not found' });
        }

        if (!isAdmin && policyCheck[0].user_id !== userId) {
          return res.status(403).json({ error: 'Not authorized to assign this policy' });
        }
      }

      const updates = [];
      const values = [];

      if (newPolicyId !== null) {
        updates.push('policy_id = ?');
        values.push(newPolicyId);
      }
      if (amount !== undefined && amount !== null) {
        const parsedAmount = parseFloat(amount);
        if (isNaN(parsedAmount)) {
          return res.status(400).json({ error: 'Invalid amount' });
        }
        updates.push('amount = ?');
        values.push(parsedAmount);
      }
      if (paymentDate !== undefined && paymentDate !== null) {
        updates.push('payment_date = ?');
        values.push(paymentDate);
      }
      if (paymentMode !== undefined && paymentMode !== null) {
        updates.push('payment_mode = ?');
        values.push(paymentMode);
      }
      if (transactionId !== undefined) {
        updates.push('transaction_id = ?');
        values.push(transactionId || null);
      }
      if (accountNumber !== undefined) {
        updates.push('account_number = ?');
        values.push(accountNumber || null);
      }
      if (notes !== undefined) {
        updates.push('notes = ?');
        values.push(notes);
      }
      if (paymentType !== undefined && paymentType !== null) {
        updates.push('payment_type = ?');
        values.push(paymentType);
      }

      if (updates.length === 0) {
        return res.status(400).json({ error: 'No fields to update' });
      }

      values.push(id);

      console.log('[Payment Update] Executing query with values:', { updates: updates.join(', '), valuesCount: values.length });

      await db.query(
        `UPDATE payment_history SET ${updates.join(', ')} WHERE id = ?`,
        values
      );

      console.log('[Payment Update] Payment updated successfully');
      res.json({ message: 'Payment updated successfully' });
    } catch (error) {
      console.error('[Payment Update] Error:', error.message, error.stack);
      res.status(500).json({ error: 'Failed to update payment: ' + error.message });
    }
  }

  // Delete payment
  async deletePayment(req, res) {
    try {
      const { id } = req.params;
      const userId = req.user.id;
      const isAdmin = req.user.role === 'admin';
      const familyGroupId = req.user.familyGroupId;

      // Verify the payment belongs to the user's family
      const [paymentCheck] = await db.query(
        `SELECT ph.id, p.user_id 
         FROM payment_history ph
         JOIN insurance_policies p ON ph.policy_id = p.id
         JOIN users u ON p.user_id = u.id
         WHERE ph.id = ? AND u.family_group_id = ?`,
        [id, familyGroupId]
      );

      if (paymentCheck.length === 0) {
        return res.status(404).json({ error: 'Payment not found' });
      }

      // Non-admin users can only delete payments for their own policies
      if (!isAdmin && paymentCheck[0].user_id !== userId) {
        return res.status(403).json({ error: 'Not authorized to delete this payment' });
      }

      await db.query('DELETE FROM payment_history WHERE id = ?', [id]);

      res.json({ message: 'Payment deleted successfully' });
    } catch (error) {
      console.error('Error deleting payment:', error);
      res.status(500).json({ error: 'Failed to delete payment' });
    }
  }

  // Get payment summary by category (for both regular and motor policies)
  async getPaymentsByCategory(req, res) {
    try {
      const hasDateFilter = Boolean(req.query?.filter);
      let startDate;
      let endDate;

      if (hasDateFilter) {
        const resolved = resolveDateFilter(req.query);
        if (resolved.error) {
          return res.status(400).json({ error: resolved.error });
        }
        startDate = resolved.startDate;
        endDate = resolved.endDate;
      }

      const userId = req.user.id;
      const isAdmin = req.user.role === 'admin';
      const familyGroupId = req.user.familyGroupId;

      const useFamilyScope = Boolean(familyGroupId);
      const whereClauseRegular = (isAdmin && useFamilyScope) ? 'u.family_group_id = ?' : 'p.user_id = ?';
      const whereValue = (isAdmin && useFamilyScope) ? familyGroupId : userId;
      const paymentJoinDateClause = hasDateFilter ? ' AND DATE(ph.payment_date) BETWEEN ? AND ?' : '';
      const queryParams = hasDateFilter ? [startDate, endDate, whereValue] : [whereValue];

      const [results] = await db.query(
        `SELECT 
           u.id as user_id,
           CONCAT(u.first_name, ' ', u.last_name) as user_name,
           u.first_name,
           u.last_name,
           COUNT(DISTINCT p.id) as policy_count,
           COALESCE(SUM(ph.amount), 0) as total_paid
         FROM insurance_policies p
         JOIN users u ON p.user_id = u.id
         LEFT JOIN payment_history ph ON p.id = ph.policy_id
           AND ph.policy_source = 'regular'
           AND LOWER(COALESCE(ph.payment_type, 'pay')) = 'pay'
           ${paymentJoinDateClause}
         WHERE ${whereClauseRegular}
         GROUP BY u.id, u.first_name, u.last_name
         ORDER BY total_paid DESC`,
        queryParams
      );

      res.json(results);
    } catch (error) {
      console.error('Error fetching payment by category:', error);
      res.status(500).json({ error: 'Failed to fetch payment data' });
    }
  }

  // Get detailed payments for a specific category
  async getPaymentsByCategoryDetail(req, res) {
    try {
      const hasDateFilter = Boolean(req.query?.filter);
      let startDate;
      let endDate;

      if (hasDateFilter) {
        const resolved = resolveDateFilter(req.query);
        if (resolved.error) {
          return res.status(400).json({ error: resolved.error });
        }
        startDate = resolved.startDate;
        endDate = resolved.endDate;
      }

      const { categoryId } = req.params;
      const userId = req.user.id;
      const isAdmin = req.user.role === 'admin';
      const familyGroupId = req.user.familyGroupId;

      const useFamilyScope = Boolean(familyGroupId);
      const whereFilterRegular = (isAdmin && useFamilyScope)
        ? 'u.family_group_id = ?'
        : 'p.user_id = ?';
      const whereValue = (isAdmin && useFamilyScope) ? familyGroupId : userId;
      const paymentsDateClause = hasDateFilter ? ' AND DATE(ph.payment_date) BETWEEN ? AND ?' : '';
      const paymentsParams = hasDateFilter
        ? [startDate, endDate, categoryId, whereValue]
        : [categoryId, whereValue];

      console.log('[CategoryPaymentDetails] Regular category lookup:', { categoryId, isAdmin, whereValue });

      // Get all regular policies in the category
      const [regularPolicies] = await db.query(
        `SELECT 
           p.id,
           p.policy_number,
           p.policy_type,
           p.vehicle_make,
           p.vehicle_model,
           p.insurer_name,
           p.premium_amount,
           p.premium_frequency,
           p.sub_category as subcategory,
           CONCAT(u.first_name, ' ', u.last_name) as user_name,
           u.id as user_id
         FROM insurance_policies p
         JOIN users u ON p.user_id = u.id
         WHERE TRIM(p.policy_type) = TRIM(?) AND ${whereFilterRegular}
         ORDER BY p.created_at DESC`,
        [categoryId, whereValue]
      );

      console.log('[CategoryPaymentDetails] Found regular policies:', regularPolicies.length);

      // Get payment history for each regular policy (only 'pay' type, exclude refunds)
      const [regularPayments] = await db.query(
        `SELECT 
           ph.id,
           ph.policy_id,
           ph.amount,
           ph.payment_date,
           ph.payment_mode,
           ph.transaction_id,
           ph.notes
         FROM payment_history ph
         WHERE ph.policy_source = 'regular'
           AND LOWER(COALESCE(ph.payment_type, 'pay')) = 'pay'
           ${paymentsDateClause}
           AND ph.policy_id IN (
             SELECT p.id FROM insurance_policies p
             JOIN users u ON p.user_id = u.id
             WHERE TRIM(p.policy_type) = TRIM(?) AND ${whereFilterRegular}
           )
         ORDER BY ph.payment_date DESC`,
        paymentsParams
      );

      const policies = regularPolicies;
      const payments = regularPayments;

      // Aggregate payments by policy
      const paymentsByPolicy = {};
      payments.forEach(payment => {
        if (!paymentsByPolicy[payment.policy_id]) {
          paymentsByPolicy[payment.policy_id] = [];
        }
        paymentsByPolicy[payment.policy_id].push(payment);
      });

      // Add payment data to policies
      const policiesWithPayments = policies.map(policy => ({
        ...policy,
        payments: paymentsByPolicy[policy.id] || [],
        totalPaid: (paymentsByPolicy[policy.id] || []).reduce((sum, p) => sum + parseFloat(p.amount || 0), 0)
      }));

      const categoryTotal = policiesWithPayments.reduce((sum, p) => sum + parseFloat(p.totalPaid || 0), 0);

      console.log('[CategoryPaymentDetails] Category:', categoryId);
      console.log('[CategoryPaymentDetails] Policies count:', policiesWithPayments.length);
      console.log('[CategoryPaymentDetails] Policy totals:', policiesWithPayments.map(p => ({ id: p.id, totalPaid: p.totalPaid })));
      console.log('[CategoryPaymentDetails] Category Total:', categoryTotal);

      // Return successful response even if no policies found
      res.json({
        policies: policiesWithPayments,
        categoryTotal
      });
    } catch (error) {
      console.error('Error fetching category payment details:', error);
      console.error('Error details:', error.message);
      console.error('Category ID:', categoryId);
      res.status(500).json({ error: 'Failed to fetch category details', details: error.message });
    }
  }
}

module.exports = new PaymentController();
