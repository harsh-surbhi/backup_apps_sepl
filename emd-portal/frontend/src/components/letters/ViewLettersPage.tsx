import { ChangeEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ArrowLeft, Download, FileText, Loader2, Plus, Printer, Search, Share2, Trash2, X } from 'lucide-react';
import { lettersApi } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { LetterDocument } from './LetterDocument';
import { formatSeplReferenceNumber } from '../../utils/helpers';

// Format ISO timestamp to dd-mm-yyyy hh:mm AM/PM format
const formatDateTime = (dateString: string | null | undefined): string => {
  if (!dateString) return '-';
  try {
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return dateString; // Return original if invalid
    // Convert to IST (+5:30)
    const istDate = new Date(date.getTime() + (5.5 * 60 * 60 * 1000));
    const day = String(istDate.getUTCDate()).padStart(2, '0');
    const month = String(istDate.getUTCMonth() + 1).padStart(2, '0');
    const year = istDate.getUTCFullYear();
    const hour24 = istDate.getUTCHours();
    const meridiem = hour24 >= 12 ? 'PM' : 'AM';
    const hour12 = hour24 % 12 || 12;
    const hours = String(hour12).padStart(2, '0');
    const minutes = String(istDate.getUTCMinutes()).padStart(2, '0');
    return `${day}-${month}-${year} ${hours}:${minutes} ${meridiem}`;
  } catch {
    return dateString;
  }
};

interface LetterPdfUpload {
  id: number;
  letter_id: number;
  file_name: string;
  file_mime?: string | null;
  file_size?: number | null;
  uploaded_at?: string | null;
  uploaded_by?: number;
  uploaded_by_name?: string;
}

interface LetterSummary {
  id: number;
  serial_number: number;
  letter_number: string;
  subject: string;
  letter_date: string;
  file_name?: string;
  mapped_pdf_name?: string | null;
  mapped_pdf_path?: string | null;
  mapped_pdf_mime?: string | null;
  mapped_pdf_size?: number | null;
  mapped_pdf_uploaded_by?: number | null;
  mapped_pdf_uploaded_at?: string | null;
  upload_count?: number;
  department?: string;
  status: 'draft' | 'pending_approval' | 'approved' | 'rejected';
  created_at: string;
  updated_at: string;
  last_saved_at: string;
  created_by: number;
  created_by_name: string;
  created_by_email: string;
  updated_by_name: string;
  tags?: string[] | string | null;
}

interface LetterAudit {
  id: number;
  action: string;
  details: string;
  created_at: string;
  user_name?: string;
  user_email?: string;
}

interface LetterDetail extends LetterSummary {
  body_html: string;
  letterhead_html: string;
  footer_html: string;
  approved_signature_html?: string | null;
  qr_code_data?: string | null;
  file_name?: string;
  pdf_uploads?: LetterPdfUpload[];
  auditLogs: LetterAudit[];
}

interface ViewLettersPageProps {
  defaultStatus?: string;
  pageTitle?: string;
}

const buildFallbackUploads = (letter?: Partial<LetterDetail> | null): LetterPdfUpload[] => {
  if (!letter?.id || !letter?.mapped_pdf_name) return [];

  return [{
    id: -Number(letter.id),
    letter_id: Number(letter.id),
    file_name: String(letter.mapped_pdf_name),
    file_mime: letter.mapped_pdf_mime || 'application/pdf',
    file_size: letter.mapped_pdf_size ?? null,
    uploaded_at: letter.mapped_pdf_uploaded_at || null,
    uploaded_by: Number(letter.mapped_pdf_uploaded_by || 0) || undefined,
    uploaded_by_name: undefined,
  }];
};

const normalizeLetterDetailUploads = (detail: LetterDetail, uploadsFromApi?: LetterPdfUpload[] | null): LetterDetail => {
  const detailUploads = Array.isArray(detail?.pdf_uploads) ? detail.pdf_uploads : [];
  const apiUploads = Array.isArray(uploadsFromApi) ? uploadsFromApi : [];
  const fallbackUploads = buildFallbackUploads(detail);
  const mergedUploads = apiUploads.length > 0
    ? apiUploads
    : detailUploads.length > 0
      ? detailUploads
      : fallbackUploads;

  return {
    ...detail,
    pdf_uploads: mergedUploads,
    upload_count: typeof detail?.upload_count === 'number'
      ? Math.max(detail.upload_count, mergedUploads.length)
      : mergedUploads.length,
  };
};

type DateRangePreset = 'last_7_days' | 'last_month' | 'custom';

const statusLabelMap: Record<LetterSummary['status'], string> = {
  draft: 'Draft',
  pending_approval: 'Pending Approval',
  approved: 'Approved',
  rejected: 'Rejected',
};

const statusClassMap: Record<LetterSummary['status'], string> = {
  draft: 'bg-amber-100 text-amber-700',
  pending_approval: 'bg-blue-100 text-blue-700',
  approved: 'bg-emerald-100 text-emerald-700',
  rejected: 'bg-rose-100 text-rose-700',
};

export function ViewLettersPage({ defaultStatus = 'approved', pageTitle = 'View Letters' }: ViewLettersPageProps = {}) {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const [letters, setLetters] = useState<LetterSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [listError, setListError] = useState('');
  const [selectedLetter, setSelectedLetter] = useState<LetterDetail | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [detailError, setDetailError] = useState('');
  const [deleteError, setDeleteError] = useState('');
  const [shareError, setShareError] = useState('');
  const [uploadSuccess, setUploadSuccess] = useState('');
  const [downloadingLetterId, setDownloadingLetterId] = useState<number | null>(null);
  const [printingLetterId, setPrintingLetterId] = useState<number | null>(null);
  const [sharingLetterId, setSharingLetterId] = useState<number | null>(null);
  const [uploadingLetterId, setUploadingLetterId] = useState<number | null>(null);
  const [openDownloadMenuId, setOpenDownloadMenuId] = useState<number | null>(null);
  const [uploadTargetLetterId, setUploadTargetLetterId] = useState<number | null>(null);
  const [pdfRenderData, setPdfRenderData] = useState<LetterDetail | null>(null);
  const [activeUploadTabId, setActiveUploadTabId] = useState<number | null>(null);
  const [activeUploadPreviewUrl, setActiveUploadPreviewUrl] = useState<string>('');
  const [activeUploadPreviewLoading, setActiveUploadPreviewLoading] = useState(false);
  const [activeUploadPreviewError, setActiveUploadPreviewError] = useState('');
  const pdfRenderRef = useRef<HTMLDivElement>(null);
  const uploadInputRef = useRef<HTMLInputElement>(null);
  const [datePreset, setDatePreset] = useState<DateRangePreset>('last_7_days');
  const [advancedSearchEnabled, setAdvancedSearchEnabled] = useState(false);
  const [filters, setFilters] = useState({ search: '', fromDate: '', toDate: '', userId: '', status: defaultStatus });
  const [contentSearchIndex, setContentSearchIndex] = useState<Record<number, string>>({});
  const [advancedSearchLoading, setAdvancedSearchLoading] = useState(false);

  const formatDate = (d: Date) => d.toISOString().slice(0, 10);

  const applyDatePreset = (preset: DateRangePreset) => {
    if (preset === 'custom') {
      setFilters((prev) => ({ ...prev, fromDate: prev.fromDate || '', toDate: prev.toDate || '' }));
      return;
    }

    const now = new Date();
    const toDate = formatDate(now);
    const from = new Date(now);
    from.setDate(now.getDate() - (preset === 'last_7_days' ? 6 : 29));
    const fromDate = formatDate(from);
    setFilters((prev) => ({ ...prev, fromDate, toDate }));
  };

  useEffect(() => {
    if (defaultStatus) {
      setFilters((prev) => ({ ...prev, status: defaultStatus }));
    }
  }, [defaultStatus]);

  useEffect(() => {
    applyDatePreset('last_7_days');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const visibleLetters = useMemo(() => {
    if (!defaultStatus) return letters;
    return letters.filter((letter) => letter.status === defaultStatus);
  }, [letters, defaultStatus]);

  const permissions = user?.permissions;
  const canDelete = !!(permissions?.can_view_letters || permissions?.is_admin);

  const getTags = (tags: LetterSummary['tags']) => {
    if (!tags) return [] as string[];
    if (Array.isArray(tags)) return tags.filter(Boolean);
    if (typeof tags === 'string') {
      try {
        const parsed = JSON.parse(tags);
        if (Array.isArray(parsed)) return parsed.filter(Boolean);
      } catch {
        return tags
          .split(',')
          .map((tag) => tag.trim())
          .filter(Boolean);
      }
    }
    return [] as string[];
  };

  const userOptions = useMemo(() => {
    const map = new Map<string, { id: string; name: string }>();
    letters.forEach((letter) => {
      map.set(String(letter.created_by), { id: String(letter.created_by), name: letter.created_by_name || letter.created_by_email });
    });
    return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name));
  }, [letters]);

  useEffect(() => {
    const loadLetters = async () => {
      try {
        setLoading(true);
        setListError('');
        const response = await lettersApi.list({ ...filters, search: '' });
        setLetters(response.data || []);
      } catch (err: any) {
        const msg = err?.response?.data?.error || err?.message || 'Failed to load letters.';
        setListError(msg);
        setLetters([]);
      } finally {
        setLoading(false);
      }
    };

    loadLetters();
  }, [filters.fromDate, filters.toDate, filters.userId, filters.status]);

  const normalizedAdvancedQuery = useMemo(
    () => filters.search.toLowerCase().trim(),
    [filters.search],
  );

  useEffect(() => {
    const loadContentIndex = async () => {
      if (!advancedSearchEnabled || !normalizedAdvancedQuery) {
        setAdvancedSearchLoading(false);
        return;
      }

      const targets = visibleLetters.filter((letter) => contentSearchIndex[letter.id] === undefined);
      if (!targets.length) {
        setAdvancedSearchLoading(false);
        return;
      }

      try {
        setAdvancedSearchLoading(true);
        const entries = await Promise.all(
          targets.map(async (letter) => {
            try {
              const response = await lettersApi.get(letter.id);
              const bodyHtml = String(response.data?.body_html || '');
              const text = bodyHtml
                .replace(/<style[\s\S]*?<\/style>/gi, ' ')
                .replace(/<script[\s\S]*?<\/script>/gi, ' ')
                .replace(/<[^>]+>/g, ' ')
                .replace(/&nbsp;/gi, ' ')
                .replace(/\s+/g, ' ')
                .trim()
                .toLowerCase();
              return [letter.id, text] as const;
            } catch {
              return [letter.id, ''] as const;
            }
          }),
        );

        setContentSearchIndex((prev) => {
          const next = { ...prev };
          entries.forEach(([id, text]) => {
            next[id] = text;
          });
          return next;
        });
      } finally {
        setAdvancedSearchLoading(false);
      }
    };

    loadContentIndex();
  }, [advancedSearchEnabled, normalizedAdvancedQuery, visibleLetters, contentSearchIndex]);

  const matchesTokenized = (query: string, candidate: string) => {
    if (!query) return true;
    const q = query.toLowerCase().trim();
    const c = candidate.toLowerCase();
    if (!q) return true;
    if (c.includes(q)) return true;

    const queryTokens = q.split(/\s+/).filter(Boolean);
    const candidateNumbers = c.match(/\d+/g) || [];

    return queryTokens.every((token) => {
      if (c.includes(token)) return true;
      if (/^\d+$/.test(token)) {
        return candidateNumbers.some((num) => num.includes(token) || token.includes(num));
      }
      return false;
    });
  };

  const filteredLetters = useMemo(() => {
    if (!filters.search.trim()) return visibleLetters;

    const query = filters.search.toLowerCase().trim();
    return visibleLetters.filter((letter) => {
      const tagText = getTags(letter.tags).join(' ').toLowerCase();
      const basicTarget = [
        letter.subject,
        letter.letter_number,
        letter.file_name,
        letter.created_by_name,
        letter.created_by_email,
        tagText,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();

      if (matchesTokenized(query, basicTarget)) return true;
      if (!advancedSearchEnabled) return false;

      const contentTarget = contentSearchIndex[letter.id] || '';
      return matchesTokenized(query, contentTarget);
    });
  }, [filters.search, visibleLetters, advancedSearchEnabled, contentSearchIndex]);

  const generateLetterPdfFile = async (letter: LetterSummary) => {
    const safeName = (letter.file_name || letter.letter_number || `letter-${letter.id}`)
      .replace(/[^a-z0-9._-]+/gi, '_')
      .replace(/_+/g, '_')
      .replace(/^_+|_+$/g, '');
    const fileName = `${safeName || `letter-${letter.id}`}.pdf`;
    const detailResponse = await lettersApi.get(letter.id);
    const detail: LetterDetail = detailResponse.data;

    setPdfRenderData(detail);

    const waitForPages = (): Promise<Element[]> =>
      new Promise((resolve) => {
        const deadline = Date.now() + 3000;
        const poll = () => {
          const els = pdfRenderRef.current
            ? Array.from(pdfRenderRef.current.querySelectorAll('.sepl-pdf-capture-page'))
            : [];
          if (els.length > 0 || Date.now() > deadline) { resolve(els); return; }
          requestAnimationFrame(poll);
        };
        requestAnimationFrame(poll);
      });

    const pages = await waitForPages();
    await new Promise((resolve) => setTimeout(resolve, 400));

    if (pages.length <= 0) {
      throw new Error('Could not render page content.');
    }

    const [{ default: jsPDF }, { default: html2canvas }] = await Promise.all([
      import('jspdf'),
      import('html2canvas'),
    ]);
    const MAX_PDF_SIZE_BYTES = 2 * 1024 * 1024;
    const A4_W_PT = 595.28;
    const A4_H_PT = 841.89;
    const PRINT_SAFE_MARGIN_PT = 12;
    const PDF_RENDER_W_PT = A4_W_PT - (PRINT_SAFE_MARGIN_PT * 2);
    const PDF_RENDER_H_PT = A4_H_PT - (PRINT_SAFE_MARGIN_PT * 2);

    const buildPdfBytes = async (imageQuality: number) => {
      const pdf = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4', compress: true });
      let first = true;
      for (const page of pages) {
        const canvas = await html2canvas(page as HTMLElement, {
          scale: 2,
          useCORS: true,
          allowTaint: true,
          backgroundColor: '#ffffff',
          logging: false,
          width: 794,
          height: 1122,
          windowWidth: 794,
          windowHeight: 1122,
          x: 0,
          y: 0,
          scrollX: 0,
          scrollY: 0,
        });
        if (!first) pdf.addPage('a4', 'portrait');
        pdf.addImage(
          canvas.toDataURL('image/jpeg', imageQuality),
          'JPEG',
          PRINT_SAFE_MARGIN_PT,
          PRINT_SAFE_MARGIN_PT,
          PDF_RENDER_W_PT,
          PDF_RENDER_H_PT,
          undefined,
          'MEDIUM'
        );
        first = false;
      }

      const pdfBytes = pdf.output('arraybuffer');
      return new Uint8Array(pdfBytes);
    };

    const compressionAttempts = [0.88, 0.84, 0.8, 0.76, 0.72, 0.68, 0.62, 0.58, 0.54];

    let pdfBinary = new Uint8Array();
    for (const quality of compressionAttempts) {
      pdfBinary = await buildPdfBytes(quality);
      if (pdfBinary.length <= MAX_PDF_SIZE_BYTES) {
        break;
      }
    }

    const safeFileName = fileName || `letter-${letter.id}.pdf`;
    if (!pdfBinary.length) {
      throw new Error('Generated PDF is empty.');
    }
    const pdfFile = new File([pdfBinary], safeFileName, { type: 'application/pdf', lastModified: Date.now() });
    return { pdfFile, fileName };
  };

  const buildLetterShareLink = (letterId: number) => {
    const origin = typeof window !== 'undefined' ? window.location.origin : 'https://apps.surbhi.net';
    return `${origin}/?page=letters-view&letterId=${letterId}`;
  };

  const preparePdfFileFromUrl = async (pdfUrl: string, preferredFileName = 'testnew.pdf'): Promise<File> => {
    const response = await fetch(pdfUrl, { method: 'GET', cache: 'no-store' });
    if (!response.ok) {
      throw new Error(`Failed to fetch PDF (${response.status}).`);
    }

    const blob = await response.blob();
    if (!blob || blob.size <= 0) {
      throw new Error('Fetched PDF blob is empty.');
    }

    const cleanName = String(preferredFileName || '').trim() || 'testnew.pdf';
    const finalName = cleanName.toLowerCase().endsWith('.pdf') ? cleanName : `${cleanName}.pdf`;
    const pdfType = 'application/pdf';
    const file = new File([blob], finalName, { type: pdfType, lastModified: Date.now() });

    if (!file.name || !file.name.trim()) {
      throw new Error('Prepared file name is empty.');
    }
    if (file.size <= 0) {
      throw new Error('Prepared file size is zero.');
    }

    return file;
  };

  const executeNativeShare = async (file: File, subjectLine: string, shareText: string) => {
    const nav = navigator as Navigator & { canShare?: (data: ShareData) => boolean; share?: (data: ShareData) => Promise<void> };
    if (!nav.share) {
      return { shared: false, reason: 'native-share-unavailable' as const };
    }

    const sharePayload: ShareData = {
      title: subjectLine,
      text: shareText,
      files: [file],
    };

    const canShareFiles = nav.canShare?.(sharePayload) ?? false;
    if (!canShareFiles) {
      return { shared: false, reason: 'file-share-not-supported' as const };
    }

    await nav.share(sharePayload);
    return { shared: true as const };
  };

  const handleDesktopShareFallback = (file: File, subjectLine: string, shareLink: string) => {
    const body = encodeURIComponent(`Please review this letter.\n\nOpen: ${shareLink}`);
    const subject = encodeURIComponent(subjectLine || 'SEPL Letter');
    const mailtoUrl = `mailto:?subject=${subject}&body=${body}`;
    window.open(mailtoUrl, '_self');

    const blobUrl = URL.createObjectURL(file);
    const anchor = document.createElement('a');
    anchor.href = blobUrl;
    anchor.download = file.name || 'testnew.pdf';
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    window.setTimeout(() => URL.revokeObjectURL(blobUrl), 1500);
  };

  const handlePrintLetterPreview = async (letter: LetterDetail) => {
    try {
      setShareError('');
      setPrintingLetterId(letter.id);
      const { pdfFile } = await generateLetterPdfFile(letter);
      const blobUrl = URL.createObjectURL(pdfFile);
      const printWindow = window.open(blobUrl, '_blank', 'noopener,noreferrer');

      if (!printWindow) {
        URL.revokeObjectURL(blobUrl);
        setShareError('Unable to open print window. Please allow pop-ups and try again.');
        return;
      }

      window.setTimeout(() => {
        try {
          printWindow.focus();
          printWindow.print();
        } catch {
          // ignore print invocation errors
        }
      }, 700);

      const revokeTimer = window.setInterval(() => {
        if (printWindow.closed) {
          window.clearInterval(revokeTimer);
          URL.revokeObjectURL(blobUrl);
        }
      }, 1000);
    } catch (error) {
      console.error('Print letter failed', error);
      setShareError('Failed to prepare printable letter. Please try again.');
    } finally {
      setPrintingLetterId(null);
    }
  };

  const triggerBlobDownload = (blob: Blob, downloadName: string) => {
    const blobUrl = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = blobUrl;
    anchor.download = downloadName;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    window.setTimeout(() => URL.revokeObjectURL(blobUrl), 1500);
  };

  const getLetterBaseName = (letter: LetterSummary) => (
    (letter.file_name || letter.letter_number || `letter-${letter.id}`)
      .replace(/[^a-z0-9._-]+/gi, '_')
      .replace(/_+/g, '_')
      .replace(/^_+|_+$/g, '') || `letter-${letter.id}`
  );

  const getUploadedFilesForLetter = async (letter: LetterSummary) => {
    const uploadsResponse = await lettersApi.listUploads(letter.id).catch(() => ({ data: [] as any[] }));
    const uploads = Array.isArray(uploadsResponse?.data) ? uploadsResponse.data : [];

    if (uploads.length > 0) {
      const downloaded = await Promise.allSettled(
        uploads.map(async (upload: any, index: number) => {
          const uploadRes = await lettersApi.downloadUpload(letter.id, upload.id);
          const uploadBlob = uploadRes?.data instanceof Blob
            ? uploadRes.data
            : new Blob([uploadRes?.data], { type: 'application/pdf' });
          const rawName = String(upload?.file_name || `uploaded-${index + 1}.pdf`);
          const safeName = rawName.toLowerCase().endsWith('.pdf') ? rawName : `${rawName}.pdf`;
          return { blob: uploadBlob, name: safeName };
        }),
      );

      let failedUploads = 0;
      const files: Array<{ blob: Blob; name: string }> = [];
      downloaded.forEach((result) => {
        if (result.status === 'fulfilled') files.push(result.value);
        else failedUploads += 1;
      });

      if (failedUploads > 0) {
        setShareError(`${failedUploads} uploaded PDF(s) could not be downloaded.`);
      }

      return files;
    }

    if (letter.mapped_pdf_name) {
      const mappedRes = await lettersApi.downloadMappedPdf(letter.id);
      const mappedBlob = mappedRes.data as Blob;
      const mappedName = String(letter.mapped_pdf_name || `mapped-${letter.id}.pdf`);
      return [{
        blob: mappedBlob,
        name: mappedName.toLowerCase().endsWith('.pdf') ? mappedName : `${mappedName}.pdf`,
      }];
    }

    return [] as Array<{ blob: Blob; name: string }>;
  };

  const downloadAsSingleOrZip = async (
    letter: LetterSummary,
    files: Array<{ blob: Blob; name: string }>,
    zipSuffix = 'bundle',
  ) => {
    if (!files.length) {
      throw new Error('No files available for download.');
    }

    if (files.length === 1) {
      triggerBlobDownload(files[0].blob, files[0].name);
      return;
    }

    const { default: JSZip } = await import('jszip');
    const zip = new JSZip();
    files.forEach((file) => zip.file(file.name, file.blob));
    const zipBlob = await zip.generateAsync({ type: 'blob' });
    triggerBlobDownload(zipBlob, `${getLetterBaseName(letter)}_${zipSuffix}.zip`);
  };

  const downloadLetterPdf = async (letter: LetterSummary, mode: 'letter' | 'uploaded' | 'all') => {
    setShareError('');
    setUploadSuccess('');
    setDownloadingLetterId(letter.id);
    setOpenDownloadMenuId(null);
    try {
      const { pdfFile, fileName } = await generateLetterPdfFile(letter);

      if (mode === 'letter') {
        triggerBlobDownload(pdfFile, fileName);
      } else if (mode === 'uploaded') {
        const uploadedFiles = await getUploadedFilesForLetter(letter);
        await downloadAsSingleOrZip(letter, uploadedFiles, 'uploads');
      } else {
        const uploadedFiles = await getUploadedFilesForLetter(letter);
        const allFiles: Array<{ blob: Blob; name: string }> = [
          { blob: pdfFile, name: fileName },
          ...uploadedFiles,
        ];
        await downloadAsSingleOrZip(letter, allFiles, 'bundle');
      }
    } catch (err: any) {
      const status = err?.response?.status;
      const serverMsg = err?.response?.data?.error;
      if (status === 403) setShareError(`PDF download blocked (403): ${serverMsg || 'You do not have permission to access this letter.'}`);
      else if (status === 401) setShareError('PDF download blocked (401): Please log in again and retry.');
      else setShareError(`PDF download failed: ${serverMsg || err?.message || 'Unknown error.'}`);
    } finally {
      setDownloadingLetterId(null);
      setPdfRenderData(null);
    }
  };

  const shareLetter = async (letter: LetterSummary) => {
    setShareError('');
    setSharingLetterId(letter.id);
    const shareLink = buildLetterShareLink(letter.id);
    const subjectLine = letter.subject || letter.file_name || 'SEPL Letter';
    const shareText = `Please review this letter.\n\nSubject: ${subjectLine}\nOpen: ${shareLink}`;

    try {
      const { pdfFile, fileName } = await generateLetterPdfFile(letter);

      if (!pdfFile.name || pdfFile.size <= 0) {
        setShareError('Share failed: generated attachment is invalid.');
        return;
      }

      // Force URL -> Blob -> File path for better compatibility with desktop share targets.
      const transientUrl = URL.createObjectURL(pdfFile);
      let preparedFile: File;
      try {
        preparedFile = await preparePdfFileFromUrl(transientUrl, fileName || pdfFile.name || 'testnew.pdf');
      } finally {
        URL.revokeObjectURL(transientUrl);
      }

      if (!preparedFile.name || preparedFile.size <= 0) {
        setShareError('Share failed: prepared file is invalid (empty name/size).');
        return;
      }

      try {
        const shareResult = await executeNativeShare(preparedFile, subjectLine, shareText);
        if (shareResult.shared) return;

        handleDesktopShareFallback(preparedFile, subjectLine, shareLink);
        setShareError('Desktop share target does not support file attachments here. Mail composer opened and PDF downloaded.');
        return;
      } catch (shareErr: any) {
        if (shareErr?.name === 'AbortError') return;
        handleDesktopShareFallback(preparedFile, subjectLine, shareLink);
        setShareError('Outlook/Gmail desktop rejected browser file share (empty/no_name). Mail composer opened and PDF downloaded for manual attachment.');
      }
    } catch (err: any) {
      const status = err?.response?.status;
      const serverMsg = err?.response?.data?.error;
      if (status === 403) setShareError(`Share blocked (403): ${serverMsg || 'You do not have permission to access this letter.'}`);
      else if (status === 401) setShareError('Share blocked (401): Please log in again and retry.');
      else setShareError(`Share failed: ${serverMsg || err?.message || 'Unknown error.'}`);
    } finally {
      setSharingLetterId(null);
      setPdfRenderData(null);
    }
  };

  const openLetter = useCallback(async (letterId: number) => {
    try {
      setLoadingDetail(true);
      setDetailError('');
      setActiveUploadTabId(null);
      const [detailResponse, uploadsResponse] = await Promise.all([
        lettersApi.get(letterId),
        lettersApi.listUploads(letterId).catch(() => null),
      ]);

      const detail = detailResponse.data as LetterDetail;
      const uploads = Array.isArray(uploadsResponse?.data) ? uploadsResponse.data : null;

      setSelectedLetter(normalizeLetterDetailUploads(detail, uploads));
    } catch (err: any) {
      setDetailError(err?.response?.data?.error || err?.message || 'Failed to load letter details.');
    } finally {
      setLoadingDetail(false);
    }
  }, []);

  useEffect(() => {
    const letterIdParam = searchParams.get('letterId');
    if (!letterIdParam) return;

    const parsedId = Number(letterIdParam);
    if (!Number.isFinite(parsedId) || parsedId <= 0) return;

    openLetter(parsedId);
    const params = new URLSearchParams(searchParams);
    params.delete('letterId');
    setSearchParams(params, { replace: true });
  }, [openLetter, searchParams, setSearchParams]);

  useEffect(() => {
    let isCancelled = false;
    let objectUrl = '';

    if (!selectedLetter?.id || activeUploadTabId === null) {
      setActiveUploadPreviewUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return '';
      });
      setActiveUploadPreviewLoading(false);
      setActiveUploadPreviewError('');
      return;
    }

    const loadUploadPreview = async () => {
      try {
        setActiveUploadPreviewLoading(true);
        setActiveUploadPreviewError('');

        const response = await lettersApi.downloadUpload(selectedLetter.id, activeUploadTabId);
        const blob = response?.data instanceof Blob
          ? response.data
          : new Blob([response?.data], { type: 'application/pdf' });

        objectUrl = URL.createObjectURL(blob);
        if (isCancelled) {
          URL.revokeObjectURL(objectUrl);
          return;
        }

        setActiveUploadPreviewUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return objectUrl;
        });
      } catch (err: any) {
        if (!isCancelled) {
          setActiveUploadPreviewError(err?.response?.data?.error || err?.message || 'Failed to load uploaded PDF preview.');
          setActiveUploadPreviewUrl((prev) => {
            if (prev) URL.revokeObjectURL(prev);
            return '';
          });
        }
      } finally {
        if (!isCancelled) setActiveUploadPreviewLoading(false);
      }
    };

    loadUploadPreview();

    return () => {
      isCancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [activeUploadTabId, selectedLetter?.id]);

  const goToEditor = (letterId?: number) => {
    const params = new URLSearchParams();
    params.set('page', 'letters-create');
    if (letterId) params.set('letterId', String(letterId));
    setSearchParams(params);
  };

  const goHome = () => {
    const params = new URLSearchParams();
    params.set('page', 'letters-dashboard');
    setSearchParams(params);
  };

  const handleDelete = async (letterId: number) => {
    if (!canDelete) return;
    if (!window.confirm('Delete this letter? This action cannot be undone.')) return;
    try {
      setDeleteError('');
      await lettersApi.delete(letterId);
      if (selectedLetter?.id === letterId) setSelectedLetter(null);
      const response = await lettersApi.list({ ...filters, search: '' });
      setLetters(response.data || []);
    } catch (err: any) {
      const msg = err?.response?.data?.error || err?.message || 'Failed to delete letter.';
      setDeleteError(msg);
      window.setTimeout(() => setDeleteError(''), 5000);
    }
  };

  const openMappedPdfPicker = (letterId: number) => {
    setUploadTargetLetterId(letterId);
    if (uploadInputRef.current) {
      uploadInputRef.current.value = '';
      uploadInputRef.current.click();
    }
  };

  const handleMappedPdfFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file || !uploadTargetLetterId) return;

    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      setShareError('Only PDF files are allowed for mapped upload.');
      return;
    }

    try {
      setShareError('');
      setUploadSuccess('');
      setUploadingLetterId(uploadTargetLetterId);
      const response = await lettersApi.uploadMappedPdf(uploadTargetLetterId, file);
      const updated = normalizeLetterDetailUploads(response?.data as LetterDetail);
      const nextUploadCount =
        typeof updated?.upload_count === 'number'
          ? updated.upload_count
          : Array.isArray(updated?.pdf_uploads)
            ? updated.pdf_uploads.length
            : null;

      // Update only the affected row so the uploads count refreshes immediately.
      setLetters((prevLetters) =>
        prevLetters.map((letter) =>
          letter.id === uploadTargetLetterId
            ? {
                ...letter,
                mapped_pdf_name: updated.mapped_pdf_name ?? letter.mapped_pdf_name,
                mapped_pdf_uploaded_at: updated.mapped_pdf_uploaded_at ?? letter.mapped_pdf_uploaded_at,
                upload_count: nextUploadCount ?? Math.max(1, Number(letter.upload_count || 0) + 1),
              }
            : letter
        )
      );

      if (selectedLetter?.id === uploadTargetLetterId) {
        setSelectedLetter(updated);
      }
      setUploadSuccess(`✓ PDF mapped successfully to letter ${updated.letter_number || updated.id}.`);
      window.setTimeout(() => setUploadSuccess(''), 3000);
    } catch (err: any) {
      const msg = err?.response?.data?.error || err?.message || 'Failed to upload mapped PDF.';
      setShareError(msg);
    } finally {
      setUploadingLetterId(null);
      setUploadTargetLetterId(null);
    }
  };

  return (
    <div className="p-6 md:p-8 max-w-[1600px] mx-auto space-y-6">
      <input
        ref={uploadInputRef}
        type="file"
        accept="application/pdf"
        className="hidden"
        onChange={handleMappedPdfFileChange}
      />
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <button onClick={goHome} className="inline-flex items-center gap-2 text-violet-700 hover:text-violet-800 font-medium mb-3">
            <ArrowLeft className="w-4 h-4" /> Back to Letters Dashboard
          </button>
          <h1 className="text-3xl font-bold text-gray-900">{pageTitle}</h1>
          <p className="text-gray-600 mt-2">{pageTitle === 'View Drafts' ? 'Auto-saved draft letters not yet submitted for signature.' : 'Search, filter, review, and export approved official letters.'}</p>
        </div>
        <button onClick={() => goToEditor()} className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-700 text-white">
          <FileText className="w-4 h-4" /> New Letter
        </button>
      </div>

      {listError && (
        <div className="bg-red-50 border border-red-200 rounded-xl px-5 py-3 text-red-700 text-sm font-medium">
          ⚠ {listError}
        </div>
      )}
      {deleteError && (
        <div className="bg-red-50 border border-red-200 rounded-xl px-5 py-3 text-red-700 text-sm font-medium">
          ⚠ {deleteError}
        </div>
      )}
      {shareError && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl px-5 py-3 text-amber-800 text-sm font-medium flex items-start justify-between gap-3">
          <span className="whitespace-pre-wrap break-words">{shareError}</span>
          <button onClick={() => setShareError('')} className="flex-shrink-0 text-amber-600 hover:text-amber-900 font-bold text-base leading-none mt-0.5">✕</button>
        </div>
      )}
      {uploadSuccess && (
        <div className="bg-green-50 border border-green-200 rounded-xl px-5 py-3 text-green-700 text-sm font-medium flex items-start justify-between gap-3">
          <span className="whitespace-pre-wrap break-words">{uploadSuccess}</span>
          <button onClick={() => setUploadSuccess('')} className="flex-shrink-0 text-green-600 hover:text-green-900 font-bold text-base leading-none mt-0.5">✕</button>
        </div>
      )}

      <div className="bg-white border border-gray-200 rounded-2xl shadow-sm p-5 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-4">
        <div className="xl:col-span-2">
          <label className="block text-sm font-medium text-gray-700 mb-2">Search</label>
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-3 text-gray-400" />
            <input value={filters.search} onChange={(e) => setFilters((prev) => ({ ...prev, search: e.target.value }))} placeholder="Subject, letter number, user, or tags" className="w-full rounded-lg border border-gray-300 pl-10 pr-3 py-2" />
          </div>
          <div className="mt-3">
            <label className="inline-flex items-center gap-2 text-sm text-gray-700">
              <input
                type="checkbox"
                checked={advancedSearchEnabled}
                onChange={(e) => setAdvancedSearchEnabled(e.target.checked)}
              />
              <span>Advanced Search (scan letter content)</span>
            </label>
            {advancedSearchEnabled ? (
              <p className="text-xs text-gray-500 mt-1">Advanced search finds approximate text in letter body content.</p>
            ) : null}
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Date Filter</label>
          <select
            value={datePreset}
            onChange={(e) => {
              const preset = e.target.value as DateRangePreset;
              setDatePreset(preset);
              applyDatePreset(preset);
            }}
            className="w-full rounded-lg border border-gray-300 px-3 py-2"
          >
            <option value="last_7_days">Last 7 Days</option>
            <option value="last_month">Last Month</option>
            <option value="custom">Custom</option>
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Created By</label>
          <select value={filters.userId} onChange={(e) => setFilters((prev) => ({ ...prev, userId: e.target.value }))} className="w-full rounded-lg border border-gray-300 px-3 py-2">
            <option value="">All users</option>
            {userOptions.map((option) => (
              <option key={option.id} value={option.id}>{option.name}</option>
            ))}
          </select>
        </div>
        {datePreset === 'custom' ? (
          <>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">From</label>
              <input type="date" value={filters.fromDate} onChange={(e) => setFilters((prev) => ({ ...prev, fromDate: e.target.value }))} className="w-full rounded-lg border border-gray-300 px-3 py-2" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">To</label>
              <input type="date" value={filters.toDate} onChange={(e) => setFilters((prev) => ({ ...prev, toDate: e.target.value }))} className="w-full rounded-lg border border-gray-300 px-3 py-2" />
            </div>
          </>
        ) : null}
      </div>

      {advancedSearchLoading ? (
        <div className="bg-violet-50 border border-violet-200 rounded-xl px-5 py-3 text-violet-700 text-sm font-medium">
          Advanced search is scanning letter content...
        </div>
      ) : null}

      <div className="bg-white border border-gray-200 rounded-2xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Letter</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">File Name</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Tags</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Created By</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Status</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Uploads</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {loading ? (
                  <tr><td colSpan={7} className="px-4 py-8 text-center text-gray-500">Loading letters...</td></tr>
                ) : listError ? (
                  <tr><td colSpan={7} className="px-4 py-8 text-center text-red-500">⚠ {listError}</td></tr>
                ) : filteredLetters.length === 0 ? (
                  <tr><td colSpan={7} className="px-4 py-8 text-center text-gray-500">No letters found for the selected filters.</td></tr>
                ) : (
                  filteredLetters.map((letter) => (
                    <tr key={letter.id} className="hover:bg-violet-50 transition">
                      <td className="px-4 py-4">
                        <button
                          type="button"
                          onClick={() => openLetter(letter.id)}
                          className={`font-semibold text-left hover:underline ${letter.letter_number ? 'text-gray-900' : 'text-amber-600 italic'}`}
                        >
                          {letter.letter_number ? formatSeplReferenceNumber(letter.letter_number) : 'Pending Approval'}
                        </button>
                        <div className="text-xs text-gray-500">{formatDateTime(letter.letter_date)}</div>
                      </td>
                      <td className="px-4 py-4 text-sm text-gray-600 max-w-[150px] truncate">
                        {letter.file_name ? (
                          <button
                            type="button"
                            onClick={() => openLetter(letter.id)}
                            className="text-violet-700 hover:text-violet-800 hover:underline text-left truncate max-w-[150px]"
                            title={letter.file_name}
                          >
                            {letter.file_name}
                          </button>
                        ) : (
                          '-'
                        )}
                      </td>
                      <td className="px-4 py-4 text-sm text-gray-600 max-w-[220px]">
                        {getTags(letter.tags).length > 0 ? (
                          <div className="flex flex-wrap gap-1.5">
                            {getTags(letter.tags).map((tag, index) => (
                              <span key={`${letter.id}-tag-${index}`} className="inline-flex items-center rounded-full bg-violet-100 text-violet-700 px-2 py-0.5 text-xs font-medium">
                                {tag}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <span className="text-gray-400">-</span>
                        )}
                      </td>
                      <td className="px-4 py-4 text-sm text-gray-600">{letter.created_by_name}</td>
                      <td className="px-4 py-4">
                        <span className={`inline-flex px-3 py-1 rounded-full text-xs font-semibold ${statusClassMap[letter.status]}`}>{statusLabelMap[letter.status]}</span>
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium text-gray-700">{letter.upload_count || 0}</span>
                          {letter.status === 'approved' ? (
                            <button
                              onClick={() => openMappedPdfPicker(letter.id)}
                              title="Upload additional PDF"
                              className="inline-flex items-center justify-center h-6 w-6 rounded-md border border-violet-300 bg-violet-50 hover:bg-violet-100 text-violet-700"
                            >
                              <Plus className="w-4 h-4" />
                            </button>
                          ) : null}
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex flex-wrap gap-2">
                          {letter.status !== 'approved' ? (
                            <button
                              onClick={() => goToEditor(letter.id)}
                              title="Edit"
                              className="inline-flex items-center justify-center h-8 w-8 rounded-md border border-violet-200 bg-violet-50 hover:bg-violet-100 text-violet-700"
                            >
                              <FileText className="w-4 h-4" />
                            </button>
                          ) : null}
                          {(() => {
                            const isDownloading = downloadingLetterId === letter.id;
                            const isSharing = sharingLetterId === letter.id;
                            const isAnyActionBusy = downloadingLetterId !== null || sharingLetterId !== null || uploadingLetterId !== null;
                            const isDownloadMenuOpen = openDownloadMenuId === letter.id;
                            return (
                              <>
                          <div className="relative">
                            <button
                              onClick={() => setOpenDownloadMenuId((prev) => (prev === letter.id ? null : letter.id))}
                              title={isDownloading ? 'Generating PDF…' : 'Download'}
                              disabled={isAnyActionBusy}
                              className="inline-flex items-center justify-center gap-1 h-8 px-2 rounded-md border border-violet-200 bg-violet-50 hover:bg-violet-100 text-violet-700 disabled:opacity-60"
                            >
                              {isDownloading
                                ? <Loader2 className="w-4 h-4 animate-spin" />
                                : <Download className="w-4 h-4" />}
                              <span className="text-xs">▾</span>
                            </button>
                            {isDownloadMenuOpen ? (
                              <div className="absolute right-0 mt-2 w-56 rounded-lg border border-gray-200 bg-white shadow-lg z-20 py-1">
                                <button
                                  type="button"
                                  onClick={() => downloadLetterPdf(letter, 'letter')}
                                  className="w-full px-3 py-2 text-left text-sm text-gray-700 hover:bg-gray-50"
                                  disabled={isAnyActionBusy}
                                >
                                  Download Only Letter
                                </button>
                                <button
                                  type="button"
                                  onClick={() => downloadLetterPdf(letter, 'uploaded')}
                                  className="w-full px-3 py-2 text-left text-sm text-gray-700 hover:bg-gray-50"
                                  disabled={isAnyActionBusy}
                                >
                                  Download Uploaded Letters
                                </button>
                                <button
                                  type="button"
                                  onClick={() => downloadLetterPdf(letter, 'all')}
                                  className="w-full px-3 py-2 text-left text-sm text-gray-700 hover:bg-gray-50"
                                  disabled={isAnyActionBusy}
                                >
                                  Download All
                                </button>
                              </div>
                            ) : null}
                          </div>
                          <button
                            onClick={() => shareLetter(letter)}
                            title={isSharing ? 'Generating PDF…' : 'Share'}
                            disabled={isAnyActionBusy}
                            className="inline-flex items-center justify-center h-8 w-8 rounded-md border border-blue-200 bg-blue-50 hover:bg-blue-100 text-blue-700 disabled:opacity-60"
                          >
                            {isSharing
                              ? <Loader2 className="w-4 h-4 animate-spin" />
                              : <Share2 className="w-4 h-4" />}
                          </button>
                              </>
                            );
                          })()}
                          {canDelete && (
                            <button
                              onClick={() => handleDelete(letter.id)}
                              title="Delete"
                              className="inline-flex items-center justify-center h-8 w-8 rounded-md border border-red-200 bg-red-50 hover:bg-red-100 text-red-700"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

      {detailError ? (
        <div className="bg-red-50 border border-red-200 rounded-xl px-5 py-3 text-red-700 text-sm font-medium">
          ⚠ {detailError}
        </div>
      ) : null}

      {/* Hidden off-screen container for PDF generation */}
      {pdfRenderData ? (
        <div
          style={{
            position: 'fixed',
            left: '-20000px',
            top: 0,
            width: '794px',
            minWidth: '794px',
            maxWidth: '794px',
            minHeight: '1122px',
            height: 'auto',
            pointerEvents: 'none',
            opacity: 0,
            zIndex: -1,
            overflow: 'hidden',
          }}
          aria-hidden="true"
        >
          <style>{`
            .sepl-pdf-render-root,
            .sepl-pdf-render-root * {
              zoom: 1 !important;
              transform: none !important;
            }
            .sepl-pdf-render-root .sepl-pdf-capture-page {
              width: 794px !important;
              min-width: 794px !important;
              max-width: 794px !important;
              height: 1122px !important;
              min-height: 1122px !important;
              max-height: 1122px !important;
              margin: 0 !important;
              padding: 0 !important;
              overflow: hidden !important;
              flex: 0 0 auto !important;
              box-sizing: border-box !important;
            }
          `}</style>
          <div ref={pdfRenderRef} className="sepl-pdf-render-root" style={{ width: '794px', minHeight: '1122px', margin: 0, padding: 0, overflow: 'visible' }}>
            <LetterDocument
              subject={pdfRenderData.subject}
              letterDate={pdfRenderData.letter_date}
              serialNumber={pdfRenderData.serial_number}
              letterNumber={pdfRenderData.letter_number}
              bodyHtml={pdfRenderData.body_html}
              letterheadHtml={pdfRenderData.letterhead_html}
              footerHtml={pdfRenderData.footer_html}
              approvedSignatureHtml={pdfRenderData.approved_signature_html}
              qrCodeData={pdfRenderData.qr_code_data}
              exportMode
            />
          </div>
        </div>
      ) : null}

      {selectedLetter ? (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[1px] flex items-center justify-center p-4">
          <div className="w-full max-w-6xl max-h-[92vh] bg-white rounded-2xl border border-gray-200 shadow-xl overflow-hidden flex flex-col">
            <div className="px-5 py-3 border-b border-gray-200 flex items-center justify-between">
              <div>
                <h3 className="text-lg font-semibold text-gray-900">Letter Preview</h3>
                <p className="text-xs text-gray-500">{selectedLetter.subject}</p>
              </div>
              <div className="flex items-center gap-2">
                {activeUploadTabId === null ? (
                  <button
                    type="button"
                    onClick={() => handlePrintLetterPreview(selectedLetter)}
                    disabled={printingLetterId === selectedLetter.id}
                    className="inline-flex items-center gap-2 h-9 px-3 rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-50 disabled:opacity-60 disabled:cursor-not-allowed"
                    title="Print Letter"
                  >
                    {printingLetterId === selectedLetter.id ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Printer className="w-4 h-4" />
                    )}
                    <span className="text-sm font-medium">Print</span>
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={() => {
                    setSelectedLetter(null);
                    setActiveUploadTabId(null);
                    setActiveUploadPreviewError('');
                  }}
                  className="inline-flex items-center justify-center h-9 w-9 rounded-lg border border-gray-300 text-gray-600 hover:bg-gray-50"
                  title="Close"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="px-5 py-2 border-b border-gray-200 bg-gray-50 flex items-center gap-1 overflow-x-auto">
              <button
                onClick={() => setActiveUploadTabId(null)}
                className={`px-3 py-1.5 text-sm font-medium rounded-md transition whitespace-nowrap ${
                  activeUploadTabId === null
                    ? 'bg-white text-violet-700 border border-violet-200'
                    : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
                }`}
              >
                Letter Content
              </button>
              {(selectedLetter.pdf_uploads || []).map((upload, index) => (
                <button
                  key={upload.id}
                  onClick={() => setActiveUploadTabId(upload.id)}
                  className={`px-3 py-1.5 text-sm font-medium rounded-md transition whitespace-nowrap ${
                    activeUploadTabId === upload.id
                      ? 'bg-white text-violet-700 border border-violet-200'
                      : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
                  }`}
                  title={upload.file_name || `Upload ${index + 1}`}
                >
                  {upload.file_name || `Upload ${index + 1}`}
                </button>
              ))}
            </div>

            <div className="p-5 overflow-y-auto bg-gray-50 flex-1">
              {loadingDetail ? (
                <div className="bg-white border border-gray-200 rounded-xl p-8 text-center text-gray-500">Loading letter preview...</div>
              ) : activeUploadTabId !== null && selectedLetter.pdf_uploads ? (
                (() => {
                  const activeUpload = selectedLetter.pdf_uploads.find((u) => u.id === activeUploadTabId);
                  if (!activeUpload) {
                    return <div className="bg-white border border-gray-200 rounded-xl p-8 text-center text-red-500">Upload not found.</div>;
                  }
                  if (activeUploadPreviewLoading) {
                    return <div className="bg-white border border-gray-200 rounded-xl p-8 text-center text-gray-500">Loading uploaded PDF preview...</div>;
                  }
                  if (activeUploadPreviewError) {
                    return <div className="bg-white border border-gray-200 rounded-xl p-8 text-center text-red-500">{activeUploadPreviewError}</div>;
                  }
                  if (!activeUploadPreviewUrl) {
                    return <div className="bg-white border border-gray-200 rounded-xl p-8 text-center text-gray-500">Preparing uploaded PDF preview...</div>;
                  }
                  return (
                    <div className="bg-white border border-gray-200 rounded-xl p-0 overflow-hidden h-full">
                      <iframe
                        src={activeUploadPreviewUrl}
                        className="w-full h-full"
                        style={{ minHeight: '500px' }}
                        title={`PDF Upload: ${activeUpload.file_name}`}
                      />
                    </div>
                  );
                })()
              ) : (
                <LetterDocument
                  subject={selectedLetter.subject}
                  letterDate={selectedLetter.letter_date}
                  serialNumber={selectedLetter.serial_number}
                  letterNumber={selectedLetter.letter_number}
                  bodyHtml={selectedLetter.body_html}
                  letterheadHtml={selectedLetter.letterhead_html}
                  footerHtml={selectedLetter.footer_html}
                  approvedSignatureHtml={selectedLetter.approved_signature_html}
                  qrCodeData={selectedLetter.qr_code_data}
                />
              )}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}