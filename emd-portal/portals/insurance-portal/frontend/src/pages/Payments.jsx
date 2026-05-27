import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { useAuth } from '../context/AuthContext';
import { useNotification } from '../context/NotificationContext';
import paymentService from '../services/payment.service';
import { policyService } from '../services/policy.service';
import { getDashboardFilterParams } from '../utils/dashboardFilter';
import { formatCurrency, formatDate, formatPolicyNumberWithVehicle } from '../utils/helpers';
import { FaFileAlt, FaEdit, FaTrash, FaArrowLeft } from 'react-icons/fa';
import Select from 'react-select';

const Payments = () => {
  const { isAdmin } = useAuth();
  const notify = useNotification();
  const navigate = useNavigate();
  const [payments, setPayments] = useState([]);
  const [policies, setPolicies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingPayment, setEditingPayment] = useState(null);
  const [isEditMode, setIsEditMode] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [highlightPolicyId, setHighlightPolicyId] = useState(null);
  const [selectedUserFilter, setSelectedUserFilter] = useState(null);
  const [selectedPaymentTypeFilter, setSelectedPaymentTypeFilter] = useState('pay');
  const [showPaymentDetails, setShowPaymentDetails] = useState(false);
  const [selectedUserName, setSelectedUserName] = useState(null);
  const location = useLocation();
  const dashboardFilter = getDashboardFilterParams(location.state?.dashboardFilter || {});
  const [formData, setFormData] = useState({
    policyId: '',
    amount: '',
    paymentDate: '',
    paymentMode: 'upi',
    transactionId: '',
    accountNumber: '',
    notes: '',
    paymentType: 'pay'
  });

  const normalizePaymentType = (paymentType) => String(paymentType || 'pay').toLowerCase();
  const isIncomingPaymentType = (paymentType) => {
    const normalized = normalizePaymentType(paymentType);
    return normalized === 'received' || normalized === 'bonus';
  };

  const getPaymentTypeLabel = (paymentType) => {
    const normalized = normalizePaymentType(paymentType);
    if (normalized === 'received') return 'Received';
    if (normalized === 'bonus') return 'Bonus';
    return 'Pay';
  };

  useEffect(() => {
    loadData(dashboardFilter);
  }, [dashboardFilter.filter, dashboardFilter.fromDate, dashboardFilter.toDate]);

  useEffect(() => {
    if (location.state?.policyNumber) {
      setSearchTerm(location.state.policyNumber);
      setHighlightPolicyId(location.state.policyId || null);
    }
    if (location.state?.filterByUserName) {
      setSelectedUserFilter(location.state.filterByUserName);
    }
    if (location.state?.paymentType) {
      const incomingType = String(location.state.paymentType).toLowerCase();
      setSelectedPaymentTypeFilter(incomingType === 'bonus' ? 'bonus' : incomingType);
    }
  }, [location.state]);

  const loadData = async (filterParams = {}) => {
    try {
      console.log('[Payments] Starting data load...');
      
      const paymentsData = await paymentService.getAllPayments(filterParams);
      console.log('[Payments] Loaded payments:', paymentsData.length);
      
      const policiesData = await policyService.getAllPolicies();
      console.log('[Payments] Loaded regular policies:', policiesData.length);
      
      const regularPolicies = policiesData.map(p => ({
        ...p,
        source: 'regular',
        displayLabel: `${p.policy_number} — ${p.policy_type} (${p.insurer_name || 'N/A'})`
      }));

      console.log('[Payments] Total policies:', regularPolicies.length);
      setPayments(paymentsData);
      setPolicies(regularPolicies);
    } catch (err) {
      console.error('[Payments] Failed to load data:', err);
      if (notify && notify.error) {
        notify.error('Failed to load payment data');
      }
    } finally {
      setLoading(false);
    }
  };

  const openNew = () => {
    setEditingPayment(null);
    setIsEditMode(false);
    setFormData({
      policyId: '',
      amount: '',
      paymentDate: '',
      paymentMode: 'upi',
      transactionId: '',
      accountNumber: '',
      notes: '',
      paymentType: 'pay'
    });
    setShowModal(true);
  };

  const openEdit = (p) => {
    setEditingPayment(p);
    setIsEditMode(true);
    setFormData({
      policyId: p.policy_id !== undefined && p.policy_id !== null ? String(p.policy_id) : '',
      amount: p.amount,
      paymentDate: p.payment_date?.slice(0,10),
      paymentMode: p.payment_mode,
      transactionId: p.transaction_id || '',
      accountNumber: p.account_number || '',
      notes: p.notes || '',
      paymentType: p.payment_type || 'pay'
    });
    setShowModal(true);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handlePolicyChange = (option) => {
    if (option) {
      setFormData(prev => ({ ...prev, policyId: String(option.value) }));
    } else {
      setFormData(prev => ({ ...prev, policyId: '' }));
    }
  };

  const paymentModeOptions = [
    { value: 'cash', label: 'Cash' },
    { value: 'credit_card', label: 'Credit Card' },
    { value: 'debit_card', label: 'Debit Card' },
    { value: 'upi', label: 'UPI' },
    { value: 'net_banking', label: 'Net Banking' },
    { value: 'cheque', label: 'Cheque' }
  ];

  const receivingModeOptions = [
    { value: 'cash', label: 'Cash' },
    { value: 'net_banking', label: 'Account' }
  ];

  const paymentTypeOptions = [
    { value: 'pay', label: 'Pay' },
    { value: 'received', label: 'Received' },
    { value: 'bonus', label: 'Bonus' }
  ];

  const activePaymentModeOptions = isIncomingPaymentType(formData.paymentType) ? receivingModeOptions : paymentModeOptions;

  const handlePaymentTypeChange = (option) => {
    const paymentType = option?.value || 'pay';
    const isBonusType = isIncomingPaymentType(paymentType);
    setFormData(prev => ({
      ...prev,
      paymentType,
      paymentMode: isBonusType ? 'cash' : 'upi',
      transactionId: isBonusType ? '' : prev.transactionId,
      accountNumber: isBonusType ? prev.accountNumber : ''
    }));
  };

  const formatPaymentModeLabel = (payment) => {
    if (isIncomingPaymentType(payment?.payment_type)) {
      if (payment.payment_mode === 'net_banking') return 'Account';
      if (payment.payment_mode === 'cash') return 'Cash';
    }
    return payment?.payment_mode?.replace('_', ' ') || '-';
  };

  const policyOptions = policies.map(pol => ({
    value: `${pol.id}`,
    label: pol.displayLabel
  }));

  console.log('[Payments] Policies loaded:', policies.length);
  console.log('[Payments] Policy options:', policyOptions);
  console.log('[Payments] Form data policyId:', formData.policyId);

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Validation
    if (!formData.policyId) {
      notify.error('Please select a policy');
      return;
    }
    if (!formData.amount || parseFloat(formData.amount) <= 0) {
      notify.error('Please enter a valid amount');
      return;
    }
    if (!formData.paymentDate) {
      notify.error('Please select a payment date');
      return;
    }
    if (!formData.paymentMode) {
      notify.error('Please select a payment mode');
      return;
    }

    try {
      if (editingPayment) {
        await paymentService.updatePayment(editingPayment.id, formData);
        notify.success('Payment updated successfully!');
      } else {
        await paymentService.createPayment(formData);
        notify.success('Payment created successfully!');
      }
      setShowModal(false);
      await loadData(dashboardFilter);
    } catch (err) {
      console.error('Failed to save payment:', err);
      const errorMessage = err.response?.data?.error || err.message || 'Failed to save payment';
      notify.error(errorMessage);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this payment?')) return;
    try {
      await paymentService.deletePayment(id);
      notify.success('Payment deleted successfully!');
      await loadData(dashboardFilter);
    } catch (err) {
      console.error('Failed to delete payment:', err);
      notify.error('Failed to delete payment');
    }
  };

  if (loading) {
    return (
      <Layout>
        <div className="flex items-center justify-center h-64">
          <div className="flex flex-col items-center space-y-4">
            <div className="w-16 h-16 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin"></div>
            <p className="text-xl font-semibold text-gray-700 animate-pulse">Loading payments...</p>
          </div>
        </div>
      </Layout>
    );
  }

  const filteredPayments = payments.filter((p, index) => {
    const q = searchTerm.toLowerCase();
    const matchesSearch = (
      String(index + 1).includes(q) ||
      p.policy_number?.toLowerCase().includes(q) ||
      p.member_name?.toLowerCase().includes(q) ||
      p.policy_type?.toLowerCase().includes(q)
    );
    
    const matchesUserFilter = !selectedUserName || p.member_name === selectedUserName;
    const matchesPaymentTypeFilter = !selectedPaymentTypeFilter || normalizePaymentType(p.payment_type) === selectedPaymentTypeFilter;
    
    return matchesSearch && matchesUserFilter && matchesPaymentTypeFilter;
  });

  const payPayments = payments.filter(p => normalizePaymentType(p.payment_type) === 'pay');
  const receivedPayments = payments.filter(p => normalizePaymentType(p.payment_type) === 'received');
  const bonusPayments = payments.filter(p => normalizePaymentType(p.payment_type) === 'bonus');

  const summaryCards = [
    {
      key: 'pay',
      title: 'Total Payment',
      count: payPayments.length,
      total: payPayments.reduce((sum, p) => sum + (parseFloat(p.amount) || 0), 0),
      activeClasses: 'border-blue-500 bg-gradient-to-br from-blue-100 to-blue-200 shadow-lg',
      defaultClasses: 'border-blue-200 bg-gradient-to-br from-blue-50 to-blue-100 hover:border-blue-300'
    },
    {
      key: 'received',
      title: 'Total Received',
      count: receivedPayments.length,
      total: receivedPayments.reduce((sum, p) => sum + (parseFloat(p.amount) || 0), 0),
      activeClasses: 'border-green-500 bg-gradient-to-br from-green-100 to-green-200 shadow-lg',
      defaultClasses: 'border-green-200 bg-gradient-to-br from-green-50 to-green-100 hover:border-green-300'
    },
    {
      key: 'bonus',
      title: 'Total Bonus',
      count: bonusPayments.length,
      total: bonusPayments.reduce((sum, p) => sum + (parseFloat(p.amount) || 0), 0),
      activeClasses: 'border-purple-500 bg-gradient-to-br from-purple-100 to-purple-200 shadow-lg',
      defaultClasses: 'border-purple-200 bg-gradient-to-br from-purple-50 to-purple-100 hover:border-purple-300'
    }
  ];

  const selectedSummaryTitle = summaryCards.find(card => card.key === selectedPaymentTypeFilter)?.title;

  const userWiseDetails = filteredPayments.reduce((acc, payment) => {
    const userName = payment.member_name || 'Unknown';
    const policyLabel = formatPolicyNumberWithVehicle(payment);
    const key = `${payment.policy_id}-${policyLabel}`;
    const amount = parseFloat(payment.amount) || 0;

    if (!acc[userName]) {
      acc[userName] = {
        userName,
        totalAmount: 0,
        totalEntries: 0,
        policies: {}
      };
    }

    if (!acc[userName].policies[key]) {
      acc[userName].policies[key] = {
        policyLabel,
        policyType: payment.policy_type || '-',
        amount: 0,
        entries: 0
      };
    }

    acc[userName].totalAmount += amount;
    acc[userName].totalEntries += 1;
    acc[userName].policies[key].amount += amount;
    acc[userName].policies[key].entries += 1;

    return acc;
  }, {});

  const userWiseDetailsList = Object.values(userWiseDetails)
    .map(user => ({
      ...user,
      policies: Object.values(user.policies).sort((a, b) => b.amount - a.amount)
    }))
    .sort((a, b) => b.totalAmount - a.totalAmount);

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex items-center justify-between animate-slideDown">
          <div>
            <button
              onClick={() => navigate('/dashboard', { state: { dashboardFilter } })}
              className="flex items-center text-blue-600 hover:text-blue-700 mb-3 font-semibold transition-colors"
            >
              <FaArrowLeft className="mr-2" />
              Back to Dashboard
            </button>
            <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">Payments</h1>
            <p className="text-gray-600 mt-2 text-lg">Manage payment history for policies</p>
          </div>
          <button className="btn btn-primary flex items-center space-x-2 animate-slideRight" onClick={openNew}>
            <span>➕</span>
            <span>Add Payment</span>
          </button>
        </div>

        <div className="animate-slideUp">
          <h2 className="text-xl font-bold text-gray-800 mb-4">Payment Summary</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {summaryCards.map((card) => (
              <button
                key={card.key}
                onClick={() => {
                  setSelectedUserFilter(null);
                  if (selectedPaymentTypeFilter === card.key) {
                    // If clicking the same card, toggle details visibility
                    setShowPaymentDetails(!showPaymentDetails);
                  } else {
                    // If clicking a different card, select it and show details
                    setSelectedPaymentTypeFilter(card.key);
                    setShowPaymentDetails(true);
                  }
                }}
                className={`p-4 rounded-xl border-2 transition-all duration-300 transform hover:scale-105 ${
                  selectedPaymentTypeFilter === card.key ? card.activeClasses : card.defaultClasses
                }`}
              >
                <div className="text-center">
                  <div className="text-2xl font-bold text-gray-800">{card.count}</div>
                  <div className="text-sm text-gray-600 mt-1">{card.title}</div>
                  <div className="text-lg font-semibold mt-2 text-gray-800">{formatCurrency(card.total)}</div>
                </div>
              </button>
            ))}
          </div>
        </div>

        {showPaymentDetails && selectedPaymentTypeFilter && (
          <div className="card animate-slideUp space-y-4" style={{animationDelay: '0.05s'}}>
            <h2 className="text-2xl font-bold bg-gradient-to-r from-gray-800 to-gray-600 bg-clip-text text-transparent">{selectedSummaryTitle} - User-wise Details</h2>
            {userWiseDetailsList.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
                {userWiseDetailsList.map((user, idx) => (
                  <div
                    key={user.userName}
                    className="card bg-gradient-to-br from-white to-gray-50 border-2 border-gray-200 hover:border-blue-400 hover:shadow-xl transition-all duration-300 cursor-pointer transform hover:-translate-y-1 animate-slideUp"
                    style={{
                      animationDelay: `${idx * 0.1}s`
                    }}
                    onClick={() => {
                      if (selectedUserName === user.userName) {
                        setSelectedUserName(null);
                      } else {
                        setSelectedUserName(user.userName);
                      }
                    }}
                  >
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex-1">
                        <h3 className="text-lg font-bold text-gray-900 mb-1">{user.userName}</h3>
                        <p className="text-xs text-gray-500">{user.totalEntries} {user.totalEntries === 1 ? 'entry' : 'entries'}</p>
                      </div>
                      <div className="bg-blue-100 text-blue-600 rounded-full w-10 h-10 flex items-center justify-center font-bold text-lg">
                        {user.userName.charAt(0)}{user.userName.split(' ').length > 1 ? user.userName.split(' ')[1].charAt(0) : user.userName.charAt(1)}
                      </div>
                    </div>

                    <div className="space-y-3 mt-4">
                      <div className="flex items-center justify-between p-2 bg-blue-50 rounded-lg">
                        <span className="text-sm font-medium text-gray-700">Total Amount</span>
                        <span className="text-sm font-bold text-blue-600">{formatCurrency(user.totalAmount)}</span>
                      </div>
                      
                      <div className="flex items-center justify-between p-2 bg-purple-50 rounded-lg">
                        <span className="text-sm font-medium text-gray-700">Policy Count</span>
                        <span className="text-sm font-bold text-purple-600">{Object.keys(user.policies).length}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <p className="text-gray-500">No user-wise records found for this payment type.</p>
              </div>
            )}
          </div>
        )}

        {selectedUserName ? (
        <div className="card animate-slideUp" style={{animationDelay: '0.1s'}}>
          <div className="flex items-center justify-between mb-4">
            <div className="flex-1">
              <input
                type="text"
                className="input"
                placeholder="Search by policy, member, or type"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            {(selectedUserFilter || selectedPaymentTypeFilter) && (
              <div className="ml-4 flex items-center gap-2">
                {selectedUserFilter && (
                  <span className="text-sm font-semibold text-purple-600">
                    User: {selectedUserFilter}
                  </span>
                )}
                {selectedPaymentTypeFilter && (
                  <span className="text-sm font-semibold text-green-600">
                    Type: {selectedPaymentTypeFilter}
                  </span>
                )}
                <button
                  onClick={() => {
                    setSelectedUserFilter(null);
                    setSelectedPaymentTypeFilter(null);
                  }}
                  className="px-3 py-1 bg-purple-100 text-purple-700 rounded-lg hover:bg-purple-200 transition-colors text-sm font-medium"
                >
                  Clear Filter
                </button>
              </div>
            )}
          </div>

          {filteredPayments.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Sr No</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Policy</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Member</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Type</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Payment Type</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Amount</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Date</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Mode</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Txn ID</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {filteredPayments.map((p, index) => (
                    <tr key={p.id} className={highlightPolicyId && p.policy_id === highlightPolicyId ? 'bg-yellow-50' : ''}>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {index + 1}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {formatPolicyNumberWithVehicle(p)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {p.member_name}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {p.policy_type}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {getPaymentTypeLabel(p.payment_type)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {formatCurrency(p.amount)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {formatDate(p.payment_date)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {formatPaymentModeLabel(p)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {p.transaction_id || '-'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm">
                        <div className="flex items-center gap-2">
                          <button 
                            className="inline-flex items-center gap-1 px-3 py-1.5 bg-gradient-to-r from-blue-500 to-purple-600 text-white rounded-lg hover:from-blue-600 hover:to-purple-700 transition-all font-medium text-xs shadow-md hover:shadow-lg" 
                            onClick={() => navigate('/policies', { state: { policyId: p.policy_id, policyNumber: p.policy_number } })}
                          >
                            <FaFileAlt className="w-3 h-3" /> View Policy
                          </button>
                          <button 
                            className="inline-flex items-center gap-1 px-3 py-1.5 bg-gradient-to-r from-green-500 to-emerald-600 text-white rounded-lg hover:from-green-600 hover:to-emerald-700 transition-all font-medium text-xs shadow-md hover:shadow-lg" 
                            onClick={() => openEdit(p)}
                          >
                            <FaEdit className="w-3 h-3" /> Edit
                          </button>
                          <button 
                            className="inline-flex items-center gap-1 px-3 py-1.5 bg-gradient-to-r from-red-500 to-red-600 text-white rounded-lg hover:from-red-600 hover:to-red-700 transition-all font-medium text-xs shadow-md hover:shadow-lg" 
                            onClick={() => handleDelete(p.id)}
                          >
                            <FaTrash className="w-3 h-3" /> Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-gray-500">No payments found</p>
          )}
        </div>
        ) : (
          <div className="card animate-slideUp text-center py-12" style={{animationDelay: '0.1s'}}>
            <p className="text-gray-500 text-lg">Select a user from above to view their payments.</p>
          </div>
        )}

        {showModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50 animate-fadeIn">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-xl transform transition-all animate-scaleIn">
              <div className="p-6 border-b border-gray-200">
                <h3 className="text-2xl font-bold text-gray-900">{editingPayment ? 'Edit Payment' : 'Add Payment'}</h3>
              </div>
              <form onSubmit={handleSubmit} className="p-4 space-y-4">
                <div>
                  <label className="label">Policy</label>
                  {!isEditMode && (
                    <div className="text-xs text-gray-500 mb-2">
                      Policy options available: {policyOptions.length}
                    </div>
                  )}
                  {isEditMode ? (
                    <div className="p-3 bg-gray-50 border border-gray-200 rounded text-sm text-gray-800">
                      {policyOptions.find(opt => opt.value === formData.policyId)?.label || 'Selected policy'}
                    </div>
                  ) : policyOptions.length === 0 ? (
                    <div className="p-3 bg-yellow-50 border border-yellow-200 rounded text-yellow-700 text-sm">
                      ⚠️ No policies available. {policies.length === 0 ? 'Loading...' : 'Please add a policy first.'}
                    </div>
                  ) : (
                    <Select
                      options={policyOptions}
                      value={formData.policyId ? policyOptions.find(opt => opt.value === formData.policyId) : null}
                      onChange={handlePolicyChange}
                      placeholder="Search and select policy..."
                      isClearable
                      isSearchable
                      isDisabled={policyOptions.length === 0}
                      styles={{
                        control: (base) => ({
                          ...base,
                          borderRadius: '0.5rem',
                          borderColor: '#d1d5db',
                          padding: '0.25rem',
                          backgroundColor: '#fff'
                        }),
                        option: (base) => ({
                          ...base,
                          cursor: 'pointer'
                        })
                      }}
                      required
                    />
                  )}
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="label">Payment Type</label>
                    <Select
                      options={paymentTypeOptions}
                      value={paymentTypeOptions.find(opt => opt.value === formData.paymentType)}
                      onChange={handlePaymentTypeChange}
                      isSearchable
                      styles={{
                        control: (base) => ({
                          ...base,
                          borderRadius: '0.5rem',
                          borderColor: '#d1d5db',
                          padding: '0.25rem'
                        })
                      }}
                    />
                  </div>
                  <div>
                    <label className="label">Amount</label>
                    <input type="number" step="0.01" name="amount" value={formData.amount} onChange={handleChange} className="input" required />
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="label">Payment Date</label>
                    <input type="date" name="paymentDate" value={formData.paymentDate} onChange={handleChange} className="input" required />
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="label">Payment Mode</label>
                    <Select
                      options={activePaymentModeOptions}
                      value={activePaymentModeOptions.find(opt => opt.value === formData.paymentMode)}
                      onChange={(option) => setFormData(prev => ({
                        ...prev,
                        paymentMode: option.value,
                        accountNumber: option.value === 'net_banking' && isIncomingPaymentType(prev.paymentType) ? prev.accountNumber : ''
                      }))}
                      isSearchable
                      styles={{
                        control: (base) => ({
                          ...base,
                          borderRadius: '0.5rem',
                          borderColor: '#d1d5db',
                          padding: '0.25rem'
                        })
                      }}
                    />
                  </div>
                  {formData.paymentType === 'pay' && (
                    <div>
                      <label className="label">Transaction ID</label>
                      <input type="text" name="transactionId" value={formData.transactionId} onChange={handleChange} className="input" />
                    </div>
                  )}
                  {isIncomingPaymentType(formData.paymentType) && formData.paymentMode === 'net_banking' && (
                    <div>
                      <label className="label">Account Number</label>
                      <input type="text" name="accountNumber" value={formData.accountNumber} onChange={handleChange} className="input" required />
                    </div>
                  )}
                </div>
                <div>
                  <label className="label">Notes</label>
                  <textarea name="notes" value={formData.notes} onChange={handleChange} className="input" rows={3} />
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button type="button" className="btn btn-secondary" onClick={() => { setShowModal(false); setIsEditMode(false); }}>Cancel</button>
                  <button type="submit" className="btn btn-primary">{editingPayment ? 'Update' : 'Save'}</button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
};

export default Payments;
