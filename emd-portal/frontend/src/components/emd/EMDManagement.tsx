import React, { useEffect, useState } from 'react';
import { Plus, Edit2, Trash2, X, FileText, IndianRupee } from 'lucide-react';
import { emdApi } from '../../services/api';

interface EMDRecord {
  id: number;
  title: string;
  project_reference_number: string;
  project_domain: 'Cloud' | 'Licenses' | 'Hardware' | 'Software' | 'Others';
  value: number;
  created_date: string;
  expiry_date: string;
  payment_format: 'DD' | 'FD' | 'Online Payment' | 'ePBG';
  reference_number?: string;
  issuing_bank?: string;
  sepl_entry_number?: string;
  remarks?: string;
  status: 'To Be Created' | 'Live EMD / ePBG' | 'To Be Released (Expiry)' | 'Received (SEPL)';
  created_at: string;
  updated_at: string;
}

interface Dashboard {
  'To Be Created': { count: number; total_value: number };
  'Live EMD / ePBG': { count: number; total_value: number };
  'To Be Released (Expiry)': { count: number; total_value: number };
  'Received (SEPL)': { count: number; total_value: number };
}

type RecordType = 'emd' | 'epbg';

// Helper function to format date for HTML input[type="date"] (YYYY-MM-DD)
const formatDateForInput = (dateValue: string | undefined): string => {
  if (!dateValue) return '';
  if (typeof dateValue === 'string') {
    // If already in YYYY-MM-DD format, return as is
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateValue)) {
      return dateValue;
    }
    // Parse ISO format and extract date part
    try {
      const date = new Date(dateValue);
      if (!isNaN(date.getTime())) {
        return date.toISOString().split('T')[0];
      }
    } catch (e) {
      // Ignore parsing errors
    }
  }
  return '';
};

export function EMDManagement() {
  const [recordType, setRecordType] = useState<RecordType>('emd');
  const [records, setRecords] = useState<EMDRecord[]>([]);
  const [dashboard, setDashboard] = useState<Dashboard | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [formError, setFormError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingRecord, setEditingRecord] = useState<EMDRecord | null>(null);
  const [formData, setFormData] = useState({
    title: '',
    project_reference_number: '',
    project_domain: 'Cloud' as const,
    value: '',
    created_date: '',
    expiry_date: '',
    payment_format: 'DD' as const,
    reference_number: '',
    issuing_bank: '',
    sepl_entry_number: '',
    remarks: '',
    delivery_date: '',
    receiving_reference: '',
  });
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [showStatusModal, setShowStatusModal] = useState(false);
  const [statusModalData, setStatusModalData] = useState<{
    recordId: number;
    record: EMDRecord;
    direction: 'forward' | 'backward';
    referenceNumber: string;
    issuingBank: string;
    seplEntryNumber: string;
    deliveryDate: string;
    receivingReference: string;
  } | null>(null);
  const [statusModalError, setStatusModalError] = useState('');

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const [recordsRes, dashboardRes] = await Promise.all([
        recordType === 'emd' ? emdApi.listEMDs() : emdApi.listEPBGs(),
        recordType === 'emd' ? emdApi.getEMDDashboard() : emdApi.getEPBGDashboard(),
      ]);

      const fetchedRecords: EMDRecord[] = recordsRes.data || [];

      // Auto-move expired records to "To Be Released (Expiry)" - handle errors gracefully
      const today = new Date();
      const needsRelease = fetchedRecords.filter(
        (r) => r.status !== 'To Be Released (Expiry)' && r.status !== 'Received (SEPL)' && new Date(r.expiry_date) < new Date(today.toDateString())
      );

      if (needsRelease.length > 0) {
        try {
          await Promise.allSettled(
            needsRelease.map((r) => {
              const updateData = {
                title: r.title,
                project_reference_number: r.project_reference_number,
                project_domain: r.project_domain,
                value: r.value.toString(),
                created_date: r.created_date,
                expiry_date: r.expiry_date,
                payment_format: r.payment_format,
                reference_number: r.reference_number || '',
                issuing_bank: r.issuing_bank || '',
                remarks: r.remarks || '',
                status: 'To Be Released (Expiry)' as const,
              };
              return recordType === 'emd'
                ? emdApi.updateEMD(r.id, updateData)
                : emdApi.updateEPBG(r.id, updateData);
            })
          );

          // Reload after auto updates to reflect latest data/dashboard
          const [updatedRecordsRes, updatedDashboardRes] = await Promise.all([
            recordType === 'emd' ? emdApi.listEMDs() : emdApi.listEPBGs(),
            recordType === 'emd' ? emdApi.getEMDDashboard() : emdApi.getEPBGDashboard(),
          ]);
          setRecords(updatedRecordsRes.data || []);
          setDashboard(updatedDashboardRes.data || null);
        } catch (autoUpdateError: any) {
          console.log('Auto-update of expired records completed with some results');
          setRecords(fetchedRecords);
          setDashboard(dashboardRes.data || null);
        }
      } else {
        setRecords(fetchedRecords);
        setDashboard(dashboardRes.data || null);
      }
    } catch (err: any) {
      console.error('Failed to load data', err);
      setError(err.response?.data?.error || 'Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    resetForm();
  }, [recordType]);

  const handleSubmit = async () => {
    if (!formData.title || !formData.project_reference_number) {
      setFormError('Title and Project Reference Number are required');
      return;
    }

    // Check if expiry date is in the past
    const expiryDate = new Date(formData.expiry_date);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const isExpired = expiryDate < today;

    // If expired, require bank name and reference number
    if (isExpired && (!formData.issuing_bank || !formData.reference_number)) {
      setFormError('For expired EMD/ePBG, Bank Name and Reference Number are required');
      return;
    }

    try {
      // Helper to format dates to YYYY-MM-DD
      const formatDate = (dateString: string): string => {
        if (!dateString) return dateString;
        // If it's already in YYYY-MM-DD format, return as is
        if (/^\d{4}-\d{2}-\d{2}$/.test(dateString)) return dateString;
        // Otherwise parse and format
        const date = new Date(dateString);
        return date.toISOString().split('T')[0];
      };

      const submitData: any = {
        ...formData,
        created_date: formatDate(formData.created_date),
        expiry_date: formatDate(formData.expiry_date),
      };
      
      // If expired, automatically set to To Be Released status
      if (isExpired) {
        submitData.status = 'To Be Released';
      }

      if (editingRecord) {
        await (recordType === 'emd' ? emdApi.updateEMD(editingRecord.id, submitData) : emdApi.updateEPBG(editingRecord.id, submitData));
      } else {
        await (recordType === 'emd' ? emdApi.createEMD(submitData) : emdApi.createEPBG(submitData));
      }
      resetForm();
      loadData();
      setFormError('');
    } catch (err: any) {
      setFormError(err.response?.data?.error || 'Failed to save record');
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm('Are you sure?')) return;
    try {
      await (recordType === 'emd' ? emdApi.deleteEMD(id) : emdApi.deleteEPBG(id));
      loadData();
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to delete record');
    }
  };

  const getNextStatus = (currentStatus: string): string | null => {
    const liveStatus = getLiveStatusName();
    const transitions: Record<string, string> = {
      'To Be Created': liveStatus,
      [liveStatus]: '', // Manual move to To Be Released is blocked; auto on expiry only
      'To Be Released (Expiry)': 'Received (SEPL)',
      'Received (SEPL)': '',
      // Handle old status names for backward compatibility
      'In Process': '',
      'Live EMD / ePBG': '',
      'To Be Released': '',
    };
    return transitions[currentStatus] || null;
  };

  const getPreviousStatus = (currentStatus: string): string | null => {
    const liveStatus = getLiveStatusName();
    const transitions: Record<string, string> = {
      'To Be Created': '', // No backward transition
      [liveStatus]: 'To Be Created',
      'To Be Released (Expiry)': liveStatus,
      'Received (SEPL)': 'To Be Released (Expiry)',
      // Handle old status names for backward compatibility
      'In Process': 'To Be Created',
      'Live EMD / ePBG': 'To Be Created',
      'To Be Released': liveStatus,
    };
    return transitions[currentStatus] || null;
  };

  const handleStatusChange = async (id: number, record: EMDRecord, direction: 'forward' | 'backward') => {
    const newStatus = direction === 'forward' ? getNextStatus(record.status) : getPreviousStatus(record.status);
    
    if (!newStatus) {
      setError(`Cannot move ${direction} from ${record.status}`);
      return;
    }

    // If moving to Live status, open modal to collect reference and bank details
    const liveStatus = getLiveStatusName();
    if (newStatus === liveStatus) {
      const prefix = recordType === 'emd' ? 'EMD-' : 'SD-';
      const existingSeplRef = record.sepl_entry_number || '';
      const initialSeplRef = existingSeplRef.startsWith(prefix) ? existingSeplRef : prefix;
      
      setStatusModalData({
        recordId: id,
        record,
        direction,
        referenceNumber: record.reference_number || '',
        issuingBank: record.issuing_bank || '',
        seplEntryNumber: initialSeplRef,
        deliveryDate: '',
        receivingReference: '',
      });
      setShowStatusModal(true);
      return;
    }

    // If moving to "Received (SEPL)", open modal to collect delivery date and receiving reference
    if (newStatus === 'Received (SEPL)') {
      setStatusModalData({
        recordId: id,
        record,
        direction,
        referenceNumber: record.reference_number || '',
        issuingBank: record.issuing_bank || '',
        seplEntryNumber: record.sepl_entry_number || '',
        deliveryDate: '',
        receivingReference: '',
      });
      setShowStatusModal(true);
      return;
    }

    // For other transitions, proceed directly
    try {
      await executeStatusChange(id, record, newStatus);
    } catch (e: any) {
      setError(e.message || 'Failed to update status');
    }
  };

  const executeStatusChange = async (id: number, record: EMDRecord, newStatus: string, referenceNumber?: string, issuingBank?: string, seplEntryNumber?: string, deliveryDate?: string, receivingReference?: string) => {
    try {
      // Format dates to YYYY-MM-DD for MySQL
      const formatDate = (dateString: string): string => {
        if (!dateString) return dateString;
        const date = new Date(dateString);
        return date.toISOString().split('T')[0];
      };

      const updateData: any = {
        title: record.title,
        project_reference_number: record.project_reference_number,
        project_domain: record.project_domain,
        value: record.value.toString(),
        created_date: formatDate(record.created_date),
        expiry_date: formatDate(record.expiry_date),
        payment_format: record.payment_format,
        reference_number: referenceNumber || record.reference_number || '',
        issuing_bank: issuingBank || record.issuing_bank || '',
        sepl_entry_number: seplEntryNumber || record.sepl_entry_number || '',
        remarks: record.remarks || '',
        status: newStatus,
      };

      // If moving to Received (SEPL), add delivery date and receiving reference
      if (newStatus === 'Received (SEPL)') {
        updateData.delivery_date = deliveryDate ? formatDate(deliveryDate) : '';
        updateData.receiving_reference = receivingReference || '';
      }

      console.log('executeStatusChange sending:', updateData);

      await (recordType === 'emd' 
        ? emdApi.updateEMD(id, updateData) 
        : emdApi.updateEPBG(id, updateData)
      );
      loadData();
      loadData();
    } catch (err: any) {
      const msg = err.response?.data?.error || 'Failed to update status';
      throw new Error(msg);
    }
  };

  const handleStatusModalSubmit = async () => {
    if (!statusModalData) return;

    const { referenceNumber, issuingBank, seplEntryNumber, deliveryDate, receivingReference, record, direction } = statusModalData;
    const newStatus = direction === 'forward' ? getNextStatus(record.status) : getPreviousStatus(record.status);

    if (!newStatus) return;

    // Validation for \"Live EMD / ePBG\" status
    if (newStatus === getLiveStatusName()) {
      const prefix = recordType === 'emd' ? 'EMD-' : 'SD-';
      const seplValue = seplEntryNumber.replace(prefix, '').trim();
      
      if (!referenceNumber.trim() || !issuingBank.trim() || !seplValue) {
        setStatusModalError(`Reference Number, Issuing Bank, and SEPL Reference Number are required to move to ${getLiveStatusName()}.`);
        return;
      }
      
      // Ensure the SEPL reference has the correct prefix
      if (!seplEntryNumber.startsWith(prefix)) {
        setStatusModalError(`SEPL Reference Number must start with ${prefix}`);
        return;
      }
    }

    // Validation for "Received (SEPL)" status
    if (newStatus === 'Received (SEPL)') {
      if (!deliveryDate || !receivingReference.trim()) {
        setStatusModalError('Delivery Date and Receiving Reference Number are required to move to Received (SEPL).');
        return;
      }
    }

    try {
      await executeStatusChange(
        statusModalData.recordId,
        statusModalData.record,
        newStatus,
        referenceNumber,
        issuingBank,
        seplEntryNumber,
        deliveryDate,
        receivingReference
      );
      setStatusModalError('');
      setShowStatusModal(false);
      setStatusModalData(null);
    } catch (e: any) {
      setStatusModalError(e.message || 'Failed to update status');
    }
  };

  const resetForm = () => {
    setFormError('');
    setFormData({
      title: '',
      project_reference_number: '',
      project_domain: 'Cloud',
      value: '',
      created_date: '',
      expiry_date: '',
      payment_format: 'DD',
      reference_number: '',
      issuing_bank: '',
      sepl_entry_number: '',
      remarks: '',
    });
    setEditingRecord(null);
    setShowForm(false);
  };

  const formatCurrency = (value: number) => {
    return `INR ${new Intl.NumberFormat('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(value)}`;
  };
  // Normalize dashboard data for backward compatibility with old status names from backend
  const getNormalizedDashboard = (dashboardData: Dashboard | null): Dashboard | null => {
    if (!dashboardData) return null;
    
    const normalized: Dashboard = {
      'To Be Created': { count: 0, total_value: 0 },
      'Live EMD / ePBG': { count: 0, total_value: 0 },
      'To Be Released (Expiry)': { count: 0, total_value: 0 },
      'Received (SEPL)': { count: 0, total_value: 0 },
    };

    // Map old status names to new ones
    for (const [key, value] of Object.entries(dashboardData)) {
      let newKey = key as keyof Dashboard;
      if (key === 'In Process') newKey = 'Live EMD / ePBG';
      if (key === 'To Be Released') newKey = 'To Be Released (Expiry)';
      
      if (normalized[newKey]) {
        normalized[newKey] = {
          count: (normalized[newKey].count || 0) + (value.count || 0),
          total_value: (normalized[newKey].total_value || 0) + (value.total_value || 0),
        };
      }
    }
    
    return normalized;
  };
  const getStatusColor = (status: string) => {
    const colors: { [key: string]: string } = {
      'To Be Created': 'bg-yellow-100 text-yellow-800',
      'In Process': 'bg-blue-100 text-blue-800',
      'Live EMD': 'bg-blue-100 text-blue-800',
      'Live ePBG': 'bg-blue-100 text-blue-800',
      'Live EMD / ePBG': 'bg-blue-100 text-blue-800',
      'To Be Released': 'bg-green-100 text-green-800',
      'To Be Released (Expiry)': 'bg-green-100 text-green-800',
      'Received (SEPL)': 'bg-green-100 text-green-800',
    };
    return colors[status] || 'bg-gray-100 text-gray-800';
  };

  // Get context-aware "Live" status name
  const getLiveStatusName = (): string => {
    return recordType === 'emd' ? 'Live EMD' : 'Live ePBG';
  };

  // Normalize record status for filtering (handle both old and new status names)
  const normalizeRecordStatus = (status: string): string => {
    if (status === 'Live EMD / ePBG' || status === 'In Process') {
      return recordType === 'emd' ? 'Live EMD' : 'Live ePBG';
    }
    if (status === 'To Be Released') {
      return 'To Be Released (Expiry)';
    }
    return status;
  };

  const filteredRecords = statusFilter 
    ? records.filter(r => normalizeRecordStatus(r.status) === statusFilter) 
    : records;

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-6 sm:px-6 lg:px-10">
      <div className="mx-auto max-w-6xl space-y-6">
      {/* Tab Selection with New Button */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex gap-4 border-b border-gray-200">
          <button
            onClick={() => setRecordType('emd')}
            className={`px-6 py-3 font-semibold border-b-2 transition ${
              recordType === 'emd' ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-600'
            }`}
          >
            EMD Records
          </button>
          <button
            onClick={() => setRecordType('epbg')}
            className={`px-6 py-3 font-semibold border-b-2 transition ${
              recordType === 'epbg' ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-600'
            }`}
          >
            ePBG Records
          </button>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-semibold transition whitespace-nowrap"
        >
          <Plus className="w-5 h-5" />
          New {recordType.toUpperCase()}
        </button>
      </div>

      {/* Dashboard Cards */}
      {dashboard && getNormalizedDashboard(dashboard) && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          {(() => {
            const liveStatus = getLiveStatusName();
            return (['To Be Created', liveStatus, 'To Be Released (Expiry)', 'Received (SEPL)'] as const).map((status) => {
              const normalizedDash = getNormalizedDashboard(dashboard);
              if (!normalizedDash) return null;
              
              // Map old backend names to the current status name being displayed
              let statusKey: keyof Dashboard = status as keyof Dashboard;
              if (status === 'Live EMD' || status === 'Live ePBG') {
                statusKey = 'Live EMD / ePBG';
              }
              
              const statusData = normalizedDash[statusKey];
              if (!statusData) return null;
              
              return (
              <button
                key={status}
                onClick={() => setStatusFilter(statusFilter === status ? '' : status)}
                className={`p-6 rounded-lg border-2 transition cursor-pointer ${
                  statusFilter === status
                    ? status === 'Received (SEPL)' ? 'border-green-600 bg-green-50' : 'border-blue-600 bg-blue-50'
                    : 'border-gray-200 bg-white hover:border-gray-300'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <p className="text-sm font-semibold text-gray-600">{status === 'Received (SEPL)' ? 'Release' : status}</p>
                  <IndianRupee className={`w-5 h-5 ${status === 'Received (SEPL)' ? 'text-green-600' : 'text-blue-600'}`} />
                </div>
                <p className="text-2xl font-bold text-gray-900">
                  {formatCurrency(statusData.total_value)}
                </p>
                {status !== 'Received (SEPL)' && status !== 'To Be Created' && status !== 'To Be Released (Expiry)' && null}
                {status === 'To Be Released (Expiry)' && normalizedDash['Live EMD / ePBG'].total_value > 0 && (
                  <p className="text-xs text-gray-600 mt-2 pt-2 border-t border-gray-200">
                    Total (Live + Expiry): <span className="font-semibold text-amber-700">{formatCurrency(normalizedDash['Live EMD / ePBG'].total_value + statusData.total_value)}</span>
                  </p>
                )}
                <p className="text-xs text-gray-500 mt-2">
                  {statusData.count} record{statusData.count !== 1 ? 's' : ''}
                </p>
              </button>
              );
            });
          })()}
        </div>
      )}

      {/* Error Message */}
      {error && (
        <div className="p-4 bg-red-100 text-red-700 rounded-lg flex items-center gap-2">
          <X className="w-5 h-5" />
          {error}
        </div>
      )}

      {/* Records List */}
      <div className="bg-white rounded-lg shadow">
        {loading ? (
          <div className="p-8 text-center">Loading...</div>
        ) : filteredRecords.length === 0 ? (
          <div className="p-8 text-center text-gray-500">
            No {recordType.toUpperCase()} records found
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700">SEPL Ref</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700">Title</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700">Ref Number</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700">Value</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700">Status</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700">Expiry</th>
                  <th className="px-6 py-3 text-right text-xs font-semibold text-gray-700">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {filteredRecords.map((record) => (
                  <tr key={record.id} className="hover:bg-gray-50 transition">
                    <td className="px-6 py-4 font-mono text-sm text-gray-700">
                      {record.sepl_entry_number || '-'}
                    </td>
                    <td className="px-6 py-4">
                      <div>
                        <p className="font-medium text-gray-900">{record.title}</p>
                        <p className="text-sm text-gray-500">{record.project_domain}</p>
                      </div>
                    </td>
                    <td className="px-6 py-4 font-mono text-sm text-gray-700">
                      {record.project_reference_number}
                    </td>
                    <td className="px-6 py-4 font-semibold text-gray-900">
                      {formatCurrency(record.value)}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <span className={`inline-block px-3 py-1 rounded-full text-xs font-semibold ${getStatusColor(record.status)}`}>
                          {normalizeRecordStatus(record.status)}
                        </span>
                        {getPreviousStatus(record.status) && record.status !== 'Received (SEPL)' && (
                          <button
                            onClick={() => handleStatusChange(record.id, record, 'backward')}
                            className="px-2 py-1 text-xs bg-orange-100 text-orange-700 hover:bg-orange-200 rounded transition"
                            title={`Move back to ${getPreviousStatus(record.status)}`}
                          >
                            ←
                          </button>
                        )}
                        {getNextStatus(record.status) && record.status !== 'Received (SEPL)' && (
                          <button
                            onClick={() => handleStatusChange(record.id, record, 'forward')}
                            className="px-2 py-1 text-xs bg-green-100 text-green-700 hover:bg-green-200 rounded transition"
                            title={`Move forward to ${getNextStatus(record.status)}`}
                          >
                            →
                          </button>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600">
                      {new Date(record.expiry_date).toLocaleDateString('en-GB', {
                        year: 'numeric',
                        month: '2-digit',
                        day: '2-digit',
                      })}
                    </td>
                    <td className="px-6 py-4 text-right flex gap-2 justify-end">
                      <button
                        onClick={() => {
                          setEditingRecord(record);
                          setFormData({
                            title: record.title,
                            project_reference_number: record.project_reference_number,
                            project_domain: record.project_domain,
                            value: record.value.toString(),
                            created_date: formatDateForInput(record.created_date),
                            expiry_date: formatDateForInput(record.expiry_date),
                            payment_format: record.payment_format,
                            reference_number: record.reference_number || '',
                            issuing_bank: record.issuing_bank || '',
                            sepl_entry_number: record.sepl_entry_number || '',
                            remarks: record.remarks || '',
                            delivery_date: formatDateForInput(record.delivery_date || ''),
                            receiving_reference: record.receiving_reference || '',
                          });
                          setShowForm(true);
                        }}
                        className={`p-2 rounded-lg transition ${
                          record.status === 'Received (SEPL)'
                            ? 'text-gray-600 hover:bg-gray-50'
                            : 'text-blue-600 hover:bg-blue-50'
                        }`}
                        title={record.status === 'Received (SEPL)' ? 'View Details' : 'Edit'}
                      >
                        <FileText className="w-4 h-4" />
                      </button>
                      {record.status !== 'Received (SEPL)' && (
                        <button
                          onClick={() => handleDelete(record.id)}
                          className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Form Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className={`sticky top-0 bg-gradient-to-r text-white px-6 py-4 flex items-center justify-between ${
              editingRecord?.status === 'Received (SEPL)'
                ? 'from-green-600 to-green-700'
                : 'from-blue-600 to-blue-700'
            }`}>
              <h2 className="text-2xl font-bold">
                {editingRecord?.status === 'Received (SEPL)'
                  ? `View ${recordType.toUpperCase()} Details`
                  : editingRecord
                  ? `Edit ${recordType.toUpperCase()}`
                  : `Create New ${recordType.toUpperCase()}`}
              </h2>
              <button onClick={resetForm} className="p-1 hover:bg-blue-500 rounded-lg transition">
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="p-6 space-y-5">
              {formError && (
                <div className="mb-4 bg-red-50 border border-red-200 text-red-700 rounded-lg p-3">
                  {formError}
                </div>
              )}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Title *</label>
                  <input
                    type="text"
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    disabled={editingRecord?.status === 'Received (SEPL)'}
                    className={`w-full px-4 py-3 rounded-lg border-2 transition focus:ring-2 ${
                      editingRecord?.status === 'Received (SEPL)'
                        ? 'border-gray-300 bg-gray-100 cursor-not-allowed'
                        : 'border-gray-300 focus:border-blue-500 focus:ring-blue-200'
                    }`}
                    placeholder="e.g. EMD for Project ABC"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Project Reference *</label>
                  <input
                    type="text"
                    value={formData.project_reference_number}
                    onChange={(e) => setFormData({ ...formData, project_reference_number: e.target.value })}
                    disabled={editingRecord?.status === 'Received (SEPL)'}
                    className={`w-full px-4 py-3 rounded-lg border-2 transition focus:ring-2 ${
                      editingRecord?.status === 'Received (SEPL)'
                        ? 'border-gray-300 bg-gray-100 cursor-not-allowed'
                        : 'border-gray-300 focus:border-blue-500 focus:ring-blue-200'
                    }`}
                    placeholder="e.g. PRJ-2024-001"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Domain *</label>
                  <select
                    value={formData.project_domain}
                    onChange={(e) => setFormData({ ...formData, project_domain: e.target.value as any })}
                    disabled={editingRecord?.status === 'Received (SEPL)'}
                    className={`w-full px-4 py-3 rounded-lg border-2 transition ${
                      editingRecord?.status === 'Received (SEPL)'
                        ? 'border-gray-300 bg-gray-100 cursor-not-allowed'
                        : 'border-gray-300 focus:border-blue-500'
                    }`}
                  >
                    <option value="Cloud">Cloud</option>
                    <option value="Licenses">Licenses</option>
                    <option value="Hardware">Hardware</option>
                    <option value="Software">Software</option>
                    <option value="Others">Others</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Value *</label>
                  <input
                    type="number"
                    value={formData.value}
                    onChange={(e) => setFormData({ ...formData, value: e.target.value })}
                    disabled={editingRecord?.status === 'Received (SEPL)'}
                    className={`w-full px-4 py-3 rounded-lg border-2 transition focus:ring-2 ${
                      editingRecord?.status === 'Received (SEPL)'
                        ? 'border-gray-300 bg-gray-100 cursor-not-allowed'
                        : 'border-gray-300 focus:border-blue-500 focus:ring-blue-200'
                    }`}
                    placeholder="0.00"
                    step="0.01"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Created Date *</label>
                  <input
                    type="date"
                    value={formData.created_date}
                    onChange={(e) => setFormData({ ...formData, created_date: e.target.value })}
                    disabled={editingRecord?.status === 'Received (SEPL)'}
                    className={`w-full px-4 py-3 rounded-lg border-2 transition ${
                      editingRecord?.status === 'Received (SEPL)'
                        ? 'border-gray-300 bg-gray-100 cursor-not-allowed'
                        : 'border-gray-300 focus:border-blue-500'
                    }`}
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Expiry Date *</label>
                  <input
                    type="date"
                    value={formData.expiry_date}
                    onChange={(e) => setFormData({ ...formData, expiry_date: e.target.value })}
                    disabled={editingRecord?.status === 'Received (SEPL)'}
                    className={`w-full px-4 py-3 rounded-lg border-2 transition ${
                      editingRecord?.status === 'Received (SEPL)'
                        ? 'border-gray-300 bg-gray-100 cursor-not-allowed'
                        : 'border-gray-300 focus:border-blue-500'
                    }`}
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Payment Format *</label>
                <select
                  value={formData.payment_format}
                  onChange={(e) => setFormData({ ...formData, payment_format: e.target.value as any })}
                  disabled={editingRecord?.status === 'Received (SEPL)'}
                  className={`w-full px-4 py-3 rounded-lg border-2 transition ${
                    editingRecord?.status === 'Received (SEPL)'
                      ? 'border-gray-300 bg-gray-100 cursor-not-allowed'
                      : 'border-gray-300 focus:border-blue-500'
                  }`}
                >
                  <option value="DD">Demand Draft (DD)</option>
                  <option value="FD">Fixed Deposit (FD)</option>
                  <option value="Online Payment">Online Payment</option>
                  <option value="ePBG">ePBG</option>
                </select>
              </div>

              {/* Reference Number and Issuing Bank - Show dynamically for expired dates */}
              {(() => {
                const expiryDate = new Date(formData.expiry_date);
                const today = new Date();
                today.setHours(0, 0, 0, 0);
                return expiryDate < today ? (
                  <div className="bg-red-50 border-2 border-red-200 rounded-lg p-4">
                    <p className="text-sm font-semibold text-red-900 mb-4">⚠️ Expired EMD/ePBG - Required Fields</p>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">Bank Name *</label>
                        <input
                          type="text"
                          value={formData.issuing_bank}
                          onChange={(e) => setFormData({ ...formData, issuing_bank: e.target.value })}
                          disabled={editingRecord?.status === 'Received (SEPL)'}
                          placeholder="Enter bank name"
                          className={`w-full px-4 py-3 rounded-lg border-2 transition ${
                            editingRecord?.status === 'Received (SEPL)'
                              ? 'border-gray-300 bg-gray-100 cursor-not-allowed'
                              : 'border-red-300 focus:border-red-500'
                          }`}
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-2">Reference Number *</label>
                        <input
                          type="text"
                          value={formData.reference_number}
                          onChange={(e) => setFormData({ ...formData, reference_number: e.target.value })}
                          disabled={editingRecord?.status === 'Received (SEPL)'}
                          placeholder="Enter reference number"
                          className={`w-full px-4 py-3 rounded-lg border-2 transition ${
                            editingRecord?.status === 'Received (SEPL)'
                              ? 'border-gray-300 bg-gray-100 cursor-not-allowed'
                              : 'border-red-300 focus:border-red-500'
                          }`}
                        />
                      </div>
                    </div>
                    <p className="text-xs text-red-600 mt-3">This record will automatically move to "To Be Released" status</p>
                  </div>
                ) : null;
              })()}

              {/* Delivery Date and Receiving Reference - Show only for Received items */}
              {editingRecord?.status === 'Received (SEPL)' && (
                <div className="bg-green-50 border-2 border-green-200 rounded-lg p-4">
                  <p className="text-sm font-semibold text-green-900 mb-4">✓ Receipt Details</p>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">Delivery Date</label>
                      <input
                        type="date"
                        value={formData.delivery_date}
                        disabled
                        className="w-full px-4 py-3 rounded-lg border-2 border-gray-300 bg-gray-100 cursor-not-allowed"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">Receiving Reference Number</label>
                      <input
                        type="text"
                        value={formData.receiving_reference}
                        disabled
                        className="w-full px-4 py-3 rounded-lg border-2 border-gray-300 bg-gray-100 cursor-not-allowed"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* SEPL Reference Number - Show for Live and To Be Released statuses */}
              {editingRecord?.status && 
               (editingRecord.status === 'Live EMD / ePBG' || 
                editingRecord.status.toLowerCase().includes('live') ||
                editingRecord.status === 'To Be Released (Expiry)' ||
                editingRecord.status === 'Received (SEPL)') && (
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">SEPL Reference Number</label>
                  <div className="flex items-center">
                    <span className="px-4 py-3 bg-gray-100 border-2 border-r-0 border-gray-300 rounded-l-lg text-gray-700 font-semibold">
                      {recordType === 'emd' ? 'EMD-' : 'SD-'}
                    </span>
                    <input
                      type="text"
                      value={(formData.sepl_entry_number || '').replace(/^(EMD-|SD-)/, '')}
                      onChange={(e) => {
                        const prefix = recordType === 'emd' ? 'EMD-' : 'SD-';
                        setFormData({ ...formData, sepl_entry_number: prefix + e.target.value });
                      }}
                      disabled={editingRecord?.status === 'Received (SEPL)'}
                      placeholder="e.g., 2024-00001"
                      className={`flex-1 px-4 py-3 rounded-r-lg border-2 transition ${
                        editingRecord?.status === 'Received (SEPL)'
                          ? 'border-gray-300 bg-gray-100 cursor-not-allowed'
                          : 'border-gray-300 focus:border-blue-500'
                      }`}
                    />
                  </div>
                  <p className="text-xs text-gray-500 mt-2">
                    {editingRecord?.status === 'Received (SEPL)' 
                      ? 'SEPL Reference Number cannot be edited after receipt'
                      : 'Enter the SEPL Reference Number (prefix is automatically added)'}
                  </p>
                </div>
              )}

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Remarks</label>
                <textarea
                  value={formData.remarks}
                  onChange={(e) => setFormData({ ...formData, remarks: e.target.value })}
                  disabled={editingRecord?.status === 'Received (SEPL)'}
                  rows={3}
                  className={`w-full px-4 py-3 rounded-lg border-2 transition resize-none ${
                    editingRecord?.status === 'Received (SEPL)'
                      ? 'border-gray-300 bg-gray-100 cursor-not-allowed'
                      : 'border-gray-300 focus:border-blue-500'
                  }`}
                />
              </div>
            </div>

            <div className="px-6 py-5 bg-gray-50 flex justify-end gap-4 rounded-b-2xl border-t border-gray-200">
              <button
                onClick={resetForm}
                className="px-6 py-3 rounded-lg border-2 border-gray-300 hover:bg-gray-100 text-gray-700 font-semibold transition"
              >
                {editingRecord?.status === 'Received (SEPL)' ? 'Close' : 'Cancel'}
              </button>
              {editingRecord?.status !== 'Received (SEPL)' && (
                <button
                  onClick={handleSubmit}
                  className="px-8 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-semibold transition"
                >
                  {editingRecord ? 'Update' : 'Create'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Status Change Modal */}
      {showStatusModal && statusModalData && (() => {
        const newStatus = statusModalData.direction === 'forward' ? getNextStatus(statusModalData.record.status) : getPreviousStatus(statusModalData.record.status);
        const isMovingToInProcess = newStatus === getLiveStatusName();
        const isMovingToReceived = newStatus === 'Received (SEPL)';

        return (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full">
              <div className={`bg-gradient-to-r ${isMovingToReceived ? 'from-green-600 to-green-700' : 'from-blue-600 to-blue-700'} text-white px-6 py-4 flex items-center justify-between rounded-t-2xl`}>
                <h2 className="text-xl font-bold">
                  {isMovingToReceived ? 'Move to Received (SEPL)' : `Move to ${getLiveStatusName()}`}
                </h2>
                <button 
                  onClick={() => {
                    setShowStatusModal(false);
                    setStatusModalData(null);
                  }}
                  className={`p-1 ${isMovingToReceived ? 'hover:bg-green-500' : 'hover:bg-blue-500'} rounded-lg transition`}
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              <div className="p-6 space-y-6">
                {statusModalError && (
                  <div className="mb-2 bg-red-50 border border-red-200 text-red-700 rounded-lg p-3">
                    {statusModalError}
                  </div>
                )}
                <div className={`${isMovingToReceived ? 'bg-green-50 border-green-200' : 'bg-blue-50 border-blue-200'} border rounded-lg p-3`}>
                  <p className={`text-sm ${isMovingToReceived ? 'text-green-800' : 'text-blue-800'}`}>
                    <strong>Item:</strong> {statusModalData.record.title}
                  </p>
                  <p className={`text-sm ${isMovingToReceived ? 'text-green-700' : 'text-blue-700'} mt-1`}>
                    {isMovingToReceived 
                      ? 'Please provide the Delivery Date and Receiving Reference Number to confirm receipt.'
                      : 'Please provide the Reference Number, Issuing Bank, and SEPL Reference Number to proceed to Live status.'
                    }
                  </p>
                </div>

                {isMovingToInProcess && (
                  <>
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-3">Reference Number *</label>
                      <input
                        type="text"
                        value={statusModalData.referenceNumber}
                        onChange={(e) => setStatusModalData({
                          ...statusModalData,
                          referenceNumber: e.target.value
                        })}
                        placeholder="e.g., TXN-2024-12345 or DD-0012345"
                        className="w-full px-4 py-3 rounded-lg border-2 border-gray-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition"
                      />
                      <p className="text-xs text-gray-500 mt-2">Enter the transaction/draft reference number</p>
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-3">Issuing Bank *</label>
                      <input
                        type="text"
                        value={statusModalData.issuingBank}
                        onChange={(e) => setStatusModalData({
                          ...statusModalData,
                          issuingBank: e.target.value
                        })}
                        placeholder="e.g., State Bank of India, ICICI Bank"
                        className="w-full px-4 py-3 rounded-lg border-2 border-gray-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition"
                      />
                      <p className="text-xs text-gray-500 mt-2">Enter the bank name that issued the reference</p>
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-3">SEPL Reference Number *</label>
                      <div className="flex items-center">
                        <span className="px-4 py-3 bg-gray-100 border-2 border-r-0 border-gray-300 rounded-l-lg text-gray-700 font-semibold">
                          {recordType === 'emd' ? 'EMD-' : 'SD-'}
                        </span>
                        <input
                          type="text"
                          value={statusModalData.seplEntryNumber.replace(/^(EMD-|SD-)/, '')}
                          onChange={(e) => {
                            const prefix = recordType === 'emd' ? 'EMD-' : 'SD-';
                            setStatusModalData({
                              ...statusModalData,
                              seplEntryNumber: prefix + e.target.value
                            });
                          }}
                          placeholder="e.g., 2024-00001"
                          className="flex-1 px-4 py-3 rounded-r-lg border-2 border-gray-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition"
                        />
                      </div>
                      <p className="text-xs text-gray-500 mt-2">Enter the SEPL Reference Number (prefix is automatically added)</p>
                    </div>
                  </>
                )}

                {isMovingToReceived && (
                  <>
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-3">Delivery Date *</label>
                      <input
                        type="date"
                        value={statusModalData.deliveryDate}
                        onChange={(e) => setStatusModalData({
                          ...statusModalData,
                          deliveryDate: e.target.value
                        })}
                        className="w-full px-4 py-3 rounded-lg border-2 border-gray-300 focus:border-green-500 focus:ring-2 focus:ring-green-200 transition"
                      />
                      <p className="text-xs text-gray-500 mt-2">Date when the EMD/ePBG was received</p>
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-3">Receiving Reference Number *</label>
                      <input
                        type="text"
                        value={statusModalData.receivingReference}
                        onChange={(e) => setStatusModalData({
                          ...statusModalData,
                          receivingReference: e.target.value
                        })}
                        placeholder="e.g., RCV-2024-12345"
                        className="w-full px-4 py-3 rounded-lg border-2 border-gray-300 focus:border-green-500 focus:ring-2 focus:ring-green-200 transition"
                      />
                      <p className="text-xs text-gray-500 mt-2">Reference number for the received document</p>
                    </div>
                  </>
                )}
              </div>

              <div className="px-6 py-4 bg-gray-50 flex justify-end gap-3 rounded-b-2xl border-t border-gray-200">
                <button
                  onClick={() => {
                    setShowStatusModal(false);
                    setStatusModalData(null);
                  }}
                  className="px-6 py-2 rounded-lg border-2 border-gray-300 hover:bg-gray-100 text-gray-700 font-semibold transition"
                >
                  Cancel
                </button>
                <button
                  onClick={handleStatusModalSubmit}
                  className={`px-6 py-2 ${isMovingToReceived ? 'bg-green-600 hover:bg-green-700' : 'bg-blue-600 hover:bg-blue-700'} text-white rounded-lg font-semibold transition`}
                >
                  {isMovingToReceived ? 'Confirm Receipt' : `Move to ${getLiveStatusName()}`}
                </button>
              </div>
            </div>
          </div>
        );
      })()}
      </div>
    </div>
  );
}
