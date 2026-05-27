import React, { useState, useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { policyService } from '../services/policy.service';
import { userService } from '../services/user.service';
import { categoryService } from '../services/category.service';
import { insurerService } from '../services/insurer.service';
import { agencyService } from '../services/agency.service';
import { useAuth } from '../context/AuthContext';
import { useNotification } from '../context/NotificationContext';
import { getDashboardFilterParams, isDateWithinDashboardFilter } from '../utils/dashboardFilter';
import { formatCurrency, formatDate, getExpiryStatus, validatePhoneNumber, getCountryCodes, formatPolicyNumberWithVehicle, formatUserDisplayName, generateSeplReferenceNumber } from '../utils/helpers';
import { FaPlus, FaEdit, FaTrash, FaSearch, FaArrowLeft, FaFilter } from 'react-icons/fa';
import Select from 'react-select';

const Policies = () => {
  const navigate = useNavigate();
  const { isAdmin, user: currentUser } = useAuth();
  const notify = useNotification();
  const [policies, setPolicies] = useState([]);
  const [users, setUsers] = useState([]);
  const [categories, setCategories] = useState([]);
  const [subcategories, setSubcategories] = useState([]);
  const [insurers, setInsurers] = useState([]);
  const [agencies, setAgencies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('list');
  const [editingPolicy, setEditingPolicy] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedUsers, setSelectedUsers] = useState([]);
  const [selectedMakes, setSelectedMakes] = useState([]);
  const [showFilterDropdown, setShowFilterDropdown] = useState(false);
  const [userStats, setUserStats] = useState([]);
  const [makeStats, setMakeStats] = useState([]);
  const [deleteConfirm, setDeleteConfirm] = useState(null); // policy object awaiting delete confirmation
  const [step, setStep] = useState(1); // 1: category, 2: sub-category, 3: details
  const [phoneError, setPhoneError] = useState('');
  const [highlightPolicyId, setHighlightPolicyId] = useState(null);
  const location = useLocation();
  const dashboardFilter = getDashboardFilterParams(location.state?.dashboardFilter || {});
  const showInactiveOnly = Boolean(location.state?.showInactive) || location.pathname === '/inactive-expired-policies';
  const processedNavigation = useRef(false);

  useEffect(() => {
    if (location.pathname === '/policies' && Boolean(location.state?.showInactive)) {
      navigate('/inactive-expired-policies', { replace: true, state: location.state });
    }
  }, [location.pathname, location.state, navigate]);

  const initialForm = {
    userId: currentUser?.id || '',
    // Generic policy fields
    insurerName: '',
    policyType: '',
    subCategory: '',
    policyNumber: '',
    agencyName: '',
    agentName: '',
    agentCountryCode: 'IN',
    agentNumber: '',
    agentEmail: '',
    policyHolderName: '',
    dateOfBirth: '',
    gender: '',
    nomineeName: '',
    relationshipWithNominee: '',
    premiumAmount: '',
    riskCoverage: '',
    refundabilityType: 'Non-Refundable',
    premiumFrequency: 'yearly',
    sumInsured: '',
    startDate: '',
    expiryDate: '',
    policyStatus: '',
    paymentMethod: '',
    documents: null,
    // Motor insurance specific fields
    vehicle_make: '',
    vehicle_model: '',
    registration_number: '',
    chassis_number: '',
    engine_number: '',
    manufacture_year: new Date().getFullYear(),
    registration_date: '',
    insurable_value: '',
    own_damage_cover: '',
    third_party_cover: '',
    vehicle_type: '',
    vehicle_details: '',
    third_party_limit: '',
    deductible: '',
    start_date: '',
    end_date: '',
    contact_number: '',
    contact_country_code: 'IN',
    // Property insurance specific fields
    property_address: '',
    contents_list: '',
    // Home Insurance specific fields
    building_sum_insured: '',
    contents_sum_insured: '',
    construction_type: '',
    year_built: '',
    // Office/Commercial Property specific fields
    company_name: '',
    // Fire Insurance specific fields
    coverage_details: '',
    // Shop Insurance specific fields
    business_name: '',
    shop_address: '',
    business_interruption_cover: '',
    // Electronics/Gadget Insurance specific fields
    owner_name: '',
    item_description: '',
    brand: '',
    model: '',
    serial_number: '',
    purchase_date: '',
    coverage_period: '',
    continueStatus: 'Active',
  };
  const [formData, setFormData] = useState(initialForm);

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dashboardFilter.filter, dashboardFilter.fromDate, dashboardFilter.toDate, showInactiveOnly]);

  // Calculate user stats when policies or users change
  useEffect(() => {
    if (policies.length > 0) {
      // Calculate make stats for all policies
      const statsByMake = {};
      policies.forEach(policy => {
        if (policy.vehicle_make) {
          const make = policy.vehicle_make;
          if (!statsByMake[make]) {
            statsByMake[make] = {
              make: make,
              totalPolicies: 0
            };
          }
          statsByMake[make].totalPolicies += 1;
        }
      });
      const makeStatsArray = Object.values(statsByMake).sort((a, b) => b.totalPolicies - a.totalPolicies);
      setMakeStats(makeStatsArray);

      // Calculate user stats only for admins
      if (isAdmin() && users.length > 0) {
        const statsByUser = {};
        policies.forEach(policy => {
          const userId = policy.user_id;
          if (!statsByUser[userId]) {
            const user = users.find(u => u.id === userId);
            statsByUser[userId] = {
              userId: userId,
              name: user ? formatUserDisplayName(user.full_name || `${user.first_name || ''} ${user.last_name || ''}`.trim()) : 'Unknown',
              email: user?.email || 'N/A',
              totalPolicies: 0,
              totalCoverage: 0
            };
          }
          statsByUser[userId].totalPolicies += 1;
          statsByUser[userId].totalCoverage += parseFloat(policy.sum_insured || 0);
        });
        const userStatsArray = Object.values(statsByUser).sort((a, b) => b.totalPolicies - a.totalPolicies);
        setUserStats(userStatsArray);
      }
    }
  }, [policies, users]);

  useEffect(() => {
    if (location.state?.policyNumber) {
      setActiveTab('list');
      setStep(1);
      setSearchTerm(location.state.policyNumber);
      setHighlightPolicyId(location.state.policyId || null);
    }
  }, [location.state]);

  useEffect(() => {
    if (!processedNavigation.current && location.state?.policyId && policies.length > 0) {
      const matched = policies.find(p => p.id === location.state.policyId);
      if (matched) {
        handleEdit(matched);
        processedNavigation.current = true;
      }
    }
  }, [location.state, policies]);

  // Auto-fill holder details when entering Step 3 based on selected user or current user
  useEffect(() => {
    console.log('=== useEffect Step 3 triggered ===');
    console.log('step:', step, 'editingPolicy:', !!editingPolicy);
    console.log('Current formData.policyHolderName:', formData.policyHolderName);
    
    if (step === 3 && !editingPolicy) {
      console.log('Auto-filling policy holder name...');
      if (isAdmin() && formData.userId) {
        const u = users.find(us => us.id === parseInt(formData.userId));
        if (u) {
          setFormData(prev => ({
            ...prev,
            policyHolderName: u.full_name || `${u.first_name || ''} ${u.last_name || ''}`.trim(),
            dateOfBirth: u.date_of_birth ? String(u.date_of_birth).split('T')[0] : prev.dateOfBirth,
            gender: u.gender || prev.gender,
          }));
        }
      } else if (!isAdmin() && currentUser) {
        const name = currentUser.fullName || `${currentUser.firstName || ''} ${currentUser.lastName || ''}`.trim();
        const dob = currentUser.dateOfBirth ? String(currentUser.dateOfBirth).split('T')[0] : formData.dateOfBirth;
        setFormData(prev => ({
          ...prev,
          policyHolderName: name,
          dateOfBirth: dob,
          gender: currentUser.gender || prev.gender,
        }));
      }
    }
  }, [step, editingPolicy, formData.userId, users, currentUser]);

  // Prefill policy holder name and user linkage for non-admins when starting a new policy
  useEffect(() => {
    if (!currentUser || isAdmin() || editingPolicy || activeTab !== 'add') return;

    const name = currentUser.fullName || `${currentUser.firstName || ''} ${currentUser.lastName || ''}`.trim();
    const dob = currentUser.dateOfBirth ? String(currentUser.dateOfBirth).split('T')[0] : '';

    setFormData(prev => ({
      ...prev,
      userId: prev.userId || currentUser.id,
      policyHolderName: prev.policyHolderName || name,
      dateOfBirth: prev.dateOfBirth || dob,
      gender: prev.gender || currentUser.gender || '',
    }));
  }, [currentUser, isAdmin, editingPolicy, activeTab]);

  // Data loader
  const loadData = async () => {
    setLoading(true);
    
    // Helper function to check if a policy is expired
    const isPolicyExpired = (policy) => {
      const expiryDate = policy.expiry_date || policy.end_date;
      if (!expiryDate) return false;
      const expiry = new Date(expiryDate);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      return expiry < today;
    };
    
    // Load policies
    try {
      const regularPolicies = await policyService.getAllPolicies();
      const scopedPolicies = regularPolicies.filter((policy) => (
        (!dashboardFilter.filter || isDateWithinDashboardFilter(policy.created_at, dashboardFilter))
        && (
          showInactiveOnly
            ? (isPolicyExpired(policy) || String(policy.continue_status || '').toLowerCase() === 'inactive')
            : (!isPolicyExpired(policy) && String(policy.continue_status || 'active').toLowerCase() !== 'inactive')
        )
      ));
      setPolicies(scopedPolicies);
    } catch (error) {
      console.error('Error loading policies:', error);
      notify.error('Failed to load policies');
    }

    // Load users (admin only)
    if (isAdmin()) {
      try {
        const allUsers = await userService.getAllUsers();
        setUsers(allUsers);
      } catch (e) {
        console.warn('Failed to load users', e);
      }
    }

    // Load categories
    try {
      const cats = await categoryService.getAllCategoriesWithSubcategories();
      setCategories(cats || []);
      const selectedCat = (cats || []).find(c => c.name === formData.policyType);
      setSubcategories(selectedCat?.subcategories || []);
    } catch (e) {
      console.error('Failed to load categories', e);
      notify.error('Failed to load insurance categories');
    }

    // Load insurers
    try {
      const insurersData = await insurerService.getAllInsurers();
      setInsurers(insurersData || []);
    } catch (e) {
      console.warn('Failed to load insurers', e);
    }

    // Load agencies
    try {
      const agenciesData = await agencyService.getAllAgencies();
      setAgencies(agenciesData || []);
    } catch (e) {
      console.warn('Failed to load agencies', e);
    }

    setLoading(false);
  };

  const handleCategorySelect = (name) => {
    setFormData(prev => ({ ...prev, policyType: name, subCategory: '' }));
    const selectedCat = categories.find(c => c.name === name);
    const subs = selectedCat?.subcategories || [];
    setSubcategories(subs);
    // Auto-advance to subcategory step; skip to details if none
    if (subs.length > 0) {
      setStep(2);
    } else {
      setStep(3);
    }
  };

  const handleSubcategorySelect = (name) => {
    setFormData(prev => ({ ...prev, subCategory: name }));
    // Auto-advance to details after selecting subcategory
    setStep(3);
  };

  const resetForm = () => {
    setEditingPolicy(null);
    setFormData(initialForm);
  };

  const handleEdit = (policy) => {
    console.log('Editing policy:', policy);
    console.log('Policy type:', policy.policy_type);
    console.log('Motor fields:', {
      vehicle_make: policy.vehicle_make,
      vehicle_model: policy.vehicle_model,
      registration_number: policy.registration_number
    });
    
    // Set editing policy FIRST to prevent useEffect from overwriting values
    setEditingPolicy(policy);
    
    // Load subcategories for the policy type using categories that are already loaded
    const selectedCat = (categories || []).find(c => c.name === policy.policy_type);
    if (selectedCat?.subcategories) {
      setSubcategories(selectedCat.subcategories);
    }
    
    // Find the user whose name matches the policy holder name
    const policyHolderUser = users.find(u => {
      const userName = (u.full_name || `${u.first_name || ''} ${u.last_name || ''}`.trim()).toLowerCase();
      const policyHolderName = (policy.policy_holder_name || '').toLowerCase();
      return userName === policyHolderName;
    });
    
    setFormData({
      userId: policyHolderUser?.id || policy.user_id || '',
      insurerName: policy.insurer_name || '',
      policyType: policy.policy_type || '',
      subCategory: policy.sub_category || '',
      policyNumber: policy.policy_number || '',
      agencyName: policy.agency_name || '',
      agentName: policy.agent_name || '',
      agentCountryCode: policy.agent_country_code || 'IN',
      agentNumber: policy.agent_number || '',
      agentEmail: policy.agent_email || '',
      policyHolderName: policy.policy_holder_name || '',
      dateOfBirth: policy.date_of_birth ? String(policy.date_of_birth).slice(0,10) : '',
      gender: policy.gender || '',
      nomineeName: policy.nominee_name || '',
      relationshipWithNominee: policy.relationship_with_nominee || '',
      premiumAmount: String(policy.premium_amount || ''),
      riskCoverage: String(policy.risk_coverage || ''),
      refundabilityType: policy.refundability_type || 'Non-Refundable',
      premiumFrequency: policy.premium_frequency || 'yearly',
      sumInsured: String(policy.sum_insured || ''),
      startDate: policy.start_date ? String(policy.start_date).slice(0,10) : '',
      expiryDate: policy.expiry_date ? String(policy.expiry_date).slice(0,10) : '',
      policyStatus: policy.policy_status || '',
      paymentMethod: policy.payment_method || '',
      documents: policy.documents || null,
      // Motor insurance fields
      vehicle_make: policy.vehicle_make || '',
      vehicle_model: policy.vehicle_model || '',
      registration_number: policy.registration_number || '',
      chassis_number: policy.chassis_number || '',
      engine_number: policy.engine_number || '',
      manufacture_year: policy.manufacture_year || new Date().getFullYear(),
      registration_date: policy.registration_date ? String(policy.registration_date).slice(0,10) : '',
      insurable_value: String(policy.insurable_value || ''),
      own_damage_cover: policy.own_damage_cover || '',
      third_party_cover: policy.third_party_cover || '',
      vehicle_type: policy.vehicle_type || '',
      vehicle_details: policy.vehicle_details || '',
      third_party_limit: policy.third_party_limit || '',
      deductible: policy.deductible || '',
      start_date: policy.start_date ? String(policy.start_date).slice(0,10) : '',
      end_date: policy.expiry_date ? String(policy.expiry_date).slice(0,10) : '',
      contact_number: policy.contact_number || '',
      contact_country_code: policy.contact_country_code || 'IN',
      // Property insurance fields
      property_address: policy.property_address || '',
      contents_list: policy.contents_list || '',
      // Home Insurance specific fields
      building_sum_insured: String(policy.building_sum_insured || ''),
      contents_sum_insured: String(policy.contents_sum_insured || ''),
      construction_type: policy.construction_type || '',
      year_built: policy.year_built || '',
      // Office/Commercial Property specific fields
      company_name: policy.company_name || '',
      // Fire Insurance specific fields
      coverage_details: policy.coverage_details || '',
      // Shop Insurance specific fields
      business_name: policy.business_name || '',
      shop_address: policy.shop_address || '',
      business_interruption_cover: policy.business_interruption_cover || '',
      // Electronics/Gadget Insurance specific fields
      owner_name: policy.owner_name || '',
      item_description: policy.item_description || '',
      brand: policy.brand || '',
      model: policy.model || '',
      serial_number: policy.serial_number || '',
      purchase_date: policy.purchase_date ? String(policy.purchase_date).slice(0,10) : '',
      coverage_period: policy.coverage_period || '',
      continueStatus: policy.continue_status || 'Active',
    });
    
    // Set these AFTER formData to avoid race conditions
    setActiveTab('add');
    setStep(3);
  };

  const handleDelete = async (policy) => {
    if (!isAdmin()) return; // safety guard — UI should already hide the button
    setDeleteConfirm(policy);
  };

  const confirmDelete = async () => {
    if (!deleteConfirm) return;
    const policy = deleteConfirm;
    setDeleteConfirm(null);
    try {
      await policyService.deletePolicy(policy.id);
      notify.success('Policy and all related payment records deleted successfully!');
      try { localStorage.setItem('dashboardRefreshAt', String(Date.now())); } catch {}
      await loadData();
    } catch (error) {
      console.error('Error deleting policy:', error);
      notify.error(error.response?.data?.error || 'Error deleting policy');
    }
  };

  const handleGenerateRefNumber = () => {
    const refNumber = generateSeplReferenceNumber();
    setFormData({ ...formData, policyNumber: refNumber });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const sumInsuredFallback =
      formData.sumInsured ||
      formData.insurable_value ||
      ((formData.building_sum_insured || formData.contents_sum_insured)
        ? (Number(formData.building_sum_insured || 0) + Number(formData.contents_sum_insured || 0))
        : '');
    const payload = {
      userId: isAdmin() ? formData.userId : undefined,
      insurerName: formData.insurerName,
      policyType: formData.policyType,
      subCategory: formData.subCategory,
      agencyName: formData.agencyName,
      agentName: formData.agentName,
      agentCountryCode: formData.agentCountryCode,
      agentNumber: formData.agentNumber,
      agentEmail: formData.agentEmail,
      policyHolderName: formData.policyHolderName,
      dateOfBirth: formData.dateOfBirth,
      gender: formData.gender,
      nomineeName: formData.nomineeName,
      relationshipWithNominee: formData.relationshipWithNominee,
      policyStatus: formData.policyStatus,
      paymentMethod: formData.paymentMethod,
      documents: null,
      policyNumber: formData.policyNumber,
      sumInsured: sumInsuredFallback,
      premiumAmount: formData.premiumAmount,
      riskCoverage: formData.riskCoverage,
      refundabilityType: formData.refundabilityType,
      premiumFrequency: formData.premiumFrequency,
      // Motor insurance uses start_date/end_date, others use startDate/expiryDate
      startDate: formData.policyType === 'Motor Insurance' 
        ? (formData.start_date || formData.startDate)
        : (formData.startDate || formData.start_date),
      expiryDate: formData.policyType === 'Motor Insurance'
        ? (formData.end_date || formData.expiryDate)
        : (formData.expiryDate || formData.end_date),
      // Motor insurance fields
      vehicle_make: formData.vehicle_make,
      vehicle_model: formData.vehicle_model,
      registration_number: formData.registration_number,
      chassis_number: formData.chassis_number,
      engine_number: formData.engine_number,
      manufacture_year: formData.manufacture_year,
      registration_date: formData.registration_date,
      insurable_value: formData.insurable_value,
      own_damage_cover: formData.own_damage_cover,
      third_party_cover: formData.third_party_cover,
      vehicle_type: formData.vehicle_type,
      vehicle_details: formData.vehicle_details,
      third_party_limit: formData.third_party_limit,
      deductible: formData.deductible,
      contact_number: formData.contact_number,
      contact_country_code: formData.contact_country_code,
      // Property insurance fields
      property_address: formData.property_address,
      contents_list: formData.contents_list,
      // Home Insurance specific fields
      building_sum_insured: formData.building_sum_insured,
      contents_sum_insured: formData.contents_sum_insured,
      construction_type: formData.construction_type,
      year_built: formData.year_built,
      // Office/Commercial Property specific fields
      company_name: formData.company_name,
      // Fire Insurance specific fields
      coverage_details: formData.coverage_details,
      // Shop Insurance specific fields
      business_name: formData.business_name,
      shop_address: formData.shop_address,
      business_interruption_cover: formData.business_interruption_cover,
      // Electronics/Gadget Insurance specific fields
      owner_name: formData.owner_name,
      item_description: formData.item_description,
      brand: formData.brand,
      model: formData.model,
      serial_number: formData.serial_number,
      purchase_date: formData.purchase_date,
      coverage_period: formData.coverage_period,
      continueStatus: formData.continueStatus || 'Active'
    };

    try {
      console.log('=== POLICY SAVE DEBUG ===');
      console.log('Editing policy:', editingPolicy?.id);
      console.log('Payload being sent:', JSON.stringify(payload, null, 2));
      console.log('Form data state:', JSON.stringify(formData, null, 2));
      
      if (editingPolicy) {
        await policyService.updatePolicy(editingPolicy.id, payload);
        notify.success('Policy updated successfully!');
      } else {
        await policyService.createPolicy(payload);
        notify.success('Policy created successfully!');
      }
      resetForm();
      setActiveTab('list');
      await loadData();
    } catch (error) {
      console.error('Error saving policy:', error);
      notify.error(error.response?.data?.error || 'Error saving policy');
    }
  };

  const filteredPolicies = policies.filter((p, index) => {
    const q = searchTerm.toLowerCase();
    const matchesSearch = (
      String(index + 1).includes(q) ||
      p.policy_number?.toLowerCase().includes(q) ||
      p.policy_type?.toLowerCase().includes(q) ||
      p.insurer_name?.toLowerCase().includes(q) ||
      p.sub_category?.toLowerCase().includes(q)
    );

    // If user filters are active, only show policies for selected users
    if (selectedUsers.length > 0) {
      const matchesUser = selectedUsers.includes(p.user_id);
      if (!matchesUser) return false;
    }

    // If make filters are active, only show policies for selected makes
    if (selectedMakes.length > 0) {
      const matchesMake = selectedMakes.includes(p.vehicle_make);
      if (!matchesMake) return false;
    }

    return matchesSearch;
  });

  return (
    <Layout>
      <div className="flex justify-between items-center mb-6 animate-slideDown">
        <div>          <button
          onClick={() => navigate('/dashboard', { state: { dashboardFilter } })}
            className="flex items-center text-blue-600 hover:text-blue-700 mb-3 font-semibold transition-colors"
          >
            <FaArrowLeft className="mr-2" />
            Back to Dashboard
          </button>          <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">Insurance Policies</h1>
          <p className="text-gray-600 mt-2 text-lg">
            {showInactiveOnly
              ? 'Showing only inactive / expired policies from dashboard stats.'
              : "Manage and track your family's insurance policies."}
          </p>
        </div>
      </div>

      <div className="card mb-4 animate-slideUp">
        <div className="flex gap-2">
          <button className={`btn ${activeTab==='list'?'btn-primary':'btn-secondary'}`} onClick={()=>setActiveTab('list')}>My Policies</button>
          <button className={`btn ${activeTab==='add'?'btn-primary':'btn-secondary'}`} onClick={()=>{setActiveTab('add'); setStep(1);}}>Add Policy</button>
        </div>
      </div>

      {activeTab === 'list' && (
        <div className="space-y-4">
          <div className="card">
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <FaSearch className="absolute left-3 top-3 text-gray-400" />
                <input type="text" placeholder="Search policies..." value={searchTerm} onChange={(e)=>setSearchTerm(e.target.value)} className="input pl-10 w-full" />
              </div>
              {(makeStats.length > 0 || (isAdmin() && userStats.length > 0)) && (
                <div className="relative">
                  <button
                    onClick={() => setShowFilterDropdown(!showFilterDropdown)}
                    className={`flex items-center gap-2 px-4 py-2 rounded-lg border-2 transition-all ${
                      showFilterDropdown
                        ? 'border-blue-500 bg-blue-50'
                        : selectedUsers.length > 0 || selectedMakes.length > 0
                        ? 'border-blue-400 bg-blue-100'
                        : 'border-gray-200 bg-white hover:border-gray-300'
                    }`}
                  >
                    <FaFilter className="text-gray-700" />
                    <span className="text-sm font-medium text-gray-700">
                      {selectedUsers.length + selectedMakes.length > 0 ? `${selectedUsers.length + selectedMakes.length} Filter${selectedUsers.length + selectedMakes.length !== 1 ? 's' : ''}` : 'Filter'}
                    </span>
                  </button>

                  {showFilterDropdown && (
                    <div className="absolute right-0 mt-2 w-72 bg-white border-2 border-gray-200 rounded-lg shadow-xl z-50 animate-slideDown">
                      <div className="p-4 max-h-96 overflow-y-auto">
                        {userStats.length > 0 && (
                          <>
                            <h3 className="text-sm font-semibold text-gray-700 mb-3">Filter by User</h3>
                            <div className="space-y-2 mb-4">
                              {userStats.map((user) => (
                                <label key={user.userId} className="flex items-center gap-3 p-2 rounded-lg hover:bg-gray-50 cursor-pointer transition-colors">
                                  <input
                                    type="checkbox"
                                    checked={selectedUsers.includes(user.userId)}
                                    onChange={(e) => {
                                      if (e.target.checked) {
                                        setSelectedUsers([...selectedUsers, user.userId]);
                                      } else {
                                        setSelectedUsers(selectedUsers.filter(id => id !== user.userId));
                                      }
                                    }}
                                    className="w-4 h-4 text-blue-600 rounded focus:ring-2 focus:ring-blue-500 cursor-pointer"
                                  />
                                  <div className="flex-1 min-w-0">
                                    <div className="text-sm font-medium text-gray-900 truncate">{user.name}</div>
                                    <div className="text-xs text-gray-500">{user.totalPolicies} policies</div>
                                  </div>
                                </label>
                              ))}
                            </div>
                          </>
                        )}
                        {makeStats.length > 0 && (
                          <>
                            <h3 className="text-sm font-semibold text-gray-700 mb-3">Filter by Make</h3>
                            <div className="space-y-2 mb-4">
                              {makeStats.map((makeItem) => (
                                <label key={makeItem.make} className="flex items-center gap-3 p-2 rounded-lg hover:bg-gray-50 cursor-pointer transition-colors">
                                  <input
                                    type="checkbox"
                                    checked={selectedMakes.includes(makeItem.make)}
                                    onChange={(e) => {
                                      if (e.target.checked) {
                                        setSelectedMakes([...selectedMakes, makeItem.make]);
                                      } else {
                                        setSelectedMakes(selectedMakes.filter(make => make !== makeItem.make));
                                      }
                                    }}
                                    className="w-4 h-4 text-blue-600 rounded focus:ring-2 focus:ring-blue-500 cursor-pointer"
                                  />
                                  <div className="flex-1 min-w-0">
                                    <div className="text-sm font-medium text-gray-900 truncate">{makeItem.make}</div>
                                    <div className="text-xs text-gray-500">{makeItem.totalPolicies} policies</div>
                                  </div>
                                </label>
                              ))}
                            </div>
                          </>
                        )}
                        {(selectedUsers.length > 0 || selectedMakes.length > 0) && (
                          <button
                            onClick={() => {
                              setSelectedUsers([]);
                              setSelectedMakes([]);
                            }}
                            className="mt-3 w-full text-sm px-3 py-2 bg-blue-100 text-blue-700 rounded hover:bg-blue-200 transition-colors font-medium"
                          >
                            Clear All Filters
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Sr No</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Policy Number</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Insurer Name</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Policy Type</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Sub-Category</th>
                    {isAdmin() && (
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Member</th>
                    )}
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Make</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Vehicle Model</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Sum Insured (INR)</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">End Date</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Continue Status</th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Actions</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {filteredPolicies.map((policy, index) => {
                    // Handle both expiry_date (regular) and end_date (motor) fields
                    const dateToCheck = policy.expiry_date || policy.end_date;
                    const expiryMeta = getExpiryStatus(dateToCheck);
                    const statusLabel = expiryMeta.status;
                    const badgeClass = expiryMeta.status === 'expired'
                      ? 'bg-red-100 text-red-800'
                      : expiryMeta.status === 'expiring-soon' || expiryMeta.status === 'due-soon'
                        ? 'bg-yellow-100 text-yellow-800'
                        : 'bg-green-100 text-green-800';

                    return (
                      <tr key={policy.id} className={highlightPolicyId === policy.id ? 'bg-yellow-50' : ''}>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 font-semibold">{index + 1}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{formatPolicyNumberWithVehicle(policy)}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{policy.insurer_name || '-'}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{policy.policy_type || '-'}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{policy.sub_category || '-'}</td>
                        {isAdmin() && (
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                            {formatUserDisplayName(((policy.first_name || '') + ' ' + (policy.last_name || '')).trim() || policy.policy_holder_name || '-')}
                          </td>
                        )}
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{policy.vehicle_make || '-'}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{policy.vehicle_model || '-'}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{formatCurrency(policy.sum_insured)}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{policy.expiry_date ? formatDate(policy.expiry_date) : '-'}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm">
                          <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${badgeClass}`}>
                            {statusLabel.replace('-', ' ')}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm">
                          <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${policy.continue_status === 'Inactive' ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`}>
                            {policy.continue_status || 'Active'}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                          <button className="btn btn-secondary mr-2" onClick={() => handleEdit(policy)}>
                            <FaEdit />
                          </button>
                          {isAdmin() && (
                            <button className="btn btn-danger" onClick={() => handleDelete(policy)} title="Delete policy">
                              <FaTrash />
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                  {filteredPolicies.length === 0 && (
                    <tr>1 : 10
                      <td className="px-6 py-4 text-center text-sm text-gray-500" colSpan={isAdmin() ? 13 : 12}>No policies found</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            </div>
              </div>
          )}

              {activeTab === 'add' && (
        <div className="card space-y-6">
          {/* Stepper */}
          <div className="flex items-center gap-3">
            {[1,2,3].map(s => (
              <div key={s} className={`flex-1 h-2 rounded ${step>=s ? 'bg-blue-600' : 'bg-gray-200'}`}></div>
            ))}
          </div>

          {step === 1 && (
            <div className="space-y-6 animate-fadeIn">
              <h3 className="text-2xl font-bold text-gray-900">Step 1: Select Insurance Category</h3>
              <p className="text-gray-600">Choose the type of insurance policy you want to add</p>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {categories.map((cat, idx) => (
                  <button
                    type="button"
                    key={cat.id}
                    className={`card text-left transition-all duration-300 hover:shadow-lg hover:scale-105 cursor-pointer ${
                      formData.policyType===cat.name 
                        ? 'ring-2 ring-blue-600 bg-blue-50 shadow-md' 
                        : 'hover:border-blue-300'
                    }`}
                    style={{
                      animation: `slideUp 0.5s ease-out ${idx * 0.1}s both`
                    }}
                    onClick={() => handleCategorySelect(cat.name)}
                  >
                    <div className="font-semibold text-gray-900">{cat.name}</div>
                    <div className="text-xs text-gray-500 mt-2">{cat.subcategories?.length || 0} options available</div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-6 animate-fadeIn">
              <h3 className="text-2xl font-bold text-gray-900">Step 2: Select Sub-Category</h3>
              <p className="text-gray-600">Choose the specific type within {formData.policyType}</p>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {subcategories.map((sub, idx) => (
                  <button
                    type="button"
                    key={sub.id}
                    className={`card text-left transition-all duration-300 hover:shadow-lg hover:scale-105 cursor-pointer ${
                      formData.subCategory===sub.name 
                        ? 'ring-2 ring-blue-600 bg-blue-50 shadow-md' 
                        : 'hover:border-blue-300'
                    }`}
                    style={{
                      animation: `slideUp 0.5s ease-out ${idx * 0.1}s both`
                    }}
                    onClick={() => handleSubcategorySelect(sub.name)}
                  >
                    <div className="font-semibold text-gray-900">{sub.name}</div>
                    {sub.description && <div className="text-xs text-gray-500 mt-2">{sub.description}</div>}
                  </button>
                ))}
              </div>
              <div className="flex justify-start pt-4">
                <button className="btn bg-gray-300 text-gray-900 hover:bg-gray-400" type="button" onClick={()=>setStep(1)}>Back</button>
              </div>
            </div>
          )}

          {step === 3 && (
            <form onSubmit={handleSubmit} className="space-y-6 animate-fadeIn">
              <h3 className="text-2xl font-bold text-gray-900">Step 3: Policy Details</h3>
              <p className="text-gray-600">Enter the complete information for your {formData.policyType} - {formData.subCategory} policy</p>
              
              {isAdmin() && (
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 animate-slideDown">
                  <label className="block text-sm font-semibold text-blue-900 mb-2">Select Member</label>
                  <Select
                    options={users.map(u => ({ value: u.id, label: formatUserDisplayName((u.full_name || `${u.first_name || ''} ${u.last_name || ''}`.trim()) || u.email) }))}
                    value={formData.userId ? (() => { const u = users.find(u => u.id === parseInt(formData.userId)); return u ? { value: formData.userId, label: formatUserDisplayName((u.full_name || `${u.first_name || ''} ${u.last_name || ''}`.trim()) || u.email) } : null; })() : null}
                    onChange={(option) => {
                      const selectedId = option?.value || '';
                      const u = users.find(us => us.id === parseInt(selectedId));
                      setFormData({
                        ...formData,
                        userId: selectedId,
                        policyHolderName: u ? (u.full_name || `${u.first_name || ''} ${u.last_name || ''}`.trim()) : formData.policyHolderName,
                        dateOfBirth: u && u.date_of_birth ? String(u.date_of_birth).split('T')[0] : formData.dateOfBirth,
                        gender: u && u.gender ? u.gender : formData.gender,
                      });
                    }}
                    placeholder="Search and select member..."
                    isClearable
                    isSearchable
                    menuPortalTarget={document.body}
                    styles={{
                      control: (base) => ({
                        ...base,
                        borderRadius: '0.5rem',
                        borderColor: '#d1d5db',
                        padding: '0.25rem',
                        backgroundColor: 'white'
                      }),
                      menuPortal: (base) => ({
                        ...base,
                        zIndex: 99999
                      }),
                      menu: (base) => ({
                        ...base,
                        backgroundColor: 'white',
                        boxShadow: '0 10px 25px rgba(0,0,0,0.2)',
                        border: '1px solid #e5e7eb'
                      }),
                      menuList: (base) => ({
                        ...base,
                        backgroundColor: 'white'
                      }),
                      option: (base, state) => ({
                        ...base,
                        backgroundColor: state.isSelected ? '#3b82f6' : state.isFocused ? '#dbeafe' : 'white',
                        color: state.isSelected ? 'white' : '#1f2937',
                        cursor: 'pointer',
                        fontWeight: state.isSelected ? '600' : '400',
                        ':active': {
                          backgroundColor: '#3b82f6'
                        }
                      }),
                      singleValue: (base) => ({
                        ...base,
                        color: '#1f2937'
                      })
                    }}
                    required
                  />
                </div>
              )}

              {/* Motor Insurance Form */}
              {formData.policyType === 'Motor Insurance' ? (
                <div className="space-y-6">
                  <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 animate-slideDown">
                    <h4 className="font-semibold text-amber-900 mb-2">Vehicle Information</h4>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                    <div className="form-group animate-slideDown" style={{animationDelay: '0s'}}>
                      <label className="block text-sm font-semibold text-gray-800 mb-2">Policy Type *</label>
                      <select 
                        className="input transition-all focus:ring-2 focus:ring-blue-500" 
                        value={formData.refundabilityType} 
                        onChange={(e)=>setFormData({ ...formData, refundabilityType: e.target.value })} 
                        required
                      >
                        <option value="">Select Policy Type</option>
                        <option value="Refundable">Refundable</option>
                        <option value="Non-Refundable">Non-Refundable</option>
                      </select>
                    </div>
                    
                    <div className="form-group animate-slideDown" style={{animationDelay: '0.05s'}}>
                      <label className="block text-sm font-semibold text-gray-800 mb-2">Policy Number *</label>
                      <div className="flex gap-2">
                        <input className="input transition-all focus:ring-2 focus:ring-blue-500 flex-1" value={formData.policyNumber} onChange={(e)=>setFormData({ ...formData, policyNumber: e.target.value })} placeholder="Enter or generate SEPL reference number" />
                        <button type="button" onClick={handleGenerateRefNumber} className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium text-sm">Generate</button>
                      </div>
                    </div>
                    
                    <div className="form-group animate-slideDown" style={{animationDelay: '0.1s'}}>
                      <label className="block text-sm font-semibold text-gray-800 mb-2">Insurer Name *</label>
                      <Select
                        options={insurers.map(i => ({ value: i.name, label: i.name }))}
                        value={formData.insurerName ? { value: formData.insurerName, label: formData.insurerName } : null}
                        onChange={(option) => setFormData({ ...formData, insurerName: option?.value || '' })}
                        placeholder="Select or type insurer..."
                        isClearable
                        isSearchable
                        menuPortalTarget={document.body}
                        styles={{
                          control: (base) => ({
                            ...base,
                            borderRadius: '0.5rem',
                            borderColor: '#d1d5db',
                            padding: '0.25rem',
                            backgroundColor: 'white'
                          }),
                          menuPortal: (base) => ({
                            ...base,
                            zIndex: 99999
                          }),
                          menu: (base) => ({
                            ...base,
                            backgroundColor: 'white',
                            boxShadow: '0 10px 25px rgba(0,0,0,0.2)',
                            border: '1px solid #e5e7eb'
                          }),
                          menuList: (base) => ({
                            ...base,
                            backgroundColor: 'white'
                          }),
                          option: (base, state) => ({
                            ...base,
                            backgroundColor: state.isSelected ? '#3b82f6' : state.isFocused ? '#dbeafe' : 'white',
                            color: state.isSelected ? 'white' : '#1f2937',
                            cursor: 'pointer',
                            fontWeight: state.isSelected ? '600' : '400',
                            ':active': {
                              backgroundColor: '#3b82f6'
                            }
                          }),
                          singleValue: (base) => ({
                            ...base,
                            color: '#1f2937'
                          })
                        }}
                        required
                      />
                    </div>
                    
                    <div className="form-group animate-slideDown" style={{animationDelay: '0.1s'}}>
                      <label className="block text-sm font-semibold text-gray-800 mb-2">Agency Name</label>
                      <Select
                        options={agencies.map(a => ({ value: a.id, label: a.name, data: a }))}
                        value={formData.agencyName ? (() => {
                          const agency = agencies.find(a => a.name === formData.agencyName);
                          return agency ? { value: agency.id, label: agency.name } : { value: formData.agencyName, label: formData.agencyName };
                        })() : null}
                        onChange={(option) => {
                          const agency = option?.data;
                          if (agency) {
                            setFormData({
                              ...formData,
                              agencyName: agency.name,
                              agentName: agency.agent_name || '',
                              agentCountryCode: agency.agent_country_code || 'IN',
                              agentNumber: agency.agent_number || '',
                              agentEmail: agency.agent_email || ''
                            });
                          } else {
                            setFormData({ ...formData, agencyName: '' });
                          }
                        }}
                        placeholder="Select agency..."
                        isClearable
                        isSearchable
                        menuPortalTarget={document.body}
                        styles={{
                          control: (base) => ({
                            ...base,
                            borderRadius: '0.5rem',
                            borderColor: '#d1d5db',
                            padding: '0.25rem',
                            backgroundColor: 'white'
                          }),
                          menuPortal: (base) => ({
                            ...base,
                            zIndex: 99999
                          }),
                          menu: (base) => ({
                            ...base,
                            backgroundColor: 'white',
                            boxShadow: '0 10px 25px rgba(0,0,0,0.2)',
                            border: '1px solid #e5e7eb'
                          }),
                          menuList: (base) => ({
                            ...base,
                            backgroundColor: 'white'
                          }),
                          option: (base, state) => ({
                            ...base,
                            backgroundColor: state.isSelected ? '#3b82f6' : state.isFocused ? '#dbeafe' : 'white',
                            color: state.isSelected ? 'white' : '#1f2937',
                            cursor: 'pointer',
                            fontWeight: state.isSelected ? '600' : '400',
                            ':active': {
                              backgroundColor: '#3b82f6'
                            }
                          }),
                          singleValue: (base) => ({
                            ...base,
                            color: '#1f2937'
                          })
                        }}
                      />
                    </div>
                    
                    <div className="form-group animate-slideDown" style={{animationDelay: '0.12s'}}>
                      <label className="block text-sm font-semibold text-gray-800 mb-2">Sub-Category *</label>
                      <Select
                        options={(subcategories || []).map(sub => ({ value: sub.name, label: sub.name }))}
                        value={formData.subCategory ? { value: formData.subCategory, label: formData.subCategory } : null}
                        onChange={(option) => setFormData({ ...formData, subCategory: option?.value || '' })}
                        placeholder="Select Sub-Category"
                        isClearable
                        isSearchable
                        menuPortalTarget={document.body}
                        styles={{
                          control: (base) => ({
                            ...base,
                            borderRadius: '0.5rem',
                            borderColor: '#d1d5db',
                            padding: '0.25rem',
                            backgroundColor: 'white'
                          }),
                          menuPortal: (base) => ({
                            ...base,
                            zIndex: 9999,
                            backgroundColor: 'white',
                            boxShadow: '0 10px 25px rgba(0,0,0,0.2)',
                            border: '1px solid #e5e7eb'
                          }),
                          menuList: (base) => ({
                            ...base,
                            backgroundColor: 'white'
                          }),
                          option: (base, state) => ({
                            ...base,
                            backgroundColor: state.isSelected ? '#3b82f6' : state.isFocused ? '#dbeafe' : 'white',
                            color: state.isSelected ? 'white' : '#1f2937',
                            cursor: 'pointer',
                            fontWeight: state.isSelected ? '600' : '400',
                            ':active': {
                              backgroundColor: '#3b82f6'
                            }
                          }),
                          singleValue: (base) => ({
                            ...base,
                            color: '#1f2937'
                          })
                        }}
                        required
                      />
                    </div>

                    {/* Agent Details - Auto-filled from Agency */}
                    <div className="form-group animate-slideDown" style={{animationDelay: '0.15s'}}>
                      <label className="block text-sm font-semibold text-gray-800 mb-2">Agent Name</label>
                      <input className="input transition-all focus:ring-2 focus:ring-blue-500 bg-gray-50" value={formData.agentName} disabled />
                    </div>

                    <div className="form-group animate-slideDown" style={{animationDelay: '0.18s'}}>
                      <label className="block text-sm font-semibold text-gray-800 mb-2">Agent Country Code</label>
                      <select className="input transition-all focus:ring-2 focus:ring-blue-500 bg-gray-50" value={formData.agentCountryCode} disabled>
                        {getCountryCodes().map(c => (
                          <option key={c.code} value={c.code}>{c.display}</option>
                        ))}
                      </select>
                    </div>

                    <div className="form-group animate-slideDown" style={{animationDelay: '0.2s'}}>
                      <label className="block text-sm font-semibold text-gray-800 mb-2">Agent Number</label>
                      <input className="input transition-all focus:ring-2 focus:ring-blue-500 bg-gray-50" value={formData.agentNumber} disabled />
                    </div>

                    <div className="form-group animate-slideDown" style={{animationDelay: '0.22s'}}>
                      <label className="block text-sm font-semibold text-gray-800 mb-2">Agent Email</label>
                      <input className="input transition-all focus:ring-2 focus:ring-blue-500 bg-gray-50" value={formData.agentEmail} disabled />
                    </div>

                    <div className="form-group animate-slideDown" style={{animationDelay: '0.24s'}}>
                      <label className="block text-sm font-semibold text-gray-800 mb-2">Policy Holder Name *</label>
                      <input className="input transition-all focus:ring-2 focus:ring-blue-500" value={formData.policyHolderName} onChange={(e)=>setFormData({ ...formData, policyHolderName: e.target.value })} required />
                    </div>
                    
                    <div className="form-group animate-slideDown" style={{animationDelay: '0.2s'}}>
                      <label className="block text-sm font-semibold text-gray-800 mb-2">Vehicle Make *</label>
                      <input className="input transition-all focus:ring-2 focus:ring-blue-500" value={formData.vehicle_make} onChange={(e)=>setFormData({ ...formData, vehicle_make: e.target.value })} required />
                    </div>
                    
                    <div className="form-group animate-slideDown" style={{animationDelay: '0.25s'}}>
                      <label className="block text-sm font-semibold text-gray-800 mb-2">Vehicle Model *</label>
                      <input className="input transition-all focus:ring-2 focus:ring-blue-500" value={formData.vehicle_model} onChange={(e)=>setFormData({ ...formData, vehicle_model: e.target.value })} required />
                    </div>
                    
                    <div className="form-group animate-slideDown" style={{animationDelay: '0.3s'}}>
                      <label className="block text-sm font-semibold text-gray-800 mb-2">Registration Number *</label>
                      <input className="input transition-all focus:ring-2 focus:ring-blue-500 uppercase" value={formData.registration_number} onChange={(e)=>setFormData({ ...formData, registration_number: e.target.value.toUpperCase() })} required />
                    </div>
                    
                    <div className="form-group animate-slideDown" style={{animationDelay: '0.35s'}}>
                      <label className="block text-sm font-semibold text-gray-800 mb-2">Chassis Number *</label>
                      <input className="input transition-all focus:ring-2 focus:ring-blue-500 uppercase" value={formData.chassis_number} onChange={(e)=>setFormData({ ...formData, chassis_number: e.target.value.toUpperCase() })} required />
                    </div>
                    
                    <div className="form-group animate-slideDown" style={{animationDelay: '0.4s'}}>
                      <label className="block text-sm font-semibold text-gray-800 mb-2">Engine Number *</label>
                      <input className="input transition-all focus:ring-2 focus:ring-blue-500 uppercase" value={formData.engine_number} onChange={(e)=>setFormData({ ...formData, engine_number: e.target.value.toUpperCase() })} required />
                    </div>
                    
                    <div className="form-group animate-slideDown" style={{animationDelay: '0.45s'}}>
                      <label className="block text-sm font-semibold text-gray-800 mb-2">Manufacture Year *</label>
                      <input className="input transition-all focus:ring-2 focus:ring-blue-500" type="number" value={formData.manufacture_year} onChange={(e)=>setFormData({ ...formData, manufacture_year: e.target.value })} required />
                    </div>
                    
                    <div className="form-group animate-slideDown" style={{animationDelay: '0.5s'}}>
                      <label className="block text-sm font-semibold text-gray-800 mb-2">Registration Date *</label>
                      <input className="input transition-all focus:ring-2 focus:ring-blue-500" type="date" value={formData.registration_date} onChange={(e)=>setFormData({ ...formData, registration_date: e.target.value })} required />
                    </div>
                    
                    <div className="form-group animate-slideDown" style={{animationDelay: '0.55s'}}>
                      <label className="block text-sm font-semibold text-gray-800 mb-2">Insurable Value (₹) *</label>
                      <input className="input transition-all focus:ring-2 focus:ring-blue-500" type="number" value={formData.insurable_value} onChange={(e)=>setFormData({ ...formData, insurable_value: e.target.value })} required />
                    </div>
                    
                    <div className="form-group animate-slideDown" style={{animationDelay: '0.6s'}}>
                      <label className="block text-sm font-semibold text-gray-800 mb-2">Own Damage Cover</label>
                      <select className="input transition-all focus:ring-2 focus:ring-blue-500" value={formData.own_damage_cover} onChange={(e)=>setFormData({ ...formData, own_damage_cover: e.target.value })}>
                        <option value="">Select option</option>
                        <option value="Yes">Yes</option>
                        <option value="No">No</option>
                        <option value="Partial">Partial</option>
                      </select>
                    </div>
                    
                    <div className="form-group animate-slideDown" style={{animationDelay: '0.65s'}}>
                      <label className="block text-sm font-semibold text-gray-800 mb-2">Third Party Cover</label>
                      <select className="input transition-all focus:ring-2 focus:ring-blue-500" value={formData.third_party_cover} onChange={(e)=>setFormData({ ...formData, third_party_cover: e.target.value })}>
                        <option value="">Select option</option>
                        <option value="Yes">Yes</option>
                        <option value="No">No</option>
                      </select>
                    </div>
                    
                    <div className="form-group animate-slideDown" style={{animationDelay: '0.7s'}}>
                      <label className="block text-sm font-semibold text-gray-800 mb-2">Premium Amount (₹) *</label>
                      <input className="input transition-all focus:ring-2 focus:ring-blue-500" type="number" value={formData.premiumAmount} onChange={(e)=>setFormData({ ...formData, premiumAmount: e.target.value })} required />
                    </div>
                    
                    <div className="form-group animate-slideDown" style={{animationDelay: '0.71s'}}>
                      <label className="block text-sm font-semibold text-gray-800 mb-2">Risk Coverage</label>
                      <input className="input transition-all focus:ring-2 focus:ring-blue-500" type="number" value={formData.riskCoverage} onChange={(e)=>setFormData({ ...formData, riskCoverage: e.target.value })} placeholder="Enter risk coverage number" />
                    </div>
                    
                    <div className="form-group animate-slideDown" style={{animationDelay: '0.72s'}}>
                      <label className="block text-sm font-semibold text-gray-800 mb-2">Premium Frequency *</label>
                      <select className="input transition-all focus:ring-2 focus:ring-blue-500" value={formData.premiumFrequency} onChange={(e)=>setFormData({ ...formData, premiumFrequency: e.target.value })}>
                        <option value="monthly">Monthly</option>
                        <option value="quarterly">Quarterly</option>
                        <option value="yearly">Yearly</option>
                      </select>
                    </div>
                    
                    {/* Subcategory-specific Motor Fields */}
                    {(formData.subCategory === 'Commercial Vehicle Insurance' || !formData.subCategory) && formData.subCategory && (
                      <div className="form-group animate-slideDown" style={{animationDelay: '0.74s'}}>
                        <label className="block text-sm font-semibold text-gray-800 mb-2">Vehicle Type</label>
                        <select className="input transition-all focus:ring-2 focus:ring-blue-500" value={formData.vehicle_type} onChange={(e)=>setFormData({ ...formData, vehicle_type: e.target.value })}>
                          <option value="">Select vehicle type</option>
                          <option value="Truck">Truck</option>
                          <option value="Bus">Bus</option>
                          <option value="Tempo">Tempo</option>
                          <option value="Commercial Van">Commercial Van</option>
                          <option value="Taxi">Taxi</option>
                          <option value="Auto-Rickshaw">Auto-Rickshaw</option>
                          <option value="Other">Other</option>
                        </select>
                      </div>
                    )}
                    
                    {formData.subCategory === 'Third Party Only Insurance' && (
                      <>
                        <div className="form-group col-span-full animate-slideDown" style={{animationDelay: '0.74s'}}>
                          <label className="block text-sm font-semibold text-gray-800 mb-2">Vehicle Details</label>
                          <textarea 
                            className="input transition-all focus:ring-2 focus:ring-blue-500 min-h-[60px]" 
                            value={formData.vehicle_details} 
                            onChange={(e)=>setFormData({ ...formData, vehicle_details: e.target.value })} 
                            placeholder="Enter vehicle make, model, and registration details"
                          />
                        </div>
                        
                        <div className="form-group animate-slideDown" style={{animationDelay: '0.76s'}}>
                          <label className="block text-sm font-semibold text-gray-800 mb-2">Third Party Liability Limit</label>
                          <select className="input transition-all focus:ring-2 focus:ring-blue-500" value={formData.third_party_limit} onChange={(e)=>setFormData({ ...formData, third_party_limit: e.target.value })}>
                            <option value="">Select liability limit</option>
                            <option value="₹5 Lakhs">₹5 Lakhs</option>
                            <option value="₹10 Lakhs">₹10 Lakhs</option>
                            <option value="₹15 Lakhs">₹15 Lakhs</option>
                            <option value="₹20 Lakhs">₹20 Lakhs</option>
                            <option value="₹25 Lakhs">₹25 Lakhs</option>
                            <option value="₹50 Lakhs">₹50 Lakhs</option>
                          </select>
                        </div>
                      </>
                    )}
                    
                    {formData.subCategory === 'Comprehensive Insurance' && (
                      <div className="form-group animate-slideDown" style={{animationDelay: '0.74s'}}>
                        <label className="block text-sm font-semibold text-gray-800 mb-2">Deductible Amount</label>
                        <select className="input transition-all focus:ring-2 focus:ring-blue-500" value={formData.deductible} onChange={(e)=>setFormData({ ...formData, deductible: e.target.value })}>
                          <option value="">Select deductible</option>
                          <option value="₹0">₹0</option>
                          <option value="₹5000">₹5000</option>
                          <option value="₹10000">₹10000</option>
                          <option value="₹15000">₹15000</option>
                          <option value="₹20000">₹20000</option>
                        </select>
                      </div>
                    )}
                    
                    <div className="form-group animate-slideDown" style={{animationDelay: '0.75s'}}>
                      <label className="block text-sm font-semibold text-gray-800 mb-2">Start Date *</label>
                      <input className="input transition-all focus:ring-2 focus:ring-blue-500" type="date" value={formData.start_date} onChange={(e)=>setFormData({ ...formData, start_date: e.target.value })} required />
                    </div>
                    
                    <div className="form-group animate-slideDown" style={{animationDelay: '0.8s'}}>
                      <label className="block text-sm font-semibold text-gray-800 mb-2">End Date *</label>
                      <input className="input transition-all focus:ring-2 focus:ring-blue-500" type="date" value={formData.end_date} onChange={(e)=>setFormData({ ...formData, end_date: e.target.value })} required />
                    </div>
                    
                    <div className="form-group animate-slideDown" style={{animationDelay: '0.85s'}}>
                      <label className="block text-sm font-semibold text-gray-800 mb-2">Payment Method</label>
                      <input className="input transition-all focus:ring-2 focus:ring-blue-500" value={formData.paymentMethod} onChange={(e)=>setFormData({ ...formData, paymentMethod: e.target.value })} />
                    </div>
                    
                    <div className="form-group animate-slideDown" style={{animationDelay: '0.9s'}}>
                      <label className="block text-sm font-semibold text-gray-800 mb-2">Contact Country Code</label>
                      <select className="input transition-all focus:ring-2 focus:ring-blue-500" value={formData.contact_country_code} onChange={(e)=>{ setFormData({ ...formData, contact_country_code: e.target.value }); setPhoneError(''); }}>
                        {getCountryCodes().map(c => (
                          <option key={c.code} value={c.code}>{c.display}</option>
                        ))}
                      </select>
                    </div>
                    
                    <div className="form-group animate-slideDown" style={{animationDelay: '0.95s'}}>
                      <label className="block text-sm font-semibold text-gray-800 mb-2">Contact Number</label>
                      <input 
                        className="input transition-all focus:ring-2 focus:ring-blue-500" 
                        type="tel" 
                        placeholder="10-digit number" 
                        value={formData.contact_number} 
                        onChange={(e)=>{ setFormData({ ...formData, contact_number: e.target.value.replace(/\D/g, '') }); if(phoneError) setPhoneError(''); }} 
                        onBlur={()=>{ if(formData.contact_number) { const validation = validatePhoneNumber(formData.contact_country_code, formData.contact_number); if(!validation.valid) setPhoneError(validation.error); } }} 
                      />
                      {phoneError && <p className="text-red-500 text-xs mt-1 animate-fadeIn">{phoneError}</p>}
                    </div>
                    
                    <div className="form-group animate-slideDown" style={{animationDelay: '1s'}}>
                      <label className="block text-sm font-semibold text-gray-800 mb-2">Documents</label>
                      <input className="input transition-all focus:ring-2 focus:ring-blue-500" type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={(e)=>setFormData({ ...formData, documents: e.target.files?.[0] || null })} />
                    </div>
                  </div>
                </div>
              ) : formData.policyType === 'Property & Asset Insurance' && formData.subCategory === 'Home Insurance' ? (
                /* Home Insurance Specialized Form */
                <div className="space-y-6">
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 animate-slideDown">
                    <h4 className="font-semibold text-blue-900 mb-2">Home Insurance Details</h4>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                    <div className="form-group animate-slideDown" style={{animationDelay: '0s'}}>
                      <label className="block text-sm font-semibold text-gray-800 mb-2">Policy Type *</label>
                      <select 
                        className="input transition-all focus:ring-2 focus:ring-blue-500" 
                        value={formData.refundabilityType} 
                        onChange={(e)=>setFormData({ ...formData, refundabilityType: e.target.value })} 
                        required
                      >
                        <option value="">Select Policy Type</option>
                        <option value="Refundable">Refundable</option>
                        <option value="Non-Refundable">Non-Refundable</option>
                      </select>
                    </div>
                    
                    <div className="form-group animate-slideDown" style={{animationDelay: '0.05s'}}>
                      <label className="block text-sm font-semibold text-gray-800 mb-2">Policy Number *</label>
                      <input className="input transition-all focus:ring-2 focus:ring-blue-500" value={formData.policyNumber} onChange={(e)=>setFormData({ ...formData, policyNumber: e.target.value })} required />
                    </div>
                    
                    <div className="form-group animate-slideDown" style={{animationDelay: '0.1s'}}>
                      <label className="block text-sm font-semibold text-gray-800 mb-2">Insurer Name *</label>
                      <Select
                        options={insurers.map(i => ({ value: i.name, label: i.name }))}
                        value={formData.insurerName ? { value: formData.insurerName, label: formData.insurerName } : null}
                        onChange={(option) => setFormData({ ...formData, insurerName: option?.value || '' })}
                        placeholder="Select or type insurer..."
                        isClearable
                        isSearchable
                        menuPortalTarget={document.body}
                        styles={{
                          control: (base) => ({
                            ...base,
                            borderRadius: '0.5rem',
                            borderColor: '#d1d5db',
                            padding: '0.25rem',
                            backgroundColor: 'white'
                          }),
                          menuPortal: (base) => ({
                            ...base,
                            zIndex: 99999
                          }),
                          menu: (base) => ({
                            ...base,
                            backgroundColor: 'white',
                            boxShadow: '0 10px 25px rgba(0,0,0,0.2)',
                            border: '1px solid #e5e7eb'
                          }),
                          menuList: (base) => ({
                            ...base,
                            backgroundColor: 'white'
                          }),
                          option: (base, state) => ({
                            ...base,
                            backgroundColor: state.isSelected ? '#3b82f6' : state.isFocused ? '#dbeafe' : 'white',
                            color: state.isSelected ? 'white' : '#1f2937',
                            cursor: 'pointer',
                            fontWeight: state.isSelected ? '600' : '400',
                            ':active': {
                              backgroundColor: '#3b82f6'
                            }
                          }),
                          singleValue: (base) => ({
                            ...base,
                            color: '#1f2937'
                          })
                        }}
                        required
                      />
                    </div>
                    
                    <div className="form-group animate-slideDown" style={{animationDelay: '0.1s'}}>
                      <label className="block text-sm font-semibold text-gray-800 mb-2">Agency Name</label>
                      <Select
                        options={agencies.map(a => ({ value: a.id, label: a.name, data: a }))}
                        value={formData.agencyName ? (() => {
                          const agency = agencies.find(a => a.name === formData.agencyName);
                          return agency ? { value: agency.id, label: agency.name } : { value: formData.agencyName, label: formData.agencyName };
                        })() : null}
                        onChange={(option) => {
                          const agency = option?.data;
                          if (agency) {
                            setFormData({
                              ...formData,
                              agencyName: agency.name,
                              agentName: agency.agent_name || '',
                              agentCountryCode: agency.agent_country_code || 'IN',
                              agentNumber: agency.agent_number || '',
                              agentEmail: agency.agent_email || ''
                            });
                          } else {
                            setFormData({ ...formData, agencyName: '' });
                          }
                        }}
                        placeholder="Select agency..."
                        isClearable
                        isSearchable
                        menuPortalTarget={document.body}
                        styles={{
                          control: (base) => ({
                            ...base,
                            borderRadius: '0.5rem',
                            borderColor: '#d1d5db',
                            padding: '0.25rem',
                            backgroundColor: 'white'
                          }),
                          menuPortal: (base) => ({
                            ...base,
                            zIndex: 99999
                          }),
                          menu: (base) => ({
                            ...base,
                            backgroundColor: 'white',
                            boxShadow: '0 10px 25px rgba(0,0,0,0.2)',
                            border: '1px solid #e5e7eb'
                          }),
                          menuList: (base) => ({
                            ...base,
                            backgroundColor: 'white'
                          }),
                          option: (base, state) => ({
                            ...base,
                            backgroundColor: state.isSelected ? '#3b82f6' : state.isFocused ? '#dbeafe' : 'white',
                            color: state.isSelected ? 'white' : '#1f2937',
                            cursor: 'pointer',
                            fontWeight: state.isSelected ? '600' : '400',
                            ':active': {
                              backgroundColor: '#3b82f6'
                            }
                          }),
                          singleValue: (base) => ({
                            ...base,
                            color: '#1f2937'
                          })
                        }}
                      />
                    </div>
                    
                    <div className="form-group animate-slideDown" style={{animationDelay: '0.15s'}}>
                      <label className="block text-sm font-semibold text-gray-800 mb-2">Policy Holder Name *</label>
                      <input className="input transition-all focus:ring-2 focus:ring-blue-500" value={formData.policyHolderName} onChange={(e)=>setFormData({ ...formData, policyHolderName: e.target.value })} required />
                    </div>
                    
                    <div className="form-group col-span-full animate-slideDown" style={{animationDelay: '0.2s'}}>
                      <label className="block text-sm font-semibold text-gray-800 mb-2">Property Address *</label>
                      <textarea 
                        className="input transition-all focus:ring-2 focus:ring-blue-500 min-h-[80px]" 
                        value={formData.property_address} 
                        onChange={(e)=>setFormData({ ...formData, property_address: e.target.value })} 
                        placeholder="Enter complete property address"
                        required 
                      />
                    </div>
                    
                    <div className="form-group animate-slideDown" style={{animationDelay: '0.25s'}}>
                      <label className="block text-sm font-semibold text-gray-800 mb-2">Building Sum Insured (₹) *</label>
                      <input 
                        className="input transition-all focus:ring-2 focus:ring-blue-500" 
                        type="number" 
                        value={formData.building_sum_insured} 
                        onChange={(e)=>setFormData({ ...formData, building_sum_insured: e.target.value })} 
                        placeholder="Building coverage amount"
                        required 
                      />
                    </div>
                    
                    <div className="form-group animate-slideDown" style={{animationDelay: '0.3s'}}>
                      <label className="block text-sm font-semibold text-gray-800 mb-2">Contents Sum Insured (₹) *</label>
                      <input 
                        className="input transition-all focus:ring-2 focus:ring-blue-500" 
                        type="number" 
                        value={formData.contents_sum_insured} 
                        onChange={(e)=>setFormData({ ...formData, contents_sum_insured: e.target.value })} 
                        placeholder="Contents coverage amount"
                        required 
                      />
                    </div>
                    
                    <div className="form-group animate-slideDown" style={{animationDelay: '0.35s'}}>
                      <label className="block text-sm font-semibold text-gray-800 mb-2">Construction Type *</label>
                      <select className="input transition-all focus:ring-2 focus:ring-blue-500" value={formData.construction_type} onChange={(e)=>setFormData({ ...formData, construction_type: e.target.value })} required>
                        <option value="">Select construction type</option>
                        <option value="RCC">RCC (Reinforced Concrete)</option>
                        <option value="Brick">Brick</option>
                        <option value="Stone">Stone</option>
                        <option value="Wood">Wood</option>
                        <option value="Steel">Steel</option>
                      </select>
                    </div>
                    
                    <div className="form-group animate-slideDown" style={{animationDelay: '0.4s'}}>
                      <label className="block text-sm font-semibold text-gray-800 mb-2">Year Built *</label>
                      <input 
                        className="input transition-all focus:ring-2 focus:ring-blue-500" 
                        type="number" 
                        value={formData.year_built} 
                        onChange={(e)=>setFormData({ ...formData, year_built: e.target.value })} 
                        placeholder="e.g., 2020"
                        min="1900"
                        max={new Date().getFullYear()}
                        required 
                      />
                    </div>
                    
                    <div className="form-group animate-slideDown" style={{animationDelay: '0.45s'}}>
                      <label className="block text-sm font-semibold text-gray-800 mb-2">Premium Amount (₹) *</label>
                      <input 
                        className="input transition-all focus:ring-2 focus:ring-blue-500" 
                        type="number" 
                        value={formData.premiumAmount} 
                        onChange={(e)=>setFormData({ ...formData, premiumAmount: e.target.value })} 
                        required 
                      />
                    </div>
                    
                    <div className="form-group animate-slideDown" style={{animationDelay: '0.475s'}}>
                      <label className="block text-sm font-semibold text-gray-800 mb-2">Risk Coverage</label>
                      <input 
                        className="input transition-all focus:ring-2 focus:ring-blue-500" 
                        type="number" 
                        value={formData.riskCoverage} 
                        onChange={(e)=>setFormData({ ...formData, riskCoverage: e.target.value })} 
                        placeholder="Enter risk coverage number"
                      />
                    </div>
                    
                    <div className="form-group animate-slideDown" style={{animationDelay: '0.5s'}}>
                      <label className="block text-sm font-semibold text-gray-800 mb-2">Start Date *</label>
                      <input 
                        className="input transition-all focus:ring-2 focus:ring-blue-500" 
                        type="date" 
                        value={formData.startDate} 
                        onChange={(e)=>setFormData({ ...formData, startDate: e.target.value })} 
                        required 
                      />
                    </div>
                    
                    <div className="form-group animate-slideDown" style={{animationDelay: '0.55s'}}>
                      <label className="block text-sm font-semibold text-gray-800 mb-2">End Date *</label>
                      <input 
                        className="input transition-all focus:ring-2 focus:ring-blue-500" 
                        type="date" 
                        value={formData.expiryDate} 
                        onChange={(e)=>setFormData({ ...formData, expiryDate: e.target.value })} 
                        required 
                      />
                    </div>
                    
                    <div className="form-group animate-slideDown" style={{animationDelay: '0.6s'}}>
                      <label className="block text-sm font-semibold text-gray-800 mb-2">Country Code</label>
                      <select className="input transition-all focus:ring-2 focus:ring-blue-500" value={formData.contact_country_code} onChange={(e)=>{ setFormData({ ...formData, contact_country_code: e.target.value }); setPhoneError(''); }}>
                        {getCountryCodes().map(c => (
                          <option key={c.code} value={c.code}>{c.display}</option>
                        ))}
                      </select>
                    </div>
                    
                    <div className="form-group animate-slideDown" style={{animationDelay: '0.65s'}}>
                      <label className="block text-sm font-semibold text-gray-800 mb-2">Contact Number *</label>
                      <input 
                        className="input transition-all focus:ring-2 focus:ring-blue-500" 
                        type="tel" 
                        placeholder="10-digit number" 
                        value={formData.contact_number} 
                        onChange={(e)=>{ setFormData({ ...formData, contact_number: e.target.value.replace(/\D/g, '') }); if(phoneError) setPhoneError(''); }} 
                        onBlur={()=>{ if(formData.contact_number) { const validation = validatePhoneNumber(formData.contact_country_code, formData.contact_number); if(!validation.valid) setPhoneError(validation.error); } }} 
                        required
                      />
                      {phoneError && <p className="text-red-500 text-xs mt-1 animate-fadeIn">{phoneError}</p>}
                    </div>
                    
                    <div className="form-group animate-slideDown" style={{animationDelay: '0.7s'}}>
                      <label className="block text-sm font-semibold text-gray-800 mb-2">Documents</label>
                      <input className="input transition-all focus:ring-2 focus:ring-blue-500" type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={(e)=>setFormData({ ...formData, documents: e.target.files?.[0] || null })} />
                    </div>
                  </div>
                </div>
              ) : formData.policyType === 'Property & Asset Insurance' && formData.subCategory === 'Office/Commercial Property' ? (
                /* Office/Commercial Property Insurance Form */
                <div className="space-y-6">
                  <div className="bg-purple-50 border border-purple-200 rounded-lg p-4 animate-slideDown">
                    <h4 className="font-semibold text-purple-900 mb-2">Commercial Property Details</h4>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                    <div className="form-group animate-slideDown" style={{animationDelay: '0s'}}>
                      <label className="block text-sm font-semibold text-gray-800 mb-2">Policy Type *</label>
                      <select 
                        className="input transition-all focus:ring-2 focus:ring-blue-500" 
                        value={formData.refundabilityType} 
                        onChange={(e)=>setFormData({ ...formData, refundabilityType: e.target.value })} 
                        required
                      >
                        <option value="">Select Policy Type</option>
                        <option value="Refundable">Refundable</option>
                        <option value="Non-Refundable">Non-Refundable</option>
                      </select>
                    </div>
                    
                    <div className="form-group animate-slideDown" style={{animationDelay: '0.05s'}}>
                      <label className="block text-sm font-semibold text-gray-800 mb-2">Policy Number *</label>
                      <input className="input transition-all focus:ring-2 focus:ring-blue-500" value={formData.policyNumber} onChange={(e)=>setFormData({ ...formData, policyNumber: e.target.value })} required />
                    </div>
                    
                    <div className="form-group animate-slideDown" style={{animationDelay: '0.05s'}}>
                      <label className="block text-sm font-semibold text-gray-800 mb-2">Insurer Name *</label>
                      <Select
                        options={insurers.map(i => ({ value: i.name, label: i.name }))}
                        value={formData.insurerName ? { value: formData.insurerName, label: formData.insurerName } : null}
                        onChange={(option) => setFormData({ ...formData, insurerName: option?.value || '' })}
                        placeholder="Select or type insurer..."
                        isClearable
                        isSearchable
                        menuPortalTarget={document.body}
                        styles={{
                          control: (base) => ({
                            ...base,
                            borderRadius: '0.5rem',
                            borderColor: '#d1d5db',
                            padding: '0.25rem',
                            backgroundColor: 'white'
                          }),
                          menuPortal: (base) => ({
                            ...base,
                            zIndex: 99999
                          }),
                          menu: (base) => ({
                            ...base,
                            backgroundColor: 'white',
                            boxShadow: '0 10px 25px rgba(0,0,0,0.2)',
                            border: '1px solid #e5e7eb'
                          }),
                          menuList: (base) => ({
                            ...base,
                            backgroundColor: 'white'
                          }),
                          option: (base, state) => ({
                            ...base,
                            backgroundColor: state.isSelected ? '#3b82f6' : state.isFocused ? '#dbeafe' : 'white',
                            color: state.isSelected ? 'white' : '#1f2937',
                            cursor: 'pointer',
                            fontWeight: state.isSelected ? '600' : '400',
                            ':active': {
                              backgroundColor: '#3b82f6'
                            }
                          }),
                          singleValue: (base) => ({
                            ...base,
                            color: '#1f2937'
                          })
                        }}
                        required
                      />
                    </div>
                    
                    <div className="form-group animate-slideDown" style={{animationDelay: '0.1s'}}>
                      <label className="block text-sm font-semibold text-gray-800 mb-2">Agency Name</label>
                      <Select
                        options={agencies.map(a => ({ value: a.id, label: a.name, data: a }))}
                        value={formData.agencyName ? (() => {
                          const agency = agencies.find(a => a.name === formData.agencyName);
                          return agency ? { value: agency.id, label: agency.name } : { value: formData.agencyName, label: formData.agencyName };
                        })() : null}
                        onChange={(option) => {
                          const agency = option?.data;
                          if (agency) {
                            setFormData({
                              ...formData,
                              agencyName: agency.name,
                              agentName: agency.agent_name || '',
                              agentCountryCode: agency.agent_country_code || 'IN',
                              agentNumber: agency.agent_number || '',
                              agentEmail: agency.agent_email || ''
                            });
                          } else {
                            setFormData({ ...formData, agencyName: '' });
                          }
                        }}
                        placeholder="Select agency..."
                        isClearable
                        isSearchable
                        menuPortalTarget={document.body}
                        styles={{
                          control: (base) => ({
                            ...base,
                            borderRadius: '0.5rem',
                            borderColor: '#d1d5db',
                            padding: '0.25rem',
                            backgroundColor: 'white'
                          }),
                          menuPortal: (base) => ({
                            ...base,
                            zIndex: 99999
                          }),
                          menu: (base) => ({
                            ...base,
                            backgroundColor: 'white',
                            boxShadow: '0 10px 25px rgba(0,0,0,0.2)',
                            border: '1px solid #e5e7eb'
                          }),
                          menuList: (base) => ({
                            ...base,
                            backgroundColor: 'white'
                          }),
                          option: (base, state) => ({
                            ...base,
                            backgroundColor: state.isSelected ? '#3b82f6' : state.isFocused ? '#dbeafe' : 'white',
                            color: state.isSelected ? 'white' : '#1f2937',
                            cursor: 'pointer',
                            fontWeight: state.isSelected ? '600' : '400',
                            ':active': {
                              backgroundColor: '#3b82f6'
                            }
                          }),
                          singleValue: (base) => ({
                            ...base,
                            color: '#1f2937'
                          })
                        }}
                      />
                    </div>
                    
                    <div className="form-group animate-slideDown" style={{animationDelay: '0.15s'}}>
                      <label className="block text-sm font-semibold text-gray-800 mb-2">Company Name *</label>
                      <input className="input transition-all focus:ring-2 focus:ring-blue-500" value={formData.company_name} onChange={(e)=>setFormData({ ...formData, company_name: e.target.value })} required />
                    </div>
                    
                    <div className="form-group col-span-full animate-slideDown" style={{animationDelay: '0.2s'}}>
                      <label className="block text-sm font-semibold text-gray-800 mb-2">Property Address *</label>
                      <textarea 
                        className="input transition-all focus:ring-2 focus:ring-blue-500 min-h-[80px]" 
                        value={formData.property_address} 
                        onChange={(e)=>setFormData({ ...formData, property_address: e.target.value })} 
                        placeholder="Enter complete commercial property address"
                        required 
                      />
                    </div>
                    
                    <div className="form-group animate-slideDown" style={{animationDelay: '0.25s'}}>
                      <label className="block text-sm font-semibold text-gray-800 mb-2">Sum Insured (₹) *</label>
                      <input 
                        className="input transition-all focus:ring-2 focus:ring-blue-500" 
                        type="number" 
                        value={formData.sumInsured} 
                        onChange={(e)=>setFormData({ ...formData, sumInsured: e.target.value })} 
                        placeholder="Coverage amount"
                        required 
                      />
                    </div>
                    
                    <div className="form-group animate-slideDown" style={{animationDelay: '0.3s'}}>
                      <label className="block text-sm font-semibold text-gray-800 mb-2">Premium Amount (₹) *</label>
                      <input 
                        className="input transition-all focus:ring-2 focus:ring-blue-500" 
                        type="number" 
                        value={formData.premiumAmount} 
                        onChange={(e)=>setFormData({ ...formData, premiumAmount: e.target.value })} 
                        required 
                      />
                    </div>
                    
                    <div className="form-group animate-slideDown" style={{animationDelay: '0.325s'}}>
                      <label className="block text-sm font-semibold text-gray-800 mb-2">Risk Coverage</label>
                      <input 
                        className="input transition-all focus:ring-2 focus:ring-blue-500" 
                        type="text" 
                        value={formData.riskCoverage} 
                        onChange={(e)=>setFormData({ ...formData, riskCoverage: e.target.value })} 
                        placeholder="Enter risk coverage details"
                      />
                    </div>
                    
                    <div className="form-group animate-slideDown" style={{animationDelay: '0.35s'}}>
                      <label className="block text-sm font-semibold text-gray-800 mb-2">Start Date *</label>
                      <input 
                        className="input transition-all focus:ring-2 focus:ring-blue-500" 
                        type="date" 
                        value={formData.startDate} 
                        onChange={(e)=>setFormData({ ...formData, startDate: e.target.value })} 
                        required 
                      />
                    </div>
                    
                    <div className="form-group animate-slideDown" style={{animationDelay: '0.4s'}}>
                      <label className="block text-sm font-semibold text-gray-800 mb-2">End Date *</label>
                      <input 
                        className="input transition-all focus:ring-2 focus:ring-blue-500" 
                        type="date" 
                        value={formData.expiryDate} 
                        onChange={(e)=>setFormData({ ...formData, expiryDate: e.target.value })} 
                        required 
                      />
                    </div>
                    
                    <div className="form-group animate-slideDown" style={{animationDelay: '0.45s'}}>
                      <label className="block text-sm font-semibold text-gray-800 mb-2">Country Code</label>
                      <select className="input transition-all focus:ring-2 focus:ring-blue-500" value={formData.contact_country_code} onChange={(e)=>{ setFormData({ ...formData, contact_country_code: e.target.value }); setPhoneError(''); }}>
                        {getCountryCodes().map(c => (
                          <option key={c.code} value={c.code}>{c.display}</option>
                        ))}
                      </select>
                    </div>
                    
                    <div className="form-group animate-slideDown" style={{animationDelay: '0.5s'}}>
                      <label className="block text-sm font-semibold text-gray-800 mb-2">Contact Number *</label>
                      <input 
                        className="input transition-all focus:ring-2 focus:ring-blue-500" 
                        type="tel" 
                        placeholder="10-digit number" 
                        value={formData.contact_number} 
                        onChange={(e)=>{ setFormData({ ...formData, contact_number: e.target.value.replace(/\D/g, '') }); if(phoneError) setPhoneError(''); }} 
                        onBlur={()=>{ if(formData.contact_number) { const validation = validatePhoneNumber(formData.contact_country_code, formData.contact_number); if(!validation.valid) setPhoneError(validation.error); } }} 
                        required
                      />
                      {phoneError && <p className="text-red-500 text-xs mt-1 animate-fadeIn">{phoneError}</p>}
                    </div>
                    
                    <div className="form-group animate-slideDown" style={{animationDelay: '0.55s'}}>
                      <label className="block text-sm font-semibold text-gray-800 mb-2">Documents</label>
                      <input className="input transition-all focus:ring-2 focus:ring-blue-500" type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={(e)=>setFormData({ ...formData, documents: e.target.files?.[0] || null })} />
                    </div>
                  </div>
                </div>
              ) : formData.policyType === 'Property & Asset Insurance' && formData.subCategory === 'Fire Insurance' ? (
                /* Fire Insurance Form */
                <div className="space-y-6">
                  <div className="bg-orange-50 border border-orange-200 rounded-lg p-4 animate-slideDown">
                    <h4 className="font-semibold text-orange-900 mb-2">Fire Insurance Details</h4>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                    <div className="form-group animate-slideDown" style={{animationDelay: '0s'}}>
                      <label className="block text-sm font-semibold text-gray-800 mb-2">Policy Type *</label>
                      <select 
                        className="input transition-all focus:ring-2 focus:ring-blue-500" 
                        value={formData.refundabilityType} 
                        onChange={(e)=>setFormData({ ...formData, refundabilityType: e.target.value })} 
                        required
                      >
                        <option value="">Select Policy Type</option>
                        <option value="Refundable">Refundable</option>
                        <option value="Non-Refundable">Non-Refundable</option>
                      </select>
                    </div>
                    
                    <div className="form-group animate-slideDown" style={{animationDelay: '0.05s'}}>
                      <label className="block text-sm font-semibold text-gray-800 mb-2">Policy Number *</label>
                      <input className="input transition-all focus:ring-2 focus:ring-blue-500" value={formData.policyNumber} onChange={(e)=>setFormData({ ...formData, policyNumber: e.target.value })} required />
                    </div>
                    
                    <div className="form-group animate-slideDown" style={{animationDelay: '0.1s'}}>
                      <label className="block text-sm font-semibold text-gray-800 mb-2">Insurer Name *</label>
                      <Select
                        options={insurers.map(i => ({ value: i.name, label: i.name }))}
                        value={formData.insurerName ? { value: formData.insurerName, label: formData.insurerName } : null}
                        onChange={(option) => setFormData({ ...formData, insurerName: option?.value || '' })}
                        placeholder="Select or type insurer..."
                        isClearable
                        isSearchable
                        menuPortalTarget={document.body}
                        styles={{
                          control: (base) => ({
                            ...base,
                            borderRadius: '0.5rem',
                            borderColor: '#d1d5db',
                            padding: '0.25rem',
                            backgroundColor: 'white'
                          }),
                          menuPortal: (base) => ({
                            ...base,
                            zIndex: 99999
                          }),
                          menu: (base) => ({
                            ...base,
                            backgroundColor: 'white',
                            boxShadow: '0 10px 25px rgba(0,0,0,0.2)',
                            border: '1px solid #e5e7eb'
                          }),
                          menuList: (base) => ({
                            ...base,
                            backgroundColor: 'white'
                          }),
                          option: (base, state) => ({
                            ...base,
                            backgroundColor: state.isSelected ? '#3b82f6' : state.isFocused ? '#dbeafe' : 'white',
                            color: state.isSelected ? 'white' : '#1f2937',
                            cursor: 'pointer',
                            fontWeight: state.isSelected ? '600' : '400',
                            ':active': {
                              backgroundColor: '#3b82f6'
                            }
                          }),
                          singleValue: (base) => ({
                            ...base,
                            color: '#1f2937'
                          })
                        }}
                        required
                      />
                    </div>
                    
                    <div className="form-group animate-slideDown" style={{animationDelay: '0.1s'}}>
                      <label className="block text-sm font-semibold text-gray-800 mb-2">Agency Name</label>
                      <Select
                        options={agencies.map(a => ({ value: a.id, label: a.name, data: a }))}
                        value={formData.agencyName ? (() => {
                          const agency = agencies.find(a => a.name === formData.agencyName);
                          return agency ? { value: agency.id, label: agency.name } : { value: formData.agencyName, label: formData.agencyName };
                        })() : null}
                        onChange={(option) => {
                          const agency = option?.data;
                          if (agency) {
                            setFormData({
                              ...formData,
                              agencyName: agency.name,
                              agentName: agency.agent_name || '',
                              agentCountryCode: agency.agent_country_code || 'IN',
                              agentNumber: agency.agent_number || '',
                              agentEmail: agency.agent_email || ''
                            });
                          } else {
                            setFormData({ ...formData, agencyName: '' });
                          }
                        }}
                        placeholder="Select agency..."
                        isClearable
                        isSearchable
                        menuPortalTarget={document.body}
                        styles={{
                          control: (base) => ({
                            ...base,
                            borderRadius: '0.5rem',
                            borderColor: '#d1d5db',
                            padding: '0.25rem',
                            backgroundColor: 'white'
                          }),
                          menuPortal: (base) => ({
                            ...base,
                            zIndex: 99999
                          }),
                          menu: (base) => ({
                            ...base,
                            backgroundColor: 'white',
                            boxShadow: '0 10px 25px rgba(0,0,0,0.2)',
                            border: '1px solid #e5e7eb'
                          }),
                          menuList: (base) => ({
                            ...base,
                            backgroundColor: 'white'
                          }),
                          option: (base, state) => ({
                            ...base,
                            backgroundColor: state.isSelected ? '#3b82f6' : state.isFocused ? '#dbeafe' : 'white',
                            color: state.isSelected ? 'white' : '#1f2937',
                            cursor: 'pointer',
                            fontWeight: state.isSelected ? '600' : '400',
                            ':active': {
                              backgroundColor: '#3b82f6'
                            }
                          }),
                          singleValue: (base) => ({
                            ...base,
                            color: '#1f2937'
                          })
                        }}
                      />
                    </div>
                    
                    <div className="form-group col-span-full animate-slideDown" style={{animationDelay: '0.15s'}}>
                      <label className="block text-sm font-semibold text-gray-800 mb-2">Property Address *</label>
                      <textarea 
                        className="input transition-all focus:ring-2 focus:ring-blue-500 min-h-[80px]" 
                        value={formData.property_address} 
                        onChange={(e)=>setFormData({ ...formData, property_address: e.target.value })} 
                        placeholder="Enter complete property address"
                        required 
                      />
                    </div>
                    
                    <div className="form-group col-span-full animate-slideDown" style={{animationDelay: '0.2s'}}>
                      <label className="block text-sm font-semibold text-gray-800 mb-2">Coverage Details *</label>
                      <textarea 
                        className="input transition-all focus:ring-2 focus:ring-blue-500 min-h-[100px]" 
                        value={formData.coverage_details} 
                        onChange={(e)=>setFormData({ ...formData, coverage_details: e.target.value })} 
                        placeholder="Describe what is covered (e.g., Building structure, Contents, Business interruption, etc.)"
                        required 
                      />
                    </div>
                    
                    <div className="form-group animate-slideDown" style={{animationDelay: '0.25s'}}>
                      <label className="block text-sm font-semibold text-gray-800 mb-2">Sum Insured (₹) *</label>
                      <input 
                        className="input transition-all focus:ring-2 focus:ring-blue-500" 
                        type="number" 
                        value={formData.sumInsured} 
                        onChange={(e)=>setFormData({ ...formData, sumInsured: e.target.value })} 
                        placeholder="Coverage amount"
                        required 
                      />
                    </div>
                    
                    <div className="form-group animate-slideDown" style={{animationDelay: '0.3s'}}>
                      <label className="block text-sm font-semibold text-gray-800 mb-2">Premium Amount (₹) *</label>
                      <input 
                        className="input transition-all focus:ring-2 focus:ring-blue-500" 
                        type="number" 
                        value={formData.premiumAmount} 
                        onChange={(e)=>setFormData({ ...formData, premiumAmount: e.target.value })} 
                        required 
                      />
                    </div>
                    
                    <div className="form-group animate-slideDown" style={{animationDelay: '0.325s'}}>
                      <label className="block text-sm font-semibold text-gray-800 mb-2">Risk Coverage</label>
                      <input 
                        className="input transition-all focus:ring-2 focus:ring-blue-500" 
                        type="number" 
                        value={formData.riskCoverage} 
                        onChange={(e)=>setFormData({ ...formData, riskCoverage: e.target.value })} 
                        placeholder="Enter risk coverage number"
                      />
                    </div>
                    
                    <div className="form-group animate-slideDown" style={{animationDelay: '0.35s'}}>
                      <label className="block text-sm font-semibold text-gray-800 mb-2">Start Date *</label>
                      <input 
                        className="input transition-all focus:ring-2 focus:ring-blue-500" 
                        type="date" 
                        value={formData.startDate} 
                        onChange={(e)=>setFormData({ ...formData, startDate: e.target.value })} 
                        required 
                      />
                    </div>
                    
                    <div className="form-group animate-slideDown" style={{animationDelay: '0.4s'}}>
                      <label className="block text-sm font-semibold text-gray-800 mb-2">End Date *</label>
                      <input 
                        className="input transition-all focus:ring-2 focus:ring-blue-500" 
                        type="date" 
                        value={formData.expiryDate} 
                        onChange={(e)=>setFormData({ ...formData, expiryDate: e.target.value })} 
                        required 
                      />
                    </div>
                    
                    <div className="form-group animate-slideDown" style={{animationDelay: '0.45s'}}>
                      <label className="block text-sm font-semibold text-gray-800 mb-2">Country Code</label>
                      <select className="input transition-all focus:ring-2 focus:ring-blue-500" value={formData.contact_country_code} onChange={(e)=>{ setFormData({ ...formData, contact_country_code: e.target.value }); setPhoneError(''); }}>
                        {getCountryCodes().map(c => (
                          <option key={c.code} value={c.code}>{c.display}</option>
                        ))}
                      </select>
                    </div>
                    
                    <div className="form-group animate-slideDown" style={{animationDelay: '0.5s'}}>
                      <label className="block text-sm font-semibold text-gray-800 mb-2">Contact Number *</label>
                      <input 
                        className="input transition-all focus:ring-2 focus:ring-blue-500" 
                        type="tel" 
                        placeholder="10-digit number" 
                        value={formData.contact_number} 
                        onChange={(e)=>{ setFormData({ ...formData, contact_number: e.target.value.replace(/\D/g, '') }); if(phoneError) setPhoneError(''); }} 
                        onBlur={()=>{ if(formData.contact_number) { const validation = validatePhoneNumber(formData.contact_country_code, formData.contact_number); if(!validation.valid) setPhoneError(validation.error); } }} 
                        required
                      />
                      {phoneError && <p className="text-red-500 text-xs mt-1 animate-fadeIn">{phoneError}</p>}
                    </div>
                    
                    <div className="form-group animate-slideDown" style={{animationDelay: '0.55s'}}>
                      <label className="block text-sm font-semibold text-gray-800 mb-2">Documents</label>
                      <input className="input transition-all focus:ring-2 focus:ring-blue-500" type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={(e)=>setFormData({ ...formData, documents: e.target.files?.[0] || null })} />
                    </div>
                  </div>
                </div>
              ) : formData.policyType === 'Property & Asset Insurance' && formData.subCategory === 'Shop Insurance' ? (
                /* Shop Insurance Form */
                <div className="space-y-6">
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 animate-slideDown">
                    <h4 className="font-semibold text-blue-900 mb-2">Shop Insurance Details</h4>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                    <div className="form-group animate-slideDown" style={{animationDelay: '0s'}}>
                      <label className="block text-sm font-semibold text-gray-800 mb-2">Policy Type *</label>
                      <select 
                        className="input transition-all focus:ring-2 focus:ring-blue-500" 
                        value={formData.refundabilityType} 
                        onChange={(e)=>setFormData({ ...formData, refundabilityType: e.target.value })} 
                        required
                      >
                        <option value="">Select Policy Type</option>
                        <option value="Refundable">Refundable</option>
                        <option value="Non-Refundable">Non-Refundable</option>
                      </select>
                    </div>
                    
                    <div className="form-group animate-slideDown" style={{animationDelay: '0.05s'}}>
                      <label className="block text-sm font-semibold text-gray-800 mb-2">Policy Number *</label>
                      <input className="input transition-all focus:ring-2 focus:ring-blue-500" value={formData.policyNumber} onChange={(e)=>setFormData({ ...formData, policyNumber: e.target.value })} required />
                    </div>
                    
                    <div className="form-group animate-slideDown" style={{animationDelay: '0.1s'}}>
                      <label className="block text-sm font-semibold text-gray-800 mb-2">Insurer Name *</label>
                      <Select
                        options={insurers.map(i => ({ value: i.name, label: i.name }))}
                        value={formData.insurerName ? { value: formData.insurerName, label: formData.insurerName } : null}
                        onChange={(option) => setFormData({ ...formData, insurerName: option?.value || '' })}
                        placeholder="Select or type insurer..."
                        isClearable
                        isSearchable
                        menuPortalTarget={document.body}
                        styles={{
                          control: (base) => ({
                            ...base,
                            borderRadius: '0.5rem',
                            borderColor: '#d1d5db',
                            padding: '0.25rem',
                            backgroundColor: 'white'
                          }),
                          menuPortal: (base) => ({
                            ...base,
                            zIndex: 99999
                          }),
                          menu: (base) => ({
                            ...base,
                            backgroundColor: 'white',
                            boxShadow: '0 10px 25px rgba(0,0,0,0.2)',
                            border: '1px solid #e5e7eb'
                          }),
                          menuList: (base) => ({
                            ...base,
                            backgroundColor: 'white'
                          }),
                          option: (base, state) => ({
                            ...base,
                            backgroundColor: state.isSelected ? '#3b82f6' : state.isFocused ? '#dbeafe' : 'white',
                            color: state.isSelected ? 'white' : '#1f2937',
                            cursor: 'pointer',
                            fontWeight: state.isSelected ? '600' : '400',
                            ':active': {
                              backgroundColor: '#3b82f6'
                            }
                          }),
                          singleValue: (base) => ({
                            ...base,
                            color: '#1f2937'
                          })
                        }}
                        required
                      />
                    </div>
                    
                    <div className="form-group animate-slideDown" style={{animationDelay: '0.1s'}}>
                      <label className="block text-sm font-semibold text-gray-800 mb-2">Agency Name</label>
                      <Select
                        options={agencies.map(a => ({ value: a.id, label: a.name, data: a }))}
                        value={formData.agencyName ? (() => {
                          const agency = agencies.find(a => a.name === formData.agencyName);
                          return agency ? { value: agency.id, label: agency.name } : { value: formData.agencyName, label: formData.agencyName };
                        })() : null}
                        onChange={(option) => {
                          const agency = option?.data;
                          if (agency) {
                            setFormData({
                              ...formData,
                              agencyName: agency.name,
                              agentName: agency.agent_name || '',
                              agentCountryCode: agency.agent_country_code || 'IN',
                              agentNumber: agency.agent_number || '',
                              agentEmail: agency.agent_email || ''
                            });
                          } else {
                            setFormData({ ...formData, agencyName: '' });
                          }
                        }}
                        placeholder="Select agency..."
                        isClearable
                        isSearchable
                        menuPortalTarget={document.body}
                        styles={{
                          control: (base) => ({
                            ...base,
                            borderRadius: '0.5rem',
                            borderColor: '#d1d5db',
                            padding: '0.25rem',
                            backgroundColor: 'white'
                          }),
                          menuPortal: (base) => ({
                            ...base,
                            zIndex: 99999
                          }),
                          menu: (base) => ({
                            ...base,
                            backgroundColor: 'white',
                            boxShadow: '0 10px 25px rgba(0,0,0,0.2)',
                            border: '1px solid #e5e7eb'
                          }),
                          menuList: (base) => ({
                            ...base,
                            backgroundColor: 'white'
                          }),
                          option: (base, state) => ({
                            ...base,
                            backgroundColor: state.isSelected ? '#3b82f6' : state.isFocused ? '#dbeafe' : 'white',
                            color: state.isSelected ? 'white' : '#1f2937',
                            cursor: 'pointer',
                            fontWeight: state.isSelected ? '600' : '400',
                            ':active': {
                              backgroundColor: '#3b82f6'
                            }
                          }),
                          singleValue: (base) => ({
                            ...base,
                            color: '#1f2937'
                          })
                        }}
                      />
                    </div>
                    
                    <div className="form-group animate-slideDown" style={{animationDelay: '0.15s'}}>
                      <label className="block text-sm font-semibold text-gray-800 mb-2">Business Name *</label>
                      <input className="input transition-all focus:ring-2 focus:ring-blue-500" value={formData.business_name} onChange={(e)=>setFormData({ ...formData, business_name: e.target.value })} placeholder="Enter shop/business name" required />
                    </div>
                    
                    <div className="form-group col-span-full animate-slideDown" style={{animationDelay: '0.2s'}}>
                      <label className="block text-sm font-semibold text-gray-800 mb-2">Shop Address *</label>
                      <textarea 
                        className="input transition-all focus:ring-2 focus:ring-blue-500 min-h-[80px]" 
                        value={formData.shop_address} 
                        onChange={(e)=>setFormData({ ...formData, shop_address: e.target.value })} 
                        placeholder="Enter complete shop address"
                        required 
                      />
                    </div>
                    
                    <div className="form-group animate-slideDown" style={{animationDelay: '0.25s'}}>
                      <label className="block text-sm font-semibold text-gray-800 mb-2">Contents Sum Insured (₹) *</label>
                      <input 
                        className="input transition-all focus:ring-2 focus:ring-blue-500" 
                        type="number" 
                        value={formData.contents_sum_insured} 
                        onChange={(e)=>setFormData({ ...formData, contents_sum_insured: e.target.value })} 
                        placeholder="Value of shop contents/inventory"
                        required 
                      />
                    </div>
                    
                    <div className="form-group animate-slideDown" style={{animationDelay: '0.3s'}}>
                      <label className="block text-sm font-semibold text-gray-800 mb-2">Business Interruption Cover *</label>
                      <select 
                        className="input transition-all focus:ring-2 focus:ring-blue-500" 
                        value={formData.business_interruption_cover} 
                        onChange={(e)=>setFormData({ ...formData, business_interruption_cover: e.target.value })} 
                        required
                      >
                        <option value="">Select coverage type</option>
                        <option value="Yes">Yes</option>
                        <option value="No">No</option>
                        <option value="Partial">Partial</option>
                      </select>
                    </div>
                    
                    <div className="form-group animate-slideDown" style={{animationDelay: '0.35s'}}>
                      <label className="block text-sm font-semibold text-gray-800 mb-2">Premium Amount (₹) *</label>
                      <input 
                        className="input transition-all focus:ring-2 focus:ring-blue-500" 
                        type="number" 
                        value={formData.premiumAmount} 
                        onChange={(e)=>setFormData({ ...formData, premiumAmount: e.target.value })} 
                        required 
                      />
                    </div>
                    
                    <div className="form-group animate-slideDown" style={{animationDelay: '0.375s'}}>
                      <label className="block text-sm font-semibold text-gray-800 mb-2">Risk Coverage</label>
                      <input 
                        className="input transition-all focus:ring-2 focus:ring-blue-500" 
                        type="number" 
                        value={formData.riskCoverage} 
                        onChange={(e)=>setFormData({ ...formData, riskCoverage: e.target.value })} 
                        placeholder="Enter risk coverage number"
                      />
                    </div>
                    
                    <div className="form-group animate-slideDown" style={{animationDelay: '0.4s'}}>
                      <label className="block text-sm font-semibold text-gray-800 mb-2">Start Date *</label>
                      <input 
                        className="input transition-all focus:ring-2 focus:ring-blue-500" 
                        type="date" 
                        value={formData.startDate} 
                        onChange={(e)=>setFormData({ ...formData, startDate: e.target.value })} 
                        required 
                      />
                    </div>
                    
                    <div className="form-group animate-slideDown" style={{animationDelay: '0.45s'}}>
                      <label className="block text-sm font-semibold text-gray-800 mb-2">End Date *</label>
                      <input 
                        className="input transition-all focus:ring-2 focus:ring-blue-500" 
                        type="date" 
                        value={formData.expiryDate} 
                        onChange={(e)=>setFormData({ ...formData, expiryDate: e.target.value })} 
                        required 
                      />
                    </div>
                    
                    <div className="form-group animate-slideDown" style={{animationDelay: '0.5s'}}>
                      <label className="block text-sm font-semibold text-gray-800 mb-2">Country Code</label>
                      <select className="input transition-all focus:ring-2 focus:ring-blue-500" value={formData.contact_country_code} onChange={(e)=>{ setFormData({ ...formData, contact_country_code: e.target.value }); setPhoneError(''); }}>
                        {getCountryCodes().map(c => (
                          <option key={c.code} value={c.code}>{c.display}</option>
                        ))}
                      </select>
                    </div>
                    
                    <div className="form-group animate-slideDown" style={{animationDelay: '0.55s'}}>
                      <label className="block text-sm font-semibold text-gray-800 mb-2">Contact Number *</label>
                      <input 
                        className="input transition-all focus:ring-2 focus:ring-blue-500" 
                        type="tel" 
                        placeholder="10-digit number" 
                        value={formData.contact_number} 
                        onChange={(e)=>{ setFormData({ ...formData, contact_number: e.target.value.replace(/\D/g, '') }); if(phoneError) setPhoneError(''); }} 
                        onBlur={()=>{ if(formData.contact_number) { const validation = validatePhoneNumber(formData.contact_country_code, formData.contact_number); if(!validation.valid) setPhoneError(validation.error); } }} 
                        required
                      />
                      {phoneError && <p className="text-red-500 text-xs mt-1 animate-fadeIn">{phoneError}</p>}
                    </div>
                    
                    <div className="form-group animate-slideDown" style={{animationDelay: '0.6s'}}>
                      <label className="block text-sm font-semibold text-gray-800 mb-2">Documents</label>
                      <input className="input transition-all focus:ring-2 focus:ring-blue-500" type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={(e)=>setFormData({ ...formData, documents: e.target.files?.[0] || null })} />
                    </div>
                  </div>
                </div>
              ) : formData.policyType === 'Property & Asset Insurance' && formData.subCategory === 'Electronics/Gadget Insurance' ? (
                /* Electronics/Gadget Insurance Form */
                <div className="space-y-6">
                  <div className="bg-indigo-50 border border-indigo-200 rounded-lg p-4 animate-slideDown">
                    <h4 className="font-semibold text-indigo-900 mb-2">Electronics/Gadget Insurance Details</h4>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                    <div className="form-group animate-slideDown" style={{animationDelay: '0s'}}>
                      <label className="block text-sm font-semibold text-gray-800 mb-2">Policy Type *</label>
                      <select 
                        className="input transition-all focus:ring-2 focus:ring-blue-500" 
                        value={formData.refundabilityType} 
                        onChange={(e)=>setFormData({ ...formData, refundabilityType: e.target.value })} 
                        required
                      >
                        <option value="">Select Policy Type</option>
                        <option value="Refundable">Refundable</option>
                        <option value="Non-Refundable">Non-Refundable</option>
                      </select>
                    </div>
                    
                    <div className="form-group animate-slideDown" style={{animationDelay: '0.05s'}}>
                      <label className="block text-sm font-semibold text-gray-800 mb-2">Policy Number *</label>
                      <input className="input transition-all focus:ring-2 focus:ring-blue-500" value={formData.policyNumber} onChange={(e)=>setFormData({ ...formData, policyNumber: e.target.value })} required />
                    </div>
                    
                    <div className="form-group animate-slideDown" style={{animationDelay: '0.1s'}}>
                      <label className="block text-sm font-semibold text-gray-800 mb-2">Insurer Name *</label>
                      <Select
                        options={insurers.map(i => ({ value: i.name, label: i.name }))}
                        value={formData.insurerName ? { value: formData.insurerName, label: formData.insurerName } : null}
                        onChange={(option) => setFormData({ ...formData, insurerName: option?.value || '' })}
                        placeholder="Select or type insurer..."
                        isClearable
                        isSearchable
                        menuPortalTarget={document.body}
                        styles={{
                          control: (base) => ({
                            ...base,
                            borderRadius: '0.5rem',
                            borderColor: '#d1d5db',
                            padding: '0.25rem',
                            backgroundColor: 'white'
                          }),
                          menuPortal: (base) => ({
                            ...base,
                            zIndex: 99999
                          }),
                          menu: (base) => ({
                            ...base,
                            backgroundColor: 'white',
                            boxShadow: '0 10px 25px rgba(0,0,0,0.2)',
                            border: '1px solid #e5e7eb'
                          }),
                          menuList: (base) => ({
                            ...base,
                            backgroundColor: 'white'
                          }),
                          option: (base, state) => ({
                            ...base,
                            backgroundColor: state.isSelected ? '#3b82f6' : state.isFocused ? '#dbeafe' : 'white',
                            color: state.isSelected ? 'white' : '#1f2937',
                            cursor: 'pointer',
                            fontWeight: state.isSelected ? '600' : '400',
                            ':active': {
                              backgroundColor: '#3b82f6'
                            }
                          }),
                          singleValue: (base) => ({
                            ...base,
                            color: '#1f2937'
                          })
                        }}
                        required
                      />
                    </div>
                    
                    <div className="form-group animate-slideDown" style={{animationDelay: '0.1s'}}>
                      <label className="block text-sm font-semibold text-gray-800 mb-2">Agency Name</label>
                      <Select
                        options={agencies.map(a => ({ value: a.id, label: a.name, data: a }))}
                        value={formData.agencyName ? (() => {
                          const agency = agencies.find(a => a.name === formData.agencyName);
                          return agency ? { value: agency.id, label: agency.name } : { value: formData.agencyName, label: formData.agencyName };
                        })() : null}
                        onChange={(option) => {
                          const agency = option?.data;
                          if (agency) {
                            setFormData({
                              ...formData,
                              agencyName: agency.name,
                              agentName: agency.agent_name || '',
                              agentCountryCode: agency.agent_country_code || 'IN',
                              agentNumber: agency.agent_number || '',
                              agentEmail: agency.agent_email || ''
                            });
                          } else {
                            setFormData({ ...formData, agencyName: '' });
                          }
                        }}
                        placeholder="Select agency..."
                        isClearable
                        isSearchable
                        menuPortalTarget={document.body}
                        styles={{
                          control: (base) => ({
                            ...base,
                            borderRadius: '0.5rem',
                            borderColor: '#d1d5db',
                            padding: '0.25rem',
                            backgroundColor: 'white'
                          }),
                          menuPortal: (base) => ({
                            ...base,
                            zIndex: 99999
                          }),
                          menu: (base) => ({
                            ...base,
                            backgroundColor: 'white',
                            boxShadow: '0 10px 25px rgba(0,0,0,0.2)',
                            border: '1px solid #e5e7eb'
                          }),
                          menuList: (base) => ({
                            ...base,
                            backgroundColor: 'white'
                          }),
                          option: (base, state) => ({
                            ...base,
                            backgroundColor: state.isSelected ? '#3b82f6' : state.isFocused ? '#dbeafe' : 'white',
                            color: state.isSelected ? 'white' : '#1f2937',
                            cursor: 'pointer',
                            fontWeight: state.isSelected ? '600' : '400',
                            ':active': {
                              backgroundColor: '#3b82f6'
                            }
                          }),
                          singleValue: (base) => ({
                            ...base,
                            color: '#1f2937'
                          })
                        }}
                      />
                    </div>
                    
                    <div className="form-group animate-slideDown" style={{animationDelay: '0.15s'}}>
                      <label className="block text-sm font-semibold text-gray-800 mb-2">Owner Name *</label>
                      <input className="input transition-all focus:ring-2 focus:ring-blue-500" value={formData.owner_name} onChange={(e)=>setFormData({ ...formData, owner_name: e.target.value })} placeholder="Item owner name" required />
                    </div>
                    
                    <div className="form-group col-span-full animate-slideDown" style={{animationDelay: '0.2s'}}>
                      <label className="block text-sm font-semibold text-gray-800 mb-2">Item Description *</label>
                      <textarea 
                        className="input transition-all focus:ring-2 focus:ring-blue-500 min-h-[80px]" 
                        value={formData.item_description} 
                        onChange={(e)=>setFormData({ ...formData, item_description: e.target.value })} 
                        placeholder="Describe the electronic device or gadget"
                        required 
                      />
                    </div>
                    
                    <div className="form-group animate-slideDown" style={{animationDelay: '0.25s'}}>
                      <label className="block text-sm font-semibold text-gray-800 mb-2">Brand *</label>
                      <input className="input transition-all focus:ring-2 focus:ring-blue-500" value={formData.brand} onChange={(e)=>setFormData({ ...formData, brand: e.target.value })} placeholder="e.g., Apple, Samsung, Dell" required />
                    </div>
                    
                    <div className="form-group animate-slideDown" style={{animationDelay: '0.3s'}}>
                      <label className="block text-sm font-semibold text-gray-800 mb-2">Model *</label>
                      <input className="input transition-all focus:ring-2 focus:ring-blue-500" value={formData.model} onChange={(e)=>setFormData({ ...formData, model: e.target.value })} placeholder="Device model number" required />
                    </div>
                    
                    <div className="form-group animate-slideDown" style={{animationDelay: '0.35s'}}>
                      <label className="block text-sm font-semibold text-gray-800 mb-2">Serial Number *</label>
                      <input className="input transition-all focus:ring-2 focus:ring-blue-500" value={formData.serial_number} onChange={(e)=>setFormData({ ...formData, serial_number: e.target.value })} placeholder="Device serial number" required />
                    </div>
                    
                    <div className="form-group animate-slideDown" style={{animationDelay: '0.4s'}}>
                      <label className="block text-sm font-semibold text-gray-800 mb-2">Purchase Date *</label>
                      <input 
                        className="input transition-all focus:ring-2 focus:ring-blue-500" 
                        type="date" 
                        value={formData.purchase_date} 
                        onChange={(e)=>setFormData({ ...formData, purchase_date: e.target.value })} 
                        required 
                      />
                    </div>
                    
                    <div className="form-group animate-slideDown" style={{animationDelay: '0.45s'}}>
                      <label className="block text-sm font-semibold text-gray-800 mb-2">Coverage Period (Years) *</label>
                      <input 
                        className="input transition-all focus:ring-2 focus:ring-blue-500" 
                        type="number" 
                        value={formData.coverage_period} 
                        onChange={(e)=>setFormData({ ...formData, coverage_period: e.target.value })} 
                        placeholder="e.g., 1, 2, 3"
                        min="1"
                        required 
                      />
                    </div>
                    
                    <div className="form-group animate-slideDown" style={{animationDelay: '0.5s'}}>
                      <label className="block text-sm font-semibold text-gray-800 mb-2">Sum Insured (₹) *</label>
                      <input 
                        className="input transition-all focus:ring-2 focus:ring-blue-500" 
                        type="number" 
                        value={formData.sumInsured} 
                        onChange={(e)=>setFormData({ ...formData, sumInsured: e.target.value })} 
                        placeholder="Device value"
                        required 
                      />
                    </div>
                    
                    <div className="form-group animate-slideDown" style={{animationDelay: '0.55s'}}>
                      <label className="block text-sm font-semibold text-gray-800 mb-2">Premium Amount (₹) *</label>
                      <input 
                        className="input transition-all focus:ring-2 focus:ring-blue-500" 
                        type="number" 
                        value={formData.premiumAmount} 
                        onChange={(e)=>setFormData({ ...formData, premiumAmount: e.target.value })} 
                        required 
                      />
                    </div>
                    
                    <div className="form-group animate-slideDown" style={{animationDelay: '0.575s'}}>
                      <label className="block text-sm font-semibold text-gray-800 mb-2">Risk Coverage</label>
                      <input 
                        className="input transition-all focus:ring-2 focus:ring-blue-500" 
                        type="number" 
                        value={formData.riskCoverage} 
                        onChange={(e)=>setFormData({ ...formData, riskCoverage: e.target.value })} 
                        placeholder="Enter risk coverage number"
                      />
                    </div>
                    
                    <div className="form-group animate-slideDown" style={{animationDelay: '0.6s'}}>
                      <label className="block text-sm font-semibold text-gray-800 mb-2">Country Code</label>
                      <select className="input transition-all focus:ring-2 focus:ring-blue-500" value={formData.contact_country_code} onChange={(e)=>{ setFormData({ ...formData, contact_country_code: e.target.value }); setPhoneError(''); }}>
                        {getCountryCodes().map(c => (
                          <option key={c.code} value={c.code}>{c.display}</option>
                        ))}
                      </select>
                    </div>
                    
                    <div className="form-group animate-slideDown" style={{animationDelay: '0.65s'}}>
                      <label className="block text-sm font-semibold text-gray-800 mb-2">Contact Number *</label>
                      <input 
                        className="input transition-all focus:ring-2 focus:ring-blue-500" 
                        type="tel" 
                        placeholder="10-digit number" 
                        value={formData.contact_number} 
                        onChange={(e)=>{ setFormData({ ...formData, contact_number: e.target.value.replace(/\D/g, '') }); if(phoneError) setPhoneError(''); }} 
                        onBlur={()=>{ if(formData.contact_number) { const validation = validatePhoneNumber(formData.contact_country_code, formData.contact_number); if(!validation.valid) setPhoneError(validation.error); } }} 
                        required
                      />
                      {phoneError && <p className="text-red-500 text-xs mt-1 animate-fadeIn">{phoneError}</p>}
                    </div>
                    
                    <div className="form-group animate-slideDown" style={{animationDelay: '0.7s'}}>
                      <label className="block text-sm font-semibold text-gray-800 mb-2">Documents</label>
                      <input className="input transition-all focus:ring-2 focus:ring-blue-500" type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={(e)=>setFormData({ ...formData, documents: e.target.files?.[0] || null })} />
                    </div>
                  </div>
                </div>
              ) : formData.policyType === 'Property & Asset Insurance' ? (
                /* Generic Property & Asset Insurance Form (for other subcategories like Fire, Burglary etc) */
                <div className="space-y-6">
                  <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-4 animate-slideDown">
                    <h4 className="font-semibold text-emerald-900 mb-2">Property Information</h4>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                    <div className="form-group animate-slideDown" style={{animationDelay: '0s'}}>
                      <label className="block text-sm font-semibold text-gray-800 mb-2">Policy Number *</label>
                      <input className="input transition-all focus:ring-2 focus:ring-blue-500" value={formData.policyNumber} onChange={(e)=>setFormData({ ...formData, policyNumber: e.target.value })} required />
                    </div>
                    
                    <div className="form-group animate-slideDown" style={{animationDelay: '0.05s'}}>
                      <label className="block text-sm font-semibold text-gray-800 mb-2">Insurer Name *</label>
                      <Select
                        options={insurers.map(i => ({ value: i.name, label: i.name }))}
                        value={formData.insurerName ? { value: formData.insurerName, label: formData.insurerName } : null}
                        onChange={(option) => setFormData({ ...formData, insurerName: option?.value || '' })}
                        placeholder="Select or type insurer..."
                        isClearable
                        isSearchable
                        menuPortalTarget={document.body}
                        styles={{
                          control: (base) => ({
                            ...base,
                            borderRadius: '0.5rem',
                            borderColor: '#d1d5db',
                            padding: '0.25rem',
                            backgroundColor: 'white'
                          }),
                          menuPortal: (base) => ({
                            ...base,
                            zIndex: 99999
                          }),
                          menu: (base) => ({
                            ...base,
                            backgroundColor: 'white',
                            boxShadow: '0 10px 25px rgba(0,0,0,0.2)',
                            border: '1px solid #e5e7eb'
                          }),
                          menuList: (base) => ({
                            ...base,
                            backgroundColor: 'white'
                          }),
                          option: (base, state) => ({
                            ...base,
                            backgroundColor: state.isSelected ? '#3b82f6' : state.isFocused ? '#dbeafe' : 'white',
                            color: state.isSelected ? 'white' : '#1f2937',
                            cursor: 'pointer',
                            fontWeight: state.isSelected ? '600' : '400',
                            ':active': {
                              backgroundColor: '#3b82f6'
                            }
                          }),
                          singleValue: (base) => ({
                            ...base,
                            color: '#1f2937'
                          })
                        }}
                        required
                      />
                    </div>
                    
                    <div className="form-group animate-slideDown" style={{animationDelay: '0.1s'}}>
                      <label className="block text-sm font-semibold text-gray-800 mb-2">Agency Name</label>
                      <Select
                        options={agencies.map(a => ({ value: a.id, label: a.name, data: a }))}
                        value={formData.agencyName ? (() => {
                          const agency = agencies.find(a => a.name === formData.agencyName);
                          return agency ? { value: agency.id, label: agency.name } : { value: formData.agencyName, label: formData.agencyName };
                        })() : null}
                        onChange={(option) => {
                          const agency = option?.data;
                          if (agency) {
                            // Auto-fill agent details from selected agency
                            setFormData({
                              ...formData,
                              agencyName: agency.name,
                              agentName: agency.agent_name || '',
                              agentCountryCode: agency.agent_country_code || 'IN',
                              agentNumber: agency.agent_number || '',
                              agentEmail: agency.agent_email || ''
                            });
                          } else {
                            setFormData({ ...formData, agencyName: '' });
                          }
                        }}
                        placeholder="Select agency..."
                        isClearable
                        isSearchable
                        menuPortalTarget={document.body}
                        styles={{
                          control: (base) => ({
                            ...base,
                            borderRadius: '0.5rem',
                            borderColor: '#d1d5db',
                            padding: '0.25rem',
                            backgroundColor: 'white'
                          }),
                          menuPortal: (base) => ({
                            ...base,
                            zIndex: 99999
                          }),
                          menu: (base) => ({
                            ...base,
                            backgroundColor: 'white',
                            boxShadow: '0 10px 25px rgba(0,0,0,0.2)',
                            border: '1px solid #e5e7eb'
                          }),
                          menuList: (base) => ({
                            ...base,
                            backgroundColor: 'white'
                          }),
                          option: (base, state) => ({
                            ...base,
                            backgroundColor: state.isSelected ? '#3b82f6' : state.isFocused ? '#dbeafe' : 'white',
                            color: state.isSelected ? 'white' : '#1f2937',
                            cursor: 'pointer',
                            fontWeight: state.isSelected ? '600' : '400',
                            ':active': {
                              backgroundColor: '#3b82f6'
                            }
                          }),
                          singleValue: (base) => ({
                            ...base,
                            color: '#1f2937'
                          })
                        }}
                      />
                    </div>
                    
                    <div className="form-group animate-slideDown" style={{animationDelay: '0.15s'}}>
                      <label className="block text-sm font-semibold text-gray-800 mb-2">Agent Name</label>
                      <input className="input transition-all focus:ring-2 focus:ring-blue-500" value={formData.agentName} onChange={(e)=>setFormData({ ...formData, agentName: e.target.value })} />
                    </div>
                    
                    <div className="form-group animate-slideDown" style={{animationDelay: '0.2s'}}>
                      <label className="block text-sm font-semibold text-gray-800 mb-2">Country Code</label>
                      <select className="input transition-all focus:ring-2 focus:ring-blue-500" value={formData.agentCountryCode} onChange={(e)=>{ setFormData({ ...formData, agentCountryCode: e.target.value }); setPhoneError(''); }}>
                        {getCountryCodes().map(c => (
                          <option key={c.code} value={c.code}>{c.display}</option>
                        ))}
                      </select>
                    </div>
                    
                    <div className="form-group animate-slideDown" style={{animationDelay: '0.25s'}}>
                      <label className="block text-sm font-semibold text-gray-800 mb-2">Agent Number</label>
                      <input 
                        className="input transition-all focus:ring-2 focus:ring-blue-500" 
                        type="tel" 
                        placeholder="10-digit number" 
                        value={formData.agentNumber} 
                        onChange={(e)=>{ setFormData({ ...formData, agentNumber: e.target.value.replace(/\D/g, '') }); if(phoneError) setPhoneError(''); }} 
                        onBlur={()=>{ if(formData.agentNumber) { const validation = validatePhoneNumber(formData.agentCountryCode, formData.agentNumber); if(!validation.valid) setPhoneError(validation.error); } }} 
                      />
                      {phoneError && <p className="text-red-500 text-xs mt-1 animate-fadeIn">{phoneError}</p>}
                    </div>
                    
                    <div className="form-group animate-slideDown" style={{animationDelay: '0.3s'}}>
                      <label className="block text-sm font-semibold text-gray-800 mb-2">Agent Email</label>
                      <input className="input transition-all focus:ring-2 focus:ring-blue-500" type="email" value={formData.agentEmail} onChange={(e)=>setFormData({ ...formData, agentEmail: e.target.value })} />
                    </div>
                    
                    <div className="form-group col-span-full animate-slideDown" style={{animationDelay: '0.15s'}}>
                      <label className="block text-sm font-semibold text-gray-800 mb-2">Property Address *</label>
                      <textarea 
                        className="input transition-all focus:ring-2 focus:ring-blue-500 min-h-[80px]" 
                        value={formData.property_address} 
                        onChange={(e)=>setFormData({ ...formData, property_address: e.target.value })} 
                        placeholder="Enter complete property address"
                        required 
                      />
                    </div>
                    
                    <div className="form-group col-span-full animate-slideDown" style={{animationDelay: '0.2s'}}>
                      <label className="block text-sm font-semibold text-gray-800 mb-2">Contents List *</label>
                      <textarea 
                        className="input transition-all focus:ring-2 focus:ring-blue-500 min-h-[100px]" 
                        value={formData.contents_list} 
                        onChange={(e)=>setFormData({ ...formData, contents_list: e.target.value })} 
                        placeholder="List all insured items/contents"
                        required 
                      />
                    </div>
                    
                    <div className="form-group animate-slideDown" style={{animationDelay: '0.25s'}}>
                      <label className="block text-sm font-semibold text-gray-800 mb-2">Sum Insured *</label>
                      <input 
                        className="input transition-all focus:ring-2 focus:ring-blue-500" 
                        type="number" 
                        value={formData.sumInsured} 
                        onChange={(e)=>setFormData({ ...formData, sumInsured: e.target.value })} 
                        placeholder="Enter sum insured amount"
                        required 
                      />
                    </div>
                    
                    <div className="form-group animate-slideDown" style={{animationDelay: '0.3s'}}>
                      <label className="block text-sm font-semibold text-gray-800 mb-2">Premium Amount *</label>
                      <input 
                        className="input transition-all focus:ring-2 focus:ring-blue-500" 
                        type="number" 
                        value={formData.premiumAmount} 
                        onChange={(e)=>setFormData({ ...formData, premiumAmount: e.target.value })} 
                        placeholder="Enter premium amount"
                        required 
                      />
                    </div>
                    
                    <div className="form-group animate-slideDown" style={{animationDelay: '0.325s'}}>
                      <label className="block text-sm font-semibold text-gray-800 mb-2">Risk Coverage</label>
                      <input 
                        className="input transition-all focus:ring-2 focus:ring-blue-500" 
                        type="number" 
                        value={formData.riskCoverage} 
                        onChange={(e)=>setFormData({ ...formData, riskCoverage: e.target.value })} 
                        placeholder="Enter risk coverage number"
                      />
                    </div>
                    
                    <div className="form-group animate-slideDown" style={{animationDelay: '0.35s'}}>
                      <label className="block text-sm font-semibold text-gray-800 mb-2">Start Date *</label>
                      <input 
                        className="input transition-all focus:ring-2 focus:ring-blue-500" 
                        type="date" 
                        value={formData.startDate} 
                        onChange={(e)=>setFormData({ ...formData, startDate: e.target.value })} 
                        required 
                      />
                    </div>
                    
                    <div className="form-group animate-slideDown" style={{animationDelay: '0.4s'}}>
                      <label className="block text-sm font-semibold text-gray-800 mb-2">End Date *</label>
                      <input 
                        className="input transition-all focus:ring-2 focus:ring-blue-500" 
                        type="date" 
                        value={formData.expiryDate} 
                        onChange={(e)=>setFormData({ ...formData, expiryDate: e.target.value })} 
                        required 
                      />
                    </div>
                    
                    <div className="form-group animate-slideDown" style={{animationDelay: '0.45s'}}>
                      <label className="block text-sm font-semibold text-gray-800 mb-2">Country Code</label>
                      <select className="input transition-all focus:ring-2 focus:ring-blue-500" value={formData.contact_country_code} onChange={(e)=>{ setFormData({ ...formData, contact_country_code: e.target.value }); setPhoneError(''); }}>
                        {getCountryCodes().map(c => (
                          <option key={c.code} value={c.code}>{c.display}</option>
                        ))}
                      </select>
                    </div>
                    
                    <div className="form-group animate-slideDown" style={{animationDelay: '0.5s'}}>
                      <label className="block text-sm font-semibold text-gray-800 mb-2">Contact Number *</label>
                      <input 
                        className="input transition-all focus:ring-2 focus:ring-blue-500" 
                        type="tel" 
                        placeholder="10-digit number" 
                        value={formData.contact_number} 
                        onChange={(e)=>{ setFormData({ ...formData, contact_number: e.target.value.replace(/\D/g, '') }); if(phoneError) setPhoneError(''); }} 
                        onBlur={()=>{ if(formData.contact_number) { const validation = validatePhoneNumber(formData.contact_country_code, formData.contact_number); if(!validation.valid) setPhoneError(validation.error); } }} 
                        required
                      />
                      {phoneError && <p className="text-red-500 text-xs mt-1 animate-fadeIn">{phoneError}</p>}
                    </div>
                    
                    <div className="form-group animate-slideDown" style={{animationDelay: '0.55s'}}>
                      <label className="block text-sm font-semibold text-gray-800 mb-2">Documents</label>
                      <input className="input transition-all focus:ring-2 focus:ring-blue-500" type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={(e)=>setFormData({ ...formData, documents: e.target.files?.[0] || null })} />
                    </div>
                  </div>
                </div>
              ) : (
                /* Generic Insurance Form */
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                  {/* Policy Type dropdown for all insurance types */}
                  <div className="form-group animate-slideDown" style={{animationDelay: '0s'}}>
                    <label className="block text-sm font-semibold text-gray-800 mb-2">Policy Type *</label>
                    <select 
                      className="input transition-all focus:ring-2 focus:ring-blue-500" 
                      value={formData.refundabilityType} 
                      onChange={(e)=>setFormData({ ...formData, refundabilityType: e.target.value })} 
                      required
                    >
                      <option value="">Select Policy Type</option>
                      <option value="Refundable">Refundable</option>
                      <option value="Non-Refundable">Non-Refundable</option>
                    </select>
                  </div>
                  
                  <div className="form-group animate-slideDown" style={{animationDelay: '0.05s'}}>
                    <label className="block text-sm font-semibold text-gray-800 mb-2">Policy Number *</label>
                    <input className="input transition-all focus:ring-2 focus:ring-blue-500" value={formData.policyNumber} onChange={(e)=>setFormData({ ...formData, policyNumber: e.target.value })} required />
                  </div>
                  
                  <div className="form-group animate-slideDown" style={{animationDelay: '0.05s'}}>
                    <label className="block text-sm font-semibold text-gray-800 mb-2">Insurer Name *</label>
                    <Select
                      options={insurers.map(i => ({ value: i.name, label: i.name }))}
                      value={formData.insurerName ? { value: formData.insurerName, label: formData.insurerName } : null}
                      onChange={(option) => setFormData({ ...formData, insurerName: option?.value || '' })}
                      placeholder="Select or type insurer..."
                      isClearable
                      isSearchable
                      menuPortalTarget={document.body}
                      styles={{
                        control: (base) => ({
                          ...base,
                          borderRadius: '0.5rem',
                          borderColor: '#d1d5db',
                          padding: '0.25rem',
                          backgroundColor: 'white'
                        }),
                        menuPortal: (base) => ({
                          ...base,
                          zIndex: 99999
                        }),
                        menu: (base) => ({
                          ...base,
                          backgroundColor: 'white',
                          boxShadow: '0 10px 25px rgba(0,0,0,0.2)',
                          border: '1px solid #e5e7eb'
                        }),
                        menuList: (base) => ({
                          ...base,
                          backgroundColor: 'white'
                        }),
                        option: (base, state) => ({
                          ...base,
                          backgroundColor: state.isSelected ? '#3b82f6' : state.isFocused ? '#dbeafe' : 'white',
                          color: state.isSelected ? 'white' : '#1f2937',
                          cursor: 'pointer',
                          fontWeight: state.isSelected ? '600' : '400',
                          ':active': {
                            backgroundColor: '#3b82f6'
                          }
                        }),
                        singleValue: (base) => ({
                          ...base,
                          color: '#1f2937'
                        })
                      }}
                      required
                    />
                  </div>
                  
                  <div className="form-group animate-slideDown" style={{animationDelay: '0.1s'}}>
                    <label className="block text-sm font-semibold text-gray-800 mb-2">Agency Name</label>
                    <Select
                      options={agencies.map(a => ({ value: a.id, label: a.name, data: a }))}
                      value={formData.agencyName ? (() => {
                        const agency = agencies.find(a => a.name === formData.agencyName);
                        return agency ? { value: agency.id, label: agency.name } : { value: formData.agencyName, label: formData.agencyName };
                      })() : null}
                      onChange={(option) => {
                        const agency = option?.data;
                        if (agency) {
                          // Auto-fill agent details from selected agency
                          setFormData({
                            ...formData,
                            agencyName: agency.name,
                            agentName: agency.agent_name || '',
                            agentCountryCode: agency.agent_country_code || 'IN',
                            agentNumber: agency.agent_number || '',
                            agentEmail: agency.agent_email || ''
                          });
                        } else {
                          setFormData({ ...formData, agencyName: '' });
                        }
                      }}
                      placeholder="Select agency..."
                      isClearable
                      isSearchable
                      menuPortalTarget={document.body}
                      styles={{
                        control: (base) => ({
                          ...base,
                          borderRadius: '0.5rem',
                          borderColor: '#d1d5db',
                          padding: '0.25rem',
                          backgroundColor: 'white'
                        }),
                        menuPortal: (base) => ({
                          ...base,
                          zIndex: 99999
                        }),
                        menu: (base) => ({
                          ...base,
                          backgroundColor: 'white',
                          boxShadow: '0 10px 25px rgba(0,0,0,0.2)',
                          border: '1px solid #e5e7eb'
                        }),
                        menuList: (base) => ({
                          ...base,
                          backgroundColor: 'white'
                        }),
                        option: (base, state) => ({
                          ...base,
                          backgroundColor: state.isSelected ? '#3b82f6' : state.isFocused ? '#dbeafe' : 'white',
                          color: state.isSelected ? 'white' : '#1f2937',
                          cursor: 'pointer',
                          fontWeight: state.isSelected ? '600' : '400',
                          ':active': {
                            backgroundColor: '#3b82f6'
                          }
                        }),
                        singleValue: (base) => ({
                          ...base,
                          color: '#1f2937'
                        })
                      }}
                    />
                  </div>
                  
                  <div className="form-group animate-slideDown" style={{animationDelay: '0.15s'}}>
                    <label className="block text-sm font-semibold text-gray-800 mb-2">Agent Name</label>
                    <input className="input transition-all focus:ring-2 focus:ring-blue-500" value={formData.agentName} onChange={(e)=>setFormData({ ...formData, agentName: e.target.value })} />
                  </div>
                  
                  <div className="form-group animate-slideDown" style={{animationDelay: '0.2s'}}>
                    <label className="block text-sm font-semibold text-gray-800 mb-2">Country Code</label>
                    <select className="input transition-all focus:ring-2 focus:ring-blue-500" value={formData.agentCountryCode} onChange={(e)=>{ setFormData({ ...formData, agentCountryCode: e.target.value }); setPhoneError(''); }}>
                      {getCountryCodes().map(c => (
                        <option key={c.code} value={c.code}>{c.display}</option>
                      ))}
                    </select>
                  </div>
                  
                  <div className="form-group animate-slideDown" style={{animationDelay: '0.25s'}}>
                    <label className="block text-sm font-semibold text-gray-800 mb-2">Agent Number</label>
                    <input 
                      className="input transition-all focus:ring-2 focus:ring-blue-500" 
                      type="tel" 
                      placeholder="10-digit number" 
                      value={formData.agentNumber} 
                      onChange={(e)=>{ setFormData({ ...formData, agentNumber: e.target.value.replace(/\D/g, '') }); if(phoneError) setPhoneError(''); }} 
                      onBlur={()=>{ if(formData.agentNumber) { const validation = validatePhoneNumber(formData.agentCountryCode, formData.agentNumber); if(!validation.valid) setPhoneError(validation.error); } }} 
                    />
                    {phoneError && <p className="text-red-500 text-xs mt-1 animate-fadeIn">{phoneError}</p>}
                  </div>
                  
                  <div className="form-group animate-slideDown" style={{animationDelay: '0.3s'}}>
                    <label className="block text-sm font-semibold text-gray-800 mb-2">Agent Email</label>
                    <input className="input transition-all focus:ring-2 focus:ring-blue-500" type="email" value={formData.agentEmail} onChange={(e)=>setFormData({ ...formData, agentEmail: e.target.value })} />
                  </div>
                  
                  <div className="form-group animate-slideDown" style={{animationDelay: '0.35s'}}>
                    <label className="block text-sm font-semibold text-gray-800 mb-2">Policy Holder Name *</label>
                    <input className="input transition-all focus:ring-2 focus:ring-blue-500" value={formData.policyHolderName} onChange={(e)=>setFormData({ ...formData, policyHolderName: e.target.value })} required />
                  </div>
                  
                  <div className="form-group animate-slideDown" style={{animationDelay: '0.4s'}}>
                    <label className="block text-sm font-semibold text-gray-800 mb-2">Date of Birth *</label>
                    <input className="input transition-all focus:ring-2 focus:ring-blue-500" type="date" value={formData.dateOfBirth} onChange={(e)=>setFormData({ ...formData, dateOfBirth: e.target.value })} required />
                  </div>
                  
                  <div className="form-group animate-slideDown" style={{animationDelay: '0.45s'}}>
                    <label className="block text-sm font-semibold text-gray-800 mb-2">Gender</label>
                    <select className="input transition-all focus:ring-2 focus:ring-blue-500" value={formData.gender} onChange={(e)=>setFormData({ ...formData, gender: e.target.value })}>
                      <option value="">Select</option>
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                  
                  <div className="form-group animate-slideDown" style={{animationDelay: '0.5s'}}>
                    <label className="block text-sm font-semibold text-gray-800 mb-2">Nominee Name *</label>
                    <input className="input transition-all focus:ring-2 focus:ring-blue-500" value={formData.nomineeName} onChange={(e)=>setFormData({ ...formData, nomineeName: e.target.value })} required />
                  </div>
                  
                  <div className="form-group animate-slideDown" style={{animationDelay: '0.55s'}}>
                    <label className="block text-sm font-semibold text-gray-800 mb-2">Relationship</label>
                    <input className="input transition-all focus:ring-2 focus:ring-blue-500" value={formData.relationshipWithNominee} onChange={(e)=>setFormData({ ...formData, relationshipWithNominee: e.target.value })} />
                  </div>
                  
                  <div className="form-group animate-slideDown" style={{animationDelay: '0.6s'}}>
                    <label className="block text-sm font-semibold text-gray-800 mb-2">Premium Amount (₹) *</label>
                    <input className="input transition-all focus:ring-2 focus:ring-blue-500" type="number" value={formData.premiumAmount} onChange={(e)=>setFormData({ ...formData, premiumAmount: e.target.value })} required />
                  </div>
                  
                  <div className="form-group animate-slideDown" style={{animationDelay: '0.625s'}}>
                    <label className="block text-sm font-semibold text-gray-800 mb-2">Risk Coverage</label>
                    <input className="input transition-all focus:ring-2 focus:ring-blue-500" type="number" value={formData.riskCoverage} onChange={(e)=>setFormData({ ...formData, riskCoverage: e.target.value })} placeholder="Enter risk coverage number" />
                  </div>
                  
                  <div className="form-group animate-slideDown" style={{animationDelay: '0.635s'}}>
                    <label className="block text-sm font-semibold text-gray-800 mb-2">Frequency *</label>
                    <select className="input transition-all focus:ring-2 focus:ring-blue-500" value={formData.premiumFrequency} onChange={(e)=>setFormData({ ...formData, premiumFrequency: e.target.value })}>
                      <option value="monthly">Monthly</option>
                      <option value="quarterly">Quarterly</option>
                      <option value="yearly">Yearly</option>
                    </select>
                  </div>
                  
                  <div className="form-group animate-slideDown" style={{animationDelay: '0.7s'}}>
                    <label className="block text-sm font-semibold text-gray-800 mb-2">Sum Insured (₹) *</label>
                    <input className="input transition-all focus:ring-2 focus:ring-blue-500" type="number" value={formData.sumInsured} onChange={(e)=>setFormData({ ...formData, sumInsured: e.target.value })} required />
                  </div>
                  
                  <div className="form-group animate-slideDown" style={{animationDelay: '0.75s'}}>
                    <label className="block text-sm font-semibold text-gray-800 mb-2">Start Date *</label>
                    <input className="input transition-all focus:ring-2 focus:ring-blue-500" type="date" value={formData.startDate} onChange={(e)=>setFormData({ ...formData, startDate: e.target.value })} required />
                  </div>
                  
                  <div className="form-group animate-slideDown" style={{animationDelay: '0.8s'}}>
                    <label className="block text-sm font-semibold text-gray-800 mb-2">End Date *</label>
                    <input className="input transition-all focus:ring-2 focus:ring-blue-500" type="date" value={formData.expiryDate} onChange={(e)=>setFormData({ ...formData, expiryDate: e.target.value })} required />
                  </div>
                  
                  <div className="form-group animate-slideDown" style={{animationDelay: '0.85s'}}>
                    <label className="block text-sm font-semibold text-gray-800 mb-2">Status</label>
                    <select className="input transition-all focus:ring-2 focus:ring-blue-500" value={formData.policyStatus} onChange={(e)=>setFormData({ ...formData, policyStatus: e.target.value })}>
                      <option value="">Select</option>
                      <option value="Active">Active</option>
                      <option value="Grace Period">Grace Period</option>
                      <option value="Lapsed">Lapsed</option>
                    </select>
                  </div>

                  <div className="form-group animate-slideDown" style={{animationDelay: '0.875s'}}>
                    <label className="block text-sm font-semibold text-gray-800 mb-2">Continue Status</label>
                    <select className="input transition-all focus:ring-2 focus:ring-blue-500" value={formData.continueStatus || 'Active'} onChange={(e)=>setFormData({ ...formData, continueStatus: e.target.value })}>
                      <option value="Active">1. Active</option>
                      <option value="Inactive">2. Inactive</option>
                    </select>
                    {formData.continueStatus === 'Inactive' && (
                      <p className="text-xs text-orange-600 mt-1">⚠ Inactive policies are excluded from dashboard stats and shown under Expired.</p>
                    )}
                  </div>
                  
                  <div className="form-group animate-slideDown" style={{animationDelay: '0.9s'}}>
                    <label className="block text-sm font-semibold text-gray-800 mb-2">Payment Method</label>
                    {formData.policyType === 'Health Insurance' ? (
                      <select 
                        className="input transition-all focus:ring-2 focus:ring-blue-500" 
                        value={formData.paymentMethod} 
                        onChange={(e)=>setFormData({ ...formData, paymentMethod: e.target.value })}
                      >
                        <option value="">Select Payment Type</option>
                        <option value="Cashless">Cashless</option>
                        <option value="Reimbursement">Reimbursement</option>
                        <option value="Both">Both (Cashless & Reimbursement)</option>
                      </select>
                    ) : (
                      <input className="input transition-all focus:ring-2 focus:ring-blue-500" value={formData.paymentMethod} onChange={(e)=>setFormData({ ...formData, paymentMethod: e.target.value })} />
                    )}
                  </div>
                  
                  <div className="form-group animate-slideDown" style={{animationDelay: '0.95s'}}>
                    <label className="block text-sm font-semibold text-gray-800 mb-2">Documents</label>
                    <input className="input transition-all focus:ring-2 focus:ring-blue-500" type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={(e)=>setFormData({ ...formData, documents: e.target.files?.[0] || null })} />
                  </div>
                </div>
              )}

              <div className="flex justify-between pt-4 animate-slideDown">
                <button type="button" className="btn bg-gray-300 text-gray-900 hover:bg-gray-400 transition-all" onClick={()=>setStep(2)}>Back</button>
                <div className="flex gap-3">
                  <button type="button" className="btn bg-gray-300 text-gray-900 hover:bg-gray-400 transition-all" onClick={() => { resetForm(); setStep(1); setActiveTab('list'); }}>Cancel</button>
                  <button type="submit" className="btn btn-primary px-8 transition-all hover:shadow-lg hover:scale-105">{editingPolicy ? 'Update Policy' : 'Create Policy'}</button>
                </div>
              </div>
            </form>
          )}
        </div>
      )}

      {loading && (
        <div className="flex justify-center items-center py-12">
          <div className="relative">
            <div className="w-16 h-16 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin"></div>
            <div className="w-16 h-16 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin absolute top-0 left-0" style={{animationDirection: 'reverse', animationDuration: '1.5s'}}></div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full mx-4 p-6 animate-slideDown">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-12 h-12 rounded-full bg-red-100 flex items-center justify-center flex-shrink-0">
                <FaTrash className="text-red-600 text-lg" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-gray-900">Delete Policy</h3>
                <p className="text-sm text-gray-500">This action cannot be undone</p>
              </div>
            </div>
            <div className="bg-red-50 border border-red-200 rounded-xl p-4 mb-5">
              <p className="text-sm text-red-800 font-medium mb-1">
                Policy: <span className="font-bold">{deleteConfirm.policy_number || 'N/A'}</span>
              </p>
              <p className="text-sm text-red-800">
                Type: <span className="font-semibold">{deleteConfirm.policy_type}{deleteConfirm.sub_category ? ` — ${deleteConfirm.sub_category}` : ''}</span>
              </p>
              <p className="text-xs text-red-600 mt-2">
                ⚠ All payment records linked to this policy will also be permanently deleted.
              </p>
            </div>
            <div className="flex gap-3">
              <button
                className="flex-1 py-2.5 rounded-xl border-2 border-gray-200 text-gray-700 font-semibold hover:bg-gray-50 transition"
                onClick={() => setDeleteConfirm(null)}
              >
                Cancel
              </button>
              <button
                className="flex-1 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white font-semibold transition"
                onClick={confirmDelete}
              >
                Yes, Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
};

export default Policies;
