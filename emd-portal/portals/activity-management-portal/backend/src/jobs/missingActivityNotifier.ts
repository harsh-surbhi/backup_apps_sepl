import cron from 'node-cron';
import pool from '../database';
import { sendMissingActivityAlertEmail } from '../services/missingActivityEmail';

type UserRow = {
  id: number;
  name: string;
  email: string;
};

let isRunning = false;

const BUSINESS_TIMEZONE = 'Asia/Kolkata';

function getISODateInTimezone(date: Date, timezone: string): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);

  const year = parts.find((p) => p.type === 'year')?.value;
  const month = parts.find((p) => p.type === 'month')?.value;
  const day = parts.find((p) => p.type === 'day')?.value;

  if (!year || !month || !day) {
    throw new Error(`Unable to derive timezone date for ${timezone}`);
  }

  return `${year}-${month}-${day}`;
}

function shiftISODate(isoDate: string, deltaDays: number): string {
  const [year, month, day] = isoDate.split('-').map(Number);
  const base = new Date(Date.UTC(year, month - 1, day));
  base.setUTCDate(base.getUTCDate() + deltaDays);
  return base.toISOString().slice(0, 10);
}

function isSunday(isoDate: string): boolean {
  const d = new Date(`${isoDate}T00:00:00Z`);
  return d.getUTCDay() === 0;
}

function isSecondSaturday(isoDate: string): boolean {
  const d = new Date(`${isoDate}T00:00:00Z`);
  const dayOfWeek = d.getUTCDay(); // 6 = Saturday
  const dayOfMonth = d.getUTCDate();
  return dayOfWeek === 6 && dayOfMonth >= 8 && dayOfMonth <= 14;
}

async function isConfiguredHoliday(isoDate: string): Promise<boolean> {
  const conn = await pool.getConnection();
  try {
    const monthYear = isoDate.slice(0, 7);
    const [rows] = await conn.query(
      `SELECT 1
       FROM upload_calendar_holidays h
       WHERE (h.mode = 'date' AND h.holiday_date = ?)
          OR (h.mode = 'month' AND h.month_year = ?)
       LIMIT 1`,
      [isoDate, monthYear]
    );

    return Array.isArray(rows) && rows.length > 0;
  } catch (err: any) {
    // Keep notifier resilient if holiday table is not yet provisioned.
    if (err?.code === 'ER_NO_SUCH_TABLE') {
      return false;
    }
    throw err;
  } finally {
    conn.release();
  }
}

async function isOffOrHoliday(isoDate: string): Promise<boolean> {
  if (isSunday(isoDate) || isSecondSaturday(isoDate)) {
    return true;
  }

  return isConfiguredHoliday(isoDate);
}

async function getPreviousWorkingDates(anchorDate: string, count: number): Promise<string[]> {
  const dates: string[] = [];
  let cursor = shiftISODate(anchorDate, -1);

  // Guard to avoid accidental infinite loops.
  let attempts = 0;
  while (dates.length < count && attempts < 90) {
    attempts += 1;
    const blocked = await isOffOrHoliday(cursor);
    if (!blocked) {
      dates.push(cursor);
    }
    cursor = shiftISODate(cursor, -1);
  }

  return dates;
}

function formatHumanDate(dateString: string): string {
  const date = new Date(`${dateString}T00:00:00Z`);
  const day = date.getUTCDate();
  const month = date.toLocaleString('en-IN', { month: 'long', timeZone: 'UTC' });

  const mod10 = day % 10;
  const mod100 = day % 100;
  let suffix = 'th';
  if (mod10 === 1 && mod100 !== 11) suffix = 'st';
  if (mod10 === 2 && mod100 !== 12) suffix = 'nd';
  if (mod10 === 3 && mod100 !== 13) suffix = 'rd';

  return `${day}${suffix} ${month}`;
}

function getReviewEmpUrl(params: {
  severity: 'moderate' | 'critical' | 'summary';
  startDate: string;
  endDate: string;
}): string {
  const baseUrl = process.env.ACTIVITY_REVIEW_EMP_URL || 'https://apps.surbhi.net/dashboard?page=tasktracker';

  try {
    const url = new URL(baseUrl);
    url.searchParams.set('page', 'review-emp');
    url.searchParams.set('severity', params.severity);
    url.searchParams.set('startDate', params.startDate);
    url.searchParams.set('endDate', params.endDate);
    return url.toString();
  } catch {
    const sep = baseUrl.includes('?') ? '&' : '?';
    return `${baseUrl}${sep}page=review-emp&severity=${params.severity}&startDate=${params.startDate}&endDate=${params.endDate}`;
  }
}

async function ensureAlertLogTable(): Promise<void> {
  const conn = await pool.getConnection();
  try {
    await conn.query(
      `CREATE TABLE IF NOT EXISTS leave_dates (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        leave_date DATE NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY uniq_user_date (user_id, leave_date)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;`
    );

    await conn.query(
      `CREATE TABLE IF NOT EXISTS activity_missing_summary_log (
        id INT AUTO_INCREMENT PRIMARY KEY,
        report_date DATE NOT NULL,
        status ENUM('processing', 'sent') NOT NULL DEFAULT 'processing',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY uniq_report_date (report_date)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;`
    );
  } finally {
    conn.release();
  }
}

async function claimSummaryWindow(reportDate: string): Promise<boolean> {
  const conn = await pool.getConnection();
  try {
    const [result] = await conn.query(
      'INSERT IGNORE INTO activity_missing_summary_log (report_date, status) VALUES (?, ?)',
      [reportDate, 'processing']
    );

    return ((result as any)?.affectedRows || 0) > 0;
  } finally {
    conn.release();
  }
}

async function markSummarySent(reportDate: string): Promise<void> {
  const conn = await pool.getConnection();
  try {
    await conn.query(
      'UPDATE activity_missing_summary_log SET status = ? WHERE report_date = ?',
      ['sent', reportDate]
    );
  } finally {
    conn.release();
  }
}

async function releaseSummaryClaimOnFailure(reportDate: string): Promise<void> {
  const conn = await pool.getConnection();
  try {
    await conn.query(
      'DELETE FROM activity_missing_summary_log WHERE report_date = ? AND status = ?',
      [reportDate, 'processing']
    );
  } finally {
    conn.release();
  }
}

async function getUsersMissingTaskAndMeeting(targetDate: string): Promise<UserRow[]> {
  const conn = await pool.getConnection();
  try {
    const [rows] = await conn.query(
      `SELECT u.id,
              CASE
                WHEN LOWER(COALESCE(u.email, '')) = 'operations@surbhi.net' THEN 'SEPL - Sunil'
                ELSE u.name
              END AS name,
              u.email
       FROM users u
       WHERE u.is_active = 1
         AND LOWER(COALESCE(u.email, '')) <> 'siddharth@surbhi.net'
         AND LOWER(COALESCE(u.email, '')) <> 'lakshay@surbhi.net'
         AND LOWER(COALESCE(u.email, '')) NOT LIKE '%test%'
         AND LOWER(COALESCE(u.name, '')) NOT LIKE '%test%'
         AND LOWER(COALESCE(u.email, '')) NOT LIKE '%demo%'
         AND LOWER(COALESCE(u.name, '')) NOT LIKE '%demo%'
         AND NOT EXISTS (
           SELECT 1 FROM tasks t
           WHERE t.user_id = u.id
             AND t.assigned_date = ?
         )
         AND NOT EXISTS (
           SELECT 1 FROM meetings m
           WHERE m.organizer_id = u.id
             AND DATE(m.meeting_date) = ?
         )
       ORDER BY u.name ASC`,
      [targetDate, targetDate]
    );

    return (rows as UserRow[]) || [];
  } finally {
    conn.release();
  }
}

async function getUsersMissingTaskMeetingLeaveForTwoDays(firstDate: string, secondDate: string): Promise<UserRow[]> {
  const conn = await pool.getConnection();
  try {
    const [rows] = await conn.query(
      `SELECT u.id,
              CASE
                WHEN LOWER(COALESCE(u.email, '')) = 'operations@surbhi.net' THEN 'SEPL - Sunil'
                ELSE u.name
              END AS name,
              u.email
       FROM users u
       WHERE u.is_active = 1
         AND LOWER(COALESCE(u.email, '')) <> 'siddharth@surbhi.net'
         AND LOWER(COALESCE(u.email, '')) <> 'lakshay@surbhi.net'
         AND LOWER(COALESCE(u.email, '')) NOT LIKE '%test%'
         AND LOWER(COALESCE(u.name, '')) NOT LIKE '%test%'
         AND LOWER(COALESCE(u.email, '')) NOT LIKE '%demo%'
         AND LOWER(COALESCE(u.name, '')) NOT LIKE '%demo%'
         AND NOT EXISTS (
           SELECT 1 FROM tasks t1
           WHERE t1.user_id = u.id
             AND t1.assigned_date = ?
         )
         AND NOT EXISTS (
           SELECT 1 FROM tasks t2
           WHERE t2.user_id = u.id
             AND t2.assigned_date = ?
         )
         AND NOT EXISTS (
           SELECT 1 FROM meetings m1
           WHERE m1.organizer_id = u.id
             AND DATE(m1.meeting_date) = ?
         )
         AND NOT EXISTS (
           SELECT 1 FROM meetings m2
           WHERE m2.organizer_id = u.id
             AND DATE(m2.meeting_date) = ?
         )
         AND NOT EXISTS (
           SELECT 1 FROM leave_dates l1
           WHERE l1.user_id = u.id
             AND l1.leave_date = ?
         )
         AND NOT EXISTS (
           SELECT 1 FROM leave_dates l2
           WHERE l2.user_id = u.id
             AND l2.leave_date = ?
         )
       ORDER BY u.name ASC`,
      [firstDate, secondDate, firstDate, secondDate, firstDate, secondDate]
    );

    return (rows as UserRow[]) || [];
  } finally {
    conn.release();
  }
}

function buildUsersRows(users: UserRow[], emptyColor: string, borderColor: string, dateLabel: string): string {
  if (users.length === 0) {
    return `<tr><td colspan="4" style="padding:10px 12px;color:${emptyColor};border-bottom:1px solid ${borderColor};">0 (No users)</td></tr>`;
  }

  return users
    .map(
      (u, idx) =>
        `<tr><td style="padding:10px 12px;border-bottom:1px solid ${borderColor};color:#1f2937;">${idx + 1}</td><td style="padding:10px 12px;border-bottom:1px solid ${borderColor};color:#111827;font-weight:600;">${u.name}</td><td style="padding:10px 12px;border-bottom:1px solid ${borderColor};color:#374151;">${u.email}</td><td style="padding:10px 12px;border-bottom:1px solid ${borderColor};color:#475569;">${dateLabel}</td></tr>`
    )
    .join('');
}

function buildCombinedHtml(params: {
  moderateDate: string;
  criticalMissingDate: string;
  criticalGraceDate: string;
  moderateUsers: UserRow[];
  criticalUsers: UserRow[];
}): string {
  const moderateHuman = formatHumanDate(params.moderateDate);
  const missingHuman = formatHumanDate(params.criticalMissingDate);
  const graceHuman = formatHumanDate(params.criticalGraceDate);
  const reportDateHuman = formatHumanDate(params.moderateDate);
  const reviewUrl = getReviewEmpUrl({
    severity: 'summary',
    startDate: params.criticalMissingDate,
    endDate: params.criticalGraceDate,
  });

  const moderateRows = buildUsersRows(params.moderateUsers, '#64748b', '#e5e7eb', moderateHuman);
  const criticalRows = buildUsersRows(params.criticalUsers, '#7f1d1d', '#fecaca', missingHuman);

  return `
    <html>
      <body style="margin:0;padding:20px;background:#f3f6fb;font-family:Segoe UI,Arial,sans-serif;color:#0f172a;">
        <div style="max-width:860px;margin:auto;background:#fff;border:1px solid #e5e7eb;border-radius:12px;overflow:hidden;box-shadow:0 8px 28px rgba(16,24,40,0.08);">
          <div style="padding:18px 22px;background:linear-gradient(90deg,#1d4ed8,#2563eb);color:#fff;">
            <h2 style="margin:0;">Activity Missing Entry Summary</h2>
            <div style="margin-top:6px;font-size:12px;opacity:0.9;">Automated daily summary containing Moderate and Critical details</div>
            <div style="margin-top:6px;font-size:13px;font-weight:600;">Report Date: ${reportDateHuman}</div>
          </div>

          <div style="padding:18px 22px;">
            <h3 style="margin:0 0 8px 0;color:#1d4ed8;">Moderate</h3>
            <p style="margin:0 0 10px 0;color:#475569;"><strong>Date Checked:</strong> ${moderateHuman}</p>
            <p style="margin:0 0 10px 0;color:#475569;"><strong>Total Users:</strong> ${params.moderateUsers.length}</p>
            <table style="width:100%;border-collapse:collapse;border:1px solid #e5e7eb;border-radius:8px;overflow:hidden;background:#fff;">
              <thead>
                <tr style="background:#f8fafc;">
                  <th style="padding:8px;text-align:left;border-bottom:1px solid #e5e7eb;">#</th>
                  <th style="padding:8px;text-align:left;border-bottom:1px solid #e5e7eb;">User Name</th>
                  <th style="padding:8px;text-align:left;border-bottom:1px solid #e5e7eb;">Email</th>
                  <th style="padding:8px;text-align:left;border-bottom:1px solid #e5e7eb;">Date</th>
                </tr>
              </thead>
              <tbody>${moderateRows}</tbody>
            </table>
          </div>

          <div style="padding:18px 22px;background:#fff7f7;border-top:1px solid #fee2e2;">
            <h3 style="margin:0 0 8px 0;color:#b91c1c;">Critical</h3>
            <p style="margin:0 0 10px 0;color:#7f1d1d;"><strong>Missing Date:</strong> ${missingHuman}</p>
            <p style="margin:0 0 10px 0;color:#7f1d1d;">No Task/Meeting/Leave for ${missingHuman} and no update till ${graceHuman} 11:59 PM.</p>
            <p style="margin:0 0 10px 0;color:#7f1d1d;"><strong>Total Users:</strong> ${params.criticalUsers.length}</p>
            <table style="width:100%;border-collapse:collapse;border:1px solid #fecaca;border-radius:8px;overflow:hidden;background:#fff;">
              <thead>
                <tr style="background:#fff1f2;">
                  <th style="padding:8px;text-align:left;border-bottom:1px solid #fecaca;">#</th>
                  <th style="padding:8px;text-align:left;border-bottom:1px solid #fecaca;">User Name</th>
                  <th style="padding:8px;text-align:left;border-bottom:1px solid #fecaca;">Email</th>
                  <th style="padding:8px;text-align:left;border-bottom:1px solid #fecaca;">Date</th>
                </tr>
              </thead>
              <tbody>${criticalRows}</tbody>
            </table>
          </div>

          <div style="padding:16px 22px;">
            <a href="${reviewUrl}" style="display:inline-block;background:#0f172a;color:#fff;text-decoration:none;padding:10px 14px;border-radius:8px;font-weight:700;">View in Review Emp</a>
          </div>
        </div>
      </body>
    </html>`;
}

function buildCombinedPlainText(params: {
  moderateDate: string;
  criticalMissingDate: string;
  criticalGraceDate: string;
  moderateUsers: UserRow[];
  criticalUsers: UserRow[];
}): string {
  const moderateHuman = formatHumanDate(params.moderateDate);
  const missingHuman = formatHumanDate(params.criticalMissingDate);
  const graceHuman = formatHumanDate(params.criticalGraceDate);
  const reviewUrl = getReviewEmpUrl({
    severity: 'summary',
    startDate: params.criticalMissingDate,
    endDate: params.criticalGraceDate,
  });

  const moderateList = params.moderateUsers.length
    ? params.moderateUsers.map((u, idx) => `${idx + 1}. ${u.name} (${u.email})`).join('\n')
    : '0 (No users)';

  const criticalList = params.criticalUsers.length
    ? params.criticalUsers.map((u, idx) => `${idx + 1}. ${u.name} (${u.email})`).join('\n')
    : '0 (No users)';

  return [
    'Activity Missing Entry Summary',
    `Report Date: ${formatHumanDate(params.moderateDate)}`,
    '',
    'Moderate:',
    `Date Checked: ${moderateHuman}`,
    `Total Users: ${params.moderateUsers.length}`,
    moderateList,
    '',
    'Critical:',
    `Missing Date: ${missingHuman}`,
    `Condition: No Task/Meeting/Leave for ${missingHuman} and no update till ${graceHuman} 11:59 PM.`,
    `Total Users: ${params.criticalUsers.length}`,
    criticalList,
    '',
    `Review Link: ${reviewUrl}`,
  ].join('\n');
}

async function runMissingActivityNotificationJob(): Promise<void> {
  if (isRunning) return;
  isRunning = true;

  try {
    await ensureAlertLogTable();

    // Use previous working dates (excluding Sunday, 2nd Saturday, configured holidays)
    // so off days are not considered in Moderate/Critical sharing.
    const runDateInIST = getISODateInTimezone(new Date(), BUSINESS_TIMEZONE);
    const workingDates = await getPreviousWorkingDates(runDateInIST, 2);
    if (workingDates.length < 2) {
      return;
    }

    const evaluationDate = workingDates[0];
    const criticalMissingDate = workingDates[1];
    const criticalGraceDate = evaluationDate;

    const moderateUsers = await getUsersMissingTaskAndMeeting(evaluationDate);
    const criticalUsers = await getUsersMissingTaskMeetingLeaveForTwoDays(criticalMissingDate, criticalGraceDate);

    // Send exactly one summary email containing both sections (with zero counts where applicable).
    if (moderateUsers.length === 0 && criticalUsers.length === 0) {
      return;
    }

    const claimed = await claimSummaryWindow(evaluationDate);
    if (!claimed) {
      return;
    }

    try {
      await sendMissingActivityAlertEmail({
        severity: criticalUsers.length > 0 ? 'Critical' : 'Moderate',
        subjectDateText: formatHumanDate(evaluationDate),
        plainTextBody: buildCombinedPlainText({
          moderateDate: evaluationDate,
          criticalMissingDate,
          criticalGraceDate,
          moderateUsers,
          criticalUsers,
        }),
        htmlBody: buildCombinedHtml({
          moderateDate: evaluationDate,
          criticalMissingDate,
          criticalGraceDate,
          moderateUsers,
          criticalUsers,
        }),
      });

      await markSummarySent(evaluationDate);
    } catch (err) {
      await releaseSummaryClaimOnFailure(evaluationDate);
      throw err;
    }
  } catch (err) {
    console.error('Missing activity notification job failed:', err);
  } finally {
    isRunning = false;
  }
}

export function initializeMissingActivityNotifier(): void {
  // Runs every day at 12:01 AM IST
  cron.schedule('1 0 * * *', () => {
    void runMissingActivityNotificationJob();
  }, { timezone: 'Asia/Kolkata' });
}
