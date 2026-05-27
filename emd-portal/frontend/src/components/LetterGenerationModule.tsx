import { LettersDashboard } from './letters/LettersDashboard';
import { CreateLetterSelection } from './letters/CreateLetterSelection';
import { CreateLetterPage } from './letters/CreateLetterPage';
import { ViewTemplatesPage } from './letters/ViewTemplatesPage';
import { UploadPdfLetterPage } from './letters/UploadPdfLetterPage';
import { ViewLettersPage } from './letters/ViewLettersPage';
import { PendingApprovalPage } from './letters/PendingApprovalPage';
import { LettersAdminPage } from './letters/LettersAdminPage';
import { LettersRoleAssignmentPage } from './letters/LettersRoleAssignmentPage';
import { LettersAddSignaturePage } from './letters/LettersAddSignaturePage';
import { useAuth } from '../context/AuthContext';

interface LetterGenerationModuleProps {
  page?: string;
  onNavigate?: (page: string) => void;
}

export function LetterGenerationModule({ page = 'dashboard', onNavigate }: LetterGenerationModuleProps) {
  const { user } = useAuth();
  const canAccessAdminPages = user?.permissions?.is_admin === true || user?.email?.toLowerCase() === 'vikas@surbhi.net';
  const normalizedEmail = String(user?.email || '').trim().toLowerCase();
  const canAccessUploadPdf = ['vikas@surbhu.net', 'krati@surbhi.net', 'vikas@surbhi.net'].includes(normalizedEmail);

  if (page === 'create') return <CreateLetterSelection />;
  if (page === 'create-fresh') return <CreateLetterPage />;
  if (page === 'create-template') {
    if (!canAccessAdminPages) return <div className="p-8 text-red-600">Access denied.</div>;
    return <CreateLetterPage mode="template" />;
  }
  if (page === 'view-templates') return <ViewTemplatesPage />;
  if (page === 'upload-pdf') {
    if (!canAccessUploadPdf) return <div className="p-8 text-red-600">Access denied.</div>;
    return <UploadPdfLetterPage />;
  }
  if (page === 'view') return <ViewLettersPage defaultStatus="approved" pageTitle="View Letters" />;
  if (page === 'drafts') return <ViewLettersPage defaultStatus="draft" pageTitle="View Drafts" />;
  if (page === 'pending-approval') return <PendingApprovalPage />;
  if (page === 'admin') {
    if (!canAccessAdminPages) return <div className="p-8 text-red-600">Access denied.</div>;
    return <LettersAdminPage onNavigate={(nextPage) => onNavigate?.(nextPage)} />;
  }
  if (page === 'role-assignment') {
    if (!canAccessAdminPages) return <div className="p-8 text-red-600">Access denied.</div>;
    return <LettersRoleAssignmentPage />;
  }
  if (page === 'add-signature') {
    if (!canAccessAdminPages) return <div className="p-8 text-red-600">Access denied.</div>;
    return <LettersAddSignaturePage onNavigate={(nextPage) => onNavigate?.(nextPage)} />;
  }
  return <LettersDashboard />;
}
