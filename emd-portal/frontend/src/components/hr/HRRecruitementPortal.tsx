import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Users, UserPlus, X, Upload, AlertCircle, CheckCircle, Download, Eye, Maximize2, Minimize2, ArrowLeft, Save, Ban, CalendarClock, FileClock, MessageSquare, Trash2, BellRing, CalendarPlus, ArrowUpRight, Edit2, RotateCcw } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { hrApi } from '../../services/api';

type ApplicantStage =
  | 'new_applicant'
  | 'shortlisted_interview'
  | 'telephonic'
  | 'interview'
  | 'shortlisted'
  | 'hold'
  | 'rejected';

type Stage = 'total' | ApplicantStage;

interface Applicant {
  id: string;
  name: string;
  phone: string;
  email: string;
  position: string;
  cvName: string;
  stage: ApplicantStage;
  remark?: string;
  interviewDate?: string;
  interviewTime?: string;
  interviewStatus?: 'scheduled' | 'not_appeared' | 'postponed';
  revisedInterviewDate?: string;
  source?: 'internal' | 'external' | null;
  sourceDetail?: string | null;
  addedAt: string;
  cvCompressedSize?: number;
}

interface DeletedApplicant extends Applicant {
  deletedAt?: string;
  deletedByName?: string;
}

interface ApplicantActivityItem {
  id: string;
  type: 'log' | 'remark';
  message: string;
  actorName: string;
  createdAt: string;
}

interface OrganisationPosition {
  id: string;
  title: string;
  department: string;
  location: string;
  openings?: number;
  createdAt: string;
}

interface UpcomingInterview {
  applicant: Applicant;
  effectiveDate: string;
  displayTime: string;
  hasExplicitTime: boolean;
  scheduledAt: Date;
  isRevised: boolean;
}

type ApplicantFilterColumn = 'position' | 'status' | 'source';

const STAGE_LABELS: Record<Stage, string> = {
  total: 'Total Applicant',
  new_applicant: 'New Applicant',
  shortlisted_interview: 'Shortlisted CVs',
  telephonic: 'Telephonic Round',
  interview: 'Interview',
  shortlisted: 'Selected',
  hold: 'Hold',
  rejected: 'Rejected',
};

const STAGE_COLORS: Record<Stage, { bg: string; text: string; border: string; activeBg: string }> = {
  total: { bg: 'bg-blue-50', text: 'text-blue-700', border: 'border-blue-200', activeBg: 'bg-blue-600' },
  new_applicant: { bg: 'bg-sky-50', text: 'text-sky-700', border: 'border-sky-200', activeBg: 'bg-sky-600' },
  shortlisted_interview: { bg: 'bg-cyan-50', text: 'text-cyan-700', border: 'border-cyan-200', activeBg: 'bg-cyan-600' },
  telephonic: { bg: 'bg-violet-50', text: 'text-violet-700', border: 'border-violet-200', activeBg: 'bg-violet-600' },
  interview: { bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-200', activeBg: 'bg-amber-500' },
  shortlisted: { bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200', activeBg: 'bg-emerald-600' },
  hold: { bg: 'bg-orange-50', text: 'text-orange-700', border: 'border-orange-200', activeBg: 'bg-orange-500' },
  rejected: { bg: 'bg-red-50', text: 'text-red-700', border: 'border-red-200', activeBg: 'bg-red-600' },
};

const APPLICANT_STAGE_OPTIONS: ApplicantStage[] = [
  'new_applicant',
  'shortlisted_interview',
  'telephonic',
  'interview',
  'shortlisted',
  'hold',
  'rejected',
];

interface ModalProps {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}

function Modal({ title, onClose, children }: ModalProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-lg z-10">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <h2 className="text-lg font-bold text-gray-900">{title}</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="px-6 py-5">{children}</div>
      </div>
    </div>
  );
}

const DEFAULT_OUTLOOK_DURATION_MINUTES = 45;

const getDateOnlyValue = (value: string) => value.split('T')[0].trim();

const parseUpcomingInterviewDate = (date: string, time?: string | null) => {
  const dateOnly = getDateOnlyValue(date);
  const safeTime = time && time.trim() ? `${time.trim()}:00` : '23:59:00';
  const parsed = new Date(`${dateOnly}T${safeTime}`);

  if (!Number.isNaN(parsed.getTime())) {
    return parsed;
  }

  const fallback = new Date(dateOnly);
  if (!Number.isNaN(fallback.getTime())) {
    fallback.setHours(time && time.trim() ? Number(time.split(':')[0] || 0) : 23, time && time.trim() ? Number(time.split(':')[1] || 0) : 59, 0, 0);
  }

  return fallback;
};

const formatInterviewDate = (value: string) => {
  const dateOnly = getDateOnlyValue(value);
  const date = new Date(`${dateOnly}T00:00:00`);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

const formatInterviewTime = (value?: string | null) => {
  if (!value) return 'Time not set';
  const date = new Date(`1970-01-01T${value}:00`);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
};

const getInterviewRelativeLabel = (scheduledAt: Date) => {
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfTarget = new Date(scheduledAt.getFullYear(), scheduledAt.getMonth(), scheduledAt.getDate());
  const diffDays = Math.round((startOfTarget.getTime() - startOfToday.getTime()) / (1000 * 60 * 60 * 24));

  if (diffDays <= 0) return 'Today';
  if (diffDays === 1) return 'Tomorrow';
  return `In ${diffDays} days`;
};

const buildOutlookCalendarUrl = (interview: UpcomingInterview) => {
  const start = new Date(interview.scheduledAt);
  if (!interview.hasExplicitTime) {
    start.setHours(10, 0, 0, 0);
  }

  const end = new Date(start.getTime() + DEFAULT_OUTLOOK_DURATION_MINUTES * 60 * 1000);
  const subject = `Interview: ${interview.applicant.name} - ${interview.applicant.position}`;
  const body = [
    `Candidate: ${interview.applicant.name}`,
    `Position: ${interview.applicant.position}`,
    `Phone: ${interview.applicant.phone}`,
    `Email: ${interview.applicant.email}`,
    `Current stage: ${STAGE_LABELS[interview.applicant.stage]}`,
    interview.applicant.source ? `Source: ${interview.applicant.source === 'internal' ? 'Internal' : 'External'}${interview.applicant.sourceDetail ? ` (${interview.applicant.sourceDetail})` : ''}` : '',
    interview.hasExplicitTime ? '' : 'Interview time was not set in the portal, so this draft uses 10:00 AM. Please adjust if needed.',
  ].filter(Boolean).join('\n');

  const params = new URLSearchParams({
    subject,
    startdt: start.toISOString(),
    enddt: end.toISOString(),
    body,
  });

  return `https://outlook.office.com/calendar/0/deeplink/compose?${params.toString()}`;
};

export function HRRecruitementPortal() {
  const location = useLocation();
  const navigate = useNavigate();

  const [applicants, setApplicants] = useState<Applicant[]>([]);
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState('');
  const [activeTab, setActiveTab] = useState<Stage>('total');
  const [showDeletedModal, setShowDeletedModal] = useState(false);
  const [deletedApplicants, setDeletedApplicants] = useState<DeletedApplicant[]>([]);
  const [deletedApplicantsLoading, setDeletedApplicantsLoading] = useState(false);
  const [deletedApplicantsError, setDeletedApplicantsError] = useState('');
  const [restoringId, setRestoringId] = useState<string | null>(null);
  const [permanentDeleteId, setPermanentDeleteId] = useState<string | null>(null);

  const [showEnroll, setShowEnroll] = useState(false);
  const [form, setForm] = useState({
    name: '',
    phone: '',
    email: '',
    position: '',
    cvName: '',
    source: '' as '' | 'internal' | 'external',
    sourceDetail: '',
    stage: 'new_applicant' as ApplicantStage,
    remark: '',
  });
  const [cvFile, setCvFile] = useState<File | null>(null);
  const [formError, setFormError] = useState('');
  const [positionOptions, setPositionOptions] = useState<OrganisationPosition[]>([]);
  const [positionsLoading, setPositionsLoading] = useState(true);
  const fileRef = useRef<HTMLInputElement>(null);
  const detailCvFileRef = useRef<HTMLInputElement>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFilterColumn, setSelectedFilterColumn] = useState<ApplicantFilterColumn | ''>('');
  const [selectedFilterValue, setSelectedFilterValue] = useState('');

  const [cvPreview, setCvPreview] = useState<{
    applicantId: string;
    applicantName: string;
    cvName: string;
    url: string;
    mimeType: string;
  } | null>(null);
  const [previewLoadingId, setPreviewLoadingId] = useState<string | null>(null);
  const [previewError, setPreviewError] = useState('');
  const [isPreviewMaximized, setIsPreviewMaximized] = useState(false);

  const applicantDetailMatch = location.pathname.match(/^\/hr-recruitement\/applicant\/([^/]+)$/);
  const applicantIdFromPath = applicantDetailMatch ? decodeURIComponent(applicantDetailMatch[1]) : null;
  const detailApplicant = applicantIdFromPath ? applicants.find(a => a.id === applicantIdFromPath) : null;

  const [selectedDetailStage, setSelectedDetailStage] = useState<ApplicantStage>('new_applicant');
  const [detailProfileForm, setDetailProfileForm] = useState({ name: '', phone: '', email: '', position: '', source: '' as '' | 'internal' | 'external', sourceDetail: '' });
  const [interviewForm, setInterviewForm] = useState({
    interviewDate: '',
    interviewTime: '',
    interviewStatus: 'scheduled',
    revisedInterviewDate: '',
  });
  const [detailSaveLoading, setDetailSaveLoading] = useState(false);
  const [detailSaveMessage, setDetailSaveMessage] = useState('');
  const [profileSaveLoading, setProfileSaveLoading] = useState(false);
  const [interviewSaveLoading, setInterviewSaveLoading] = useState(false);
  const [pendingDetailCvFile, setPendingDetailCvFile] = useState<File | null>(null);
  const [showRound2Modal, setShowRound2Modal] = useState(false);
  const lastInitApplicantIdRef = useRef<string | null>(null);

  const [detailTab, setDetailTab] = useState<'logs' | 'activity'>('logs');
  const [activityItems, setActivityItems] = useState<ApplicantActivityItem[]>([]);
  const [activityLoading, setActivityLoading] = useState(false);
  const [activityError, setActivityError] = useState('');
  const [newRemark, setNewRemark] = useState('');
  const [remarkSaving, setRemarkSaving] = useState(false);
  const [showUpcomingPanel, setShowUpcomingPanel] = useState(false);

  const normalizeApplicant = (applicant: Applicant): Applicant => ({
    ...applicant,
  });

  useEffect(() => {
    if (detailApplicant) {
      const isNewApplicant = lastInitApplicantIdRef.current !== detailApplicant.id;

      // Always sync profile form with latest server data (reflects profile saves)
      setDetailProfileForm({
        name: detailApplicant.name || '',
        phone: detailApplicant.phone || '',
        email: detailApplicant.email || '',
        position: detailApplicant.position || '',
        source: (detailApplicant.source as '' | 'internal' | 'external') || '',
        sourceDetail: detailApplicant.sourceDetail || '',
      });

      // Only initialize stage and interview form when navigating to a DIFFERENT applicant
      // This prevents the interview schedule from being wiped when saving stage or profile
      if (isNewApplicant) {
        setSelectedDetailStage(detailApplicant.stage);
        setInterviewForm({
          interviewDate: detailApplicant.interviewDate ? String(detailApplicant.interviewDate).slice(0, 10) : '',
          interviewTime: detailApplicant.interviewTime || '',
          interviewStatus: detailApplicant.interviewStatus || 'scheduled',
          revisedInterviewDate: detailApplicant.revisedInterviewDate ? String(detailApplicant.revisedInterviewDate).slice(0, 10) : '',
        });
        lastInitApplicantIdRef.current = detailApplicant.id;
        setPendingDetailCvFile(null);
        if (detailCvFileRef.current) detailCvFileRef.current.value = '';
      }

      setNewRemark('');
    } else {
      setNewRemark('');
      lastInitApplicantIdRef.current = null;
      setPendingDetailCvFile(null);
      if (detailCvFileRef.current) detailCvFileRef.current.value = '';
    }
  }, [detailApplicant]);

  const resetEnrollForm = () => {
    setForm({
      name: '',
      phone: '',
      email: '',
      position: '',
      cvName: '',
      source: '',
      sourceDetail: '',
      stage: 'new_applicant',
      remark: '',
    });
    setCvFile(null);
    if (fileRef.current) fileRef.current.value = '';
    setFormError('');
  };

  const openEnrollModal = () => {
    resetEnrollForm();
    setShowEnroll(true);
  };

  const closeEnrollModal = () => {
    setShowEnroll(false);
    resetEnrollForm();
  };

  const loadApplicantActivity = async (applicantId: string) => {
    setActivityLoading(true);
    setActivityError('');
    try {
      const response = await hrApi.listApplicantActivity(applicantId);
      setActivityItems(response.data?.data || []);
    } catch (e: any) {
      setActivityError(e?.response?.data?.error || 'Failed to load applicant logs/activity');
    } finally {
      setActivityLoading(false);
    }
  };

  const loadDeletedApplicants = async () => {
    setDeletedApplicantsLoading(true);
    setDeletedApplicantsError('');
    try {
      const response = await hrApi.listDeletedApplicants();
      setDeletedApplicants((response.data?.data || []).map((row: DeletedApplicant) => ({ ...row })));
    } catch (e: any) {
      setDeletedApplicantsError(e?.response?.data?.error || 'Failed to load deleted applicants');
    } finally {
      setDeletedApplicantsLoading(false);
    }
  };

  const openDeletedApplicantsModal = async () => {
    setShowDeletedModal(true);
    await loadDeletedApplicants();
  };

  const handleRestoreApplicant = async (applicantId: string) => {
    setRestoringId(applicantId);
    setDeletedApplicantsError('');
    try {
      const response = await hrApi.restoreApplicant(applicantId);
      const restored = response.data?.data ? normalizeApplicant(response.data.data) : null;
      if (restored) {
        setApplicants(prev => [restored, ...prev]);
      }
      setDeletedApplicants(prev => prev.filter(a => a.id !== applicantId));
    } catch (e: any) {
      setDeletedApplicantsError(e?.response?.data?.error || 'Failed to restore applicant');
    } finally {
      setRestoringId(null);
    }
  };

  const handlePermanentDeleteApplicant = async (applicantId: string, applicantName: string) => {
    const ok = window.confirm(`Permanently delete ${applicantName}? This will remove the applicant from the database and cannot be undone.`);
    if (!ok) return;

    setPermanentDeleteId(applicantId);
    setDeletedApplicantsError('');
    try {
      await hrApi.permanentlyDeleteApplicant(applicantId);
      setDeletedApplicants(prev => prev.filter(a => a.id !== applicantId));
    } catch (e: any) {
      setDeletedApplicantsError(e?.response?.data?.error || 'Failed to permanently delete applicant');
    } finally {
      setPermanentDeleteId(null);
    }
  };

  useEffect(() => {
    if (detailApplicant?.id) {
      loadApplicantActivity(detailApplicant.id);
    }
  }, [detailApplicant?.id]);

  useEffect(() => {
    (async () => {
      try {
        const response = await hrApi.listApplicants();
        setApplicants((response.data?.data || []).map(normalizeApplicant));
      } catch (e: any) {
        setPageError(e?.response?.data?.error || 'Failed to load applicants');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const response = await hrApi.listPositions();
        setPositionOptions(response.data?.data || []);
      } catch {
        setPositionOptions([]);
      } finally {
        setPositionsLoading(false);
      }
    })();
  }, []);

  const countFor = (s: Stage) => (s === 'total' ? applicants.length : applicants.filter(a => a.stage === s).length);
  const stageApplicants = activeTab === 'total'
    ? applicants
    : applicants.filter(a => a.stage === activeTab);

  const getApplicantFilterValue = (applicant: Applicant, column: ApplicantFilterColumn) => {
    switch (column) {
      case 'position':
        return applicant.position;
      case 'status':
        return STAGE_LABELS[applicant.stage];
      case 'source':
        return applicant.source ? (applicant.source.charAt(0).toUpperCase() + applicant.source.slice(1)) : '';
      default:
        return '';
    }
  };

  const availableFilterValues = useMemo(() => {
    if (!selectedFilterColumn) return [];
    if (selectedFilterColumn === 'source') return ['Internal', 'External'];
    if (selectedFilterColumn === 'status') return APPLICANT_STAGE_OPTIONS.map(s => STAGE_LABELS[s]);
    return Array.from(
      new Set(stageApplicants.map(a => getApplicantFilterValue(a, selectedFilterColumn)).filter(Boolean))
    ).sort((a, b) => a.localeCompare(b));
  }, [selectedFilterColumn, stageApplicants]);

  const tableApplicants = stageApplicants.filter((applicant) => {
    const matchesSearch = !searchQuery.trim()
      || applicant.name.toLowerCase().includes(searchQuery.trim().toLowerCase());
    const matchesFilter = !selectedFilterColumn || !selectedFilterValue
      || (selectedFilterColumn === 'position'
        ? getApplicantFilterValue(applicant, selectedFilterColumn).trim().toLowerCase() === selectedFilterValue.trim().toLowerCase()
        : getApplicantFilterValue(applicant, selectedFilterColumn) === selectedFilterValue);

    return matchesSearch && matchesFilter;
  });

  const upcomingInterviews = useMemo<UpcomingInterview[]>(() => {
    const now = new Date();

    return applicants
      .filter((applicant) => {
        if (applicant.stage === 'rejected') return false;
        if (!applicant.interviewDate) return false;
        if (applicant.interviewStatus === 'not_appeared') return false;

        const effectiveDate = applicant.interviewStatus === 'postponed' && applicant.revisedInterviewDate
          ? applicant.revisedInterviewDate
          : applicant.interviewDate;
        const scheduledAt = parseUpcomingInterviewDate(effectiveDate, applicant.interviewTime);

        return !Number.isNaN(scheduledAt.getTime()) && scheduledAt.getTime() >= now.getTime();
      })
      .map((applicant) => {
        const effectiveDate = applicant.interviewStatus === 'postponed' && applicant.revisedInterviewDate
          ? applicant.revisedInterviewDate
          : applicant.interviewDate as string;
        const hasExplicitTime = Boolean(applicant.interviewTime);

        return {
          applicant,
          effectiveDate,
          displayTime: formatInterviewTime(applicant.interviewTime),
          hasExplicitTime,
          scheduledAt: parseUpcomingInterviewDate(effectiveDate, applicant.interviewTime),
          isRevised: applicant.interviewStatus === 'postponed' && Boolean(applicant.revisedInterviewDate),
        };
      })
      .sort((left, right) => left.scheduledAt.getTime() - right.scheduledAt.getTime());
  }, [applicants]);

  const nextUpcomingInterview = upcomingInterviews[0] || null;
  const shouldShowUpcomingWidget = !showEnroll && !cvPreview;

  useEffect(() => {
    if (!shouldShowUpcomingWidget) {
      setShowUpcomingPanel(false);
    }
  }, [shouldShowUpcomingWidget]);

  useEffect(() => {
    if (activeTab !== 'total' && selectedFilterColumn === 'status') {
      setSelectedFilterColumn('');
      setSelectedFilterValue('');
      return;
    }

    const queryPositionFilter = new URLSearchParams(location.search).get('positionFilter');
    const shouldPreserveQueryFilter = selectedFilterColumn === 'position'
      && !!queryPositionFilter
      && queryPositionFilter.trim().toLowerCase() === selectedFilterValue.trim().toLowerCase();

    if (selectedFilterValue && !shouldPreserveQueryFilter && !availableFilterValues.includes(selectedFilterValue)) {
      setSelectedFilterValue('');
    }
  }, [activeTab, availableFilterValues, selectedFilterColumn, selectedFilterValue, location.search]);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const positionFilter = params.get('positionFilter');
    if (positionFilter) {
      setActiveTab('total');
      setSelectedFilterColumn('position');
      setSelectedFilterValue(positionFilter);
    }
  }, [location.search]);

  const handleEnroll = () => {
    const { name, phone, email, position, cvName, stage, remark } = form;

    if (!name.trim() || !phone.trim() || !email.trim() || !position.trim()) {
      setFormError('All fields are required.');
      return;
    }
    if (!/^\d{10}$/.test(phone.replace(/\s/g, ''))) {
      setFormError('Phone number must be 10 digits.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setFormError('Please enter a valid email address.');
      return;
    }
    if (!cvName || !cvFile) {
      setFormError('Please upload a CV/Resume (PDF or Word).');
      return;
    }
    if (!form.source) {
      setFormError('Please select a source (Internal or External).');
      return;
    }

    const dupeCount = (a: Applicant) => {
      let matches = 0;
      if (a.name.toLowerCase() === name.toLowerCase()) matches++;
      if (a.phone.replace(/\s/g, '') === phone.replace(/\s/g, '')) matches++;
      if (a.email.toLowerCase() === email.toLowerCase()) matches++;
      return matches;
    };

    const duplicate = applicants.find(a => dupeCount(a) >= 2);
    if (duplicate) {
      setFormError('Applicant already exists (matching name, phone, or email found).');
      return;
    }

    (async () => {
      try {
        const formData = new FormData();
        formData.append('name', name.trim());
        formData.append('phone', phone.trim());
        formData.append('email', email.trim());
        formData.append('position', position.trim());
        formData.append('cv', cvFile);
        formData.append('stage', stage);
        if (remark.trim()) formData.append('remark', remark.trim());
        if (form.source) formData.append('source', form.source);
        if (form.sourceDetail.trim()) formData.append('sourceDetail', form.sourceDetail.trim());

        const response = await hrApi.createApplicant(formData);
        const created = response.data?.data ? normalizeApplicant(response.data.data) : null;
        if (created) {
          setApplicants(prev => [created, ...prev]);
        }

        closeEnrollModal();
        setActiveTab('new_applicant');
      } catch (e: any) {
        setFormError(e?.response?.data?.error || 'Failed to create applicant');
      }
    })();
  };

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const allowedMime = [
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    ];
    const ext = file.name.toLowerCase().split('.').pop() || '';
    const allowedExt = ['pdf', 'doc', 'docx'];

    if (!allowedMime.includes(file.type) && !allowedExt.includes(ext)) {
      setFormError('Only PDF or Word (.doc / .docx) files are allowed.');
      if (fileRef.current) fileRef.current.value = '';
      setCvFile(null);
      return;
    }

    setForm(prev => ({ ...prev, cvName: file.name }));
    setCvFile(file);
    setFormError('');
  };

  const performStageSave = async (stageToSave: ApplicantStage) => {
    if (!detailApplicant?.id) return;
    setDetailSaveLoading(true);
    setDetailSaveMessage('');
    try {
      const response = await hrApi.updateApplicant(detailApplicant.id, { stage: stageToSave });
      const updated = response.data?.data ? normalizeApplicant(response.data.data) : null;
      if (updated) {
        setApplicants(prev => prev.map(a => (a.id === detailApplicant.id ? updated : a)));
      }
      setDetailSaveMessage('Applicant stage updated successfully.');
    } catch (e: any) {
      setDetailSaveMessage(e?.response?.data?.error || 'Failed to update applicant stage');
    } finally {
      setDetailSaveLoading(false);
    }
  };

  const handleDetailStageSave = async () => {
    if (!detailApplicant?.id) return;

    // When moving from Interview → Selected, ask HR if a Round 2 interview is needed
    if (selectedDetailStage === 'shortlisted' && detailApplicant.stage === 'interview') {
      setShowRound2Modal(true);
      return;
    }

    await performStageSave(selectedDetailStage);
  };

  const handleStageSelectionChange = (nextStage: ApplicantStage) => {
    setSelectedDetailStage(nextStage);
    setDetailSaveMessage('');
  };

  const handleRound2ModalCancel = () => {
    setShowRound2Modal(false);
    if (detailApplicant?.stage) {
      setSelectedDetailStage(detailApplicant.stage);
    }
  };

  const handleRound2Required = async () => {
    // HR wants Round 2: clear previous interview schedule, keep stage as 'interview'
    setShowRound2Modal(false);
    setSelectedDetailStage('interview');
    const clearedInterview = {
      interviewDate: '',
      interviewTime: '',
      interviewStatus: 'scheduled',
      revisedInterviewDate: '',
    };
    setInterviewForm(clearedInterview);

    // Persist cleared interview data to DB so old schedule doesn't linger
    if (detailApplicant?.id) {
      try {
        const response = await hrApi.updateApplicant(detailApplicant.id, {
          interviewDate: null,
          interviewTime: null,
          interviewStatus: null,
          revisedInterviewDate: null,
        });
        const updated = response.data?.data ? normalizeApplicant(response.data.data) : null;
        if (updated) {
          setApplicants(prev => prev.map(a => (a.id === detailApplicant.id ? updated : a)));
        }
      } catch { /* non-blocking */ }
    }

    setDetailSaveMessage('Round 2 interview required. Please set a new interview date and time in section 3 below.');
  };

  const handleProceedToShortlisted = async () => {
    setShowRound2Modal(false);
    await performStageSave('shortlisted');
  };

  const handleProfileSave = async () => {
    if (!detailApplicant?.id) return;

    if (!detailProfileForm.name.trim() || !detailProfileForm.phone.trim() || !detailProfileForm.email.trim() || !detailProfileForm.position.trim()) {
      setDetailSaveMessage('All personal details are required.');
      return;
    }
    if (!detailProfileForm.source) {
      setDetailSaveMessage('Please select a source (Internal or External).');
      return;
    }

    if (!/^\d{10}$/.test(detailProfileForm.phone.replace(/\s/g, ''))) {
      setDetailSaveMessage('Phone number must be 10 digits.');
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(detailProfileForm.email)) {
      setDetailSaveMessage('Please enter a valid email address.');
      return;
    }

    setProfileSaveLoading(true);
    setDetailSaveMessage('');
    try {
      const response = await hrApi.updateApplicant(detailApplicant.id, {
        name: detailProfileForm.name.trim(),
        phone: detailProfileForm.phone.trim(),
        email: detailProfileForm.email.trim(),
        position: detailProfileForm.position.trim(),
        source: detailProfileForm.source || undefined,
        sourceDetail: detailProfileForm.source ? detailProfileForm.sourceDetail.trim() : undefined,
      });
      const updated = response.data?.data ? normalizeApplicant(response.data.data) : null;
      if (updated) {
        setApplicants(prev => prev.map(a => (a.id === detailApplicant.id ? updated : a)));
      }

      if (pendingDetailCvFile) {
        const formData = new FormData();
        formData.append('cv', pendingDetailCvFile);
        const cvResponse = await hrApi.uploadApplicantCV(detailApplicant.id, formData);
        const cvUpdated = cvResponse.data?.data ? normalizeApplicant(cvResponse.data.data) : null;
        if (cvUpdated) {
          setApplicants(prev => prev.map(a => (a.id === detailApplicant.id ? cvUpdated : a)));
        }
        setPendingDetailCvFile(null);
        if (detailCvFileRef.current) detailCvFileRef.current.value = '';
        setDetailSaveMessage('Personal details and CV updated successfully.');
      } else {
        setDetailSaveMessage('Personal details updated successfully.');
      }

      await loadApplicantActivity(detailApplicant.id);
    } catch (e: any) {
      setDetailSaveMessage(e?.response?.data?.error || 'Failed to update personal details');
    } finally {
      setProfileSaveLoading(false);
    }
  };

  const handleInterviewSave = async () => {
    if (!detailApplicant?.id) return;

    if (!interviewForm.interviewDate) {
      setDetailSaveMessage('Interview date is required for scheduling.');
      return;
    }

    setInterviewSaveLoading(true);
    setDetailSaveMessage('');
    try {
      const response = await hrApi.updateApplicant(detailApplicant.id, {
        stage: 'interview',
        interviewDate: interviewForm.interviewDate || null,
        interviewTime: interviewForm.interviewTime || null,
        interviewStatus: interviewForm.interviewStatus || null,
        revisedInterviewDate: interviewForm.revisedInterviewDate || null,
      });
      const updated = response.data?.data ? normalizeApplicant(response.data.data) : null;
      if (updated) {
        setApplicants(prev => prev.map(a => (a.id === detailApplicant.id ? updated : a)));
        setSelectedDetailStage(updated.stage);
      }
      setDetailSaveMessage('Interview schedule updated successfully.');
      await loadApplicantActivity(detailApplicant.id);
    } catch (e: any) {
      setDetailSaveMessage(e?.response?.data?.error || 'Failed to update interview schedule');
    } finally {
      setInterviewSaveLoading(false);
    }
  };

  const handleAddRemark = async () => {
    if (!detailApplicant?.id) return;

    if (!newRemark.trim()) {
      setActivityError('Please enter a remark before saving.');
      return;
    }

    setRemarkSaving(true);
    setActivityError('');
    try {
      await hrApi.addApplicantRemark(detailApplicant.id, newRemark.trim());
      setNewRemark('');
      await loadApplicantActivity(detailApplicant.id);
    } catch (e: any) {
      setActivityError(e?.response?.data?.error || 'Failed to save remark');
    } finally {
      setRemarkSaving(false);
    }
  };

  const formatISTTimestamp = (value: string) => {
    if (!value) return '-';
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return value;
    return d.toLocaleString('en-IN', {
      timeZone: 'Asia/Kolkata',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: true,
    });
  };

  const closePreviewModal = () => {
    if (cvPreview?.url) {
      window.URL.revokeObjectURL(cvPreview.url);
    }
    setCvPreview(null);
    setPreviewError('');
    setIsPreviewMaximized(false);
  };

  const handleViewCV = async (applicant: Applicant) => {
    setPreviewLoadingId(applicant.id);
    setPreviewError('');

    try {
      const response = await hrApi.previewApplicantCV(applicant.id);
      const blob = response.data instanceof Blob
        ? new Blob([response.data], { type: 'application/pdf' })
        : new Blob([response.data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);

      if (cvPreview?.url) {
        window.URL.revokeObjectURL(cvPreview.url);
      }

      setCvPreview({
        applicantId: applicant.id,
        applicantName: applicant.name,
        cvName: applicant.cvName || `cv-${applicant.id}`,
        url,
        mimeType: 'application/pdf',
      });
    } catch (e: any) {
      setPreviewError(e?.response?.data?.error || 'Failed to load CV preview');
    } finally {
      setPreviewLoadingId(null);
    }
  };

  const handleDownloadFromPreview = async () => {
    if (!cvPreview) return;
    try {
      const response = await hrApi.downloadApplicantCV(cvPreview.applicantId);
      const blob = response.data instanceof Blob
        ? response.data
        : new Blob([response.data], { type: response.headers?.['content-type'] || 'application/octet-stream' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = cvPreview.cvName;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (e: any) {
      setPreviewError(e?.response?.data?.error || 'Failed to download CV');
    }
  };

  const handleDetailCVUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !detailApplicant?.id) {
      if (detailCvFileRef.current) detailCvFileRef.current.value = '';
      return;
    }

    const allowedMime = [
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    ];
    const ext = file.name.toLowerCase().split('.').pop() || '';
    const allowedExt = ['pdf', 'doc', 'docx'];

    if (!allowedMime.includes(file.type) && !allowedExt.includes(ext)) {
      setDetailSaveMessage('Only PDF or Word (.doc / .docx) files are allowed for CV.');
      if (detailCvFileRef.current) detailCvFileRef.current.value = '';
      return;
    }

    setPendingDetailCvFile(file);
    setDetailSaveMessage('New CV selected. Click Save Person Details to apply changes.');
  };

  const handleRejectApplicant = async (applicantId: string) => {
    try {
      const response = await hrApi.updateApplicant(applicantId, { stage: 'rejected' });
      const updated = response.data?.data ? normalizeApplicant(response.data.data) : null;
      if (updated) {
        setApplicants(prev => prev.map(applicant => (applicant.id === applicantId ? updated : applicant)));
      }
    } catch (e: any) {
      setPageError(e?.response?.data?.error || 'Failed to reject applicant');
    }
  };

  const handleDeleteApplicant = async (applicantId: string) => {
    const ok = window.confirm(
      'To delete this applicant, press OK.\n\nNote: This action moves the applicant to Deleted Applicants. You can restore it later, or permanently delete it from there if needed.'
    );
    if (!ok) return;

    try {
      await hrApi.deleteApplicant(applicantId);
      setApplicants(prev => prev.filter(applicant => applicant.id !== applicantId));
      setPageError('');
    } catch (e: any) {
      setPageError(e?.response?.data?.error || 'Failed to delete applicant');
    }
  };

  const cvPreviewKind = (() => {
    if (!cvPreview) return 'unsupported' as const;
    const mime = (cvPreview.mimeType || '').toLowerCase();
    if (mime.includes('pdf')) return 'pdf' as const;
    return 'unsupported' as const;
  })();

  useEffect(() => {
    return () => {
      if (cvPreview?.url) {
        window.URL.revokeObjectURL(cvPreview.url);
      }
    };
  }, [cvPreview]);

  // ── Render ────────────────────────────────────────────────────────────────
  const STAGES: Stage[] = [
    'total', 'new_applicant', 'shortlisted_interview', 'telephonic', 'interview',
    'shortlisted', 'hold', 'rejected',
  ];

  const isDetailRoute = Boolean(applicantIdFromPath);
  const hasStageUnsavedChanges = Boolean(detailApplicant && selectedDetailStage !== detailApplicant.stage);
  const showStageUnsavedIndicator = hasStageUnsavedChanges;

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 p-6 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3 text-gray-500">
          <div className="w-10 h-10 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin" />
          <span className="text-sm font-medium">Loading applicants…</span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 p-6">
      {isDetailRoute ? (
        <div className="max-w-4xl mx-auto space-y-6">
          {pageError && (
            <div className="flex items-start gap-2 bg-red-50 border border-red-200 text-red-700 text-sm rounded-xl p-3">
              <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
              <span>{pageError}</span>
              <button onClick={() => setPageError('')} className="ml-auto text-red-400 hover:text-red-600"><X className="w-4 h-4" /></button>
            </div>
          )}

          <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-5 flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Applicant Details</h1>
              <p className="text-sm text-gray-500">View and update applicant stage</p>
            </div>
            <button
              onClick={() => navigate('/hr-recruitement')}
              className="inline-flex items-center gap-2 px-4 py-2 border border-gray-300 text-gray-700 rounded-xl text-sm font-semibold hover:bg-gray-50 transition"
            >
              <ArrowLeft className="w-4 h-4" />
              Back
            </button>
          </div>

          {!detailApplicant ? (
            <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-8 text-center text-gray-500">
              Applicant not found.
            </div>
          ) : (
            <div className="space-y-6">
              <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6 space-y-5">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-base font-bold text-gray-900">1) Person Details & Applied Details</h3>
                    <p className="text-xs text-gray-500">Update applicant profile and applied position details</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">Name</label>
                    <input
                      type="text"
                      value={detailProfileForm.name}
                      onChange={e => { setDetailProfileForm(prev => ({ ...prev, name: e.target.value })); setDetailSaveMessage(''); }}
                      className="w-full border border-gray-300 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-blue-300 focus:border-blue-500 outline-none transition"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">Phone</label>
                    <input
                      type="tel"
                      value={detailProfileForm.phone}
                      onChange={e => { setDetailProfileForm(prev => ({ ...prev, phone: e.target.value })); setDetailSaveMessage(''); }}
                      className="w-full border border-gray-300 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-blue-300 focus:border-blue-500 outline-none transition"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">Email</label>
                    <input
                      type="email"
                      value={detailProfileForm.email}
                      onChange={e => { setDetailProfileForm(prev => ({ ...prev, email: e.target.value })); setDetailSaveMessage(''); }}
                      className="w-full border border-gray-300 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-blue-300 focus:border-blue-500 outline-none transition"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">Position Applied</label>
                    <select
                      value={detailProfileForm.position}
                      onChange={e => { setDetailProfileForm(prev => ({ ...prev, position: e.target.value })); setDetailSaveMessage(''); }}
                      className="w-full border border-gray-300 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-blue-300 focus:border-blue-500 outline-none transition"
                    >
                      <option value="">Select position</option>
                      {positionOptions.map((positionOption) => (
                        <option key={positionOption.id} value={positionOption.title}>
                          {positionOption.title}
                        </option>
                      ))}
                      {detailProfileForm.position && !positionOptions.some((positionOption) => positionOption.title === detailProfileForm.position) && (
                        <option value={detailProfileForm.position}>{detailProfileForm.position}</option>
                      )}
                    </select>
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-xs font-semibold text-gray-700 mb-2">Source <span className="text-red-500">*</span></label>
                    <div className="flex items-center gap-5 mb-2">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="radio"
                          name="detail-source"
                          value="internal"
                          checked={detailProfileForm.source === 'internal'}
                          onChange={() => { setDetailProfileForm(prev => ({ ...prev, source: 'internal', sourceDetail: '' })); setDetailSaveMessage(''); }}
                          className="accent-blue-600"
                        />
                        <span className="text-sm text-gray-700">Internal</span>
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="radio"
                          name="detail-source"
                          value="external"
                          checked={detailProfileForm.source === 'external'}
                          onChange={() => { setDetailProfileForm(prev => ({ ...prev, source: 'external', sourceDetail: '' })); setDetailSaveMessage(''); }}
                          className="accent-blue-600"
                        />
                        <span className="text-sm text-gray-700">External</span>
                      </label>
                      {detailProfileForm.source && (
                        <button
                          type="button"
                          onClick={() => { setDetailProfileForm(prev => ({ ...prev, source: '', sourceDetail: '' })); setDetailSaveMessage(''); }}
                          className="text-xs text-gray-400 hover:text-gray-600 underline"
                        >
                          Clear
                        </button>
                      )}
                    </div>
                    {detailProfileForm.source && (
                      <input
                        type="text"
                        value={detailProfileForm.sourceDetail}
                        onChange={e => { setDetailProfileForm(prev => ({ ...prev, sourceDetail: e.target.value })); setDetailSaveMessage(''); }}
                        placeholder={detailProfileForm.source === 'internal' ? 'e.g. Referral by John Doe' : 'e.g. Naukri, LinkedIn, Walk-in'}
                        className="w-full border border-gray-300 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-blue-300 focus:border-blue-500 outline-none transition"
                      />
                    )}
                  </div>

                  <div className="md:col-span-2">
                    <label className="block text-xs font-semibold text-gray-700 mb-1">CV Name</label>
                    <div className="flex items-center justify-between gap-3 border border-gray-200 rounded-xl px-3 py-2 bg-gray-50">
                      <span className="text-sm text-gray-800 truncate">{detailApplicant.cvName}</span>
                      <div className="inline-flex items-center gap-2">
                        <button
                          onClick={() => handleViewCV(detailApplicant)}
                          className="inline-flex items-center gap-1 text-xs text-indigo-600 hover:text-indigo-800 hover:underline"
                          disabled={previewLoadingId === detailApplicant.id}
                        >
                          <Eye className="w-3 h-3" />
                          {previewLoadingId === detailApplicant.id ? 'Loading...' : 'View CV'}
                        </button>
                        <button
                          type="button"
                          onClick={() => detailCvFileRef.current?.click()}
                          disabled={profileSaveLoading}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-lg hover:bg-emerald-100 transition disabled:opacity-60 disabled:cursor-not-allowed"
                        >
                          <Upload className="w-3 h-3" />
                          {pendingDetailCvFile ? 'Change Selected CV' : 'Update CV'}
                        </button>
                        <input
                          ref={detailCvFileRef}
                          type="file"
                          accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                          className="hidden"
                          onChange={(e) => { void handleDetailCVUpload(e); }}
                        />
                      </div>
                    </div>
                    {pendingDetailCvFile && (
                      <p className="mt-2 text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5">
                        Pending CV change: <span className="font-semibold">{pendingDetailCvFile.name}</span>. Click <span className="font-semibold">Save Person Details</span> to apply.
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex justify-end">
                  <button
                    onClick={handleProfileSave}
                    disabled={profileSaveLoading}
                    className="inline-flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 disabled:cursor-not-allowed text-white rounded-xl text-sm font-semibold shadow transition"
                  >
                    <Save className="w-4 h-4" />
                    {profileSaveLoading ? 'Saving...' : 'Save Person Details'}
                  </button>
                </div>
              </div>

              <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6 space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="text-base font-bold text-gray-900">2) Current Stage</h3>
                  {showStageUnsavedIndicator && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-700">
                      <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                      Unsaved stage change
                    </span>
                  )}
                </div>
                <div>
                  <p className="text-xs text-gray-500">Update applicant stage in the hiring pipeline</p>
                </div>
                <div className="flex flex-col md:flex-row md:items-end gap-3">
                  <div className="flex-1 md:max-w-sm">
                    <label className="block text-xs font-semibold text-gray-700 mb-1">Stage / Status</label>
                    <select
                      value={selectedDetailStage}
                      onChange={e => handleStageSelectionChange(e.target.value as ApplicantStage)}
                      className="w-full border border-gray-300 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-blue-300 focus:border-blue-500 outline-none transition"
                    >
                      {APPLICANT_STAGE_OPTIONS.map(stage => (
                        <option key={stage} value={stage}>{STAGE_LABELS[stage]}</option>
                      ))}
                    </select>
                  </div>
                  <button
                    onClick={handleDetailStageSave}
                    disabled={detailSaveLoading || !hasStageUnsavedChanges}
                    className="inline-flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 disabled:cursor-not-allowed text-white rounded-xl text-sm font-semibold shadow transition"
                  >
                    <Save className="w-4 h-4" />
                    {detailSaveLoading ? 'Saving...' : 'Save Stage'}
                  </button>
                </div>
              </div>

              {selectedDetailStage === 'interview' ? (
                <div className="bg-white rounded-2xl shadow-sm border border-amber-200 p-6 space-y-5">
                  <div className="flex items-center gap-2">
                    <CalendarClock className="w-4 h-4 text-amber-600" />
                    <div>
                      <h3 className="text-base font-bold text-gray-900">3) Interview Schedule</h3>
                      <p className="text-xs text-gray-500">Schedule interview, mark not appeared, or postpone with revised date</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1">Interview Date</label>
                      <input
                        type="date"
                        value={interviewForm.interviewDate}
                        onChange={e => { setInterviewForm(prev => ({ ...prev, interviewDate: e.target.value })); setDetailSaveMessage(''); }}
                        className="w-full border border-gray-300 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-amber-300 focus:border-amber-500 outline-none transition"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1">Interview Time <span className="text-gray-400 font-normal">(Optional)</span></label>
                      <input
                        type="time"
                        value={interviewForm.interviewTime}
                        onChange={e => { setInterviewForm(prev => ({ ...prev, interviewTime: e.target.value })); setDetailSaveMessage(''); }}
                        className="w-full border border-gray-300 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-amber-300 focus:border-amber-500 outline-none transition"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1">Interview Status</label>
                      <select
                        value={interviewForm.interviewStatus}
                        onChange={e => { setInterviewForm(prev => ({ ...prev, interviewStatus: e.target.value })); setDetailSaveMessage(''); }}
                        className="w-full border border-gray-300 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-amber-300 focus:border-amber-500 outline-none transition"
                      >
                        <option value="scheduled">Scheduled</option>
                        <option value="postponed">Postponed</option>
                        <option value="not_appeared">Not Appeared</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1">Revised Date <span className="text-gray-400 font-normal">(for postponement)</span></label>
                      <input
                        type="date"
                        value={interviewForm.revisedInterviewDate}
                        onChange={e => { setInterviewForm(prev => ({ ...prev, revisedInterviewDate: e.target.value })); setDetailSaveMessage(''); }}
                        className="w-full border border-gray-300 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-amber-300 focus:border-amber-500 outline-none transition"
                      />
                    </div>
                  </div>

                  <div className="flex justify-end">
                    <button
                      onClick={handleInterviewSave}
                      disabled={interviewSaveLoading}
                      className="inline-flex items-center gap-2 px-5 py-2.5 bg-amber-500 hover:bg-amber-600 disabled:opacity-60 disabled:cursor-not-allowed text-white rounded-xl text-sm font-semibold shadow transition"
                    >
                      <Save className="w-4 h-4" />
                      {interviewSaveLoading ? 'Saving...' : 'Save Interview Schedule'}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="bg-gray-50 rounded-2xl border border-dashed border-gray-300 p-5 flex items-center gap-4">
                  <div className="w-10 h-10 rounded-xl bg-gray-200 flex items-center justify-center flex-shrink-0">
                    <CalendarClock className="w-5 h-5 text-gray-400" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-gray-500">3) Interview Schedule</p>
                    <p className="text-xs text-gray-400 mt-0.5">This section is only available when the current stage is set to <strong className="text-gray-500">Interview</strong>. Change the stage above to unlock scheduling.</p>
                  </div>
                </div>
              )}

              {detailSaveMessage && (
                <div className={`text-sm rounded-xl p-3 border ${detailSaveMessage.toLowerCase().includes('failed') || detailSaveMessage.toLowerCase().includes('required') || detailSaveMessage.toLowerCase().includes('valid')
                  ? 'bg-red-50 border-red-200 text-red-700'
                  : 'bg-emerald-50 border-emerald-200 text-emerald-700'}`}>
                  {detailSaveMessage}
                </div>
              )}

              <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-base font-bold text-gray-900">4) Logs / Activity</h3>
                    <p className="text-xs text-gray-500">Track all profile changes and add multiple HR remarks</p>
                  </div>
                  <div className="inline-flex items-center rounded-xl border border-gray-200 p-1 bg-gray-50">
                    <button
                      onClick={() => setDetailTab('logs')}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition ${detailTab === 'logs' ? 'bg-blue-600 text-white' : 'text-gray-600 hover:bg-white'}`}
                    >
                      Logs
                    </button>
                    <button
                      onClick={() => setDetailTab('activity')}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition ${detailTab === 'activity' ? 'bg-blue-600 text-white' : 'text-gray-600 hover:bg-white'}`}
                    >
                      Activity
                    </button>
                  </div>
                </div>

                {activityError && (
                  <div className="text-sm rounded-xl p-3 border bg-red-50 border-red-200 text-red-700">
                    {activityError}
                  </div>
                )}

                {detailTab === 'activity' && (
                  <div className="border border-gray-200 rounded-xl p-4 space-y-3 bg-gray-50">
                    <label className="block text-xs font-semibold text-gray-700">Add HR Remark</label>
                    <textarea
                      value={newRemark}
                      onChange={e => setNewRemark(e.target.value)}
                      placeholder="Add applicant remark..."
                      rows={3}
                      className="w-full border border-gray-300 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-blue-300 focus:border-blue-500 outline-none transition"
                    />
                    <div className="flex justify-end">
                      <button
                        onClick={handleAddRemark}
                        disabled={remarkSaving}
                        className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 disabled:cursor-not-allowed text-white rounded-xl text-sm font-semibold transition"
                      >
                        <MessageSquare className="w-4 h-4" />
                        {remarkSaving ? 'Saving...' : 'Save Remark'}
                      </button>
                    </div>
                  </div>
                )}

                <div className="space-y-3 max-h-96 overflow-auto pr-1">
                  {activityLoading ? (
                    <div className="text-sm text-gray-500">Loading records...</div>
                  ) : (
                    (detailTab === 'logs'
                      ? activityItems.filter(item => item.type === 'log')
                      : activityItems.filter(item => item.type === 'remark')
                    ).map(item => (
                      <div key={item.id} className="border border-gray-200 rounded-xl p-3 bg-white">
                        <div className="flex items-center gap-2 text-xs text-gray-500 mb-1">
                          {item.type === 'log' ? <FileClock className="w-3.5 h-3.5" /> : <MessageSquare className="w-3.5 h-3.5" />}
                          <span className="font-semibold text-gray-700">{item.actorName}</span>
                          <span>•</span>
                          <span>{formatISTTimestamp(item.createdAt)} IST</span>
                        </div>
                        <p className="text-sm text-gray-800 whitespace-pre-wrap">{item.message}</p>
                      </div>
                    ))
                  )}

                  {!activityLoading && (detailTab === 'logs'
                    ? activityItems.filter(item => item.type === 'log').length === 0
                    : activityItems.filter(item => item.type === 'remark').length === 0
                  ) && (
                    <div className="text-sm text-gray-500 border border-dashed border-gray-300 rounded-xl p-4 text-center">
                      No {detailTab === 'logs' ? 'logs' : 'remarks'} available.
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="max-w-7xl mx-auto space-y-6">

          {pageError && (
            <div className="flex items-start gap-2 bg-red-50 border border-red-200 text-red-700 text-sm rounded-xl p-3">
              <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
              <span>{pageError}</span>
              <button onClick={() => setPageError('')} className="ml-auto text-red-400 hover:text-red-600"><X className="w-4 h-4" /></button>
            </div>
          )}

          {/* Header */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-5 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-cyan-600 to-blue-600 text-white flex items-center justify-center">
                <Users className="w-6 h-6" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-2xl font-bold text-gray-900">HR Recruitment Portal</h1>
                  <span className="inline-flex items-center rounded-full bg-blue-100 text-blue-700 border border-blue-200 px-2.5 py-0.5 text-xs font-semibold">
                    Total Applicants: {applicants.length}
                  </span>
                </div>
                <p className="text-sm text-gray-500">Manage your full hiring pipeline</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={openEnrollModal}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-semibold shadow-sm transition"
              >
                <UserPlus className="w-4 h-4" />
                Applicant Enrollment
              </button>
            </div>
          </div>

          {/* Stage Boxes */}
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
            {STAGES.map(s => {
              const c = STAGE_COLORS[s];
              const isActive = activeTab === s;
              return (
                <button
                  key={s}
                  onClick={() => setActiveTab(s)}
                  className={`rounded-xl border p-4 flex flex-col items-center justify-center gap-1 transition shadow-sm cursor-pointer
                    ${isActive ? `${c.activeBg} text-white border-transparent shadow-md` : `${c.bg} ${c.text} ${c.border} hover:shadow-md`}`}
                >
                  <span className={`text-3xl font-bold ${isActive ? 'text-white' : ''}`}>
                    {countFor(s)}
                  </span>
                  <span className={`text-xs font-semibold text-center leading-tight ${isActive ? 'text-white/90' : ''}`}>
                    {STAGE_LABELS[s]}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Table */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-200">
            <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
              <h2 className="text-base font-bold text-gray-800">{STAGE_LABELS[activeTab]}</h2>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={openDeletedApplicantsModal}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-gray-300 text-gray-600 hover:bg-gray-50 transition"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Deleted Applicants
                </button>
                <span className="text-sm text-gray-500">{tableApplicants.length} applicant{tableApplicants.length !== 1 ? 's' : ''}</span>
              </div>
            </div>

            <div className="px-6 py-4 border-b border-gray-100 bg-gray-50/60">
              <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.3fr)_220px_220px_auto] gap-3 items-end">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Search by Name</label>
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search applicant name"
                    className="w-full border border-gray-300 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-blue-300 focus:border-blue-500 outline-none transition"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Filter Column</label>
                  <select
                    value={selectedFilterColumn}
                    onChange={(e) => {
                      setSelectedFilterColumn(e.target.value as ApplicantFilterColumn | '');
                      setSelectedFilterValue('');
                    }}
                    className="w-full border border-gray-300 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-blue-300 focus:border-blue-500 outline-none transition"
                  >
                    <option value="">Select column</option>
                    <option value="position">Position</option>
                    {activeTab === 'total' && <option value="status">Status</option>}
                    <option value="source">Source</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Filter Value</label>
                  <select
                    value={selectedFilterValue}
                    onChange={(e) => setSelectedFilterValue(e.target.value)}
                    disabled={!selectedFilterColumn}
                    className="w-full border border-gray-300 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-blue-300 focus:border-blue-500 outline-none transition disabled:bg-gray-100 disabled:text-gray-400"
                  >
                    <option value="">Select value</option>
                    {availableFilterValues.map((value) => (
                      <option key={value} value={value}>
                        {value}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setSelectedFilterColumn('');
                      setSelectedFilterValue('');
                    }}
                    className="w-full lg:w-auto px-4 py-2 rounded-xl border border-gray-300 text-sm font-semibold text-gray-700 hover:bg-white transition"
                  >
                    Clear
                  </button>
                </div>
              </div>
            </div>

            {tableApplicants.length === 0 ? (
              <div className="py-16 flex flex-col items-center text-gray-400">
                <Users className="w-10 h-10 mb-3 opacity-40" />
                <p className="text-sm font-semibold">No applicants match the current search/filter</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 border-b border-gray-100">
                    <tr>
                      <th className="px-4 py-3 text-left font-semibold text-gray-600">#</th>
                      <th className="px-4 py-3 text-left font-semibold text-gray-600">Name</th>
                      <th className="px-4 py-3 text-left font-semibold text-gray-600">Phone</th>
                      <th className="px-4 py-3 text-left font-semibold text-gray-600">Email</th>
                      <th className="px-4 py-3 text-left font-semibold text-gray-600">Position</th>
                      <th className="px-4 py-3 text-left font-semibold text-gray-600">Source</th>
                      {activeTab === 'total' && (
                        <th className="px-4 py-3 text-left font-semibold text-gray-600">Status</th>
                      )}
                      <th className="px-4 py-3 text-center font-semibold text-gray-600">CV</th>
                      <th className="px-4 py-3 text-center font-semibold text-gray-600">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {tableApplicants.map((a, idx) => (
                      <tr key={a.id} className="hover:bg-gray-50 transition">
                        <td className="px-4 py-3 text-gray-500">{idx + 1}</td>
                        <td className="px-4 py-3 font-semibold text-gray-900">{a.name}</td>
                        <td className="px-4 py-3 text-gray-600">{a.phone}</td>
                        <td className="px-4 py-3 text-gray-600">{a.email}</td>
                        <td className="px-4 py-3 text-gray-700">{a.position}</td>
                        <td className="px-4 py-3">
                          {a.source ? (
                            <span className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-semibold whitespace-nowrap ${
                              a.source === 'internal'
                                ? 'bg-green-50 text-green-700 border-green-200'
                                : 'bg-blue-50 text-blue-700 border-blue-200'
                            }`}>
                              {a.source === 'internal' ? 'Internal' : 'External'}
                            </span>
                          ) : (
                            <span className="text-gray-400 text-xs">—</span>
                          )}
                        </td>
                        {activeTab === 'total' && (
                          <td className="px-4 py-3">
                            <span className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-semibold whitespace-nowrap ${STAGE_COLORS[a.stage].bg} ${STAGE_COLORS[a.stage].text} ${STAGE_COLORS[a.stage].border}`}>
                              {STAGE_LABELS[a.stage]}
                            </span>
                          </td>
                        )}
                        <td className="px-4 py-3 text-center">
                          <button
                            onClick={() => handleViewCV(a)}
                            title={a.cvName}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap bg-indigo-50 text-indigo-700 border border-indigo-200 rounded-lg hover:bg-indigo-100 transition disabled:opacity-50"
                            disabled={previewLoadingId === a.id}
                          >
                            <Eye className="w-3 h-3" />
                            {previewLoadingId === a.id ? 'Loading…' : 'View CV'}
                          </button>
                        </td>
                        <td className="px-4 py-3 text-center">
                          <div className="inline-flex items-center justify-center gap-2">
                            <button
                              onClick={() => navigate(`/hr-recruitement/applicant/${encodeURIComponent(a.id)}`)}
                              title="View/Edit Applicant"
                              className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-blue-50 text-blue-700 border border-blue-200 hover:bg-blue-100 transition"
                            >
                              <Edit2 className="w-4 h-4" />
                            </button>
                            {activeTab === 'new_applicant' && (
                              <button
                                onClick={() => handleRejectApplicant(a.id)}
                                title="Reject Applicant"
                                className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-red-50 text-red-700 border border-red-200 hover:bg-red-100 transition"
                              >
                                <Ban className="w-4 h-4" />
                              </button>
                            )}
                            {activeTab === 'total' && (
                              <button
                                onClick={() => handleDeleteApplicant(a.id)}
                                title="Delete Applicant"
                                className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-red-50 text-red-700 border border-red-200 hover:bg-red-100 transition"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── Enrollment Modal ───────────────────────────────────────────────── */}
      {showEnroll && (
        <Modal title="Applicant Enrollment" onClose={closeEnrollModal}>
          <div className="space-y-4">
            {formError && (
              <div className="flex items-start gap-2 bg-red-50 border border-red-200 text-red-700 text-sm rounded-xl p-3">
                <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            {/* Name */}
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Full Name <span className="text-red-500">*</span></label>
              <input
                type="text"
                value={form.name}
                onChange={e => { setForm(f => ({ ...f, name: e.target.value })); setFormError(''); }}
                placeholder="e.g. Priya Sharma"
                className="w-full border border-gray-300 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-blue-300 focus:border-blue-500 outline-none transition"
              />
            </div>

            {/* Phone */}
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Phone Number <span className="text-red-500">*</span></label>
              <input
                type="tel"
                value={form.phone}
                onChange={e => { setForm(f => ({ ...f, phone: e.target.value })); setFormError(''); }}
                placeholder="10-digit mobile number"
                className="w-full border border-gray-300 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-blue-300 focus:border-blue-500 outline-none transition"
              />
            </div>

            {/* Email */}
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Email Address <span className="text-red-500">*</span></label>
              <input
                type="email"
                value={form.email}
                onChange={e => { setForm(f => ({ ...f, email: e.target.value })); setFormError(''); }}
                placeholder="applicant@example.com"
                className="w-full border border-gray-300 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-blue-300 focus:border-blue-500 outline-none transition"
              />
            </div>

            {/* Position */}
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Position Applied For <span className="text-red-500">*</span></label>
              <select
                value={form.position}
                onChange={e => { setForm(f => ({ ...f, position: e.target.value })); setFormError(''); }}
                className="w-full border border-gray-300 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-blue-300 focus:border-blue-500 outline-none transition"
                disabled={positionsLoading}
              >
                <option value="">{positionsLoading ? 'Loading positions...' : 'Select position'}</option>
                {positionOptions.map((positionOption) => (
                  <option key={positionOption.id} value={positionOption.title}>
                    {positionOption.title}
                  </option>
                ))}
              </select>
            </div>

            {/* Current Stage */}
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Current Stage</label>
              <select
                value={form.stage}
                onChange={e => { setForm(f => ({ ...f, stage: e.target.value as ApplicantStage })); setFormError(''); }}
                className="w-full border border-gray-300 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-blue-300 focus:border-blue-500 outline-none transition"
              >
                {APPLICANT_STAGE_OPTIONS.map(stage => (
                  <option key={stage} value={stage}>{STAGE_LABELS[stage]}</option>
                ))}
              </select>
            </div>

            {/* Source */}
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-2">Source <span className="text-red-500">*</span></label>
              <div className="flex items-center gap-5">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="enroll-source"
                    value="internal"
                    checked={form.source === 'internal'}
                    onChange={() => { setForm(f => ({ ...f, source: 'internal', sourceDetail: '' })); setFormError(''); }}
                    className="accent-blue-600"
                  />
                  <span className="text-sm text-gray-700">Internal</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="enroll-source"
                    value="external"
                    checked={form.source === 'external'}
                    onChange={() => { setForm(f => ({ ...f, source: 'external', sourceDetail: '' })); setFormError(''); }}
                    className="accent-blue-600"
                  />
                  <span className="text-sm text-gray-700">External</span>
                </label>
              </div>
              {form.source && (
                <div className="mt-2">
                  <input
                    type="text"
                    value={form.sourceDetail}
                    onChange={e => { setForm(f => ({ ...f, sourceDetail: e.target.value })); setFormError(''); }}
                    placeholder={form.source === 'internal' ? 'e.g. Referral by John Doe' : 'e.g. Naukri, LinkedIn, Walk-in'}
                    className="w-full border border-gray-300 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-blue-300 focus:border-blue-500 outline-none transition"
                  />
                </div>
              )}
            </div>

            {/* HR Remark */}
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Add HR Remark</label>
              <textarea
                value={form.remark}
                onChange={e => { setForm(f => ({ ...f, remark: e.target.value })); setFormError(''); }}
                placeholder="Add applicant remark..."
                rows={3}
                className="w-full border border-gray-300 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-blue-300 focus:border-blue-500 outline-none transition"
              />
            </div>

            {/* CV Upload */}
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Upload CV / Resume <span className="text-red-500">*</span>
                <span className="ml-1 text-gray-400 font-normal">(PDF or Word only)</span>
              </label>
              <label className={`flex items-center gap-3 border-2 border-dashed rounded-xl px-4 py-3 cursor-pointer transition
                ${form.cvName ? 'border-green-400 bg-green-50' : 'border-gray-300 hover:border-blue-400 hover:bg-blue-50'}`}>
                {form.cvName ? (
                  <>
                    <CheckCircle className="w-5 h-5 text-green-500 flex-shrink-0" />
                    <span className="text-sm text-green-700 font-semibold truncate">{form.cvName}</span>
                  </>
                ) : (
                  <>
                    <Upload className="w-5 h-5 text-gray-400 flex-shrink-0" />
                    <span className="text-sm text-gray-500">Click to browse file</span>
                  </>
                )}
                <input
                  ref={fileRef}
                  type="file"
                  accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                  className="hidden"
                  onChange={handleFile}
                />
              </label>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                onClick={closeEnrollModal}
                className="px-5 py-2 rounded-xl border border-gray-300 text-sm font-semibold text-gray-700 hover:bg-gray-50 transition"
              >
                Cancel
              </button>
              <button
                onClick={handleEnroll}
                className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold shadow transition"
              >
                Add Applicant
              </button>
            </div>
          </div>
        </Modal>
      )}

      {showDeletedModal && (
        <Modal title="Deleted Applicants" onClose={() => setShowDeletedModal(false)}>
          <div className="space-y-4">
            {deletedApplicantsError && (
              <div className="flex items-start gap-2 bg-red-50 border border-red-200 text-red-700 text-sm rounded-xl p-3">
                <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                <span>{deletedApplicantsError}</span>
              </div>
            )}

            {deletedApplicantsLoading ? (
              <div className="text-sm text-gray-500">Loading deleted applicants...</div>
            ) : deletedApplicants.length === 0 ? (
              <div className="text-sm text-gray-500 border border-dashed border-gray-300 rounded-xl p-4 text-center">
                No deleted applicants found.
              </div>
            ) : (
              <div className="max-h-[60vh] overflow-auto border border-gray-200 rounded-xl">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 border-b border-gray-100">
                    <tr>
                      <th className="px-3 py-2 text-left font-semibold text-gray-600">Name</th>
                      <th className="px-3 py-2 text-left font-semibold text-gray-600">Position</th>
                      <th className="px-3 py-2 text-left font-semibold text-gray-600">Deleted At</th>
                      <th className="px-3 py-2 text-left font-semibold text-gray-600">Deleted By</th>
                      <th className="px-3 py-2 text-right font-semibold text-gray-600">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50 bg-white">
                    {deletedApplicants.map((applicant) => (
                      <tr key={applicant.id}>
                        <td className="px-3 py-2 text-gray-900 font-medium">{applicant.name}</td>
                        <td className="px-3 py-2 text-gray-600">{applicant.position}</td>
                        <td className="px-3 py-2 text-gray-600">{applicant.deletedAt ? formatISTTimestamp(applicant.deletedAt) : '-'}</td>
                        <td className="px-3 py-2 text-gray-600">{applicant.deletedByName || '-'}</td>
                        <td className="px-3 py-2 text-right">
                          <div className="inline-flex items-center gap-2">
                            <button
                              onClick={() => handleRestoreApplicant(applicant.id)}
                              disabled={restoringId === applicant.id || permanentDeleteId === applicant.id}
                              title="Restore applicant"
                              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold whitespace-nowrap bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-lg hover:bg-emerald-100 transition disabled:opacity-60 disabled:cursor-not-allowed"
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handlePermanentDeleteApplicant(applicant.id, applicant.name)}
                              disabled={restoringId === applicant.id || permanentDeleteId === applicant.id}
                              title="Delete permanently"
                              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold whitespace-nowrap bg-red-50 text-red-700 border border-red-200 rounded-lg hover:bg-red-100 transition disabled:opacity-60 disabled:cursor-not-allowed"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </Modal>
      )}

      {/* ── Round 2 Interview Modal ───────────────────────────────────────── */}
      {showRound2Modal && detailApplicant && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50" onClick={handleRound2ModalCancel} />
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-md z-10 overflow-hidden">
            {/* Header */}
            <div className="bg-gradient-to-r from-amber-500 to-orange-500 px-6 py-5 text-white">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center flex-shrink-0">
                  <CalendarClock className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-lg font-bold">Interview Completed</h2>
                  <p className="text-sm text-white/80">Moving {detailApplicant.name} to Selected</p>
                </div>
              </div>
            </div>

            {/* Body */}
            <div className="px-6 py-5 space-y-5">
              <p className="text-sm text-gray-700 leading-relaxed">
                <strong>{detailApplicant.name}</strong> has completed the interview round.
                Does this candidate require a <strong>Round 2 interview</strong> before being selected?
              </p>

              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={handleRound2Required}
                  className="flex flex-col items-center gap-2.5 p-4 rounded-xl border-2 border-amber-200 bg-amber-50 hover:border-amber-400 hover:bg-amber-100 transition text-center group"
                >
                  <div className="w-10 h-10 rounded-full bg-amber-100 group-hover:bg-amber-200 flex items-center justify-center transition">
                    <CalendarPlus className="w-5 h-5 text-amber-600" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-amber-700">Yes, Round 2</p>
                    <p className="text-xs text-amber-600 mt-0.5">Schedule another interview</p>
                  </div>
                </button>

                <button
                  onClick={handleProceedToShortlisted}
                  className="flex flex-col items-center gap-2.5 p-4 rounded-xl border-2 border-emerald-200 bg-emerald-50 hover:border-emerald-400 hover:bg-emerald-100 transition text-center group"
                >
                  <div className="w-10 h-10 rounded-full bg-emerald-100 group-hover:bg-emerald-200 flex items-center justify-center transition">
                    <CheckCircle className="w-5 h-5 text-emerald-600" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-emerald-700">No, Select</p>
                    <p className="text-xs text-emerald-600 mt-0.5">Proceed to selected</p>
                  </div>
                </button>
              </div>

              <button
                onClick={handleRound2ModalCancel}
                className="w-full py-2 text-sm text-gray-400 hover:text-gray-600 transition"
              >
                Cancel — keep current stage
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── CV Preview Modal ──────────────────────────────────────────────── */}
      {cvPreview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/60" onClick={closePreviewModal} />
          <div
            className={`relative z-10 w-full bg-white rounded-2xl shadow-2xl border border-gray-200 overflow-hidden transition-all ${
              isPreviewMaximized ? 'max-w-[96vw] h-[92vh]' : 'max-w-5xl h-[80vh]'
            }`}
          >
            <div className="px-5 py-3 border-b border-gray-100 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <h3 className="text-sm font-bold text-gray-900 truncate">CV Preview</h3>
                <p className="text-xs text-gray-500 truncate">{cvPreview.applicantName} • {cvPreview.cvName}</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={handleDownloadFromPreview}
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold transition"
                >
                  <Download className="w-3 h-3" />
                  Download
                </button>
                <button
                  onClick={() => setIsPreviewMaximized(v => !v)}
                  title={isPreviewMaximized ? 'Minimize' : 'Maximize'}
                  className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-gray-300 text-gray-600 hover:bg-gray-50 transition"
                >
                  {isPreviewMaximized ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
                </button>
                <button
                  onClick={closePreviewModal}
                  className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-gray-300 text-gray-600 hover:bg-gray-50 transition"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="h-[calc(100%-56px)] bg-gray-50 p-3">
              {previewError ? (
                <div className="h-full flex items-center justify-center">
                  <div className="max-w-md text-center space-y-3">
                    <p className="text-sm font-semibold text-red-700">{previewError}</p>
                    <button
                      onClick={handleDownloadFromPreview}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold transition"
                    >
                      <Download className="w-3 h-3" />
                      Download CV
                    </button>
                  </div>
                </div>
              ) : cvPreviewKind === 'pdf' ? (
                <object
                  data={cvPreview.url}
                  type="application/pdf"
                  className="w-full h-full rounded-xl border border-gray-200 bg-white"
                >
                  <div className="h-full w-full flex items-center justify-center p-4 text-center text-sm text-gray-600">
                    <div>
                      <p className="font-semibold text-gray-700">This browser cannot render the PDF preview.</p>
                      <p className="mt-1">Please use the Download button to view the CV.</p>
                    </div>
                  </div>
                </object>
              ) : (
                <div className="h-full flex items-center justify-center p-4 text-center">
                  <div>
                    <p className="text-sm font-semibold text-gray-700">Preview not available for this file type.</p>
                    <p className="text-xs text-gray-500 mt-1">Please use Download to open this CV.</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {shouldShowUpcomingWidget && (
        <>
          {showUpcomingPanel && (
            <button
              type="button"
              aria-label="Close upcoming interviews panel"
              onClick={() => setShowUpcomingPanel(false)}
              className="fixed inset-0 z-40 bg-slate-900/10 backdrop-blur-[1px]"
            />
          )}

          <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end gap-3">
            {showUpcomingPanel && (
              <div className="w-[min(92vw,24rem)] rounded-3xl border border-blue-100 bg-white/95 backdrop-blur shadow-2xl overflow-hidden">
                <div className="bg-gradient-to-r from-cyan-600 via-blue-600 to-indigo-600 px-5 py-4 text-white">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-white/80">Upcoming Interviews</p>
                      <p className="mt-1 text-sm text-white/85">
                        {upcomingInterviews.length
                          ? `${upcomingInterviews.length} scheduled interview${upcomingInterviews.length > 1 ? 's' : ''} lined up.`
                          : 'No future interviews scheduled right now.'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowUpcomingPanel(false)}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/15 text-white transition hover:bg-white/25"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {nextUpcomingInterview && (
                    <div className="mt-4 rounded-2xl bg-white/15 px-4 py-3">
                      <p className="text-xs font-semibold uppercase tracking-wide text-white/75">Next interview</p>
                      <p className="mt-1 text-base font-semibold">{nextUpcomingInterview.applicant.name}</p>
                      <p className="text-sm text-white/85">
                        {formatInterviewDate(nextUpcomingInterview.effectiveDate)} • {nextUpcomingInterview.displayTime}
                      </p>
                    </div>
                  )}
                </div>

                <div className="max-h-[24rem] overflow-y-auto px-4 py-4 space-y-3">
                  {upcomingInterviews.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-gray-300 bg-gray-50 px-4 py-8 text-center">
                      <CalendarClock className="mx-auto h-8 w-8 text-gray-300" />
                      <p className="mt-3 text-sm font-semibold text-gray-700">No upcoming interviews</p>
                      <p className="mt-1 text-xs text-gray-500">Once interviews are scheduled, they’ll appear here with the nearest one first.</p>
                    </div>
                  ) : (
                    upcomingInterviews.slice(0, 8).map((interview) => (
                      <div key={interview.applicant.id} className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <p className="truncate text-sm font-bold text-gray-900">{interview.applicant.name}</p>
                              <span className="inline-flex items-center rounded-full border border-blue-200 bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-blue-700">
                                {getInterviewRelativeLabel(interview.scheduledAt)}
                              </span>
                              {interview.isRevised && (
                                <span className="inline-flex items-center rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-700">
                                  Revised
                                </span>
                              )}
                            </div>
                            <p className="mt-1 truncate text-xs text-gray-500">{interview.applicant.position}</p>
                          </div>
                          <span className={`inline-flex items-center rounded-full border px-2 py-1 text-[11px] font-semibold ${STAGE_COLORS[interview.applicant.stage].bg} ${STAGE_COLORS[interview.applicant.stage].text} ${STAGE_COLORS[interview.applicant.stage].border}`}>
                            {STAGE_LABELS[interview.applicant.stage]}
                          </span>
                        </div>

                        <div className="mt-3 grid grid-cols-2 gap-3 text-xs text-gray-600">
                          <div className="rounded-xl bg-gray-50 px-3 py-2">
                            <p className="font-semibold text-gray-700">Date</p>
                            <p className="mt-1">{formatInterviewDate(interview.effectiveDate)}</p>
                          </div>
                          <div className="rounded-xl bg-gray-50 px-3 py-2">
                            <p className="font-semibold text-gray-700">Time</p>
                            <p className="mt-1">{interview.displayTime}</p>
                          </div>
                        </div>

                        <div className="mt-3 flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              navigate(`/hr-recruitement/applicant/${encodeURIComponent(interview.applicant.id)}`);
                              setShowUpcomingPanel(false);
                            }}
                            className="inline-flex items-center gap-1 rounded-xl border border-gray-300 px-3 py-2 text-xs font-semibold text-gray-700 transition hover:bg-gray-50"
                          >
                            View profile
                            <ArrowUpRight className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => window.open(buildOutlookCalendarUrl(interview), '_blank', 'noopener,noreferrer')}
                            className="inline-flex items-center gap-1 rounded-xl bg-blue-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-blue-700"
                          >
                            <CalendarPlus className="w-3.5 h-3.5" />
                            Add to Calender
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            <div className="relative">
              {upcomingInterviews.length > 0 && !showUpcomingPanel && (
                <div className="absolute -top-12 right-0 rounded-xl border border-blue-100 bg-white px-3 py-2 text-xs font-medium text-gray-700 shadow-lg">
                  Next: <span className="font-semibold text-gray-900">{nextUpcomingInterview?.applicant.name}</span>
                  <span className="mx-1 text-gray-300">•</span>
                  <span>{nextUpcomingInterview ? getInterviewRelativeLabel(nextUpcomingInterview.scheduledAt) : ''}</span>
                </div>
              )}

              <button
                type="button"
                onClick={() => setShowUpcomingPanel((current) => !current)}
                className="group relative inline-flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-cyan-500 via-blue-600 to-indigo-600 text-white shadow-2xl transition hover:scale-105 focus:outline-none focus:ring-4 focus:ring-blue-200"
                aria-label="Open upcoming interviews"
                title="Upcoming interviews"
              >
                <span className="absolute inset-0 rounded-full bg-blue-500/40 animate-ping" />
                <span className="absolute inset-[6px] rounded-full border border-white/20" />
                <BellRing className="relative z-10 h-7 w-7" />
                <span className="absolute -right-1 -top-1 inline-flex min-h-6 min-w-6 items-center justify-center rounded-full border-2 border-white bg-amber-400 px-1 text-[11px] font-bold text-slate-900">
                  {upcomingInterviews.length > 9 ? '9+' : upcomingInterviews.length}
                </span>
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}