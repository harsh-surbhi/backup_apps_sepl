import { Request, Response } from 'express';
import pool from '../config/database';
import { RowDataPacket } from 'mysql2';

// Get dashboard statistics
export const getDashboardStats = async (req: Request, res: Response) => {
  try {
    // Get total projects count
    const [projectCount] = await pool.query<RowDataPacket[]>(
      'SELECT COUNT(*) as count FROM projects'
    );

    // Get total OEMs count
    const [oemCount] = await pool.query<RowDataPacket[]>(
      'SELECT COUNT(*) as count FROM oems'
    );

    // Get monthly purchasing value (sum of all projects)
    const [purchasingValue] = await pool.query<RowDataPacket[]>(
      'SELECT COALESCE(SUM(monthly_purchasing_value), 0) as total FROM projects'
    );

    // Get monthly sales value (sum of all projects)
    const [salesValue] = await pool.query<RowDataPacket[]>(
      'SELECT COALESCE(SUM(monthly_sales_value), 0) as total FROM projects'
    );

    res.json({
      success: true,
      data: {
        totalProjects: projectCount[0].count,
        totalOEMs: oemCount[0].count,
        monthlyPurchasingValue: parseFloat(purchasingValue[0].total),
        monthlySalesValue: parseFloat(salesValue[0].total),
      },
    });
  } catch (error) {
    console.error('Error fetching dashboard stats:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch dashboard statistics' });
  }
};
