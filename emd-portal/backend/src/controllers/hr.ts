import { Response } from 'express';
import axios from 'axios';
import fs from 'fs';
import os from 'os';
import path from 'path';
import zlib from 'zlib';
import { spawnSync } from 'child_process';
import { getPool } from '../config/database';
import { AuthenticatedRequest } from '../middleware/auth';

const STAGES = [
  'new_applicant',
  'shortlisted_interview',
  'telephonic',
  'interview',
  'shortlisted',
  'hold',
  'rejected',
] as const;

type Stage = typeof STAGES[number];
type ActivityType = 'log' | 'remark';

const STAGE_LABELS: Record<Stage, string> = {
  new_applicant: 'New Applicant',
  shortlisted_interview: 'Shortlisted CVs',
  telephonic: 'Telephonic',
  interview: 'Interview',
  shortlisted: 'Selected',
  hold: 'Hold',
  rejected: 'Rejected',
};

function getStageLabel(stage: string | null | undefined) {
  if (!stage) return '-';
  return STAGE_LABELS[stage as Stage] || stage;
}

const UPLOAD_DIR = path.resolve(process.cwd(), 'uploads', 'hr-cv');
const UPLOAD_JD_DIR = path.resolve(process.cwd(), 'uploads', 'hr-jd');
const AZURE_UPLOADS_SAS_URL = String(
  process.env.AZURE_BLOB_UPLOADS_SAS_URL
  || process.env.AZURE_UPLOADS_SAS_URL
  || ''
).trim();
const AZURE_UPLOADS_REF_PREFIX = 'azure:uploads/';

function ensureUploadDir() {
  if (!fs.existsSync(UPLOAD_DIR)) {
    fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  }
}

function ensureJDUploadDir() {
  if (!fs.existsSync(UPLOAD_JD_DIR)) {
    fs.mkdirSync(UPLOAD_JD_DIR, { recursive: true });
  }
}

function hasAzureUploadsConfigured() {
  return !!AZURE_UPLOADS_SAS_URL;
}

function parseAzureContainerSasUrl(containerSasUrl: string) {
  const parsed = new URL(containerSasUrl);
  const baseUrl = `${parsed.origin}${parsed.pathname}`.replace(/\/$/, '');
  const sasQuery = parsed.search.replace(/^\?/, '');
  if (!sasQuery) {
    throw new Error('Invalid Azure SAS URL: query string is missing.');
  }
  return { baseUrl, sasQuery };
}

function sanitizeBlobSegment(input: string) {
  return String(input || '')
    .trim()
    .replace(/[^a-zA-Z0-9._/-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^[-/]+|[-/]+$/g, '')
    .slice(0, 220);
}

function buildAzureStoredPath(blobName: string) {
  return `${AZURE_UPLOADS_REF_PREFIX}${blobName}`;
}

function parseAzureStoredPath(storedPath: string) {
  if (!storedPath || !storedPath.startsWith(AZURE_UPLOADS_REF_PREFIX)) return null;
  const blobName = storedPath.slice(AZURE_UPLOADS_REF_PREFIX.length).trim();
  if (!blobName) return null;
  return blobName;
}

async function uploadBufferToAzureUploads(blobName: string, data: Buffer, contentType: string) {
  const { baseUrl, sasQuery } = parseAzureContainerSasUrl(AZURE_UPLOADS_SAS_URL);
  const encodedBlobName = blobName
    .split('/')
    .map((part) => encodeURIComponent(part))
    .join('/');
  const url = `${baseUrl}/${encodedBlobName}?${sasQuery}`;

  await axios.put(url, data, {
    headers: {
      'x-ms-blob-type': 'BlockBlob',
      'x-ms-version': '2023-11-03',
      'Content-Type': contentType || 'application/octet-stream',
    },
    maxBodyLength: Infinity,
    maxContentLength: Infinity,
    timeout: 120000,
  });
}

async function downloadBufferFromAzureUploads(blobName: string) {
  const { baseUrl, sasQuery } = parseAzureContainerSasUrl(AZURE_UPLOADS_SAS_URL);
  const encodedBlobName = blobName
    .split('/')
    .map((part) => encodeURIComponent(part))
    .join('/');
  const url = `${baseUrl}/${encodedBlobName}?${sasQuery}`;

  const response = await axios.get<ArrayBuffer>(url, {
    responseType: 'arraybuffer',
    timeout: 120000,
  });
  return Buffer.from(response.data);
}

async function deleteBufferFromAzureUploads(blobName: string) {
  const { baseUrl, sasQuery } = parseAzureContainerSasUrl(AZURE_UPLOADS_SAS_URL);
  const encodedBlobName = blobName
    .split('/')
    .map((part) => encodeURIComponent(part))
    .join('/');
  const url = `${baseUrl}/${encodedBlobName}?${sasQuery}`;

  try {
    await axios.delete(url, {
      headers: {
        'x-ms-version': '2023-11-03',
      },
      timeout: 120000,
    });
  } catch (error: any) {
    const status = Number(error?.response?.status || 0);
    if (status !== 404) throw error;
  }
}

function isAllowedDocumentMime(mime: string) {
  const allowedMime = [
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  ];
  return allowedMime.includes(mime);
}

function isAllowedDocumentFile(file?: Express.Multer.File) {
  if (!file) return false;

  const mime = String(file.mimetype || '').toLowerCase().trim();
  if (isAllowedDocumentMime(mime)) return true;

  const ext = String(file.originalname || '').toLowerCase().split('.').pop() || '';
  return ['pdf', 'doc', 'docx'].includes(ext);
}

async function saveCompressedDocumentForStorage(file: Express.Multer.File, folderPath: string, azurePrefix: string) {
  const compressed = zlib.gzipSync(file.buffer, { level: zlib.constants.Z_BEST_COMPRESSION });
  const safeName = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}.gz`;

  if (hasAzureUploadsConfigured()) {
    const blobPrefix = sanitizeBlobSegment(azurePrefix || 'hr');
    const blobName = `${blobPrefix}/${safeName}`;
    await uploadBufferToAzureUploads(blobName, compressed, 'application/gzip');
    return {
      compressed,
      finalPath: buildAzureStoredPath(blobName),
    };
  }

  if (folderPath === UPLOAD_DIR) ensureUploadDir();
  if (folderPath === UPLOAD_JD_DIR) ensureJDUploadDir();
  const finalPath = path.join(folderPath, safeName);
  fs.writeFileSync(finalPath, compressed);
  return {
    compressed,
    finalPath,
  };
}

async function readCompressedDocument(storedPath: string | null | undefined) {
  const normalizedPath = String(storedPath || '').trim();
  if (!normalizedPath) return null;

  const azureBlobName = parseAzureStoredPath(normalizedPath);
  if (azureBlobName) {
    if (!hasAzureUploadsConfigured()) return null;
    try {
      return await downloadBufferFromAzureUploads(azureBlobName);
    } catch {
      return null;
    }
  }

  if (!fs.existsSync(normalizedPath)) return null;
  return fs.readFileSync(normalizedPath);
}

async function removeStoredDocument(storedPath: string | null | undefined) {
  const normalizedPath = String(storedPath || '').trim();
  if (!normalizedPath) return;

  const azureBlobName = parseAzureStoredPath(normalizedPath);
  if (azureBlobName) {
    if (!hasAzureUploadsConfigured()) return;
    await deleteBufferFromAzureUploads(azureBlobName);
    return;
  }

  if (fs.existsSync(normalizedPath)) {
    try { fs.unlinkSync(normalizedPath); } catch {}
  }
}

async function previewCompressedDocumentAsPdf(
  compressedPath: string,
  originalName: string,
  mimeType: string,
  res: Response,
  notFoundError: string,
  failedError: string
) {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'doc-preview-'));
  let inputPath: string | null = null;
  let pdfPath: string | null = null;

  try {
    if (!compressedPath) {
      return res.status(404).json({ error: notFoundError });
    }

    const mime = (mimeType || '').toLowerCase();
    const ext = (originalName || '').toLowerCase().split('.').pop();
    const isPdf = mime.includes('pdf') || ext === 'pdf';

    const compressed = await readCompressedDocument(compressedPath);
    if (!compressed) {
      return res.status(404).json({ error: `${notFoundError} file missing from storage` });
    }
    const original = zlib.gunzipSync(compressed);

    if (isPdf) {
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', 'inline');
      return res.send(original);
    }

    const origExt = ext || 'docx';
    inputPath = path.join(tmpDir, `document.${origExt}`);
    fs.writeFileSync(inputPath, original);

    const result = spawnSync(
      'soffice',
      ['--headless', '--convert-to', 'pdf', '--outdir', tmpDir, inputPath],
      { timeout: 30000 }
    );

    if (result.status !== 0) {
      const stderr = result.stderr?.toString() || '';
      console.error('LibreOffice conversion failed:', stderr);
      return res.status(500).json({ error: 'Failed to convert document to PDF for preview' });
    }

    pdfPath = path.join(tmpDir, 'document.pdf');
    if (!fs.existsSync(pdfPath)) {
      return res.status(500).json({ error: 'PDF conversion output not found' });
    }

    const pdfBuffer = fs.readFileSync(pdfPath);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'inline');
    return res.send(pdfBuffer);
  } catch (error) {
    console.error(failedError, error);
    return res.status(500).json({ error: failedError });
  } finally {
    try { if (inputPath && fs.existsSync(inputPath)) fs.unlinkSync(inputPath); } catch {}
    try { if (pdfPath && fs.existsSync(pdfPath)) fs.unlinkSync(pdfPath); } catch {}
    try { fs.rmdirSync(tmpDir); } catch {}
  }
}

async function getUserPermissionFlags(userId: number) {
  const pool = getPool();
  const [rows] = await pool.query(
    `SELECT
      COALESCE(can_view_hr_recruitment, 0) AS can_view_hr_recruitment,
      COALESCE(can_create_hr_recruitment, 0) AS can_create_hr_recruitment,
      COALESCE(can_delete_hr_recruitment, 0) AS can_delete_hr_recruitment,
      COALESCE(is_admin, 0) AS is_admin
     FROM user_permissions
     WHERE user_id = ?
     LIMIT 1`,
    [userId]
  );

  const r = (rows as any[])[0] || {};
  return {
    canView: !!r.can_view_hr_recruitment,
    canCreate: !!r.can_create_hr_recruitment || !!r.can_view_hr_recruitment || !!r.is_admin,
    canDelete: !!r.can_delete_hr_recruitment || !!r.can_create_hr_recruitment || !!r.can_view_hr_recruitment || !!r.is_admin,
  };
}

function toApplicantDTO(row: any) {
  const normalizedStage = row.stage === 'total' ? 'new_applicant' : row.stage;

  return {
    id: String(row.id),
    name: row.name,
    phone: row.phone,
    email: row.email,
    position: row.position_applied,
    cvName: row.cv_original_name,
    cvCompressedSize: row.cv_compressed_size,
    cvOriginalSize: row.cv_original_size,
    stage: normalizedStage,
    remark: row.remark || undefined,
    interviewDate: row.interview_date || undefined,
    interviewTime: row.interview_time || undefined,
    interviewStatus: row.interview_status || undefined,
    revisedInterviewDate: row.revised_interview_date || undefined,
    source: row.source || null,
    sourceDetail: row.source_detail || null,
    addedAt: row.created_at,
  };
}

function toDeletedApplicantDTO(row: any) {
  return {
    ...toApplicantDTO(row),
    deletedAt: row.deleted_at || undefined,
    deletedByName: row.deleted_by_name || undefined,
  };
}

async function createApplicantActivity(
  applicantId: number,
  userId: number,
  activityType: ActivityType,
  message: string
) {
  const pool = getPool();
  await pool.query(
    `INSERT INTO hr_applicant_activity (applicant_id, user_id, activity_type, message)
     VALUES (?, ?, ?, ?)`,
    [applicantId, userId, activityType, String(message || '').trim()]
  );
}

export async function listApplicants(req: AuthenticatedRequest, res: Response) {
  try {
    const userId = Number(req.user?.id);
    const perms = await getUserPermissionFlags(userId);
    if (!perms.canView) {
      return res.status(403).json({ error: 'Permission denied' });
    }

    const pool = getPool();
    const [rows] = await pool.query(
      `SELECT id, name, phone, email, position_applied, cv_original_name,
              cv_compressed_size, cv_original_size, stage, remark,
              interview_date, interview_time, interview_status, revised_interview_date,
              source, source_detail, created_at
       FROM hr_applicants
       WHERE COALESCE(is_deleted, 0) = 0
       ORDER BY created_at DESC`
    );

    return res.json({ data: (rows as any[]).map(toApplicantDTO) });
  } catch (error) {
    console.error('Error listing HR applicants:', error);
    return res.status(500).json({ error: 'Failed to list applicants' });
  }
}

export async function createApplicant(req: AuthenticatedRequest, res: Response) {
  let createdStoredPath: string | null = null;
  try {
    const userId = Number(req.user?.id);
    const perms = await getUserPermissionFlags(userId);
    if (!perms.canCreate) {
      return res.status(403).json({ error: 'Permission denied' });
    }

    const { name, phone, email, position, source, sourceDetail, stage, remark } = req.body as Record<string, string>;
    const cv = (req as any).file as Express.Multer.File | undefined;

    if (!name || !phone || !email || !position || !cv) {
      return res.status(400).json({ error: 'Name, phone, email, position, and CV are required' });
    }

    if (!/^\d{10}$/.test(String(phone).replace(/\s/g, ''))) {
      return res.status(400).json({ error: 'Phone number must be 10 digits' });
    }

    if (!isAllowedDocumentFile(cv)) {
      return res.status(400).json({ error: 'Only PDF or Word files are allowed' });
    }

    if (stage && !STAGES.includes(stage as Stage)) {
      return res.status(400).json({ error: 'Invalid stage' });
    }

    const normalizedStage = (stage && STAGES.includes(stage as Stage) ? stage : 'new_applicant') as Stage;
    const normalizedRemark = String(remark || '').trim();

    const pool = getPool();
    const [existingRows] = await pool.query(
      `SELECT name, phone, email FROM hr_applicants`
    );

    const dupe = (existingRows as any[]).find((a) => {
      let matches = 0;
      if (String(a.name).toLowerCase() === String(name).toLowerCase()) matches++;
      if (String(a.phone).replace(/\s/g, '') === String(phone).replace(/\s/g, '')) matches++;
      if (String(a.email).toLowerCase() === String(email).toLowerCase()) matches++;
      return matches >= 2;
    });

    if (dupe) {
      return res.status(409).json({ error: 'Applicant already exists' });
    }

    const saved = await saveCompressedDocumentForStorage(cv, UPLOAD_DIR, 'hr/cv');
    createdStoredPath = saved.finalPath;

    const [result] = await pool.query(
      `INSERT INTO hr_applicants (
        user_id, name, phone, email, position_applied, stage,
        cv_original_name, cv_mime_type, cv_stored_path, cv_original_size, cv_compressed_size,
        source, source_detail, remark
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        userId,
        String(name).trim(),
        String(phone).trim(),
        String(email).trim(),
        String(position).trim(),
        normalizedStage,
        cv.originalname,
        cv.mimetype,
        saved.finalPath,
        cv.size,
        saved.compressed.length,
        source || null,
        sourceDetail ? String(sourceDetail).trim() : null,
        normalizedRemark || null,
      ]
    );

    const insertId = (result as any).insertId;
    await createApplicantActivity(insertId, userId, 'log', 'Applicant profile created');
    if (normalizedStage !== 'new_applicant') {
      await createApplicantActivity(insertId, userId, 'log', `Initial stage set: "${getStageLabel('new_applicant')}" → "${getStageLabel(normalizedStage)}"`);
    }
    if (normalizedRemark) {
      await createApplicantActivity(insertId, userId, 'remark', normalizedRemark);
    }

    const [rows] = await pool.query(
      `SELECT id, name, phone, email, position_applied, cv_original_name,
              cv_compressed_size, cv_original_size, stage, remark,
              interview_date, interview_time, interview_status, revised_interview_date,
              source, source_detail, created_at
       FROM hr_applicants WHERE id = ? LIMIT 1`,
      [insertId]
    );

    return res.status(201).json({ data: toApplicantDTO((rows as any[])[0]) });
  } catch (error) {
    if (createdStoredPath) {
      try { await removeStoredDocument(createdStoredPath); } catch {}
    }
    console.error('Error creating HR applicant:', error);
    return res.status(500).json({ error: 'Failed to create applicant' });
  }
}

export async function updateApplicant(req: AuthenticatedRequest, res: Response) {
  try {
    const userId = Number(req.user?.id);
    const perms = await getUserPermissionFlags(userId);
    if (!perms.canCreate) {
      return res.status(403).json({ error: 'Permission denied' });
    }

    const id = Number(req.params.id);
    if (!id) {
      return res.status(400).json({ error: 'Invalid applicant id' });
    }

    const {
      name,
      phone,
      email,
      position,
      stage,
      remark,
      interviewDate,
      interviewTime,
      interviewStatus,
      revisedInterviewDate,
      source,
      sourceDetail,
    } = req.body as Record<string, string | null | undefined>;

    const hasRemark = Object.prototype.hasOwnProperty.call(req.body, 'remark');
    const hasInterviewDate = Object.prototype.hasOwnProperty.call(req.body, 'interviewDate');
    const hasInterviewTime = Object.prototype.hasOwnProperty.call(req.body, 'interviewTime');
    const hasInterviewStatus = Object.prototype.hasOwnProperty.call(req.body, 'interviewStatus');
    const hasRevisedInterviewDate = Object.prototype.hasOwnProperty.call(req.body, 'revisedInterviewDate');

    const normalizedRemark = hasRemark
      ? (remark ? String(remark).trim() : null)
      : null;
    const normalizedInterviewDate = hasInterviewDate
      ? (interviewDate ? String(interviewDate) : null)
      : null;
    const normalizedInterviewTime = hasInterviewTime
      ? (interviewTime ? String(interviewTime) : null)
      : null;
    const normalizedInterviewStatus = hasInterviewStatus
      ? (interviewStatus ? String(interviewStatus) : null)
      : null;
    const normalizedRevisedInterviewDate = hasRevisedInterviewDate
      ? (revisedInterviewDate ? String(revisedInterviewDate) : null)
      : null;

    if (stage && !STAGES.includes(stage as Stage)) {
      return res.status(400).json({ error: 'Invalid stage' });
    }

    if (phone && !/^\d{10}$/.test(String(phone).replace(/\s/g, ''))) {
      return res.status(400).json({ error: 'Phone number must be 10 digits' });
    }

    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email))) {
      return res.status(400).json({ error: 'Please enter a valid email address' });
    }

    const pool = getPool();
    const [beforeRows] = await pool.query(
      `SELECT id, name, phone, email, position_applied, stage,
              interview_date, interview_time, interview_status, revised_interview_date,
              source, source_detail
       FROM hr_applicants WHERE id = ? LIMIT 1`,
      [id]
    );

    const before = (beforeRows as any[])[0];
    if (!before) {
      return res.status(404).json({ error: 'Applicant not found' });
    }

    await pool.query(
      `UPDATE hr_applicants
       SET name = COALESCE(?, name),
           phone = COALESCE(?, phone),
           email = COALESCE(?, email),
           position_applied = COALESCE(?, position_applied),
           stage = COALESCE(?, stage),
           remark = CASE WHEN ? THEN ? ELSE remark END,
           interview_date = CASE WHEN ? THEN ? ELSE interview_date END,
           interview_time = CASE WHEN ? THEN ? ELSE interview_time END,
           interview_status = CASE WHEN ? THEN ? ELSE interview_status END,
           revised_interview_date = CASE WHEN ? THEN ? ELSE revised_interview_date END,
           source = CASE WHEN ? IS NOT NULL THEN ? ELSE source END,
           source_detail = CASE WHEN ? IS NOT NULL THEN ? ELSE source_detail END,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = ?`,
      [
        name ? String(name).trim() : null,
        phone ? String(phone).trim() : null,
        email ? String(email).trim() : null,
        position ? String(position).trim() : null,
        stage || null,
        hasRemark ? 1 : 0,
        normalizedRemark,
        hasInterviewDate ? 1 : 0,
        normalizedInterviewDate,
        hasInterviewTime ? 1 : 0,
        normalizedInterviewTime,
        hasInterviewStatus ? 1 : 0,
        normalizedInterviewStatus,
        hasRevisedInterviewDate ? 1 : 0,
        normalizedRevisedInterviewDate,
        source !== undefined ? source : null, source !== undefined ? (source || null) : null,
        sourceDetail !== undefined ? sourceDetail : null, sourceDetail !== undefined ? (String(sourceDetail || '').trim() || null) : null,
        id,
      ]
    );

    const logMessages: string[] = [];

    if (name && String(name).trim() !== String(before.name || '')) {
      logMessages.push(`Name updated: "${before.name}" → "${String(name).trim()}"`);
    }
    if (phone && String(phone).trim() !== String(before.phone || '')) {
      logMessages.push(`Phone updated: "${before.phone}" → "${String(phone).trim()}"`);
    }
    if (email && String(email).trim().toLowerCase() !== String(before.email || '').toLowerCase()) {
      logMessages.push(`Email updated: "${before.email}" → "${String(email).trim()}"`);
    }
    if (position && String(position).trim() !== String(before.position_applied || '')) {
      logMessages.push(`Position updated: "${before.position_applied}" → "${String(position).trim()}"`);
    }
    if (stage && stage !== before.stage) {
      logMessages.push(`Stage changed: "${getStageLabel(before.stage)}" → "${getStageLabel(stage)}"`);
    }

    const beforeInterviewDate = before.interview_date
      ? String(before.interview_date).slice(0, 10)
      : '';
    const beforeInterviewTime = before.interview_time || '';
    const beforeInterviewStatus = before.interview_status || '';
    const beforeRevisedDate = before.revised_interview_date
      ? String(before.revised_interview_date).slice(0, 10)
      : '';

    if (hasInterviewDate && (normalizedInterviewDate || '') !== beforeInterviewDate) {
      logMessages.push(`Interview date updated: "${beforeInterviewDate || '-'}" → "${normalizedInterviewDate || '-'}"`);
    }
    if (hasInterviewTime && (normalizedInterviewTime || '') !== beforeInterviewTime) {
      logMessages.push(`Interview time updated: "${beforeInterviewTime || '-'}" → "${normalizedInterviewTime || '-'}"`);
    }
    if (hasInterviewStatus && (normalizedInterviewStatus || '') !== beforeInterviewStatus) {
      logMessages.push(`Interview status updated: "${beforeInterviewStatus || '-'}" → "${normalizedInterviewStatus || '-'}"`);
    }
    if (hasRevisedInterviewDate && (normalizedRevisedInterviewDate || '') !== beforeRevisedDate) {
      logMessages.push(`Revised interview date updated: "${beforeRevisedDate || '-'}" → "${normalizedRevisedInterviewDate || '-'}"`);
    }

    if (source !== undefined && (source || null) !== (before.source || null)) {
      logMessages.push(`Source updated: "${before.source || '-'}" → "${source || '-'}"`);
    }
    if (sourceDetail !== undefined && (String(sourceDetail || '').trim() || null) !== (before.source_detail || null)) {
      logMessages.push(`Source detail updated: "${before.source_detail || '-'}" → "${String(sourceDetail || '').trim() || '-'}"`);
    }

    if (remark && String(remark).trim()) {
      await createApplicantActivity(id, userId, 'remark', String(remark).trim());
    }

    for (const message of logMessages) {
      await createApplicantActivity(id, userId, 'log', message);
    }

    const [rows] = await pool.query(
      `SELECT id, name, phone, email, position_applied, cv_original_name,
              cv_compressed_size, cv_original_size, stage, remark,
              interview_date, interview_time, interview_status, revised_interview_date,
              source, source_detail, created_at
       FROM hr_applicants WHERE id = ? LIMIT 1`,
      [id]
    );

    const applicant = (rows as any[])[0];
    if (!applicant) {
      return res.status(404).json({ error: 'Applicant not found' });
    }

    return res.json({ data: toApplicantDTO(applicant) });
  } catch (error) {
    console.error('Error updating HR applicant:', error);
    return res.status(500).json({ error: 'Failed to update applicant' });
  }
}

export async function deleteApplicant(req: AuthenticatedRequest, res: Response) {
  try {
    const userId = Number(req.user?.id);
    const perms = await getUserPermissionFlags(userId);

    const id = Number(req.params.id);
    if (!id) {
      return res.status(400).json({ error: 'Invalid applicant id' });
    }

    const pool = getPool();
    const [rows] = await pool.query('SELECT user_id, cv_stored_path, is_deleted FROM hr_applicants WHERE id = ? LIMIT 1', [id]);
    const applicant = (rows as any[])[0];

    if (!applicant) {
      return res.status(404).json({ error: 'Applicant not found' });
    }

    if (Number(applicant.is_deleted || 0) === 1) {
      return res.status(400).json({ error: 'Applicant is already deleted' });
    }

    // Allow delete if user has global delete permission OR owns this applicant record.
    const isOwner = Number(applicant.user_id) === userId;
    if (!perms.canDelete && !isOwner) {
      return res.status(403).json({ error: 'Permission denied' });
    }

    await pool.query(
      `UPDATE hr_applicants
       SET is_deleted = 1,
           deleted_at = CURRENT_TIMESTAMP,
           deleted_by = ?,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = ?`,
      [userId, id]
    );

    await createApplicantActivity(id, userId, 'log', 'Applicant moved to Deleted list');

    return res.json({ success: true });
  } catch (error) {
    console.error('Error deleting HR applicant:', error);
    return res.status(500).json({ error: 'Failed to delete applicant' });
  }
}

export async function listDeletedApplicants(req: AuthenticatedRequest, res: Response) {
  try {
    const userId = Number(req.user?.id);
    const perms = await getUserPermissionFlags(userId);
    if (!perms.canView) {
      return res.status(403).json({ error: 'Permission denied' });
    }

    const pool = getPool();
    const [rows] = await pool.query(
      `SELECT a.id, a.name, a.phone, a.email, a.position_applied, a.cv_original_name,
              a.cv_compressed_size, a.cv_original_size, a.stage, a.remark,
              a.interview_date, a.interview_time, a.interview_status, a.revised_interview_date,
              a.source, a.source_detail, a.created_at, a.deleted_at,
              COALESCE(u.name, u.email, CONCAT('User-', a.deleted_by)) AS deleted_by_name
       FROM hr_applicants a
       LEFT JOIN users u ON u.id = a.deleted_by
       WHERE COALESCE(a.is_deleted, 0) = 1
       ORDER BY a.deleted_at DESC, a.id DESC`
    );

    return res.json({ data: (rows as any[]).map(toDeletedApplicantDTO) });
  } catch (error) {
    console.error('Error listing deleted HR applicants:', error);
    return res.status(500).json({ error: 'Failed to list deleted applicants' });
  }
}

export async function restoreApplicant(req: AuthenticatedRequest, res: Response) {
  try {
    const userId = Number(req.user?.id);
    const perms = await getUserPermissionFlags(userId);

    const id = Number(req.params.id);
    if (!id) {
      return res.status(400).json({ error: 'Invalid applicant id' });
    }

    const pool = getPool();
    const [rows] = await pool.query(
      'SELECT id, user_id, is_deleted FROM hr_applicants WHERE id = ? LIMIT 1',
      [id]
    );
    const applicant = (rows as any[])[0];

    if (!applicant) {
      return res.status(404).json({ error: 'Applicant not found' });
    }

    const isOwner = Number(applicant.user_id) === userId;
    if (!perms.canDelete && !isOwner) {
      return res.status(403).json({ error: 'Permission denied' });
    }

    if (Number(applicant.is_deleted || 0) !== 1) {
      return res.status(400).json({ error: 'Applicant is not deleted' });
    }

    await pool.query(
      `UPDATE hr_applicants
       SET is_deleted = 0,
           deleted_at = NULL,
           deleted_by = NULL,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = ?`,
      [id]
    );

    await createApplicantActivity(id, userId, 'log', 'Applicant restored from Deleted list');

    const [updatedRows] = await pool.query(
      `SELECT id, name, phone, email, position_applied, cv_original_name,
              cv_compressed_size, cv_original_size, stage, remark,
              interview_date, interview_time, interview_status, revised_interview_date,
              source, source_detail, created_at
       FROM hr_applicants WHERE id = ? LIMIT 1`,
      [id]
    );

    const updated = (updatedRows as any[])[0];
    if (!updated) {
      return res.status(404).json({ error: 'Applicant not found after restore' });
    }

    return res.json({ data: toApplicantDTO(updated) });
  } catch (error) {
    console.error('Error restoring HR applicant:', error);
    return res.status(500).json({ error: 'Failed to restore applicant' });
  }
}

export async function permanentlyDeleteApplicant(req: AuthenticatedRequest, res: Response) {
  try {
    const userId = Number(req.user?.id);
    const perms = await getUserPermissionFlags(userId);

    const id = Number(req.params.id);
    if (!id) {
      return res.status(400).json({ error: 'Invalid applicant id' });
    }

    const pool = getPool();
    const [rows] = await pool.query(
      'SELECT id, user_id, cv_stored_path, COALESCE(is_deleted, 0) AS is_deleted FROM hr_applicants WHERE id = ? LIMIT 1',
      [id]
    );
    const applicant = (rows as any[])[0];

    if (!applicant) {
      return res.status(404).json({ error: 'Applicant not found' });
    }

    const isOwner = Number(applicant.user_id) === userId;
    if (!perms.canDelete && !isOwner) {
      return res.status(403).json({ error: 'Permission denied' });
    }

    if (Number(applicant.is_deleted || 0) !== 1) {
      return res.status(400).json({ error: 'Only deleted applicants can be permanently removed' });
    }

    const filePath = applicant.cv_stored_path as string | null;

    await pool.query('DELETE FROM hr_applicants WHERE id = ?', [id]);

    if (filePath) {
      try { await removeStoredDocument(filePath); } catch {}
    }

    return res.json({ success: true });
  } catch (error) {
    console.error('Error permanently deleting HR applicant:', error);
    return res.status(500).json({ error: 'Failed to permanently delete applicant' });
  }
}

export async function listApplicantActivity(req: AuthenticatedRequest, res: Response) {
  try {
    const userId = Number(req.user?.id);
    const perms = await getUserPermissionFlags(userId);
    if (!perms.canView) {
      return res.status(403).json({ error: 'Permission denied' });
    }

    const id = Number(req.params.id);
    if (!id) {
      return res.status(400).json({ error: 'Invalid applicant id' });
    }

    const pool = getPool();
    const [rows] = await pool.query(
      `SELECT a.id, a.activity_type, a.message, a.created_at,
              COALESCE(u.name, u.email, CONCAT('User-', a.user_id)) AS actor_name
       FROM hr_applicant_activity a
       LEFT JOIN users u ON u.id = a.user_id
       WHERE a.applicant_id = ?
       ORDER BY a.created_at DESC, a.id DESC`,
      [id]
    );

    return res.json({
      data: (rows as any[]).map((r) => ({
        id: String(r.id),
        type: r.activity_type,
        message: r.message,
        actorName: r.actor_name,
        createdAt: r.created_at,
      })),
    });
  } catch (error) {
    console.error('Error listing HR applicant activity:', error);
    return res.status(500).json({ error: 'Failed to list applicant activity' });
  }
}

export async function addApplicantRemark(req: AuthenticatedRequest, res: Response) {
  try {
    const userId = Number(req.user?.id);
    const perms = await getUserPermissionFlags(userId);
    if (!perms.canCreate) {
      return res.status(403).json({ error: 'Permission denied' });
    }

    const id = Number(req.params.id);
    if (!id) {
      return res.status(400).json({ error: 'Invalid applicant id' });
    }

    const remark = String(req.body?.remark || '').trim();
    if (!remark) {
      return res.status(400).json({ error: 'Remark is required' });
    }

    const pool = getPool();
    const [existsRows] = await pool.query('SELECT id FROM hr_applicants WHERE id = ? LIMIT 1', [id]);
    if (!(existsRows as any[])[0]) {
      return res.status(404).json({ error: 'Applicant not found' });
    }

    await createApplicantActivity(id, userId, 'remark', remark);

    await pool.query(
      `UPDATE hr_applicants
       SET remark = ?, updated_at = CURRENT_TIMESTAMP
       WHERE id = ?`,
      [remark, id]
    );

    return res.status(201).json({ success: true });
  } catch (error) {
    console.error('Error adding HR applicant remark:', error);
    return res.status(500).json({ error: 'Failed to add remark' });
  }
}

export async function downloadApplicantCV(req: AuthenticatedRequest, res: Response) {
  try {
    const userId = Number(req.user?.id);
    const perms = await getUserPermissionFlags(userId);
    if (!perms.canView) {
      return res.status(403).json({ error: 'Permission denied' });
    }

    const id = Number(req.params.id);
    const pool = getPool();
    const [rows] = await pool.query(
      'SELECT cv_original_name, cv_mime_type, cv_stored_path FROM hr_applicants WHERE id = ? LIMIT 1',
      [id]
    );

    const row = (rows as any[])[0];
    if (!row || !row.cv_stored_path) {
      return res.status(404).json({ error: 'CV not found' });
    }

    const compressed = await readCompressedDocument(row.cv_stored_path);
    if (!compressed) {
      return res.status(404).json({ error: 'CV file missing from storage' });
    }
    const original = zlib.gunzipSync(compressed);

    res.setHeader('Content-Type', row.cv_mime_type || 'application/octet-stream');
    res.setHeader('Content-Disposition', `attachment; filename="${row.cv_original_name || `cv-${id}`}"`);
    return res.send(original);
  } catch (error) {
    console.error('Error downloading HR applicant CV:', error);
    return res.status(500).json({ error: 'Failed to download CV' });
  }
}

export async function previewApplicantCV(req: AuthenticatedRequest, res: Response) {
  try {
    const userId = Number(req.user?.id);
    const perms = await getUserPermissionFlags(userId);
    if (!perms.canView) {
      return res.status(403).json({ error: 'Permission denied' });
    }

    const id = Number(req.params.id);
    const pool = getPool();
    const [rows] = await pool.query(
      'SELECT cv_original_name, cv_mime_type, cv_stored_path FROM hr_applicants WHERE id = ? LIMIT 1',
      [id]
    );

    const row = (rows as any[])[0];
    return previewCompressedDocumentAsPdf(
      row?.cv_stored_path,
      row?.cv_original_name,
      row?.cv_mime_type,
      res,
      'CV not found',
      'Failed to preview CV'
    );
  } catch (error) {
    console.error('Error previewing HR applicant CV:', error);
    return res.status(500).json({ error: 'Failed to preview CV' });
  }
}

export async function uploadApplicantCV(req: AuthenticatedRequest, res: Response) {
  let newStoredPath: string | null = null;
  try {
    const userId = Number(req.user?.id);
    const perms = await getUserPermissionFlags(userId);
    if (!perms.canCreate) {
      return res.status(403).json({ error: 'Permission denied' });
    }

    const id = Number(req.params.id);
    if (!id) {
      return res.status(400).json({ error: 'Invalid applicant id' });
    }

    const cv = (req as any).file as Express.Multer.File | undefined;
    if (!cv) {
      return res.status(400).json({ error: 'CV file is required' });
    }

    if (!isAllowedDocumentFile(cv)) {
      return res.status(400).json({ error: 'Only PDF or Word files are allowed' });
    }

    const saved = await saveCompressedDocumentForStorage(cv, UPLOAD_DIR, 'hr/cv');
    newStoredPath = saved.finalPath;

    const pool = getPool();
    const [existingRows] = await pool.query(
      `SELECT id, cv_stored_path, cv_original_name, COALESCE(is_deleted, 0) AS is_deleted
       FROM hr_applicants WHERE id = ? LIMIT 1`,
      [id]
    );

    const existing = (existingRows as any[])[0];
    if (!existing) {
      try { if (newStoredPath) await removeStoredDocument(newStoredPath); } catch {}
      return res.status(404).json({ error: 'Applicant not found' });
    }

    if (Number(existing.is_deleted || 0) === 1) {
      try { if (newStoredPath) await removeStoredDocument(newStoredPath); } catch {}
      return res.status(400).json({ error: 'Cannot update CV for deleted applicant' });
    }

    await pool.query(
      `UPDATE hr_applicants
       SET cv_original_name = ?,
           cv_mime_type = ?,
           cv_stored_path = ?,
           cv_original_size = ?,
           cv_compressed_size = ?,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = ?`,
      [
        cv.originalname,
        cv.mimetype,
        saved.finalPath,
        cv.size,
        saved.compressed.length,
        id,
      ]
    );

    const oldFilePath = existing.cv_stored_path as string | null;
    if (oldFilePath && oldFilePath !== saved.finalPath) {
      try { await removeStoredDocument(oldFilePath); } catch {}
    }

    await createApplicantActivity(
      id,
      userId,
      'log',
      `CV updated: "${existing.cv_original_name || '-'}" → "${cv.originalname}"`
    );

    const [rows] = await pool.query(
      `SELECT id, name, phone, email, position_applied, cv_original_name,
              cv_compressed_size, cv_original_size, stage, remark,
              interview_date, interview_time, interview_status, revised_interview_date,
              source, source_detail, created_at
       FROM hr_applicants WHERE id = ? LIMIT 1`,
      [id]
    );

    const applicant = (rows as any[])[0];
    if (!applicant) {
      return res.status(404).json({ error: 'Applicant not found after CV update' });
    }

    return res.json({ data: toApplicantDTO(applicant) });
  } catch (error) {
    if (newStoredPath) {
      try { await removeStoredDocument(newStoredPath); } catch {}
    }
    console.error('Error uploading HR applicant CV:', error);
    return res.status(500).json({ error: 'Failed to update CV' });
  }
}

export async function listPositions(req: AuthenticatedRequest, res: Response) {
  try {
    const userId = Number(req.user?.id);
    const perms = await getUserPermissionFlags(userId);
    if (!perms.canView) {
      return res.status(403).json({ error: 'Permission denied' });
    }

    const pool = getPool();
    const [rows] = await pool.query(
      `SELECT id, title, department, location, openings, created_at,
              jd_original_name, jd_mime_type, jd_stored_path, jd_original_size, jd_compressed_size
       FROM hr_positions
       ORDER BY created_at DESC`
    );

    return res.json({
      data: (rows as any[]).map((r) => ({
        id: String(r.id),
        title: r.title,
        department: r.department,
        location: r.location,
        openings: Number(r.openings),
        hasJd: !!r.jd_stored_path,
        jdName: r.jd_original_name || null,
        jdMimeType: r.jd_mime_type || null,
        jdOriginalSize: r.jd_original_size ? Number(r.jd_original_size) : null,
        jdCompressedSize: r.jd_compressed_size ? Number(r.jd_compressed_size) : null,
        createdAt: r.created_at,
      })),
    });
  } catch (error) {
    console.error('Error listing HR positions:', error);
    return res.status(500).json({ error: 'Failed to list positions' });
  }
}

export async function createPosition(req: AuthenticatedRequest, res: Response) {
  let createdStoredPath: string | null = null;
  try {
    const userId = Number(req.user?.id);
    const perms = await getUserPermissionFlags(userId);
    if (!perms.canCreate) {
      return res.status(403).json({ error: 'Permission denied' });
    }

    const { title, department, location } = req.body as Record<string, string | number>;
    const jd = (req as any).file as Express.Multer.File | undefined;

    if (!title || !String(title).trim()) {
      return res.status(400).json({ error: 'Position title is required' });
    }

    if (jd && !isAllowedDocumentFile(jd)) {
      return res.status(400).json({ error: 'Only PDF or Word files are allowed for JD' });
    }

    let jdStoredPath: string | null = null;
    let jdOriginalName: string | null = null;
    let jdMimeType: string | null = null;
    let jdOriginalSize: number | null = null;
    let jdCompressedSize: number | null = null;

    if (jd) {
      const saved = await saveCompressedDocumentForStorage(jd, UPLOAD_JD_DIR, 'hr/jd');
      jdStoredPath = saved.finalPath;
      createdStoredPath = saved.finalPath;
      jdOriginalName = jd.originalname;
      jdMimeType = jd.mimetype;
      jdOriginalSize = jd.size;
      jdCompressedSize = saved.compressed.length;
    }

    const pool = getPool();
    const [result] = await pool.query(
      `INSERT INTO hr_positions (
         title, department, location, created_by,
         jd_original_name, jd_mime_type, jd_stored_path, jd_original_size, jd_compressed_size
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        String(title).trim(),
        String(department || 'General').trim(),
        String(location || 'Not specified').trim(),
        userId,
        jdOriginalName,
        jdMimeType,
        jdStoredPath,
        jdOriginalSize,
        jdCompressedSize,
      ]
    );

    const [rows] = await pool.query(
      `SELECT id, title, department, location, openings, created_at,
              jd_original_name, jd_mime_type, jd_stored_path, jd_original_size, jd_compressed_size
       FROM hr_positions WHERE id = ? LIMIT 1`,
      [(result as any).insertId]
    );

    const row = (rows as any[])[0];
    return res.status(201).json({
      data: {
        id: String(row.id),
        title: row.title,
        department: row.department,
        location: row.location,
        openings: Number(row.openings),
        hasJd: !!row.jd_stored_path,
        jdName: row.jd_original_name || null,
        jdMimeType: row.jd_mime_type || null,
        jdOriginalSize: row.jd_original_size ? Number(row.jd_original_size) : null,
        jdCompressedSize: row.jd_compressed_size ? Number(row.jd_compressed_size) : null,
        createdAt: row.created_at,
      },
    });
  } catch (error) {
    if (createdStoredPath) {
      try { await removeStoredDocument(createdStoredPath); } catch {}
    }
    console.error('Error creating HR position:', error);
    return res.status(500).json({ error: 'Failed to create position' });
  }
}

export async function uploadPositionJD(req: AuthenticatedRequest, res: Response) {
  let newStoredPath: string | null = null;
  try {
    const userId = Number(req.user?.id);
    const perms = await getUserPermissionFlags(userId);
    if (!perms.canCreate) {
      return res.status(403).json({ error: 'Permission denied' });
    }

    const id = Number(req.params.id);
    if (!id) {
      return res.status(400).json({ error: 'Invalid position id' });
    }

    const jd = (req as any).file as Express.Multer.File | undefined;
    if (!jd) {
      return res.status(400).json({ error: 'JD file is required' });
    }

    if (!isAllowedDocumentFile(jd)) {
      return res.status(400).json({ error: 'Only PDF or Word files are allowed for JD' });
    }

    const saved = await saveCompressedDocumentForStorage(jd, UPLOAD_JD_DIR, 'hr/jd');
    newStoredPath = saved.finalPath;

    const pool = getPool();
    const [existingRows] = await pool.query(
      'SELECT jd_stored_path FROM hr_positions WHERE id = ? LIMIT 1',
      [id]
    );

    const existing = (existingRows as any[])[0];
    if (!existing) {
      try { await removeStoredDocument(saved.finalPath); } catch {}
      return res.status(404).json({ error: 'Position not found' });
    }

    await pool.query(
      `UPDATE hr_positions
       SET jd_original_name = ?,
           jd_mime_type = ?,
           jd_stored_path = ?,
           jd_original_size = ?,
           jd_compressed_size = ?,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = ?`,
      [
        jd.originalname,
        jd.mimetype,
        saved.finalPath,
        jd.size,
        saved.compressed.length,
        id,
      ]
    );

    if (existing.jd_stored_path) {
      try { await removeStoredDocument(existing.jd_stored_path); } catch {}
    }

    const [rows] = await pool.query(
      `SELECT id, title, department, location, openings, created_at,
              jd_original_name, jd_mime_type, jd_stored_path, jd_original_size, jd_compressed_size
       FROM hr_positions WHERE id = ? LIMIT 1`,
      [id]
    );

    const row = (rows as any[])[0];
    return res.json({
      data: {
        id: String(row.id),
        title: row.title,
        department: row.department,
        location: row.location,
        openings: Number(row.openings),
        hasJd: !!row.jd_stored_path,
        jdName: row.jd_original_name || null,
        jdMimeType: row.jd_mime_type || null,
        jdOriginalSize: row.jd_original_size ? Number(row.jd_original_size) : null,
        jdCompressedSize: row.jd_compressed_size ? Number(row.jd_compressed_size) : null,
        createdAt: row.created_at,
      },
    });
  } catch (error) {
    if (newStoredPath) {
      try { await removeStoredDocument(newStoredPath); } catch {}
    }
    console.error('Error uploading HR position JD:', error);
    return res.status(500).json({ error: 'Failed to upload JD' });
  }
}

export async function previewPositionJD(req: AuthenticatedRequest, res: Response) {
  try {
    const userId = Number(req.user?.id);
    const perms = await getUserPermissionFlags(userId);
    if (!perms.canView) {
      return res.status(403).json({ error: 'Permission denied' });
    }

    const id = Number(req.params.id);
    if (!id) {
      return res.status(400).json({ error: 'Invalid position id' });
    }

    const pool = getPool();
    const [rows] = await pool.query(
      'SELECT jd_original_name, jd_mime_type, jd_stored_path FROM hr_positions WHERE id = ? LIMIT 1',
      [id]
    );

    const row = (rows as any[])[0];
    return previewCompressedDocumentAsPdf(
      row?.jd_stored_path,
      row?.jd_original_name,
      row?.jd_mime_type,
      res,
      'JD not found',
      'Failed to preview JD'
    );
  } catch (error) {
    console.error('Error previewing HR position JD:', error);
    return res.status(500).json({ error: 'Failed to preview JD' });
  }
}

export async function deletePosition(req: AuthenticatedRequest, res: Response) {
  try {
    const userId = Number(req.user?.id);
    const perms = await getUserPermissionFlags(userId);

    const id = Number(req.params.id);
    if (!id) {
      return res.status(400).json({ error: 'Invalid position id' });
    }

    const pool = getPool();
    const [rows] = await pool.query('SELECT created_by, jd_stored_path FROM hr_positions WHERE id = ? LIMIT 1', [id]);
    const position = (rows as any[])[0];

    if (!position) {
      return res.status(404).json({ error: 'Position not found' });
    }

    // Allow delete if user has global delete permission OR created this position.
    const isOwner = Number(position.created_by) === userId;
    if (!perms.canDelete && !isOwner) {
      return res.status(403).json({ error: 'Permission denied' });
    }

    await pool.query('DELETE FROM hr_positions WHERE id = ?', [id]);

    if (position.jd_stored_path) {
      try { await removeStoredDocument(position.jd_stored_path); } catch {}
    }

    return res.json({ success: true });
  } catch (error) {
    console.error('Error deleting HR position:', error);
    return res.status(500).json({ error: 'Failed to delete position' });
  }
}
