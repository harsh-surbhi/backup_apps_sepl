import React, { useEffect, useState } from 'react';
import { Briefcase, Plus, Trash2, AlertCircle, Users, Eye, X, Upload, CheckCircle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { hrApi } from '../../services/api';

interface OrganisationPosition {
  id: string;
  title: string;
  department: string;
  hasJd?: boolean;
  jdName?: string | null;
  createdAt: string;
}

interface Applicant {
  id: string;
  name: string;
  position: string;
}

export function OrganisationPositions() {
  const navigate = useNavigate();
  const [positions, setPositions] = useState<OrganisationPosition[]>([]);
  const [applicants, setApplicants] = useState<Applicant[]>([]);
  const [title, setTitle] = useState('');
  const [department, setDepartment] = useState('');
  const [jdFile, setJdFile] = useState<File | null>(null);
  const [jdName, setJdName] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [applicantsLoading, setApplicantsLoading] = useState(true);
  const [uploadingPositionId, setUploadingPositionId] = useState<string | null>(null);
  const [previewLoadingId, setPreviewLoadingId] = useState<string | null>(null);
  const [jdPreview, setJdPreview] = useState<{
    positionId: string;
    positionTitle: string;
    jdName: string;
    url: string;
  } | null>(null);

  const allowedJDFileTypes = [
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  ];

  useEffect(() => {
    (async () => {
      try {
        const [positionsRes, applicantsRes] = await Promise.all([
          hrApi.listPositions(),
          hrApi.listApplicants(),
        ]);
        setPositions(positionsRes.data?.data || []);
        setApplicants(applicantsRes.data?.data || []);
      } catch (e: any) {
        setError(e?.response?.data?.error || 'Failed to load positions');
      } finally {
        setLoading(false);
        setApplicantsLoading(false);
      }
    })();
  }, []);

  const getApplicantCountForPosition = (positionTitle: string) => {
    const normalizedPositionTitle = positionTitle.trim().toLowerCase();
    return applicants.filter((app) => app.position?.trim().toLowerCase() === normalizedPositionTitle).length;
  };

  const handleNavigateToApplicants = (positionTitle: string) => {
    navigate(`/hr-recruitement?page=hr-recruitement&positionFilter=${encodeURIComponent(positionTitle)}`);
  };

  const handleAddPosition = () => {
    if (!title.trim()) {
      setError('Position title is required.');
      return;
    }

    (async () => {
      try {
        const formData = new FormData();
        formData.append('title', title.trim());
        formData.append('department', department.trim() || 'General');
        if (jdFile) {
          formData.append('jd', jdFile);
        }

        const response = await hrApi.createPosition(formData);
        const created = response.data?.data;
        if (created) {
          setPositions((prev) => [created, ...prev]);
        }
        setTitle('');
        setDepartment('');
        setJdFile(null);
        setJdName('');
        setError('');
      } catch (e: any) {
        setError(e?.response?.data?.error || 'Failed to create position');
      }
    })();
  };

  const handleJDFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!allowedJDFileTypes.includes(file.type)) {
      setError('Only PDF or Word (.doc / .docx) files are allowed for JD.');
      setJdFile(null);
      setJdName('');
      return;
    }

    setJdFile(file);
    setJdName(file.name);
    setError('');
  };

  const handleAddJDToExistingPosition = async (position: OrganisationPosition, file: File | null) => {
    if (!file) return;

    if (!allowedJDFileTypes.includes(file.type)) {
      setError('Only PDF or Word (.doc / .docx) files are allowed for JD.');
      return;
    }

    setUploadingPositionId(position.id);
    setError('');

    try {
      const formData = new FormData();
      formData.append('jd', file);
      const response = await hrApi.uploadPositionJD(position.id, formData);
      const updated = response.data?.data;
      if (updated) {
        setPositions((prev) => prev.map((p) => (p.id === position.id ? updated : p)));
      }
    } catch (e: any) {
      setError(e?.response?.data?.error || 'Failed to upload JD');
    } finally {
      setUploadingPositionId(null);
    }
  };

  const handleViewJD = async (position: OrganisationPosition) => {
    setPreviewLoadingId(position.id);
    setError('');

    try {
      const response = await hrApi.previewPositionJD(position.id);
      const blob = response.data instanceof Blob
        ? new Blob([response.data], { type: 'application/pdf' })
        : new Blob([response.data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);

      if (jdPreview?.url) {
        window.URL.revokeObjectURL(jdPreview.url);
      }

      setJdPreview({
        positionId: position.id,
        positionTitle: position.title,
        jdName: position.jdName || `jd-${position.id}`,
        url,
      });
    } catch (e: any) {
      setError(e?.response?.data?.error || 'Failed to preview JD');
    } finally {
      setPreviewLoadingId(null);
    }
  };

  const closeJDPreview = () => {
    if (jdPreview?.url) {
      window.URL.revokeObjectURL(jdPreview.url);
    }
    setJdPreview(null);
  };

  const formatDateOnly = (value: string) => {
    if (!value) return '-';
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return value;
    return d.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  };

  const handleDelete = (id: string) => {
    (async () => {
      try {
        await hrApi.deletePosition(id);
        setPositions((prev) => prev.filter((p) => p.id !== id));
      } catch (e: any) {
        setError(e?.response?.data?.error || 'Failed to delete position');
      }
    })();
  };

  useEffect(() => {
    return () => {
      if (jdPreview?.url) {
        window.URL.revokeObjectURL(jdPreview.url);
      }
    };
  }, [jdPreview]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 p-6">
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between gap-3 mb-2 flex-wrap">
            <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-indigo-600 to-blue-600 text-white flex items-center justify-center">
              <Briefcase className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Organisation Positions</h1>
              <p className="text-gray-600 text-sm">Manage and track open roles across the organisation.</p>
            </div>
            </div>
            <span className="inline-flex items-center rounded-full bg-indigo-100 text-indigo-700 border border-indigo-200 px-3 py-1 text-xs font-semibold">
              Total Positions: {positions.length}
            </span>
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6">
          <h2 className="text-lg font-bold text-gray-900 mb-4">Add Position</h2>

          {error && (
            <div className="mb-4 flex items-start gap-2 bg-red-50 border border-red-200 text-red-700 text-sm rounded-xl p-3">
              <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            <input
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                setError('');
              }}
              placeholder="Position Title *"
              className="w-full border border-gray-300 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-300 focus:border-indigo-500 outline-none"
            />
            <input
              type="text"
              value={department}
              onChange={(e) => {
                setDepartment(e.target.value);
                setError('');
              }}
              placeholder="Department"
              className="w-full border border-gray-300 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-300 focus:border-indigo-500 outline-none"
            />
            <div>
              <label className={`flex items-center gap-3 border-2 border-dashed rounded-xl px-4 h-[42px] cursor-pointer transition
                ${jdName ? 'border-green-400 bg-green-50' : 'border-gray-300 hover:border-blue-400 hover:bg-blue-50'}`}>
                {jdName ? (
                  <>
                    <CheckCircle className="w-5 h-5 text-green-500 flex-shrink-0" />
                    <span className="text-sm text-green-700 font-semibold truncate">{jdName}</span>
                  </>
                ) : (
                  <>
                    <Upload className="w-5 h-5 text-gray-400 flex-shrink-0" />
                    <span className="text-sm text-gray-500 truncate">Click to attach job description (PDF/DOCX)</span>
                  </>
                )}
                <input
                  type="file"
                  accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                  className="hidden"
                  onChange={handleJDFile}
                />
              </label>
            </div>
          </div>

          <div className="mt-4">
            <button
              onClick={handleAddPosition}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold transition"
            >
              <Plus className="w-4 h-4" />
              Add Position
            </button>
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
            <h2 className="text-lg font-bold text-gray-900">Listed Positions</h2>
            <span className="text-sm text-gray-500">{positions.length} position{positions.length !== 1 ? 's' : ''}</span>
          </div>

          {loading ? (
            <div className="py-14 text-center text-gray-500 text-sm">Loading positions...</div>
          ) : positions.length === 0 ? (
            <div className="py-14 text-center text-gray-500 text-sm">
              No positions added yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 border-b border-gray-100">
                  <tr>
                    <th className="px-4 py-3 text-left font-semibold text-gray-600">#</th>
                    <th className="px-4 py-3 text-left font-semibold text-gray-600">Position</th>
                    <th className="px-4 py-3 text-left font-semibold text-gray-600">Department</th>
                    <th className="px-4 py-3 text-left font-semibold text-gray-600">Job Description</th>
                    <th className="px-4 py-3 text-left font-semibold text-gray-600">Applied</th>
                    <th className="px-4 py-3 text-left font-semibold text-gray-600">Added On</th>
                    <th className="px-4 py-3 text-center font-semibold text-gray-600">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {positions.map((position, index) => {
                    const appliedCount = getApplicantCountForPosition(position.title);
                    return (
                      <tr key={position.id} className="hover:bg-gray-50 transition">
                        <td className="px-4 py-3 text-gray-500">{index + 1}</td>
                        <td className="px-4 py-3 font-semibold text-gray-900">{position.title}</td>
                        <td className="px-4 py-3 text-gray-600">{position.department}</td>
                        <td className="px-4 py-3 text-gray-600">
                          {position.hasJd ? (
                            <button
                              onClick={() => handleViewJD(position)}
                              disabled={previewLoadingId === position.id}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 transition disabled:opacity-50"
                            >
                              <Eye className="w-3 h-3" />
                              {previewLoadingId === position.id ? 'Opening...' : 'View JD'}
                            </button>
                          ) : (
                            <label className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-lg border-2 border-dashed transition cursor-pointer
                              ${uploadingPositionId === position.id
                                ? 'bg-gray-100 text-gray-500 border-gray-300 cursor-not-allowed'
                                : 'bg-indigo-50 text-indigo-700 border-indigo-300 hover:bg-indigo-100'}`}>
                              <Upload className="w-3 h-3" />
                              {uploadingPositionId === position.id ? 'Uploading...' : 'Add JD'}
                              <input
                                id={`jd-upload-${position.id}`}
                                type="file"
                                accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                                className="hidden"
                                disabled={uploadingPositionId === position.id}
                                onChange={(e) => {
                                  const selectedFile = e.target.files?.[0] || null;
                                  handleAddJDToExistingPosition(position, selectedFile);
                                  e.currentTarget.value = '';
                                }}
                              />
                            </label>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <button
                            onClick={() => handleNavigateToApplicants(position.title)}
                            disabled={applicantsLoading || appliedCount === 0}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-lg bg-blue-50 text-blue-700 border border-blue-200 hover:bg-blue-100 transition disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            <Users className="w-3 h-3" />
                            <span className="font-semibold">{appliedCount}</span>
                            <span>Applied</span>
                          </button>
                        </td>
                        <td className="px-4 py-3 text-gray-500 whitespace-nowrap">{formatDateOnly(position.createdAt)}</td>
                        <td className="px-4 py-3 text-center">
                          <button
                            onClick={() => handleDelete(position.id)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs rounded-lg bg-red-50 text-red-700 border border-red-200 hover:bg-red-100 transition"
                          >
                            <Trash2 className="w-3 h-3" />
                            Delete
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {jdPreview && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="w-full max-w-5xl h-[90vh] bg-white rounded-2xl shadow-xl overflow-hidden flex flex-col">
            <div className="px-4 py-3 border-b border-gray-200 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-gray-900">{jdPreview.positionTitle} - Job Description</h3>
                <p className="text-xs text-gray-500 truncate">{jdPreview.jdName}</p>
              </div>
              <button
                onClick={closeJDPreview}
                className="p-2 rounded-lg text-gray-500 hover:text-gray-700 hover:bg-gray-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 bg-gray-50">
              <iframe title="Job Description Preview" src={jdPreview.url} className="w-full h-full border-0" />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
