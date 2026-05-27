const db = require('../config/database');

const ANNUAL_PREMIUM_SQL = `
  CASE
    WHEN LOWER(TRIM(COALESCE(p.premium_frequency, 'yearly'))) = 'monthly' THEN COALESCE(p.premium_amount, 0) * 12
    WHEN LOWER(TRIM(COALESCE(p.premium_frequency, 'yearly'))) = 'quarterly' THEN COALESCE(p.premium_amount, 0) * 4
    WHEN LOWER(TRIM(COALESCE(p.premium_frequency, 'yearly'))) IN ('yearly', 'annual') THEN COALESCE(p.premium_amount, 0)
    ELSE COALESCE(p.premium_amount, 0)
  END
`;

const REFUNDABLE_PREMIUM_SQL = `
  CASE
    WHEN LOWER(TRIM(COALESCE(p.refundability_type, 'non-refundable'))) = 'refundable' THEN ${ANNUAL_PREMIUM_SQL}
    ELSE 0
  END
`;

const NON_REFUNDABLE_PREMIUM_SQL = `
  CASE
    WHEN LOWER(TRIM(COALESCE(p.refundability_type, 'non-refundable'))) = 'refundable' THEN 0
    ELSE ${ANNUAL_PREMIUM_SQL}
  END
`;

const REFUNDABLE_SUM_INSURED_SQL = `
  CASE
    WHEN LOWER(TRIM(COALESCE(p.refundability_type, 'non-refundable'))) = 'refundable' THEN COALESCE(p.sum_insured, 0)
    ELSE 0
  END
`;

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
    // Previous calendar month: 1st to last day of last month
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

const policyDateRangeSql = (alias = 'p') => `DATE(${alias}.start_date) BETWEEN ? AND ?`;
const nonExpiredPolicySql = (alias = 'p') => `(${alias}.expiry_date IS NULL OR DATE(${alias}.expiry_date) >= CURDATE())`;

class AnalyticsController {
  // Get dashboard analytics
  async getDashboardAnalytics(req, res) {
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

      const familyGroupId = req.user.familyGroupId;
      const isAdmin = req.user.role === 'admin';
      const userId = req.user.id;
      const policyHolderId = req.query.policy_holder_id ? parseInt(req.query.policy_holder_id, 10) : null;
      
      console.log(`[Analytics] User: ${userId}, IsAdmin: ${isAdmin}, FamilyGroupId: ${familyGroupId}, PolicyHolderId: ${policyHolderId}`);

      // Build WHERE clause based on role and policy holder filter
      const useFamilyScope = Boolean(familyGroupId);
      let baseWhereClause = (isAdmin && useFamilyScope)
        ? 'u.family_group_id = ?'
        : 'p.user_id = ?';
      let baseWhereValue = (isAdmin && useFamilyScope) ? familyGroupId : userId;

      // If policy_holder_id is specified, override the where clause
      if (policyHolderId) {
        baseWhereClause = 'p.user_id = ?';
        baseWhereValue = policyHolderId;
      }

      const whereClause = baseWhereClause;
      const whereValue = baseWhereValue;
      const scopedWhereClause = hasDateFilter
        ? `${whereClause} AND ${policyDateRangeSql('p')}`
        : whereClause;
      const scopedWhereValues = hasDateFilter
        ? [whereValue, startDate, endDate]
        : [whereValue];
      const dashboardStatsWhereClause = scopedWhereClause;
      const dedupedPolicyScopeSql = `
        SELECT DISTINCT
          p.id,
          p.user_id,
          p.policy_type,
          p.policy_number,
          p.expiry_date,
          p.insurer_name,
          p.vehicle_make,
          p.vehicle_model,
          p.sum_insured,
          p.premium_amount,
          p.premium_frequency,
          p.refundability_type
        FROM insurance_policies p
        JOIN users u ON p.user_id = u.id
        WHERE ${dashboardStatsWhereClause}
          AND COALESCE(p.continue_status, 'Active') = 'Active'
          AND (p.expiry_date IS NULL OR DATE(p.expiry_date) >= CURDATE())
      `;
      
      console.log(`[Analytics] WhereClause: ${whereClause}, WhereValue: ${whereValue}`);

      // Life-only: total policies count from regular policies
      const [policyCountResult] = await db.query(
        `SELECT COUNT(*) AS total
         FROM (${dedupedPolicyScopeSql}) p`,
        scopedWhereValues
      );
      
      const totalPoliciesCount = policyCountResult[0].total;
      console.log(`[Analytics] Policy count: ${totalPoliciesCount}`);

      // Life-only: total coverage amount from regular policies
      const [totalCoverageResult] = await db.query(
        `SELECT COALESCE(SUM(${REFUNDABLE_SUM_INSURED_SQL}), 0) AS total
         FROM (${dedupedPolicyScopeSql}) p`,
        scopedWhereValues
      );
      
      const totalCoverageAmount = parseFloat(totalCoverageResult[0].total || 0);
      console.log(`[Analytics] Total coverage: ${totalCoverageAmount}`);

      // Life-only: compute total annual premium via SQL
      const [premiumSumResult] = await db.query(
        `SELECT COALESCE(SUM(
            ${ANNUAL_PREMIUM_SQL}
          ), 0) AS total
         FROM (${dedupedPolicyScopeSql}) p`,
        scopedWhereValues
      );

      const totalAnnualPremium = parseFloat(premiumSumResult[0].total || 0);
      
      console.log(`[Analytics] Total annual premium: ${totalAnnualPremium}`);

      // Life-only: aggregate distribution under a single 'Life Insurance' category
      const [policyDistribution] = await db.query(
        `SELECT 
           'Life Insurance' AS policy_type,
           COUNT(*) AS count,
           COALESCE(SUM(${REFUNDABLE_SUM_INSURED_SQL}), 0) AS total_coverage,
           COALESCE(SUM(
             ${ANNUAL_PREMIUM_SQL}
           ), 0) AS total_premium
         FROM (${dedupedPolicyScopeSql}) p`,
        scopedWhereValues
      );
      
      console.log(`[Analytics] Distribution count: ${policyDistribution.length}`);

      // Renewal Dues: policies expiring within the selected date range (or next 60 days if no filter)
      const renewalDueDateFrom = hasDateFilter ? startDate : toDateOnlyString(new Date());
      const renewalDueDateTo = hasDateFilter ? endDate : toDateOnlyString(new Date(new Date().setDate(new Date().getDate() + 60)));

      const [renewalDuesRows] = await db.query(
        `SELECT DISTINCT p.id, p.policy_type, p.policy_number, p.expiry_date,
                p.insurer_name, p.vehicle_make, p.vehicle_model, u.first_name, u.last_name
         FROM insurance_policies p
         JOIN users u ON p.user_id = u.id
         WHERE ${whereClause}
         AND DATE(p.expiry_date) BETWEEN ? AND ?`,
        [whereValue, renewalDueDateFrom, renewalDueDateTo]
      );

      // New to Expiry: policies expiring within the next 30 days from today (always fixed)
      const todayStr = toDateOnlyString(new Date());
      const next30DaysStr = toDateOnlyString(new Date(new Date().setDate(new Date().getDate() + 30)));

      const [newToExpiryRows] = await db.query(
        `SELECT DISTINCT p.id, p.policy_type, p.policy_number, p.expiry_date,
                p.insurer_name, p.vehicle_make, p.vehicle_model, u.first_name, u.last_name
         FROM insurance_policies p
         JOIN users u ON p.user_id = u.id
         WHERE ${whereClause}
         AND DATE(p.expiry_date) BETWEEN ? AND ?`,
        [whereValue, todayStr, next30DaysStr]
      );

      console.log(`[Analytics] Renewal dues: ${renewalDuesRows.length}, New to expiry: ${newToExpiryRows.length}`);
      
      // Count inactive/expired policies (excluded from main stats)
      const [inactiveCountResult] = await db.query(
        `SELECT COUNT(*) AS total
         FROM insurance_policies p
         JOIN users u ON p.user_id = u.id
         WHERE ${whereClause}
           AND COALESCE(p.continue_status, 'Active') = 'Inactive'`,
        [whereValue]
      );
      const inactivePoliciesCount = inactiveCountResult[0].total || 0;

      const renewalDues = [...renewalDuesRows].sort((a, b) => new Date(a.expiry_date) - new Date(b.expiry_date));
      const newToExpiry = [...newToExpiryRows].sort((a, b) => new Date(a.expiry_date) - new Date(b.expiry_date));

      res.json({
        totalPolicies: totalPoliciesCount,
        totalCoverage: totalCoverageAmount,
        totalAnnualPremium: totalAnnualPremium,
        inactivePolicies: inactivePoliciesCount,
        policyDistribution,
        renewalDues,
        newToExpiry,
        // Keep upcomingRenewals as alias for backwards compatibility
        upcomingRenewals: renewalDues,
        selectedFilter: filter,
        fromDate: startDate,
        toDate: endDate
      });
    } catch (error) {
      console.error('Get analytics error:', error);
      res.status(500).json({ error: 'Server error' });
    }
  }

  // Get policy trends (Admin only)
  async getPolicyTrends(req, res) {
    try {
      const familyGroupId = req.user.familyGroupId;

      // Get policies created over last 12 months
      const [monthlyTrends] = await db.query(
        `SELECT 
          DATE_FORMAT(p.created_at, '%Y-%m') as month,
          COUNT(*) as policies_added,
          SUM(p.sum_insured) as total_coverage_added
         FROM insurance_policies p
         JOIN users u ON p.user_id = u.id
         WHERE u.family_group_id = ?
         AND p.created_at >= DATE_SUB(CURDATE(), INTERVAL 12 MONTH)
         GROUP BY month
         ORDER BY month ASC`,
        [familyGroupId]
      );

      res.json(monthlyTrends);
    } catch (error) {
      console.error('Get policy trends error:', error);
      res.status(500).json({ error: 'Server error' });
    }
  }

  // Get user stats with policies (Admin only)
  async getUserStats(req, res) {
    try {
      const hasDateFilter = Boolean(req.query?.filter);
      const policyHolderId = req.query.policy_holder_id ? parseInt(req.query.policy_holder_id, 10) : null;
      let startDate = null;
      let endDate = null;

      if (hasDateFilter) {
        const resolved = resolveDateFilter(req.query);
        if (resolved.error) {
          return res.status(400).json({ error: resolved.error });
        }
        startDate = resolved.startDate;
        endDate = resolved.endDate;
      }

      const familyGroupId = req.user.familyGroupId;
      
      console.log(`[UserStats] FamilyGroupId: ${familyGroupId}, PolicyHolderId: ${policyHolderId}`);

      const userScopeClause = policyHolderId ? 'u.family_group_id = ? AND u.id = ? AND u.is_active = true' : 'u.family_group_id = ? AND u.is_active = true';

      // Life-only: Get users with stats from regular policies
      const [userStats] = await db.query(
        `SELECT 
          u.id,
          u.first_name,
          u.last_name,
          u.email,
          u.notes,
          COALESCE(policy_stats.total_policies, 0) as total_policies,
          COALESCE(policy_stats.total_coverage, 0) as total_coverage,
          COALESCE(policy_stats.total_annual_premium, 0) as total_annual_premium,
          COALESCE(policy_stats.refundable_annual_premium, 0) as refundable_annual_premium,
          COALESCE(policy_stats.non_refundable_annual_premium, 0) as non_refundable_annual_premium,
          COALESCE(payment_stats.total_paid_amount, 0) as total_paid_amount,
          COALESCE(payment_stats.total_bonus_amount, 0) as total_bonus_amount
         FROM users u
         LEFT JOIN (
           SELECT
             p.user_id,
             COUNT(*) as total_policies,
             COALESCE(SUM(${REFUNDABLE_SUM_INSURED_SQL}), 0) as total_coverage,
             COALESCE(SUM(${ANNUAL_PREMIUM_SQL}), 0) as total_annual_premium,
             COALESCE(SUM(${REFUNDABLE_PREMIUM_SQL}), 0) as refundable_annual_premium,
             COALESCE(SUM(${NON_REFUNDABLE_PREMIUM_SQL}), 0) as non_refundable_annual_premium
           FROM insurance_policies p
           WHERE COALESCE(p.continue_status, 'Active') = 'Active'
             AND (p.expiry_date IS NULL OR DATE(p.expiry_date) >= CURDATE())
           ${hasDateFilter ? `AND ${policyDateRangeSql('p')}` : ''}
           GROUP BY p.user_id
         ) policy_stats ON u.id = policy_stats.user_id
         LEFT JOIN (
           SELECT
             p.user_id,
             COALESCE(SUM(CASE WHEN ph.payment_type = 'pay' THEN ph.amount ELSE 0 END), 0) as total_paid_amount,
             COALESCE(SUM(CASE WHEN ph.payment_type = 'bonus' THEN ph.amount ELSE 0 END), 0) as total_bonus_amount
           FROM insurance_policies p
           LEFT JOIN payment_history ph ON p.id = ph.policy_id
           ${hasDateFilter ? 'WHERE DATE(ph.payment_date) BETWEEN ? AND ?' : ''}
           GROUP BY p.user_id
         ) payment_stats ON u.id = payment_stats.user_id
         WHERE ${userScopeClause}
           AND (
             COALESCE(policy_stats.total_policies, 0) > 0
             OR COALESCE(policy_stats.total_annual_premium, 0) > 0
           )
         ORDER BY total_policies DESC, u.first_name ASC`,
        hasDateFilter
          ? (policyHolderId
              ? [startDate, endDate, startDate, endDate, familyGroupId, policyHolderId]
              : [startDate, endDate, startDate, endDate, familyGroupId])
          : (policyHolderId
              ? [familyGroupId, policyHolderId]
              : [familyGroupId])
      );
      
      console.log(`[UserStats] Returned ${userStats.length} users`);
      userStats.forEach(stat => {
        console.log(`[UserStats] User ${stat.email}: ${stat.total_policies} policies, coverage: ${stat.total_coverage}, paid: ${stat.total_paid_amount}, bonus: ${stat.total_bonus_amount}`);
      });

      res.json(userStats);
    } catch (error) {
      console.error('Get user stats error:', error);
      res.status(500).json({ error: 'Server error' });
    }
  }

  // Get policies grouped by category
  async getPoliciesByCategory(req, res) {
    try {
      const hasDateFilter = Boolean(req.query?.filter);
      let startDate = null;
      let endDate = null;

      if (hasDateFilter) {
        const resolved = resolveDateFilter(req.query);
        if (resolved.error) {
          return res.status(400).json({ error: resolved.error });
        }
        startDate = resolved.startDate;
        endDate = resolved.endDate;
      }

      const familyGroupId = req.user.familyGroupId;
      const isAdmin = req.user.role === 'admin';
      const userId = req.user.id;

      const useFamilyScope = Boolean(familyGroupId);
      const whereClause = (isAdmin && useFamilyScope)
        ? 'u.family_group_id = ?'
        : 'p.user_id = ?';
      const whereValue = (isAdmin && useFamilyScope) ? familyGroupId : userId;
      const dateClause = hasDateFilter ? ` AND ${policyDateRangeSql('p')}` : '';
      const queryParams = hasDateFilter ? [whereValue, startDate, endDate] : [whereValue];

      const [rows] = await db.query(
        `SELECT 
           p.policy_type AS policy_type,
           COUNT(*) AS policy_count,
           COALESCE(SUM(${REFUNDABLE_SUM_INSURED_SQL}), 0) AS total_value,
           COALESCE(SUM(
             ${ANNUAL_PREMIUM_SQL}
           ), 0) AS total_premium
         FROM insurance_policies p
         JOIN users u ON p.user_id = u.id
         WHERE ${whereClause}${dateClause}
         GROUP BY p.policy_type
         ORDER BY policy_count DESC, p.policy_type ASC`,
        queryParams
      );

      res.json(rows);
    } catch (error) {
      console.error('Get policies by category error:', error);
      res.status(500).json({ error: 'Server error' });
    }
  }

  // Get upcoming renewals grouped by category
  async getUpcomingRenewalsByCategory(req, res) {
    try {
      const hasDateFilter = Boolean(req.query?.filter);
      let startDate = null;
      let endDate = null;

      if (hasDateFilter) {
        const resolved = resolveDateFilter(req.query);
        if (resolved.error) {
          return res.status(400).json({ error: resolved.error });
        }
        startDate = resolved.startDate;
        endDate = resolved.endDate;
      }

      const familyGroupId = req.user.familyGroupId;
      const isAdmin = req.user.role === 'admin';
      const userId = req.user.id;

      const useFamilyScope = Boolean(familyGroupId);
      const whereClause = (isAdmin && useFamilyScope)
        ? 'u.family_group_id = ?'
        : 'p.user_id = ?';
      const whereValue = (isAdmin && useFamilyScope) ? familyGroupId : userId;

      const expiryRangeClause = hasDateFilter
        ? 'DATE(p.expiry_date) BETWEEN ? AND ?'
        : '(DATE(p.expiry_date) < CURDATE() OR DATE(p.expiry_date) BETWEEN CURDATE() AND DATE_ADD(CURDATE(), INTERVAL 60 DAY))';

      const queryParams = hasDateFilter
        ? [whereValue, startDate, endDate]
        : [whereValue];

      const [rows] = await db.query(
        `SELECT 
           p.policy_type AS policy_type,
           COUNT(*) AS renewal_count,
           COALESCE(SUM(CASE WHEN DATE(p.expiry_date) < CURDATE() THEN 1 ELSE 0 END), 0) AS expired_count,
           COALESCE(SUM(CASE WHEN DATE(p.expiry_date) >= CURDATE() THEN 1 ELSE 0 END), 0) AS upcoming_count,
           COALESCE(SUM(p.sum_insured), 0) AS total_value,
           COALESCE(SUM(
             ${ANNUAL_PREMIUM_SQL}
           ), 0) AS total_premium
         FROM insurance_policies p
         JOIN users u ON p.user_id = u.id
         WHERE ${whereClause}
         AND ${expiryRangeClause}
         GROUP BY p.policy_type
         ORDER BY renewal_count DESC, p.policy_type ASC`,
        queryParams
      );

      res.json(rows);
    } catch (error) {
      console.error('Get upcoming renewals by category error:', error);
      res.status(500).json({ error: 'Server error' });
    }
  }

  // Get details for a specific category
  async getCategoryDetails(req, res) {
    try {
      const hasDateFilter = Boolean(req.query?.filter);
      let startDate = null;
      let endDate = null;

      if (hasDateFilter) {
        const resolved = resolveDateFilter(req.query);
        if (resolved.error) {
          return res.status(400).json({ error: resolved.error });
        }
        startDate = resolved.startDate;
        endDate = resolved.endDate;
      }

      const { category } = req.params;
      const familyGroupId = req.user.familyGroupId;
      const isAdmin = req.user.role === 'admin';
      const userId = req.user.id;

      const useFamilyScope = Boolean(familyGroupId);
      const whereClause = (isAdmin && useFamilyScope)
        ? 'u.family_group_id = ?'
        : 'p.user_id = ?';
      const whereValue = (isAdmin && useFamilyScope) ? familyGroupId : userId;
      const dateClause = hasDateFilter ? ` AND ${policyDateRangeSql('p')}` : '';
      const queryParams = hasDateFilter
        ? [whereValue, decodeURIComponent(category), startDate, endDate]
        : [whereValue, decodeURIComponent(category)];

      const [policies] = await db.query(
        `SELECT 
            p.id,
            p.policy_number,
            p.policy_type,
            p.sub_category,
          p.vehicle_make,
            p.vehicle_model,
            p.insurer_name,
            p.sum_insured,
            p.premium_amount,
            p.premium_frequency,
            p.start_date,
            p.expiry_date,
            u.first_name,
            u.last_name,
            u.email
         FROM insurance_policies p
         JOIN users u ON p.user_id = u.id
         WHERE ${whereClause}
           AND p.policy_type = ?
           ${dateClause}
         ORDER BY p.expiry_date ASC`,
        queryParams
      );

      res.json(policies);
    } catch (error) {
      console.error('Get category details error:', error);
      res.status(500).json({ error: 'Server error' });
    }
  }

  // Get all policy holders for filter dropdown
  async getPolicyHolders(req, res) {
    try {
      const familyGroupId = req.user.familyGroupId;
      const isAdmin = req.user.role === 'admin';
      const userId = req.user.id;

      // Build query based on role
      let query;
      let params;

      if (isAdmin && familyGroupId) {
        // Admin can see all family members
        query = `
          SELECT DISTINCT u.id, u.first_name, u.last_name, u.email
          FROM users u
          WHERE u.family_group_id = ?
          ORDER BY u.first_name, u.last_name
        `;
        params = [familyGroupId];
      } else {
        // Regular user can only see themselves
        query = `
          SELECT u.id, u.first_name, u.last_name, u.email
          FROM users u
          WHERE u.id = ?
        `;
        params = [userId];
      }

      const [users] = await db.query(query, params);
      
      res.json(users);
    } catch (error) {
      console.error('Get policy holders error:', error);
      res.status(500).json({ error: 'Server error' });
    }
  }
}

module.exports = new AnalyticsController();