const db = require('../config/database');

/**
 * Generate a SEPL reference number in format: SEPL-26D + sequential number
 * Example: SEPL-26D00001, SEPL-26D00002, etc.
 * Where 26 = last 2 digits of current year (2026)
 */
async function generateSeplReferenceNumber() {
  try {
    // Get the last 2 digits of current year
    const currentYear = new Date().getFullYear();
    const yearSuffix = String(currentYear).slice(-2);
    const prefix = `SEPL-${yearSuffix}D`;

    // Get the count of policies created this year to determine next sequence number
    const [result] = await db.query(
      `SELECT COUNT(*) as count FROM insurance_policies 
       WHERE policy_number LIKE ? AND YEAR(created_at) = ?`,
      [`${prefix}%`, currentYear]
    );

    const nextSequence = (result[0]?.count || 0) + 1;
    const sequenceNumber = String(nextSequence).padStart(5, '0'); // Pad with zeros (00001, 00002, etc.)

    return `${prefix}${sequenceNumber}`;
  } catch (error) {
    console.error('Error generating SEPL reference number:', error);
    throw new Error('Failed to generate reference number');
  }
}

module.exports = {
  generateSeplReferenceNumber
};
