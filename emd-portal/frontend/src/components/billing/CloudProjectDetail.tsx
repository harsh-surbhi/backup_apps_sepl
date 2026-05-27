import React, { useState, useEffect, useRef } from 'react';
import { ArrowLeft, Plus, Trash2, ChevronDown, ChevronUp, Edit, X, Eye } from 'lucide-react';
import { partnersApi, discountsApi, salesHeadersApi, projectItemsApi, productsApi, purchaseHeadersApi, billingApi, projectsApi } from '../../services/billingPortalApi';

interface Project {
  id: number;
  project_name: string;
  start_date: string;
  end_date: string;
  tenure_years: number;
  tenure_months: number;
  project_type: string;
  billing_partner_id?: number | null;
  owner_name: string;
  owner_email: string;
  monthly_purchasing_value: number;
  monthly_sales_value: number;
}

interface Discount {
  id: number;
  project_id: number;
  discount_type: 'PAYG' | 'RI';
  financial_year: string;
  discount_percent: number;
  lsp_partner_id?: number | null;
  lsp_partner_name?: string | null;
  created_at: string;
  updated_at: string;
}

interface SalesItem {
  id: number;
  header_name: string;
  quantity: number;
  description: string;
}

interface ProjectItem {
  id: number;
  sales_header_id: number;
  product: string;
  type: string;
  distributor: string;
  quoted_price: string;
  unit_measure: string;
  quantity: number | string;
  model: string;
  deployed_on: string;
  discovery_status: string;
  purchase_header: string;
  description: string;
  resource_id: string;
  is_active?: number | boolean;
  deactivation_date?: string | null;
}

interface ProjectItemDraft {
  product: string;
  type: string;
  distributor: string;
  quoted_price: string;
  unit_measure: string;
  quantity: number;
  model: string;
  deployed_on: string | null;
  discovery_status: string;
  purchase_header: string;
  description: string;
  resource_id: string;
}

interface Partner {
  id: number;
  name: string;
}

interface CloudProduct {
  id: number;
  product_category: string;
  product_type: string;
  product_name: string;
}

interface PurchaseHeaderOption {
  id: number;
  header_name: string;
  project_id: number | null;
}

interface BillingEntry {
  id: number;
  project_id: number;
  billing_year: number;
  billing_month: number;
  portal_billing: number;
  sales_billing: number;
  purchase_billing: number;
  billing_item_prices?: Partial<Record<BillingType, Record<string, number>>>;
}

interface ProjectInvoice {
  id: number;
  project_id: number;
  billing_year: number;
  billing_month: number;
  invoice_reference_number: string;
  invoice_total_amount_excl_gst: number | string;
  invoice_type: 'PAYG' | 'RI';
  invoice_date: string;
  description?: string | null;
}

type BillingType = 'portal' | 'sales' | 'purchase';

interface BillingPricingContext {
  type: BillingType;
  year: number;
  month: number;
}

interface PurchaseBillingMappingContext {
  year: number;
  month: number;
  mode: 'create' | 'edit';
  entry?: BillingEntry;
}

interface PurchaseBillingSummaryContext {
  year: number;
  month: number;
  headerTotals: Record<number, number>;
  itemAmounts: Record<number, number>;
  mode: 'create' | 'edit';
  entry?: BillingEntry;
}

interface InvoiceModalContext {
  year: number;
  month: number;
}

const MONTH_SHORT_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const parseFinancialPeriod = (value: string) => {
  const raw = String(value || '').trim();
  const monthNameToNumber = (name: string) => {
    const normalized = String(name || '').trim().toLowerCase();
    const map: Record<string, number> = {
      jan: 1,
      january: 1,
      feb: 2,
      february: 2,
      mar: 3,
      march: 3,
      apr: 4,
      april: 4,
      may: 5,
      jun: 6,
      june: 6,
      jul: 7,
      july: 7,
      aug: 8,
      august: 8,
      sep: 9,
      sept: 9,
      september: 9,
      oct: 10,
      october: 10,
      nov: 11,
      november: 11,
      dec: 12,
      december: 12,
    };
    return map[normalized] || 0;
  };

  const toRange = (fromMonth: number, fromYear: number, toMonth: number, toYear: number) => ({
    fromMonth,
    fromYear,
    toMonth,
    toYear,
    fromLabel: `${MONTH_SHORT_NAMES[fromMonth - 1] || 'Jan'} ${fromYear}`,
    toLabel: `${MONTH_SHORT_NAMES[toMonth - 1] || 'Dec'} ${toYear}`,
  });

  // New compact format: YYMM-YYMM (e.g. 2302-2603)
  const compact = raw.match(/^(\d{2})(\d{2})-(\d{2})(\d{2})$/);
  if (compact) {
    const fromYear = 2000 + parseInt(compact[1], 10);
    const fromMonth = parseInt(compact[2], 10);
    const toYear = 2000 + parseInt(compact[3], 10);
    const toMonth = parseInt(compact[4], 10);
    return toRange(fromMonth, fromYear, toMonth, toYear);
  }

  // Numeric month/year range: 01/2024-03/2026 or 1-2024 to 3-2026
  const numericMonthYear = raw.match(/^(\d{1,2})[\/-](\d{4})\s*(?:-|–|to)\s*(\d{1,2})[\/-](\d{4})$/i);
  if (numericMonthYear) {
    const fromMonth = parseInt(numericMonthYear[1], 10);
    const fromYear = parseInt(numericMonthYear[2], 10);
    const toMonth = parseInt(numericMonthYear[3], 10);
    const toYear = parseInt(numericMonthYear[4], 10);
    return toRange(fromMonth, fromYear, toMonth, toYear);
  }

  // Year-month range: 2024-01 to 2026-03
  const yearMonthRange = raw.match(/^(\d{4})-(\d{1,2})\s*(?:-|–|to)\s*(\d{4})-(\d{1,2})$/i);
  if (yearMonthRange) {
    const fromYear = parseInt(yearMonthRange[1], 10);
    const fromMonth = parseInt(yearMonthRange[2], 10);
    const toYear = parseInt(yearMonthRange[3], 10);
    const toMonth = parseInt(yearMonthRange[4], 10);
    return toRange(fromMonth, fromYear, toMonth, toYear);
  }

  // Month name range: Jan 2024 - March 2026 (supports full/short month names, case-insensitive)
  const monthNameRange = raw.match(/^([A-Za-z]+)\s+(\d{4})\s*(?:-|–|to)\s*([A-Za-z]+)\s+(\d{4})$/i);
  if (monthNameRange) {
    const fromMonth = monthNameToNumber(monthNameRange[1]);
    const fromYear = parseInt(monthNameRange[2], 10);
    const toMonth = monthNameToNumber(monthNameRange[3]);
    const toYear = parseInt(monthNameRange[4], 10);
    if (fromMonth > 0 && toMonth > 0) {
      return toRange(fromMonth, fromYear, toMonth, toYear);
    }
  }

  // Legacy verbose format: Jan 2025 - Mar 2026
  if (raw.includes(' - ')) {
    const [fromPart, toPart] = raw.split(' - ');
    const [fromMonthName, fromYearStr] = fromPart.trim().split(' ');
    const [toMonthName, toYearStr] = toPart.trim().split(' ');
    const fromMonth = monthNameToNumber(fromMonthName) || 1;
    const toMonth = monthNameToNumber(toMonthName) || 1;
    const fromYear = parseInt(fromYearStr, 10) || new Date().getFullYear();
    const toYear = parseInt(toYearStr, 10) || fromYear + 1;
    return toRange(fromMonth, fromYear, toMonth, toYear);
  }

  // Legacy short format: 2025-26 (financial year default Apr -> Mar)
  const fyShort = raw.match(/^(\d{4})-(\d{2})$/);
  if (fyShort) {
    const fromYear = parseInt(fyShort[1], 10);
    let toYear = Math.floor(fromYear / 100) * 100 + parseInt(fyShort[2], 10);
    if (toYear < fromYear) toYear += 100;
    return toRange(4, fromYear, 3, toYear);
  }

  return {
    fromMonth: 1,
    fromYear: new Date().getFullYear(),
    toMonth: 1,
    toYear: new Date().getFullYear() + 1,
    fromLabel: raw || '—',
    toLabel: '—',
  };
};

export function CloudProjectDetail({ project, onBack }: { project: Project; onBack: () => void }) {
  const [projectData, setProjectData] = useState<Project | null>(project);
  const [discounts, setDiscounts] = useState<Discount[]>([]);
  const [partners, setPartners] = useState<Partner[]>([]);
  const [cloudProducts, setCloudProducts] = useState<CloudProduct[]>([]);
  const [purchaseHeaders, setPurchaseHeaders] = useState<PurchaseHeaderOption[]>([]);
  const [salesItems, setSalesItems] = useState<SalesItem[]>([]);
  const [projectItems, setProjectItems] = useState<ProjectItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedDiscount, setExpandedDiscount] = useState(true);
  const [expandedSalesHeader, setExpandedSalesHeader] = useState(false);
  const [expandedProjectItems, setExpandedProjectItems] = useState(false);
  const [showDiscountForm, setShowDiscountForm] = useState(false);
  const [showSalesHeaderForm, setShowSalesHeaderForm] = useState(false);
  const [showProjectItemForm, setShowProjectItemForm] = useState(false);
  const [selectedSalesHeaderId, setSelectedSalesHeaderId] = useState<number | null>(null);
  const [editingSalesHeaderId, setEditingSalesHeaderId] = useState<number | null>(null);
  const [editingProjectItem, setEditingProjectItem] = useState<ProjectItem | null>(null);
  const [queuedProjectItems, setQueuedProjectItems] = useState<ProjectItemDraft[]>([]);
  const [showDisableItemModal, setShowDisableItemModal] = useState(false);
  const [itemToDisable, setItemToDisable] = useState<ProjectItem | null>(null);
  const [disableDate, setDisableDate] = useState('');
  const [disableModalError, setDisableModalError] = useState('');
  const [editingYear, setEditingYear] = useState<string | null>(null);
  const projectItemModalRef = useRef<HTMLDivElement | null>(null);
  const [expandedBiils, setExpandedBiils] = useState(true);
  const [billingEntries, setBillingEntries] = useState<BillingEntry[]>([]);
  const [projectInvoices, setProjectInvoices] = useState<ProjectInvoice[]>([]);
  const [billingModalType, setBillingModalType] = useState<BillingType | null>(null);
  const [billingForm, setBillingForm] = useState({ year: '', month: '' });
  const [billingModalError, setBillingModalError] = useState('');
  const [billingPricingContext, setBillingPricingContext] = useState<BillingPricingContext | null>(null);
  const [billingPriceInputs, setBillingPriceInputs] = useState<Record<number, string>>({});
  const [billingPricingError, setBillingPricingError] = useState('');
  const [purchaseMappingContext, setPurchaseMappingContext] = useState<PurchaseBillingMappingContext | null>(null);
  const [purchaseHeaderMap, setPurchaseHeaderMap] = useState<Record<number, number>>({});
  const [purchaseMappingError, setPurchaseMappingError] = useState('');
  const [purchaseSummaryContext, setPurchaseSummaryContext] = useState<PurchaseBillingSummaryContext | null>(null);
  const [purchaseHeaderTotalInputs, setPurchaseHeaderTotalInputs] = useState<Record<number, string>>({});
  const [purchaseViewContext, setPurchaseViewContext] = useState<PurchaseBillingSummaryContext | null>(null);
  const [purchaseViewHeaderMap, setPurchaseViewHeaderMap] = useState<Record<number, number>>({});
  const [billingEditContext, setBillingEditContext] = useState<{ entry: BillingEntry; type: BillingType } | null>(null);
  const [billingEditPriceInputs, setBillingEditPriceInputs] = useState<Record<number, string>>({});
  const [billingEditError, setBillingEditError] = useState('');
  const [invoiceModalContext, setInvoiceModalContext] = useState<InvoiceModalContext | null>(null);
  const [editingInvoice, setEditingInvoice] = useState<ProjectInvoice | null>(null);
  const [invoiceError, setInvoiceError] = useState('');
  const [invoiceForm, setInvoiceForm] = useState({
    invoice_reference_number: '',
    invoice_total_amount_excl_gst: '',
    invoice_type: 'PAYG' as 'PAYG' | 'RI',
    invoice_date: '',
    description: '',
  });
  const [formData, setFormData] = useState({
    fromMonth: new Date().getMonth() + 1,
    fromYear: new Date().getFullYear(),
    toMonth: new Date().getMonth() + 1,
    toYear: new Date().getFullYear() + 1,
    paygPercent: 0,
    riPercent: 0,
    lspPartnerId: null as number | null,
  });
  const [salesHeaderForm, setSalesHeaderForm] = useState({
    header_name: '',
    quantity: '',
    description: '',
  });
  const [projectItemForm, setProjectItemForm] = useState({
    product: '',
    type: '',
    distributor: '',
    quoted_price: '',
    unit_measure: '',
    quantity: '',
    model: '',
    deployed_on: '',
    discovery_status: '',
    purchase_header: '',
    description: '',
    resource_id: '',
  });

  const cloudProductTypes = Array.from(new Set(cloudProducts.map((item) => item.product_type))).sort();
  const filteredProductNames = cloudProducts
    .filter((item) => item.product_type === projectItemForm.product)
    .map((item) => item.product_name)
    .filter((value, index, self) => self.indexOf(value) === index)
    .sort();
  const projectPurchaseHeaders = purchaseHeaders.filter((item) => Number(item.project_id) === Number(project.id));

  const getStartYearMonth = () => {
    const start = new Date(project.start_date);
    return {
      year: start.getFullYear(),
      month: start.getMonth() + 1,
    };
  };

  const getEndYearMonth = () => {
    const end = new Date(project.end_date);
    return {
      year: end.getFullYear(),
      month: end.getMonth() + 1,
    };
  };

  const getAllowedYears = () => {
    const start = getStartYearMonth();
    const end = getEndYearMonth();
    const years: number[] = [];
    for (let y = start.year; y <= end.year; y += 1) {
      years.push(y);
    }
    return years.length > 0 ? years : [start.year];
  };

  const getAllowedMonthsForYear = (year: number) => {
    const start = getStartYearMonth();
    const end = getEndYearMonth();
    const months: number[] = [];
    for (let m = 1; m <= 12; m += 1) {
      const beforeStart = year < start.year || (year === start.year && m < start.month);
      const afterEnd = year > end.year || (year === end.year && m > end.month);
      if (!beforeStart && !afterEnd) months.push(m);
    }
    return months;
  };

  const toYearMonthKey = (year: number, month: number) => `${year}-${String(month).padStart(2, '0')}`;

  const resetProjectItemForm = () => {
    setProjectItemForm({
      product: '',
      type: '',
      distributor: '',
      quoted_price: '',
      unit_measure: '',
      quantity: '',
      model: '',
      deployed_on: '',
      discovery_status: '',
      purchase_header: '',
      description: '',
      resource_id: '',
    });
  };

  const closeProjectItemModal = () => {
    setShowProjectItemForm(false);
    setSelectedSalesHeaderId(null);
    setEditingProjectItem(null);
    setQueuedProjectItems([]);
    resetProjectItemForm();
  };

  const formatDateForInput = (date: string | null | undefined) => {
    if (!date) return '';
    if (String(date).match(/^\d{4}-\d{2}-\d{2}$/)) return String(date);
    const parsed = new Date(date);
    if (isNaN(parsed.getTime())) return '';
    const year = parsed.getFullYear();
    const month = String(parsed.getMonth() + 1).padStart(2, '0');
    const day = String(parsed.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const formatDateForDisplay = (date: string | null | undefined) => {
    if (!date) return '-';
    const value = String(date);
    if (value.includes('T')) return value.split('T')[0];
    if (value.match(/^\d{4}-\d{2}-\d{2}$/)) return value;
    const parsed = new Date(value);
    if (isNaN(parsed.getTime())) return value;
    const year = parsed.getFullYear();
    const month = String(parsed.getMonth() + 1).padStart(2, '0');
    const day = String(parsed.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  useEffect(() => {
    loadData();
  }, [project.id]);

  const loadData = async () => {
    try {
      setLoading(true);
      setProjectData(project);
      
      const [projectRes, partRes, discRes, salesRes, productsRes, purchaseHeadersRes] = await Promise.all([
        projectsApi.getById(project.id),
        partnersApi.getAll(),
        discountsApi.list(project.id),
        salesHeadersApi.getAll(project.id),
        productsApi.getAll(),
        purchaseHeadersApi.getAll(),
      ]);

      setProjectData(projectRes.data?.data || project);

      const headers: SalesItem[] = salesRes.data.data || [];
      const itemsByHeader = await Promise.all(
        headers.map((header) => projectItemsApi.getAll(project.id, header.id))
      );
      const allItems: ProjectItem[] = itemsByHeader.flatMap((res) => res.data.data || []);

      setPartners(partRes.data.data || []);
      setDiscounts(discRes.data.data || []);
      setSalesItems(headers);
      setProjectItems(allItems);
      setCloudProducts((productsRes.data.data || []).filter((item: CloudProduct) => item.product_category === 'Cloud'));
      setPurchaseHeaders(purchaseHeadersRes.data.data || []);

      try {
        const [billingRes, invoiceRes] = await Promise.all([
          billingApi.getEntries(project.id),
          billingApi.getInvoices(project.id),
        ]);
        setBillingEntries(billingRes.data.data || []);
        setProjectInvoices(invoiceRes.data.data || []);
      } catch (billingError) {
        console.error('Billing/invoice load failed (non-blocking):', billingError);
        setBillingEntries([]);
        setProjectInvoices([]);
      }
    } catch (e: any) {
      console.error('Error loading project details:', e);
    } finally {
      setLoading(false);
    }
  };

  const handleAddDiscount = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const fy = `${String(formData.fromYear).slice(-2)}${String(formData.fromMonth).padStart(2, '0')}-${String(formData.toYear).slice(-2)}${String(formData.toMonth).padStart(2, '0')}`;
      
      // Save PAYG discount
      if (formData.paygPercent > 0) {
        await discountsApi.upsert(project.id, {
          discount_type: 'PAYG',
          financial_year: fy,
          discount_percent: formData.paygPercent,
          lsp_partner_id: formData.lspPartnerId,
        });
      }

      // Save RI discount
      if (formData.riPercent > 0) {
        await discountsApi.upsert(project.id, {
          discount_type: 'RI',
          financial_year: fy,
          discount_percent: formData.riPercent,
          lsp_partner_id: formData.lspPartnerId,
        });
      }

      loadData();
      setShowDiscountForm(false);
      setEditingYear(null);
      setFormData({
        fromMonth: new Date().getMonth() + 1,
        fromYear: new Date().getFullYear(),
        toMonth: new Date().getMonth() + 1,
        toYear: new Date().getFullYear() + 1,
        paygPercent: 0,
        riPercent: 0,
        lspPartnerId: null,
      });
    } catch (e: any) {
      console.error('Error saving discounts:', e);
      const msg = e?.response?.data?.message || e?.message || 'Failed to save discounts';
      alert(msg);
    }
  };

  const handleEditDiscount = (year: string) => {
    const period = parseFinancialPeriod(year);
    
    // Find discounts for this year
    const yearDiscounts = discounts.filter(d => d.financial_year === year);
    const paygDiscount = yearDiscounts.find(d => d.discount_type === 'PAYG');
    const riDiscount = yearDiscounts.find(d => d.discount_type === 'RI');
    
    // Populate form
    setFormData({
      fromMonth: period.fromMonth,
      fromYear: period.fromYear,
      toMonth: period.toMonth,
      toYear: period.toYear,
      paygPercent: paygDiscount?.discount_percent || 0,
      riPercent: riDiscount?.discount_percent || 0,
      lspPartnerId: paygDiscount?.lsp_partner_id || riDiscount?.lsp_partner_id || null,
    });
    
    setEditingYear(year);
    setShowDiscountForm(true);
  };

  const handleCancelEdit = () => {
    setShowDiscountForm(false);
    setEditingYear(null);
    setFormData({
      fromMonth: new Date().getMonth() + 1,
      fromYear: new Date().getFullYear(),
      toMonth: new Date().getMonth() + 1,
      toYear: new Date().getFullYear() + 1,
      paygPercent: 0,
      riPercent: 0,
      lspPartnerId: null,
    });
  };

  const handleDeleteDiscount = async (discountId: number) => {
    if (!window.confirm('Delete this discount?')) return;
    try {
      await discountsApi.delete(project.id, discountId);
      loadData();
    } catch (e) {
      console.error('Error deleting discount:', e);
      alert('Failed to delete discount');
    }
  };
  const handleAddSalesHeader = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!salesHeaderForm.header_name.trim()) {
      alert('Header Name is required');
      return;
    }
    if (!salesHeaderForm.quantity || isNaN(Number(salesHeaderForm.quantity))) {
      alert('Quantity must be a valid number');
      return;
    }
    
    try {
      if (editingSalesHeaderId) {
        await salesHeadersApi.update(project.id, editingSalesHeaderId, {
          header_name: salesHeaderForm.header_name,
          quantity: Number(salesHeaderForm.quantity),
          description: salesHeaderForm.description,
        });
        await loadData();
      } else {
        const response = await salesHeadersApi.create(project.id, {
          header_name: salesHeaderForm.header_name,
          quantity: Number(salesHeaderForm.quantity),
          description: salesHeaderForm.description,
        });
        setSalesItems([...salesItems, response.data.data]);
      }

      setSalesHeaderForm({ header_name: '', quantity: '', description: '' });
      setShowSalesHeaderForm(false);
      setEditingSalesHeaderId(null);
    } catch (error) {
      console.error('Error adding sales header:', error);
      alert(editingSalesHeaderId ? 'Failed to update sales header' : 'Failed to add sales header');
    }
  };

  const handleEditSalesHeader = (salesHeader: SalesItem) => {
    setSalesHeaderForm({
      header_name: salesHeader.header_name,
      quantity: String(salesHeader.quantity || ''),
      description: salesHeader.description || '',
    });
    setEditingSalesHeaderId(salesHeader.id);
    setShowSalesHeaderForm(true);
    setExpandedSalesHeader(true);
  };

  const handleDeleteSalesItem = async (id: string | number) => {
    if (!window.confirm('Are you sure you want to delete this sales header?')) {
      return;
    }
    
    try {
      await salesHeadersApi.delete(project.id, Number(id));
      setSalesItems(salesItems.filter(item => item.id !== id));
    } catch (error) {
      console.error('Error deleting sales header:', error);
      alert('Failed to delete sales header');
    }
  };

  const validateProjectItemForm = () => {
    if (!selectedSalesHeaderId) {
      return 'Please select a Sales Header first';
    }
    if (!projectItemForm.product.trim()) {
      return 'Product Type is required';
    }
    if (!projectItemForm.type.trim()) {
      return 'Product Name is required';
    }
    if (!projectItemForm.quantity || isNaN(Number(projectItemForm.quantity))) {
      return 'Quantity must be a valid number';
    }
    return null;
  };

  const buildProjectItemPayload = (): ProjectItemDraft => ({
    product: projectItemForm.product,
    type: projectItemForm.type,
    distributor: projectItemForm.distributor,
    quoted_price: projectItemForm.quoted_price,
    unit_measure: projectItemForm.unit_measure,
    quantity: Number(projectItemForm.quantity),
    model: projectItemForm.model,
    deployed_on: projectItemForm.deployed_on || null,
    discovery_status: projectItemForm.discovery_status,
    purchase_header: projectItemForm.purchase_header,
    description: projectItemForm.description,
    resource_id: projectItemForm.resource_id,
  });

  const handleQueueProjectItem = () => {
    const validationMessage = validateProjectItemForm();
    if (validationMessage) {
      alert(validationMessage);
      return;
    }

    setQueuedProjectItems((prev) => [...prev, buildProjectItemPayload()]);

    requestAnimationFrame(() => {
      if (projectItemModalRef.current) {
        projectItemModalRef.current.scrollTop = 0;
      }
    });
  };

  const handleSubmitQueuedProjectItems = async () => {
    if (!selectedSalesHeaderId) {
      alert('Please select a Sales Header first');
      return;
    }

    if (queuedProjectItems.length === 0) {
      alert('Please click Add Item at least once before submitting');
      return;
    }

    try {
      await Promise.all(
        queuedProjectItems.map((item) => projectItemsApi.create(project.id, selectedSalesHeaderId, item))
      );
      await loadData();
      closeProjectItemModal();
    } catch (error) {
      console.error('Error submitting project items:', error);
      alert('Failed to submit project items');
    }
  };

  const handleUpdateProjectItem = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!editingProjectItem) return;

    const validationMessage = validateProjectItemForm();
    if (validationMessage) {
      alert(validationMessage);
      return;
    }

    try {
      await projectItemsApi.update(
        project.id,
        editingProjectItem.sales_header_id,
        editingProjectItem.id,
        buildProjectItemPayload()
      );
      await loadData();
      closeProjectItemModal();
    } catch (error) {
      console.error('Error updating project item:', error);
      alert('Failed to update project item');
    }
  };

  const handleEditProjectItem = (item: ProjectItem) => {
    setEditingProjectItem(item);
    setSelectedSalesHeaderId(item.sales_header_id);
    setProjectItemForm({
      product: item.product || '',
      type: item.type || '',
      distributor: item.distributor || '',
      quoted_price: item.quoted_price || '',
      unit_measure: item.unit_measure || '',
      quantity: String(item.quantity || ''),
      model: item.model || '',
      deployed_on: formatDateForInput(item.deployed_on),
      discovery_status: item.discovery_status || '',
      purchase_header: item.purchase_header || '',
      description: item.description || '',
      resource_id: item.resource_id || '',
    });
    setShowProjectItemForm(true);
    setExpandedProjectItems(true);
    setQueuedProjectItems([]);
  };

  const handleOpenDisableModal = (item: ProjectItem) => {
    setItemToDisable(item);
    setDisableDate(formatDateForInput(item.deactivation_date));
    setDisableModalError('');
    setShowDisableItemModal(true);
  };

  const handleDisableProjectItem = async () => {
    if (!itemToDisable) return;

    if (!disableDate) {
      setDisableModalError('Please select discontinued date.');
      return;
    }

    try {
      await projectItemsApi.update(project.id, itemToDisable.sales_header_id, itemToDisable.id, {
        is_active: 0,
        deactivation_date: disableDate,
      });

      await loadData();
      setShowDisableItemModal(false);
      setItemToDisable(null);
      setDisableDate('');
      setDisableModalError('');
    } catch (error) {
      console.error('Error disabling project item:', error);
      setDisableModalError('Failed to disable item. Please try again.');
    }
  };

  const handleDeleteProjectItem = async (item: ProjectItem) => {
    if (!window.confirm('Are you sure you want to delete this project item?')) {
      return;
    }
    
    try {
      await projectItemsApi.delete(project.id, item.sales_header_id, item.id);
      setProjectItems(projectItems.filter((row) => row.id !== item.id));
    } catch (error) {
      console.error('Error deleting project item:', error);
      alert('Failed to delete project item');
    }
  };

  const refreshBillingEntries = async () => {
    try {
      const res = await billingApi.getEntries(project.id);
      setBillingEntries(res.data.data || []);
    } catch (error) {
      console.error('Error fetching billing entries:', error);
    }
  };

  const refreshInvoices = async () => {
    try {
      const res = await billingApi.getInvoices(project.id);
      setProjectInvoices(res.data.data || []);
    } catch (error) {
      console.error('Error fetching invoices:', error);
    }
  };

  const isDuplicateBillingEntry = (type: BillingType, year: number, month: number) => {
    const existing = billingEntries.find(
      (entry) => Number(entry.billing_year) === year && Number(entry.billing_month) === month
    );

    if (!existing) return false;
    if (type === 'portal') return Number(existing.portal_billing) > 0;
    if (type === 'sales') return Number(existing.sales_billing) > 0;
    return Number(existing.purchase_billing) > 0;
  };

  const openBillingModal = (type: BillingType) => {
    const hasPortal = billingEntries.some((entry) => Number(entry.portal_billing) > 0);
    const hasSales = billingEntries.some((entry) => Number(entry.sales_billing) > 0);

    if (type === 'sales' && !hasPortal) {
      alert('Please create Portal Billing first.');
      return;
    }

    if (type === 'purchase' && !hasSales) {
      alert('Please create Sales Bill first.');
      return;
    }

    const years = getAllowedYears();
    const defaultYear = years[0];
    const months = getAllowedMonthsForYear(defaultYear);
    const defaultMonth = months[0] || 1;

    setBillingModalType(type);
    setBillingForm({ year: String(defaultYear), month: String(defaultMonth) });
    setBillingModalError('');
  };

  const closeBillingModal = () => {
    setBillingModalType(null);
    setBillingForm({ year: '', month: '' });
    setBillingModalError('');
  };

  const closeBillingPricingModal = () => {
    setBillingPricingContext(null);
    setBillingPriceInputs({});
    setBillingPricingError('');
  };

  const closePurchaseMappingModal = () => {
    setPurchaseMappingContext(null);
    setPurchaseHeaderMap({});
    setPurchaseMappingError('');
  };

  const closePurchaseSummaryModal = () => {
    setPurchaseSummaryContext(null);
    setPurchaseHeaderTotalInputs({});
  };

  const closePurchaseViewModal = () => {
    setPurchaseViewContext(null);
    setPurchaseViewHeaderMap({});
  };

  const openPurchaseViewSummary = (entry: BillingEntry) => {
    const headerIdByName: Record<string, number> = {};
    Object.entries(purchaseHeaderNameById).forEach(([id, name]) => {
      headerIdByName[name] = Number(id);
    });
    const map: Record<number, number> = {};
    projectItems.forEach((item) => {
      if (item.purchase_header) {
        const headerId = headerIdByName[item.purchase_header];
        if (headerId) map[item.id] = headerId;
      }
    });
    const summaryData = buildPurchaseSummaryData(Number(entry.billing_year), Number(entry.billing_month), map, entry);
    setPurchaseViewContext({
      year: Number(entry.billing_year),
      month: Number(entry.billing_month),
      mode: 'edit',
      entry,
      headerTotals: summaryData.headerTotals,
      itemAmounts: summaryData.itemAmounts,
    });
    setPurchaseViewHeaderMap(map);
  };

  const getDiscountPercentForMonth = (discountType: 'PAYG' | 'RI', year: number, month: number) => {
    const targetKey = toYearMonthKey(year, month);
    const candidates = discounts
      .filter((d) => d.discount_type === discountType)
      .map((d) => {
        const period = parseFinancialPeriod(d.financial_year);
        return {
          row: d,
          fromKey: toYearMonthKey(period.fromYear, period.fromMonth),
          toKey: toYearMonthKey(period.toYear, period.toMonth),
        };
      });

    const inRange = candidates
      .filter((c) => targetKey >= c.fromKey && targetKey <= c.toKey)
      .sort((a, b) => b.fromKey.localeCompare(a.fromKey))[0];

    if (inRange) {
      return Number(inRange.row.discount_percent || 0);
    }

    // Strict period behavior: if no configured range covers this month,
    // do not apply any discount.
    return 0;
  };

  const parseNumericAmount = (value: unknown) => {
    const raw = String(value ?? '').replace(/,/g, '').replace(/[^0-9.-]/g, '');
    const parsed = Number(raw);
    return Number.isFinite(parsed) ? parsed : 0;
  };

  const getPortalPriceForItem = (itemId: number, year?: number, month?: number) => {
    const selectedMonthEntry = typeof year === 'number' && typeof month === 'number'
      ? billingEntries.find(
          (entry) => Number(entry.billing_year) === year && Number(entry.billing_month) === month
        )
      : undefined;

    const currentMonthPortalPrices = selectedMonthEntry?.billing_item_prices?.portal || {};
    const latestPortalEntryForItem = [...billingEntries]
      .sort((a, b) => {
        const aKey = toYearMonthKey(Number(a.billing_year), Number(a.billing_month));
        const bKey = toYearMonthKey(Number(b.billing_year), Number(b.billing_month));
        return bKey.localeCompare(aKey);
      })
      .find((entry) => {
        const portalPrices = entry.billing_item_prices?.portal || {};
        return Object.prototype.hasOwnProperty.call(portalPrices, String(itemId));
      });
    const latestPortalPrices = latestPortalEntryForItem?.billing_item_prices?.portal || {};

    return parseNumericAmount(currentMonthPortalPrices[String(itemId)] ?? latestPortalPrices[String(itemId)] ?? 0);
  };

  const getPurchaseItemBaseAmount = (item: ProjectItem, year: number, month: number) => {
    const quantity = parseNumericAmount(item.quantity || 0);
    const quoted = parseNumericAmount(item.quoted_price || 0);
    const quotedBasedAmount = quantity * quoted;
    const portalFallbackAmount = getPortalPriceForItem(item.id, year, month);
    return quotedBasedAmount > 0 ? quotedBasedAmount : portalFallbackAmount;
  };

  const getPurchaseDiscountPercent = (item: ProjectItem, year: number, month: number) => {
    const modelRaw = String(item.model || '').toUpperCase();
    if (modelRaw.includes('PAYG')) return getDiscountPercentForMonth('PAYG', year, month);
    if (modelRaw.includes('RI') || modelRaw.includes('SAV')) return getDiscountPercentForMonth('RI', year, month);
    return 0;
  };

  const buildPurchaseSummaryData = (
    year: number,
    month: number,
    map: Record<number, number>,
    entry?: BillingEntry
  ) => {
    const storedPurchasePrices = entry?.billing_item_prices?.purchase || {};
    const headerTotals: Record<number, number> = {};
    const itemAmounts: Record<number, number> = {};

    projectItems.forEach((item) => {
      const headerId = map[item.id];
      if (!headerId) return;

      const storedAmount = parseNumericAmount(storedPurchasePrices[String(item.id)] ?? 0);
      const baseAmount = getPurchaseItemBaseAmount(item, year, month);
      const discountPercent = getPurchaseDiscountPercent(item, year, month);
      const calculatedAmount = Math.max(0, baseAmount - ((baseAmount * discountPercent) / 100));
      const finalAmount = storedAmount > 0 ? storedAmount : calculatedAmount;

      itemAmounts[item.id] = finalAmount;
      headerTotals[headerId] = Number(headerTotals[headerId] || 0) + finalAmount;
    });

    return { headerTotals, itemAmounts };
  };

  const buildAdjustedPurchaseItemAmounts = (
    summary: PurchaseBillingSummaryContext,
    headerInputs: Record<number, string>
  ) => {
    const adjusted: Record<number, number> = {};

    Object.keys(summary.headerTotals).forEach((headerIdKey) => {
      const headerId = Number(headerIdKey);
      const originalHeaderTotal = Number(summary.headerTotals[headerId] || 0);
      const desiredHeaderTotal = parseNumericAmount(headerInputs[headerId] ?? originalHeaderTotal);
      const headerItems = projectItems.filter((item) => Number(purchaseHeaderMap[item.id]) === headerId);
      const originalItemAmounts = headerItems.map((item) => Number(summary.itemAmounts[item.id] || 0));
      const originalTotal = originalItemAmounts.reduce((sum, value) => sum + value, 0);

      if (headerItems.length === 0) return;

      if (desiredHeaderTotal <= 0) {
        headerItems.forEach((item) => {
          adjusted[item.id] = 0;
        });
        return;
      }

      if (originalTotal > 0) {
        let distributedTotal = 0;
        headerItems.forEach((item, index) => {
          if (index === headerItems.length - 1) {
            adjusted[item.id] = Math.max(0, desiredHeaderTotal - distributedTotal);
            return;
          }
          const ratio = Number(summary.itemAmounts[item.id] || 0) / originalTotal;
          const distributed = Number((desiredHeaderTotal * ratio).toFixed(2));
          adjusted[item.id] = distributed;
          distributedTotal += distributed;
        });
        return;
      }

      const perItem = Number((desiredHeaderTotal / headerItems.length).toFixed(2));
      let allocated = 0;
      headerItems.forEach((item, index) => {
        if (index === headerItems.length - 1) {
          adjusted[item.id] = Math.max(0, desiredHeaderTotal - allocated);
        } else {
          adjusted[item.id] = perItem;
          allocated += perItem;
        }
      });
    });

    return adjusted;
  };

  const getInvoiceTotalsByHeaderAndType = (year: number, month: number) => {
    const result: Record<number, { payg: number; ri: number }> = {};
    const monthKey = toYearMonthKey(year, month);
    const paygTotal = Number(paygInvoiceTotalsByMonth[monthKey] || 0);
    const riTotal = Number(riInvoiceTotalsByMonth[monthKey] || 0);
    
    // Build headerIdByName mapping once
    const headerIdByName: Record<string, number> = {};
    Object.entries(purchaseHeaderNameById).forEach(([id, name]) => {
      headerIdByName[name] = Number(id);
    });
    
    // Group headers by model type to count unique headers per type
    const paygHeaderIds = new Set<number>();
    const riHeaderIds = new Set<number>();
    
    projectItems.forEach((item) => {
      if (!item.purchase_header) return;
      const headerId = headerIdByName[item.purchase_header];
      if (!headerId) return;
      
      const modelRaw = String(item.model || '').toUpperCase();
      if (modelRaw.includes('PAYG')) {
        paygHeaderIds.add(headerId);
      } else if (modelRaw.includes('RI') || modelRaw.includes('SAV')) {
        riHeaderIds.add(headerId);
      }
    });
    
    // Distribute PAYG invoices evenly across PAYG headers
    paygHeaderIds.forEach((headerId) => {
      if (!result[headerId]) result[headerId] = { payg: 0, ri: 0 };
      result[headerId].payg = paygTotal / (paygHeaderIds.size || 1);
    });
    
    // Distribute RI invoices evenly across RI headers
    riHeaderIds.forEach((headerId) => {
      if (!result[headerId]) result[headerId] = { payg: 0, ri: 0 };
      result[headerId].ri = riTotal / (riHeaderIds.size || 1);
    });
    
    return result;
  };

  const getCombinedInvoiceTotalByHeader = (year: number, month: number, headerId: number) => {
    const invoicesByType = getInvoiceTotalsByHeaderAndType(year, month);
    const headerInvoices = invoicesByType[headerId] || { payg: 0, ri: 0 };
    return Number(headerInvoices.payg || 0) + Number(headerInvoices.ri || 0);
  };

  const getDeviationPercentage = (finalAmount: number, invoiceTotal: number) => {
    if (!Number.isFinite(finalAmount) || finalAmount <= 0) return null;
    return ((invoiceTotal - finalAmount) / finalAmount) * 100;
  };

  const buildPurchaseHeaderMapFromItems = () => {
    const headerIdByName: Record<string, number> = {};
    Object.entries(purchaseHeaderNameById).forEach(([id, name]) => {
      headerIdByName[name] = Number(id);
    });

    return projectItems.reduce<Record<number, number>>((acc, item) => {
      if (!item.purchase_header) return acc;
      const headerId = headerIdByName[item.purchase_header];
      if (headerId) {
        acc[item.id] = headerId;
      }
      return acc;
    }, {});
  };

  const hasInvoiceOverageForMonth = (entry: BillingEntry) => {
    const year = Number(entry.billing_year);
    const month = Number(entry.billing_month);
    const map = buildPurchaseHeaderMapFromItems();
    const summaryData = buildPurchaseSummaryData(year, month, map, entry);

    return Object.entries(summaryData.headerTotals).some(([headerId, headerTotal]) => {
      const invoiceTotal = getCombinedInvoiceTotalByHeader(year, month, Number(headerId));
      return invoiceTotal > Number(headerTotal || 0);
    });
  };

  const persistPurchaseHeaderMappings = async (map: Record<number, number>) => {
    const updates = projectItems
      .map((item) => {
        const headerId = map[item.id];
        const headerName = purchaseHeaderNameById[headerId] || '';
        if (!headerId || headerName === item.purchase_header) return null;
        return projectItemsApi.update(project.id, item.sales_header_id, item.id, {
          purchase_header: headerName,
        });
      })
      .filter(Boolean) as Promise<any>[];

    if (updates.length > 0) {
      await Promise.all(updates);
    }

    setProjectItems((prev) => prev.map((item) => {
      const headerId = map[item.id];
      return {
        ...item,
        purchase_header: headerId ? (purchaseHeaderNameById[headerId] || item.purchase_header) : item.purchase_header,
      };
    }));
  };

  const buildBillingItemPricesPayload = (inputs: Record<number, string>) => {
    return Object.entries(inputs)
      .map(([projectItemId, value]) => ({
        project_item_id: Number(projectItemId),
        amount: Number(value),
      }))
      .filter((row) => Number.isFinite(row.project_item_id) && Number.isFinite(row.amount) && row.amount >= 0);
  };

  const buildSalesHeaderPricesPayload = (inputs: Record<number, string>) => {
    const itemIdsByHeader = projectItems.reduce<Record<number, number[]>>((acc, item) => {
      const headerId = Number(item.sales_header_id);
      if (Number.isNaN(headerId)) return acc;
      if (!acc[headerId]) acc[headerId] = [];
      acc[headerId].push(Number(item.id));
      return acc;
    }, {});

    return Object.entries(inputs)
      .map(([salesHeaderId, value]) => {
        const headerId = Number(salesHeaderId);
        const firstProjectItemId = itemIdsByHeader[headerId]?.[0];
        return {
          project_item_id: Number(firstProjectItemId),
          amount: Number(value),
        };
      })
      .filter((row) => Number.isFinite(row.project_item_id) && Number.isFinite(row.amount) && row.amount >= 0);
  };

  const getStoredBillingInputsForType = (entry: BillingEntry, type: BillingType) => {
    const typedPrices = entry.billing_item_prices?.[type] || {};

    if (type === 'sales') {
      const itemToHeader = projectItems.reduce<Record<number, number>>((acc, item) => {
        acc[Number(item.id)] = Number(item.sales_header_id);
        return acc;
      }, {});

      const aggregatedByHeader = Object.entries(typedPrices).reduce<Record<number, number>>((acc, [projectItemId, amount]) => {
        const itemId = Number(projectItemId);
        const headerId = itemToHeader[itemId];
        if (!headerId) return acc;
        acc[headerId] = Number(acc[headerId] || 0) + Number(amount || 0);
        return acc;
      }, {});

      return Object.entries(aggregatedByHeader).reduce<Record<number, string>>((acc, [headerId, amount]) => {
        const id = Number(headerId);
        if (!Number.isNaN(id)) {
          acc[id] = String(amount ?? '');
        }
        return acc;
      }, {});
    }

    return Object.entries(typedPrices).reduce<Record<number, string>>((acc, [projectItemId, amount]) => {
      const id = Number(projectItemId);
      if (!Number.isNaN(id)) {
        acc[id] = String(amount ?? '');
      }
      return acc;
    }, {});
  };

  const handleCreateBillingStep = () => {
    if (!billingModalType) return;

    const year = Number(billingForm.year);
    const month = Number(billingForm.month);
    const validMonths = getAllowedMonthsForYear(year);

    if (!year || !month) {
      setBillingModalError('Year and month are required.');
      return;
    }

    if (!validMonths.includes(month)) {
      setBillingModalError('Selected month is not allowed for this project period.');
      return;
    }

    if (isDuplicateBillingEntry(billingModalType, year, month)) {
      setBillingModalError('Duplicate entry is not allowed for selected month and billing type.');
      return;
    }

    if (billingModalType === 'purchase') {
      const initialMap = projectItems.reduce<Record<number, number>>((acc, item) => {
        const matchedHeader = projectPurchaseHeaders.find(
          (h) => h.header_name === item.purchase_header
        );
        if (matchedHeader) {
          acc[item.id] = matchedHeader.id;
        }
        return acc;
      }, {});
      setPurchaseMappingContext({ year, month, mode: 'create' });
      setPurchaseHeaderMap(initialMap);
      setPurchaseMappingError('');
      closeBillingModal();
      return;
    }

    setBillingPricingContext({ type: billingModalType, year, month });
    setBillingPriceInputs({});
    setBillingPricingError('');
    closeBillingModal();
  };

  const handlePurchaseMappingNext = async () => {
    if (!purchaseMappingContext) return;
    if (projectPurchaseHeaders.length === 0) {
      setPurchaseMappingError('No purchase headers available for this project.');
      return;
    }

    const missingItems = projectItems.filter((item) => !purchaseHeaderMap[item.id]);
    if (missingItems.length > 0) {
      setPurchaseMappingError('Please map all project items to a purchase header.');
      return;
    }

    try {
      await persistPurchaseHeaderMappings(purchaseHeaderMap);
      const summaryData = buildPurchaseSummaryData(
        purchaseMappingContext.year,
        purchaseMappingContext.month,
        purchaseHeaderMap,
        purchaseMappingContext.entry
      );

      setPurchaseSummaryContext({
        year: purchaseMappingContext.year,
        month: purchaseMappingContext.month,
        mode: purchaseMappingContext.mode,
        entry: purchaseMappingContext.entry,
        headerTotals: summaryData.headerTotals,
        itemAmounts: summaryData.itemAmounts,
      });
      setPurchaseHeaderTotalInputs(
        Object.entries(summaryData.headerTotals).reduce<Record<number, string>>((acc, [headerId, total]) => {
          acc[Number(headerId)] = String(total);
          return acc;
        }, {})
      );
      setPurchaseMappingContext(null);
      setPurchaseMappingError('');
      setBillingPricingError('');
    } catch (error) {
      console.error('Error saving purchase header mappings:', error);
      setPurchaseMappingError('Failed to save purchase header mappings. Please try again.');
    }
  };

  const handleCreatePurchaseBillingFromSummary = async () => {
    if (!purchaseSummaryContext) return;

    const { year, month, itemAmounts, mode, entry } = purchaseSummaryContext;
    if (mode === 'create' && isDuplicateBillingEntry('purchase', year, month)) {
      setBillingPricingError('Duplicate entry is not allowed for selected month and billing type.');
      return;
    }

    const existing = billingEntries.find(
      (entry) => Number(entry.billing_year) === year && Number(entry.billing_month) === month
    );

    const adjustedItemAmounts = buildAdjustedPurchaseItemAmounts(purchaseSummaryContext, purchaseHeaderTotalInputs);
    const finalItemAmounts = Object.keys(adjustedItemAmounts).length > 0 ? adjustedItemAmounts : itemAmounts;
    const purchaseTotal = Object.values(finalItemAmounts).reduce((sum, value) => sum + Number(value || 0), 0);

    try {
      await billingApi.upsertEntry(project.id, {
        billing_year: year,
        billing_month: month,
        billing_type: 'purchase',
        item_prices: Object.entries(finalItemAmounts).map(([projectItemId, amount]) => ({
          project_item_id: Number(projectItemId),
          amount: Number(amount || 0),
        })),
        portal_billing: Number((existing || entry)?.portal_billing || 0),
        sales_billing: Number((existing || entry)?.sales_billing || 0),
        purchase_billing: purchaseTotal,
      });

      await refreshBillingEntries();
      closePurchaseSummaryModal();
      setPurchaseHeaderMap({});
      setBillingPricingError('');
    } catch (error) {
      console.error('Error creating purchase billing:', error);
      setBillingPricingError('Failed to create purchase billing. Please try again.');
    }
  };

  const handleCreateBillingFinal = async () => {
    if (!billingPricingContext) return;

    const { type, year, month } = billingPricingContext;

    if (isDuplicateBillingEntry(type, year, month)) {
      setBillingPricingError('Duplicate entry is not allowed for selected month and billing type.');
      return;
    }

    const existing = billingEntries.find(
      (entry) => Number(entry.billing_year) === year && Number(entry.billing_month) === month
    );

    const parsedPrices = Object.values(billingPriceInputs)
      .map((value) => Number(value))
      .filter((value) => !Number.isNaN(value) && value >= 0);
    const addedTotal = parsedPrices.reduce((sum, value) => sum + value, 0);

    if (parsedPrices.length === 0) {
      setBillingPricingError('Please enter pricing for at least one project item.');
      return;
    }

    const itemPricesPayload = type === 'sales'
      ? buildSalesHeaderPricesPayload(billingPriceInputs)
      : buildBillingItemPricesPayload(billingPriceInputs);

    try {
      if (type === 'portal') {
        await billingApi.upsertEntry(project.id, {
          billing_year: year,
          billing_month: month,
          billing_type: type,
          item_prices: itemPricesPayload,
          portal_billing: addedTotal,
          sales_billing: Number(existing?.sales_billing || 0),
          purchase_billing: Number(existing?.purchase_billing || 0),
        });
      } else if (type === 'sales') {
        await billingApi.upsertEntry(project.id, {
          billing_year: year,
          billing_month: month,
          billing_type: type,
          item_prices: itemPricesPayload,
          portal_billing: Number(existing?.portal_billing || 0),
          sales_billing: addedTotal,
          purchase_billing: Number(existing?.purchase_billing || 0),
        });
      } else {
        await billingApi.upsertEntry(project.id, {
          billing_year: year,
          billing_month: month,
          billing_type: type,
          item_prices: itemPricesPayload,
          portal_billing: Number(existing?.portal_billing || 0),
          sales_billing: Number(existing?.sales_billing || 0),
          purchase_billing: addedTotal,
        });
      }

      await refreshBillingEntries();
      closeBillingPricingModal();
    } catch (error) {
      console.error('Error creating billing:', error);
      setBillingPricingError('Failed to create billing. Please try again.');
    }
  };

  const openBillingEditModal = (entry: BillingEntry, type: BillingType) => {
    if (type === 'purchase') {
      const initialMap = projectItems.reduce<Record<number, number>>((acc, item) => {
        const matchedHeader = projectPurchaseHeaders.find((h) => h.header_name === item.purchase_header);
        if (matchedHeader) {
          acc[item.id] = matchedHeader.id;
        }
        return acc;
      }, {});
      setPurchaseHeaderMap(initialMap);
      setPurchaseMappingContext({
        year: Number(entry.billing_year),
        month: Number(entry.billing_month),
        mode: 'edit',
        entry,
      });
      setPurchaseMappingError('');
      return;
    }
    setBillingEditContext({ entry, type });
    setBillingEditPriceInputs(getStoredBillingInputsForType(entry, type));
    setBillingEditError('');
  };

  const closeBillingEditModal = () => {
    setBillingEditContext(null);
    setBillingEditPriceInputs({});
    setBillingEditError('');
  };

  const handleUpdateBillingFinal = async () => {
    if (!billingEditContext) return;
    const { entry, type } = billingEditContext;

    const parsedPrices = Object.values(billingEditPriceInputs)
      .map((v) => Number(v))
      .filter((n) => !Number.isNaN(n) && n >= 0);
    const addedTotal = parsedPrices.reduce((sum, v) => sum + v, 0);

    if (parsedPrices.length === 0) {
      setBillingEditError('Please enter pricing for at least one project item.');
      return;
    }

    const itemPricesPayload = type === 'sales'
      ? buildSalesHeaderPricesPayload(billingEditPriceInputs)
      : buildBillingItemPricesPayload(billingEditPriceInputs);

    try {
      if (type === 'portal') {
        await billingApi.upsertEntry(project.id, {
          billing_year: entry.billing_year,
          billing_month: entry.billing_month,
          billing_type: type,
          item_prices: itemPricesPayload,
          portal_billing: addedTotal,
          sales_billing: Number(entry.sales_billing),
          purchase_billing: Number(entry.purchase_billing),
        });
      } else if (type === 'sales') {
        await billingApi.upsertEntry(project.id, {
          billing_year: entry.billing_year,
          billing_month: entry.billing_month,
          billing_type: type,
          item_prices: itemPricesPayload,
          portal_billing: Number(entry.portal_billing),
          sales_billing: addedTotal,
          purchase_billing: Number(entry.purchase_billing),
        });
      } else {
        await billingApi.upsertEntry(project.id, {
          billing_year: entry.billing_year,
          billing_month: entry.billing_month,
          billing_type: type,
          item_prices: itemPricesPayload,
          portal_billing: Number(entry.portal_billing),
          sales_billing: Number(entry.sales_billing),
          purchase_billing: addedTotal,
        });
      }
      await refreshBillingEntries();
      closeBillingEditModal();
    } catch (error) {
      console.error('Error updating billing:', error);
      setBillingEditError('Failed to update billing. Please try again.');
    }
  };

  const handleDeleteBillingEntry = async (entry: BillingEntry) => {
    if (!window.confirm(`Delete all billing for ${MONTH_SHORT_NAMES[Number(entry.billing_month) - 1]} ${entry.billing_year}? This cannot be undone.`)) return;
    try {
      await billingApi.deleteEntry(project.id, entry.id);
      await refreshBillingEntries();
    } catch (error) {
      console.error('Error deleting billing entry:', error);
      alert('Failed to delete billing entry.');
    }
  };

  const handleDeleteBillingType = async (entry: BillingEntry, type: BillingType) => {
    const label = type === 'portal' ? 'Portal Billing' : type === 'sales' ? 'Sales Bill' : 'Purchase Bill';
    if (!window.confirm(`Delete ${label} for ${MONTH_SHORT_NAMES[Number(entry.billing_month) - 1]} ${entry.billing_year}?`)) {
      return;
    }

    try {
      await billingApi.deleteEntryType(project.id, entry.id, type);
      await refreshBillingEntries();
    } catch (error) {
      console.error('Error deleting billing type:', error);
      alert(`Failed to delete ${label}.`);
    }
  };

  const resetInvoiceForm = () => {
    setInvoiceForm({
      invoice_reference_number: '',
      invoice_total_amount_excl_gst: '',
      invoice_type: 'PAYG',
      invoice_date: '',
      description: '',
    });
  };

  const openInvoiceModal = (year: number, month: number) => {
    setInvoiceModalContext({ year, month });
    setEditingInvoice(null);
    resetInvoiceForm();
    setInvoiceError('');
  };

  const closeInvoiceModal = () => {
    setInvoiceModalContext(null);
    setEditingInvoice(null);
    setInvoiceError('');
    resetInvoiceForm();
  };

  const handleEditInvoice = (invoice: ProjectInvoice) => {
    setEditingInvoice(invoice);
    setInvoiceForm({
      invoice_reference_number: invoice.invoice_reference_number || '',
      invoice_total_amount_excl_gst: String(invoice.invoice_total_amount_excl_gst || ''),
      invoice_type: invoice.invoice_type,
      invoice_date: formatDateForInput(invoice.invoice_date),
      description: invoice.description || '',
    });
    setInvoiceError('');
  };

  const handleSaveInvoice = async () => {
    if (!invoiceModalContext) return;

    if (!invoiceForm.invoice_reference_number.trim() || !invoiceForm.invoice_total_amount_excl_gst || !invoiceForm.invoice_date) {
      setInvoiceError('Invoice reference, amount, and invoice date are required.');
      return;
    }

    try {
      await billingApi.upsertInvoice(project.id, {
        id: editingInvoice?.id,
        billing_year: invoiceModalContext.year,
        billing_month: invoiceModalContext.month,
        invoice_reference_number: invoiceForm.invoice_reference_number.trim(),
        invoice_total_amount_excl_gst: parseNumericAmount(invoiceForm.invoice_total_amount_excl_gst),
        invoice_type: invoiceForm.invoice_type,
        invoice_date: invoiceForm.invoice_date,
        description: invoiceForm.description.trim(),
      });

      await refreshInvoices();
      setEditingInvoice(null);
      resetInvoiceForm();
      setInvoiceError('');
    } catch (error) {
      console.error('Error saving invoice:', error);
      setInvoiceError('Failed to save invoice. Please try again.');
    }
  };

  const handleDeleteInvoice = async (invoiceId: number) => {
    if (!window.confirm('Delete this invoice?')) return;
    try {
      await billingApi.deleteInvoice(project.id, invoiceId);
      await refreshInvoices();
      if (editingInvoice?.id === invoiceId) {
        setEditingInvoice(null);
        resetInvoiceForm();
      }
    } catch (error) {
      console.error('Error deleting invoice:', error);
      setInvoiceError('Failed to delete invoice.');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!projectData) {
    return (
      <div className="p-6">
        <button onClick={onBack} className="flex items-center gap-2 text-blue-600 hover:text-blue-700 mb-4">
          <ArrowLeft className="w-4 h-4" />
          Back to Cloud Projects
        </button>
        <div className="text-center text-gray-500">Project not found</div>
      </div>
    );
  }

  const partnerName = partners.find((p) => p.id === projectData.billing_partner_id)?.name || 'Not assigned';
  const hasPortalBilling = billingEntries.some((entry) => Number(entry.portal_billing) > 0);
  const hasSalesBilling = billingEntries.some((entry) => Number(entry.sales_billing) > 0);
  const sortedBillingEntries = [...billingEntries].sort((a, b) => {
    const aKey = toYearMonthKey(Number(a.billing_year), Number(a.billing_month));
    const bKey = toYearMonthKey(Number(b.billing_year), Number(b.billing_month));
    return aKey.localeCompare(bKey);
  });
  const totalPortalBilling = sortedBillingEntries.reduce((sum, e) => sum + Number(e.portal_billing), 0);
  const totalSalesBilling = sortedBillingEntries.reduce((sum, e) => sum + Number(e.sales_billing), 0);
  const totalPurchaseBilling = sortedBillingEntries.reduce((sum, e) => sum + Number(e.purchase_billing), 0);
  const latestBillingEntry = sortedBillingEntries.length > 0 ? sortedBillingEntries[sortedBillingEntries.length - 1] : null;
  const projectDataAny = projectData as any;
  const configuredMonthlyPurchaseValue = parseNumericAmount(
    projectDataAny.monthly_purchasing_value ?? projectDataAny.monthly_purchase_value ?? 0
  );
  const configuredMonthlySalesValue = parseNumericAmount(
    projectDataAny.monthly_sales_value ?? projectDataAny.monthly_sale_value ?? 0
  );
  const summaryMonthlyPurchaseValue = configuredMonthlyPurchaseValue > 0
    ? configuredMonthlyPurchaseValue
    : Number(latestBillingEntry?.purchase_billing || totalPurchaseBilling || 0);
  const summaryMonthlySalesValue = configuredMonthlySalesValue > 0
    ? configuredMonthlySalesValue
    : Number(latestBillingEntry?.sales_billing || totalSalesBilling || 0);
  const summaryProfitMargin = summaryMonthlySalesValue - summaryMonthlyPurchaseValue;
  const invoiceTotalsByMonth = projectInvoices.reduce<Record<string, number>>((acc, invoice) => {
    const key = toYearMonthKey(Number(invoice.billing_year), Number(invoice.billing_month));
    acc[key] = Number(acc[key] || 0) + parseNumericAmount(invoice.invoice_total_amount_excl_gst);
    return acc;
  }, {});
  const paygInvoiceTotalsByMonth = projectInvoices
    .filter((inv) => inv.invoice_type === 'PAYG')
    .reduce<Record<string, number>>((acc, invoice) => {
      const key = toYearMonthKey(Number(invoice.billing_year), Number(invoice.billing_month));
      acc[key] = Number(acc[key] || 0) + parseNumericAmount(invoice.invoice_total_amount_excl_gst);
      return acc;
    }, {});
  const riInvoiceTotalsByMonth = projectInvoices
    .filter((inv) => inv.invoice_type === 'RI')
    .reduce<Record<string, number>>((acc, invoice) => {
      const key = toYearMonthKey(Number(invoice.billing_year), Number(invoice.billing_month));
      acc[key] = Number(acc[key] || 0) + parseNumericAmount(invoice.invoice_total_amount_excl_gst);
      return acc;
    }, {});
  const hasPaygItems = projectItems.some((item) => String(item.model || '').toUpperCase().includes('PAYG'));
  const hasRiItems = projectItems.some((item) => {
    const m = String(item.model || '').toUpperCase();
    return m.includes('RI') || m.includes('SAV');
  });
  const totalPaygInvoiceAmount = Object.values(paygInvoiceTotalsByMonth).reduce((sum, v) => sum + v, 0);
  const totalRiInvoiceAmount = Object.values(riInvoiceTotalsByMonth).reduce((sum, v) => sum + v, 0);
  const totalInvoiceAmount = Object.values(invoiceTotalsByMonth).reduce((sum, value) => sum + Number(value || 0), 0);
  const salesHeaderNameById = salesItems.reduce<Record<number, string>>((acc, item) => {
    acc[item.id] = item.header_name;
    return acc;
  }, {});
  const purchaseHeaderNameById = projectPurchaseHeaders.reduce<Record<number, string>>((acc, item) => {
    acc[item.id] = item.header_name;
    return acc;
  }, {});
  const salesBillingHeaderRows = Object.entries(
    projectItems.reduce<Record<number, number[]>>((acc, item) => {
      const headerId = Number(item.sales_header_id);
      if (Number.isNaN(headerId)) return acc;
      if (!acc[headerId]) acc[headerId] = [];
      acc[headerId].push(Number(item.id));
      return acc;
    }, {})
  )
    .map(([salesHeaderId, itemIds]) => ({
      salesHeaderId: Number(salesHeaderId),
      headerName: salesHeaderNameById[Number(salesHeaderId)] || `Header ${salesHeaderId}`,
      itemCount: itemIds.length,
    }))
    .sort((a, b) => a.headerName.localeCompare(b.headerName));

  return (
    <div className="p-6 max-w-7xl mx-auto">
      {/* Back Button */}
      <button onClick={onBack} className="flex items-center gap-2 text-blue-600 hover:text-blue-700 mb-6 font-semibold">
        <ArrowLeft className="w-4 h-4" />
        Back to Cloud Projects
      </button>

      {/* Project Header */}
      <div className="bg-white rounded-xl shadow-lg p-6 mb-6 border-l-4 border-blue-600">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">{projectData.project_name}</h1>
            <p className="text-gray-600 mt-2">Project Owner: {projectData.owner_name}</p>
            <p className="text-gray-600">Email: {projectData.owner_email}</p>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-blue-50 p-4 rounded-lg">
              <p className="text-xs text-gray-600 uppercase">Start Date</p>
              <p className="text-lg font-semibold text-gray-900">{new Date(projectData.start_date).toLocaleDateString()}</p>
            </div>
            <div className="bg-blue-50 p-4 rounded-lg">
              <p className="text-xs text-gray-600 uppercase">End Date</p>
              <p className="text-lg font-semibold text-gray-900">{new Date(projectData.end_date).toLocaleDateString()}</p>
            </div>
            <div className="bg-emerald-50 p-4 rounded-lg">
              <p className="text-xs text-gray-600 uppercase">Tenure</p>
              <p className="text-lg font-semibold text-gray-900">
                {projectData.tenure_years}Y {projectData.tenure_months}M
              </p>
            </div>
            <div className="bg-purple-50 p-4 rounded-lg">
              <p className="text-xs text-gray-600 uppercase">Billing Partner</p>
              <p className="text-lg font-semibold text-gray-900">{partnerName}</p>
            </div>
          </div>
        </div>

        {/* Financial Details */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6 pt-6 border-t border-gray-200">
          <div>
            <p className="text-xs text-gray-600 uppercase mb-1">Total Purchase Value</p>
            <p className="text-2xl font-bold text-gray-900">₹{summaryMonthlyPurchaseValue.toLocaleString(undefined, { maximumFractionDigits: 2 })}</p>
          </div>
          <div>
            <p className="text-xs text-gray-600 uppercase mb-1">Monthly Sales Value</p>
            <p className="text-2xl font-bold text-gray-900">₹{summaryMonthlySalesValue.toLocaleString(undefined, { maximumFractionDigits: 2 })}</p>
          </div>
          <div>
            <p className="text-xs text-gray-600 uppercase mb-1">Profit Margin</p>
            <p className={`text-2xl font-bold ${summaryProfitMargin >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
              ₹{summaryProfitMargin.toLocaleString(undefined, { maximumFractionDigits: 2 })}
            </p>
          </div>
        </div>
      </div>

      {/* Discount Section */}
      <div className="bg-white rounded-xl shadow-lg overflow-hidden border-l-4 border-yellow-500">
        <button
          onClick={() => setExpandedDiscount(!expandedDiscount)}
          className="w-full flex items-center justify-between px-6 py-4 bg-gradient-to-r from-yellow-50 to-amber-50 hover:from-yellow-100 hover:to-amber-100 transition"
        >
          <div className="flex items-center gap-3">
            <div className="p-2 bg-yellow-200 rounded-lg">
              {expandedDiscount ? (
                <ChevronUp className="w-5 h-5 text-yellow-700" />
              ) : (
                <ChevronDown className="w-5 h-5 text-yellow-700" />
              )}
            </div>
            <h2 className="text-lg font-bold text-gray-900">Cloud Discounts & LSP Details</h2>
          </div>
        </button>

        {expandedDiscount && (
          <div className="p-6">
            {discounts.length === 0 && !showDiscountForm && (
              <div className="text-center py-8">
                <p className="text-gray-600 mb-4">No discounts configured for this project</p>
                <button
                  onClick={() => setShowDiscountForm(true)}
                  className="flex items-center gap-2 px-4 py-2 mx-auto bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
                >
                  <Plus className="w-4 h-4" />
                  Add Discount Details
                </button>
              </div>
            )}

            {discounts.length > 0 && !showDiscountForm && (
              <div className="mb-4">
                <button
                  onClick={() => setShowDiscountForm(true)}
                  className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
                >
                  <Plus className="w-4 h-4" />
                  Add New Year Discount
                </button>
              </div>
            )}

            {showDiscountForm && (
              <div className="bg-blue-50 p-6 rounded-lg mb-6 border border-blue-200">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">
                  {editingYear ? `Edit Discounts for ${editingYear}` : 'Add Cloud Discounts'}
                </h3>
                <form onSubmit={handleAddDiscount} className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* From Month */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">From Month *</label>
                      <select
                        required
                        value={formData.fromMonth}
                        onChange={(e) => setFormData({ ...formData, fromMonth: parseInt(e.target.value) })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="1">January</option>
                        <option value="2">February</option>
                        <option value="3">March</option>
                        <option value="4">April</option>
                        <option value="5">May</option>
                        <option value="6">June</option>
                        <option value="7">July</option>
                        <option value="8">August</option>
                        <option value="9">September</option>
                        <option value="10">October</option>
                        <option value="11">November</option>
                        <option value="12">December</option>
                      </select>
                    </div>
                    {/* From Year */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">From Year *</label>
                      <input
                        type="number"
                        required
                        value={formData.fromYear}
                        onChange={(e) => setFormData({ ...formData, fromYear: parseInt(e.target.value) })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                    {/* To Month */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">To Month *</label>
                      <select
                        required
                        value={formData.toMonth}
                        onChange={(e) => setFormData({ ...formData, toMonth: parseInt(e.target.value) })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="1">January</option>
                        <option value="2">February</option>
                        <option value="3">March</option>
                        <option value="4">April</option>
                        <option value="5">May</option>
                        <option value="6">June</option>
                        <option value="7">July</option>
                        <option value="8">August</option>
                        <option value="9">September</option>
                        <option value="10">October</option>
                        <option value="11">November</option>
                        <option value="12">December</option>
                      </select>
                    </div>
                    {/* To Year */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">To Year *</label>
                      <input
                        type="number"
                        required
                        value={formData.toYear}
                        onChange={(e) => setFormData({ ...formData, toYear: parseInt(e.target.value) })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                    {/* PAYG Discount */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">PAYG Discount %</label>
                      <input
                        type="number"
                        placeholder="0.00"
                        step="0.01"
                        min="0"
                        max="100"
                        value={formData.paygPercent}
                        onChange={(e) => setFormData({ ...formData, paygPercent: parseFloat(e.target.value) || 0 })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                    {/* RI Discount */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">RI Discount %</label>
                      <input
                        type="number"
                        placeholder="0.00"
                        step="0.01"
                        min="0"
                        max="100"
                        value={formData.riPercent}
                        onChange={(e) => setFormData({ ...formData, riPercent: parseFloat(e.target.value) || 0 })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                    {/* LSP Partner */}
                    <div className="md:col-span-2">
                      <label className="block text-sm font-medium text-gray-700 mb-1">LSP Partner (Optional)</label>
                      <select
                        value={formData.lspPartnerId ?? ''}
                        onChange={(e) => setFormData({ ...formData, lspPartnerId: e.target.value ? parseInt(e.target.value) : null })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="">Select partner</option>
                        {partners.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="flex gap-3">
                    <button
                      type="button"
                      onClick={handleCancelEdit}
                      className="flex-1 px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition font-semibold"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition font-semibold"
                    >
                      {editingYear ? 'Update Discounts' : 'Save Discounts'}
                    </button>
                  </div>
                </form>
              </div>
            )}

            {discounts.length > 0 && (
              <div className="overflow-x-auto rounded-2xl border border-gray-200 shadow-sm">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-slate-50">
                    <tr>
                      <th className="border-r border-slate-200 px-4 py-4 text-left text-xs font-semibold uppercase tracking-wider text-slate-600">From</th>
                      <th className="border-r border-slate-200 px-4 py-4 text-left text-xs font-semibold uppercase tracking-wider text-slate-600">To</th>
                      <th className="border-r border-slate-200 px-4 py-4 text-left text-xs font-semibold uppercase tracking-wider text-slate-600">PAYG Discount %</th>
                      <th className="border-r border-slate-200 px-4 py-4 text-left text-xs font-semibold uppercase tracking-wider text-slate-600">RI Discount %</th>
                      <th className="border-r border-slate-200 px-4 py-4 text-left text-xs font-semibold uppercase tracking-wider text-slate-600">LSP Partner</th>
                      <th className="px-4 py-4 text-center text-xs font-semibold uppercase tracking-wider text-slate-600">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 bg-white">
                    {Array.from(new Set(discounts.map(d => d.financial_year))).sort().reverse().map((year, idx) => {
                      const yearDiscounts = discounts.filter(d => d.financial_year === year);
                      const paygDiscount = yearDiscounts.find(d => d.discount_type === 'PAYG');
                      const riDiscount = yearDiscounts.find(d => d.discount_type === 'RI');
                      const lspPartner = paygDiscount?.lsp_partner_name || riDiscount?.lsp_partner_name || '—';
                      const period = parseFinancialPeriod(year);
                      
                      return (
                        <tr key={year} className={`transition-colors hover:bg-blue-50/40 ${idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/40'}`}>
                          <td className="border-r border-slate-100 px-4 py-3 text-sm font-semibold text-gray-900">{period.fromLabel}</td>
                          <td className="border-r border-slate-100 px-4 py-3 text-sm font-semibold text-gray-900">{period.toLabel}</td>
                          <td className="border-r border-slate-100 px-4 py-3 text-sm text-gray-900">
                            {paygDiscount ? (
                              <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded-full text-xs font-semibold">
                                {paygDiscount.discount_percent}%
                              </span>
                            ) : (
                              <span className="text-gray-400">—</span>
                            )}
                          </td>
                          <td className="border-r border-slate-100 px-4 py-3 text-sm text-gray-900">
                            {riDiscount ? (
                              <span className="px-2 py-1 bg-purple-100 text-purple-800 rounded-full text-xs font-semibold">
                                {riDiscount.discount_percent}%
                              </span>
                            ) : (
                              <span className="text-gray-400">—</span>
                            )}
                          </td>
                          <td className="border-r border-slate-100 px-4 py-3 text-sm text-gray-900">{lspPartner}</td>
                          <td className="px-4 py-3 text-center">
                            <div className="flex items-center justify-center gap-2">
                              <button
                                onClick={() => handleEditDiscount(year)}
                                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-blue-100 bg-blue-50 text-blue-600 transition hover:bg-blue-100"
                                title="Edit"
                              >
                                <Edit className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => {
                                  if (window.confirm(`Delete all discounts for ${year}?`)) {
                                    yearDiscounts.forEach(d => handleDeleteDiscount(d.id));
                                  }
                                }}
                                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-red-100 bg-red-50 text-red-600 transition hover:bg-red-100"
                                title="Delete"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Add Sales Header Section */}
      <div className="bg-white rounded-xl shadow-lg overflow-hidden border-l-4 border-indigo-500 mt-6">
        <button
          onClick={() => setExpandedSalesHeader(!expandedSalesHeader)}
          className="w-full flex items-center justify-between px-6 py-4 bg-gradient-to-r from-indigo-50 to-purple-50 hover:from-indigo-100 hover:to-purple-100 transition"
        >
          <div className="flex items-center gap-3">
            <div className="p-2 bg-indigo-200 rounded-lg">
              {expandedSalesHeader ? (
                <ChevronUp className="w-5 h-5 text-indigo-700" />
              ) : (
                <ChevronDown className="w-5 h-5 text-indigo-700" />
              )}
            </div>
            <h2 className="text-lg font-bold text-gray-900">Add Sales Header</h2>
          </div>
        </button>

        {expandedSalesHeader && (
          <div className="p-6">
            {!showSalesHeaderForm ? (
              <button
                onClick={() => {
                  setEditingSalesHeaderId(null);
                  setSalesHeaderForm({ header_name: '', quantity: '', description: '' });
                  setShowSalesHeaderForm(true);
                }}
                className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition"
              >
                <Plus className="w-4 h-4" />
                Add New Item
              </button>
            ) : (
              <form onSubmit={handleAddSalesHeader} className="space-y-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Header Name *</label>
                  <input
                    type="text"
                    required
                    value={salesHeaderForm.header_name}
                    onChange={(e) => setSalesHeaderForm({ ...salesHeaderForm, header_name: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                    placeholder="e.g., Cloud Infrastructure"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Quantity (Numeric) *</label>
                  <input
                    type="number"
                    required
                    min="0"
                    step="0.01"
                    value={salesHeaderForm.quantity}
                    onChange={(e) => setSalesHeaderForm({ ...salesHeaderForm, quantity: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                    placeholder="0"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Description</label>
                  <textarea
                    value={salesHeaderForm.description}
                    onChange={(e) => setSalesHeaderForm({ ...salesHeaderForm, description: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                    placeholder="Add any additional details..."
                    rows={3}
                  />
                </div>
                <div className="flex gap-3">
                  <button
                    type="submit"
                    className="flex-1 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition font-semibold"
                  >
                    {editingSalesHeaderId ? 'Update Item' : 'Add Item'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowSalesHeaderForm(false);
                      setSalesHeaderForm({ header_name: '', quantity: '', description: '' });
                      setEditingSalesHeaderId(null);
                    }}
                    className="flex-1 px-4 py-2 bg-gray-300 text-gray-700 rounded-lg hover:bg-gray-400 transition font-semibold"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}
          </div>
        )}
      </div>

      {/* Project Items Section */}
      <div className="bg-white rounded-xl shadow-lg overflow-hidden border-l-4 border-green-500 mt-6">
        <button
          onClick={() => setExpandedProjectItems(!expandedProjectItems)}
          className="w-full flex items-center justify-between px-6 py-4 bg-gradient-to-r from-green-50 to-emerald-50 hover:from-green-100 hover:to-emerald-100 transition"
        >
          <div className="flex items-center gap-3">
            <div className="p-2 bg-green-200 rounded-lg">
              {expandedProjectItems ? (
                <ChevronUp className="w-5 h-5 text-green-700" />
              ) : (
                <ChevronDown className="w-5 h-5 text-green-700" />
              )}
            </div>
            <h2 className="text-lg font-bold text-gray-900">Project Items</h2>
          </div>
        </button>

        {expandedProjectItems && (
          <div className="p-6">
            {showProjectItemForm && (
              <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
                <div ref={projectItemModalRef} className="max-h-[90vh] w-full max-w-7xl overflow-y-auto rounded-xl bg-white p-6 shadow-2xl">
                  <div className="mb-4 flex items-center justify-between">
                    <div>
                      <h3 className="text-xl font-bold text-gray-900">
                        {editingProjectItem ? 'Edit Project Item' : 'Add Project Items'}
                      </h3>
                      {!editingProjectItem && selectedSalesHeaderId && (
                        <p className="mt-1 text-sm text-gray-600">
                          Sales Header: <span className="font-semibold text-gray-800">{salesItems.find((h) => h.id === selectedSalesHeaderId)?.header_name || '—'}</span>
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={closeProjectItemModal}
                      className="rounded-lg px-3 py-2 text-sm font-medium text-gray-600 hover:bg-gray-100"
                    >
                      Close
                    </button>
                  </div>

                  {!editingProjectItem && queuedProjectItems.length > 0 && (
                    <div className="mb-6 overflow-x-auto rounded-xl border border-gray-200">
                      <div className="border-b border-gray-200 bg-slate-50 px-4 py-3 text-sm font-semibold text-gray-800">
                        Added Items (Draft) - {queuedProjectItems.length}
                      </div>
                      <table className="min-w-full divide-y divide-gray-200 text-xs">
                        <thead className="bg-slate-100">
                          <tr>
                            <th className="px-3 py-2 text-left font-semibold text-slate-700">Product Type</th>
                            <th className="px-3 py-2 text-left font-semibold text-slate-700">Product Name</th>
                            <th className="px-3 py-2 text-left font-semibold text-slate-700">Distributor</th>
                            <th className="px-3 py-2 text-left font-semibold text-slate-700">Price</th>
                            <th className="px-3 py-2 text-left font-semibold text-slate-700">Unit</th>
                            <th className="px-3 py-2 text-left font-semibold text-slate-700">Qty</th>
                            <th className="px-3 py-2 text-left font-semibold text-slate-700">Model</th>
                            <th className="px-3 py-2 text-left font-semibold text-slate-700">Deployed</th>
                            <th className="px-3 py-2 text-left font-semibold text-slate-700">Discovery</th>
                            <th className="px-3 py-2 text-left font-semibold text-slate-700">Purchase Header</th>
                            <th className="px-3 py-2 text-left font-semibold text-slate-700">Resource ID</th>
                            <th className="px-3 py-2 text-left font-semibold text-slate-700">Description</th>
                            <th className="px-3 py-2 text-center font-semibold text-slate-700">Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100 bg-white">
                          {queuedProjectItems.map((row, idx) => (
                            <tr key={`${row.product}-${row.type}-${idx}`} className={idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/40'}>
                              <td className="px-3 py-2">{row.product || '-'}</td>
                              <td className="px-3 py-2">{row.type || '-'}</td>
                              <td className="px-3 py-2">{row.distributor || '-'}</td>
                              <td className="px-3 py-2">{row.quoted_price || '-'}</td>
                              <td className="px-3 py-2">{row.unit_measure || '-'}</td>
                              <td className="px-3 py-2">{row.quantity}</td>
                              <td className="px-3 py-2">{row.model || '-'}</td>
                              <td className="px-3 py-2">{formatDateForDisplay(row.deployed_on || '')}</td>
                              <td className="px-3 py-2">{row.discovery_status || '-'}</td>
                              <td className="px-3 py-2">{row.purchase_header || '-'}</td>
                              <td className="px-3 py-2">{row.resource_id || '-'}</td>
                              <td className="max-w-[220px] truncate px-3 py-2">{row.description || '-'}</td>
                              <td className="px-3 py-2 text-center">
                                <button
                                  type="button"
                                  onClick={() => setQueuedProjectItems((prev) => prev.filter((_, i) => i !== idx))}
                                  className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-red-100 bg-red-50 text-red-600 hover:bg-red-100"
                                  title="Remove"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}

                  <form onSubmit={editingProjectItem ? handleUpdateProjectItem : (e) => e.preventDefault()} className="space-y-4">
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">Product Type *</label>
                      <select
                        required
                        value={projectItemForm.product}
                        onChange={(e) => setProjectItemForm({ ...projectItemForm, product: e.target.value, type: '' })}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                      >
                        <option value="">Select Product Type</option>
                        {cloudProductTypes.map((item) => (
                          <option key={item} value={item}>{item}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">Product Name *</label>
                      <select
                        required
                        value={projectItemForm.type}
                        onChange={(e) => setProjectItemForm({ ...projectItemForm, type: e.target.value })}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                      >
                        <option value="">Select Product Name</option>
                        {filteredProductNames.map((item) => (
                          <option key={item} value={item}>{item}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">Distributor</label>
                      <select
                        value={projectItemForm.distributor}
                        onChange={(e) => setProjectItemForm({ ...projectItemForm, distributor: e.target.value })}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                      >
                        <option value="">Select Distributor</option>
                        {partners.map((partner) => (
                          <option key={partner.id} value={partner.name}>{partner.name}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">Quoted Price</label>
                      <input
                        type="number"
                        step="0.01"
                        value={projectItemForm.quoted_price}
                        onChange={(e) => setProjectItemForm({ ...projectItemForm, quoted_price: e.target.value })}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                        placeholder="0.00"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">Unit Measure</label>
                      <select
                        value={projectItemForm.unit_measure}
                        onChange={(e) => setProjectItemForm({ ...projectItemForm, unit_measure: e.target.value })}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                      >
                        <option value="">Select Unit Measure</option>
                        <option value="Hourly">Hourly</option>
                        <option value="Daily">Daily</option>
                        <option value="Monthly">Monthly</option>
                        <option value="Quarterly">Quarterly</option>
                        <option value="Yearly">Yearly</option>
                        <option value="Lot">Lot</option>
                        <option value="GB">GB</option>
                        <option value="TB">TB</option>
                        <option value="Unit">Unit</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">Quantity (Numeric) *</label>
                      <input
                        type="number"
                        required
                        step="0.01"
                        value={projectItemForm.quantity}
                        onChange={(e) => setProjectItemForm({ ...projectItemForm, quantity: e.target.value })}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                        placeholder="0"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">Model Type</label>
                      <div className="flex gap-4 py-2">
                        {['PAYG', 'RI', 'Saving'].map((option) => (
                          <label key={option} className="inline-flex items-center gap-2 text-sm text-gray-700">
                            <input
                              type="radio"
                              name="modelType"
                              value={option}
                              checked={projectItemForm.model === option}
                              onChange={(e) => setProjectItemForm({ ...projectItemForm, model: e.target.value })}
                            />
                            {option}
                          </label>
                        ))}
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">Deployed On</label>
                      <input
                        type="date"
                        value={projectItemForm.deployed_on}
                        onChange={(e) => setProjectItemForm({ ...projectItemForm, deployed_on: e.target.value })}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">Discovery Status</label>
                      <select
                        value={projectItemForm.discovery_status}
                        onChange={(e) => setProjectItemForm({ ...projectItemForm, discovery_status: e.target.value })}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                      >
                        <option value="">Select Discovery Status</option>
                        <option value="Discovered">Discovered</option>
                        <option value="Undiscovered">Undiscovered</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">Purchase Header</label>
                      <select
                        value={projectItemForm.purchase_header}
                        onChange={(e) => setProjectItemForm({ ...projectItemForm, purchase_header: e.target.value })}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                      >
                        <option value="">Select Purchase Header</option>
                        {projectPurchaseHeaders.map((item) => (
                          <option key={item.id} value={item.header_name}>{item.header_name}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">Resource ID</label>
                      <input
                        type="text"
                        value={projectItemForm.resource_id}
                        onChange={(e) => setProjectItemForm({ ...projectItemForm, resource_id: e.target.value })}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                        placeholder="Resource ID"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Description</label>
                    <textarea
                      value={projectItemForm.description}
                      onChange={(e) => setProjectItemForm({ ...projectItemForm, description: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                      placeholder="Additional description"
                      rows={3}
                    />
                  </div>
                    <div className="flex gap-3">
                      {editingProjectItem ? (
                        <button
                          type="submit"
                          className="flex-1 rounded-lg bg-indigo-600 px-4 py-2 font-semibold text-white transition hover:bg-indigo-700"
                        >
                          Update Item
                        </button>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={handleQueueProjectItem}
                            className="flex-1 rounded-lg bg-indigo-600 px-4 py-2 font-semibold text-white transition hover:bg-indigo-700"
                          >
                            Add Item {queuedProjectItems.length > 0 ? `(${queuedProjectItems.length})` : ''}
                          </button>
                          <button
                            type="button"
                            onClick={handleSubmitQueuedProjectItems}
                            className="flex-1 rounded-lg bg-emerald-600 px-4 py-2 font-semibold text-white transition hover:bg-emerald-700"
                          >
                            Submit
                          </button>
                        </>
                      )}
                      <button
                        type="button"
                        onClick={closeProjectItemModal}
                        className="flex-1 rounded-lg bg-gray-300 px-4 py-2 font-semibold text-gray-700 transition hover:bg-gray-400"
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}

            {/* Table showing Sales Headers and Project Items */}
            <div className="overflow-x-auto rounded-2xl border border-gray-200 shadow-sm">
              <table className="min-w-full divide-y divide-gray-200 text-sm">
                <thead className="bg-slate-100">
                  <tr>
                    <th className="border-r border-slate-200 px-4 py-4 text-left text-xs font-semibold uppercase tracking-wider text-slate-700">SNo</th>
                    <th className="border-r border-slate-200 px-4 py-4 text-left text-xs font-semibold uppercase tracking-wider text-slate-700">Product Type</th>
                    <th className="border-r border-slate-200 px-4 py-4 text-left text-xs font-semibold uppercase tracking-wider text-slate-700">Product Name</th>
                    <th className="border-r border-slate-200 px-4 py-4 text-left text-xs font-semibold uppercase tracking-wider text-slate-700">Distributor</th>
                    <th className="border-r border-slate-200 px-4 py-4 text-left text-xs font-semibold uppercase tracking-wider text-slate-700">Quoted Price</th>
                    <th className="border-r border-slate-200 px-4 py-4 text-left text-xs font-semibold uppercase tracking-wider text-slate-700">Unit Measure</th>
                    <th className="border-r border-slate-200 px-4 py-4 text-left text-xs font-semibold uppercase tracking-wider text-slate-700">Quantity</th>
                    <th className="border-r border-slate-200 px-4 py-4 text-left text-xs font-semibold uppercase tracking-wider text-slate-700">Model Type</th>
                    <th className="border-r border-slate-200 px-4 py-4 text-left text-xs font-semibold uppercase tracking-wider text-slate-700">Deployed On</th>
                    <th className="border-r border-slate-200 px-4 py-4 text-left text-xs font-semibold uppercase tracking-wider text-slate-700">Discovery Status</th>
                    <th className="border-r border-slate-200 px-4 py-4 text-left text-xs font-semibold uppercase tracking-wider text-slate-700">Purchase Header</th>
                    <th className="border-r border-slate-200 px-4 py-4 text-left text-xs font-semibold uppercase tracking-wider text-slate-700">Description</th>
                    <th className="border-r border-slate-200 px-4 py-4 text-left text-xs font-semibold uppercase tracking-wider text-slate-700">Resource ID</th>
                    <th className="px-4 py-4 text-center text-xs font-semibold uppercase tracking-wider text-slate-700">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 bg-white">
                  {salesItems.map((salesHeader, headerIdx) => {
                    const itemsForHeader = projectItems.filter(item => item.sales_header_id === salesHeader.id);
                    return (
                      <React.Fragment key={salesHeader.id}>
                        {/* Sales Header Row */}
                        <tr className="bg-slate-100/80">
                          <td colSpan={12} className="border-r border-slate-200 px-4 py-3 font-semibold text-gray-900">{salesHeader.header_name}</td>
                          <td className="border-r border-slate-200 px-4 py-3 text-gray-700">{salesHeader.description}</td>
                          <td className="px-4 py-3 text-center">
                            <div className="flex items-center justify-center gap-2">
                              <button
                                onClick={() => {
                                  setSelectedSalesHeaderId(salesHeader.id);
                                  setEditingProjectItem(null);
                                  setQueuedProjectItems([]);
                                  resetProjectItemForm();
                                  setShowProjectItemForm(true);
                                }}
                                className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-3 py-2 text-xs font-medium text-white transition hover:bg-blue-700"
                                title="Add Item"
                              >
                                <Plus className="w-4 h-4 inline" /> Add Item
                              </button>
                              <button
                                onClick={() => handleEditSalesHeader(salesHeader)}
                                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-indigo-100 bg-indigo-50 text-indigo-600 transition hover:bg-indigo-100"
                                title="Edit Sales Header"
                              >
                                <Edit className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => handleDeleteSalesItem(salesHeader.id)}
                                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-red-100 bg-red-50 text-red-600 transition hover:bg-red-100"
                                title="Delete Sales Header"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                        {/* Project Items Rows */}
                        {itemsForHeader.length > 0 ? (
                          itemsForHeader.map((item, itemIdx) => (
                            <tr
                              key={item.id}
                              className={`transition-colors hover:bg-slate-50 ${
                                Number(item.is_active) === 0
                                  ? 'bg-rose-50/70 text-gray-500'
                                  : itemIdx % 2 === 0
                                    ? 'bg-white'
                                    : 'bg-slate-50/40'
                              }`}
                            >
                              <td className="border-r border-slate-100 px-4 py-3 font-medium text-slate-500">{headerIdx + 1}.{itemIdx + 1}</td>
                              <td className="border-r border-slate-100 px-4 py-3">
                                <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
                                  Number(item.is_active) === 0 ? 'bg-rose-100 text-rose-700' : 'bg-blue-100 text-blue-700'
                                }`}>
                                  {item.product}
                                </span>
                              </td>
                              <td className="border-r border-slate-100 px-4 py-3 font-medium text-slate-800">{item.type || '-'}</td>
                              <td className="border-r border-slate-100 px-4 py-3 text-slate-700">{item.distributor || '-'}</td>
                              <td className="border-r border-slate-100 px-4 py-3 text-slate-700">{item.quoted_price || '-'}</td>
                              <td className="border-r border-slate-100 px-4 py-3">
                                <span className="inline-flex rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">
                                  {item.unit_measure || '-'}
                                </span>
                              </td>
                              <td className="border-r border-slate-100 px-4 py-3 font-semibold text-slate-800">{item.quantity}</td>
                              <td className="border-r border-slate-100 px-4 py-3">
                                <span className={`inline-flex rounded-full px-3 py-1 text-xs font-medium ${
                                  item.model === 'PAYG'
                                    ? 'bg-emerald-50 text-emerald-700'
                                    : item.model === 'RI'
                                      ? 'bg-indigo-50 text-indigo-700'
                                      : item.model === 'Saving'
                                        ? 'bg-amber-50 text-amber-700'
                                        : 'bg-slate-100 text-slate-700'
                                }`}>
                                  {item.model || '-'}
                                </span>
                              </td>
                              <td className="border-r border-slate-100 px-4 py-3 text-slate-700">{formatDateForDisplay(item.deployed_on)}</td>
                              <td className="border-r border-slate-100 px-4 py-3">
                                <span className={`inline-flex rounded-full px-3 py-1 text-xs font-medium ${
                                  item.discovery_status === 'Discovered'
                                    ? 'bg-emerald-50 text-emerald-700'
                                    : item.discovery_status === 'Undiscovered'
                                      ? 'bg-orange-50 text-orange-700'
                                      : 'bg-slate-100 text-slate-700'
                                }`}>
                                  {item.discovery_status || '-'}
                                </span>
                              </td>
                              <td className="border-r border-slate-100 px-4 py-3 text-slate-700">{item.purchase_header || '-'}</td>
                              <td className="border-r border-slate-100 px-4 py-3 max-w-xs truncate text-slate-700">{item.description || '-'}</td>
                              <td className="border-r border-slate-100 px-4 py-3 font-mono text-xs text-slate-700">{item.resource_id || '-'}</td>
                              <td className="px-4 py-3 text-center">
                                <div className="flex items-center justify-center gap-2">
                                  <button
                                    onClick={() => handleEditProjectItem(item)}
                                    disabled={Number(item.is_active) === 0}
                                    className={`inline-flex h-9 w-9 items-center justify-center rounded-lg border transition ${
                                      Number(item.is_active) === 0
                                        ? 'cursor-not-allowed border-gray-200 bg-gray-100 text-gray-400'
                                        : 'border-indigo-100 bg-indigo-50 text-indigo-600 hover:bg-indigo-100'
                                    }`}
                                    title={Number(item.is_active) === 0 ? 'Disabled items cannot be edited' : 'Edit Item'}
                                  >
                                    <Edit className="w-4 h-4" />
                                  </button>
                                  <button
                                    onClick={() => handleOpenDisableModal(item)}
                                    disabled={Number(item.is_active) === 0}
                                    className={`px-3 py-2 text-xs font-medium rounded-lg transition ${
                                      Number(item.is_active) === 0
                                        ? 'bg-gray-200 text-gray-500 cursor-not-allowed'
                                        : 'bg-amber-100 text-amber-700 hover:bg-amber-200'
                                    }`}
                                    title={Number(item.is_active) === 0 ? 'Already Disabled' : 'Disable Item'}
                                  >
                                    {Number(item.is_active) === 0 ? 'Disabled' : 'Disable'}
                                  </button>
                                  <button
                                    onClick={() => handleDeleteProjectItem(item)}
                                    className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-red-100 bg-red-50 text-red-600 transition hover:bg-red-100"
                                    title="Delete Item"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))
                        ) : (
                          <tr className="border-b border-gray-200">
                            <td colSpan={14} className="px-4 py-3 text-center text-gray-500 italic">
                              No items added for this header
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })}
                  {salesItems.length === 0 && (
                    <tr>
                      <td colSpan={14} className="px-4 py-3 text-center text-gray-500">
                        No sales headers added yet. Please add a Sales Header first.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {showDisableItemModal && (
              <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
                <div className="relative w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
                  <button
                    type="button"
                    onClick={() => {
                      setShowDisableItemModal(false);
                      setItemToDisable(null);
                      setDisableDate('');
                      setDisableModalError('');
                    }}
                    className="absolute right-4 top-4 rounded-full p-1.5 text-gray-500 transition hover:bg-gray-100 hover:text-gray-700"
                    aria-label="Close popup"
                  >
                    <X className="h-5 w-5" />
                  </button>
                  <h3 className="text-lg font-bold text-gray-900 mb-2">Disable Project Item</h3>
                  <p className="text-sm text-gray-600 mb-4">
                    Please provide discontinued date for this item.
                  </p>

                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Discontinued Date *</label>
                    <input
                      type="date"
                      value={disableDate}
                      onChange={(e) => {
                        setDisableDate(e.target.value);
                        setDisableModalError('');
                      }}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>

                  {disableModalError && (
                    <div className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                      {disableModalError}
                    </div>
                  )}

                  <div className="mt-5 flex gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setShowDisableItemModal(false);
                        setItemToDisable(null);
                        setDisableDate('');
                        setDisableModalError('');
                      }}
                      className="flex-1 px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition font-semibold"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={handleDisableProjectItem}
                      className="flex-1 px-4 py-2 bg-amber-500 text-white rounded-lg hover:bg-amber-600 transition font-semibold"
                    >
                      Disable Item
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Bills Section */}
      <div className="mt-6 overflow-hidden rounded-xl border-l-4 border-cyan-500 bg-white shadow-lg">
        <button
          onClick={() => setExpandedBiils(!expandedBiils)}
          className="w-full flex items-center justify-between px-6 py-4 bg-gradient-to-r from-cyan-50 to-sky-50 hover:from-cyan-100 hover:to-sky-100 transition"
        >
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-cyan-200 p-2">
              {expandedBiils ? (
                <ChevronUp className="h-5 w-5 text-cyan-700" />
              ) : (
                <ChevronDown className="h-5 w-5 text-cyan-700" />
              )}
            </div>
            <h2 className="text-lg font-bold text-gray-900">Bills</h2>
          </div>
        </button>

        {expandedBiils && (
          <div className="p-6">
            <div className="mb-5 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => openBillingModal('portal')}
                className="rounded-lg bg-cyan-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-cyan-700"
              >
                Portal Billing
              </button>
              <button
                type="button"
                onClick={() => openBillingModal('sales')}
                disabled={!hasPortalBilling}
                className={`rounded-lg px-4 py-2 text-sm font-semibold text-white transition ${
                  hasPortalBilling ? 'bg-indigo-600 hover:bg-indigo-700' : 'cursor-not-allowed bg-gray-300'
                }`}
              >
                Sales Bill
              </button>
              <button
                type="button"
                onClick={() => openBillingModal('purchase')}
                disabled={!hasSalesBilling}
                className={`rounded-lg px-4 py-2 text-sm font-semibold text-white transition ${
                  hasSalesBilling ? 'bg-emerald-600 hover:bg-emerald-700' : 'cursor-not-allowed bg-gray-300'
                }`}
              >
                Purchase Bill
              </button>
            </div>

            <div className="overflow-x-auto rounded-2xl border border-gray-200 shadow-sm">
              <table className="min-w-full divide-y divide-gray-200 text-sm">
                <thead className="bg-slate-100">
                  <tr>
                    <th className="border-r border-slate-200 px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-700">Year</th>
                    <th className="border-r border-slate-200 px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-700">Month</th>
                    <th className="border-r border-slate-200 px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-700">Portal Billing</th>
                    <th className="border-r border-slate-200 px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-700">Sales Bill</th>
                    <th className="border-r border-slate-200 px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-700">Purchase Bill</th>
                    <th className="border-r border-slate-200 px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-700">Invoice Total</th>
                    <th className="border-r border-slate-200 px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-700">PAYG Discount</th>
                    <th className="border-r border-slate-200 px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-700">RI Discount</th>
                    <th className="px-4 py-3 text-center text-xs font-semibold uppercase tracking-wider text-slate-700">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 bg-white">
                  {sortedBillingEntries.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="px-4 py-4 text-center text-gray-500">
                        No billing created yet. Start with Portal Billing.
                      </td>
                    </tr>
                  ) : (
                    sortedBillingEntries.map((entry, idx) => {
                      const hasInvoiceOverage = hasInvoiceOverageForMonth(entry);
                      const baseRowClass = idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/40';
                      const alertRowClass = idx % 2 === 0 ? 'bg-red-50/80' : 'bg-red-100/70';

                      return (
                      <tr key={entry.id} className={hasInvoiceOverage ? alertRowClass : baseRowClass}>
                        <td className="border-r border-slate-100 px-4 py-3 text-slate-700">{entry.billing_year}</td>
                        <td className="border-r border-slate-100 px-4 py-3 text-slate-700">{MONTH_SHORT_NAMES[Number(entry.billing_month) - 1]}</td>
                        <td className="border-r border-slate-100 px-4 py-3">
                          {Number(entry.portal_billing) > 0 ? (
                            <div className="flex items-center justify-between gap-2">
                              <button
                                type="button"
                                onClick={() => openBillingEditModal(entry, 'portal')}
                                className="font-semibold text-cyan-700 hover:text-cyan-900 hover:underline transition"
                              >
                                ₹{Number(entry.portal_billing).toLocaleString(undefined, { maximumFractionDigits: 2 })}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteBillingType(entry, 'portal')}
                                className="text-red-500 transition hover:text-red-700"
                                title="Delete Portal Billing"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          ) : (
                            <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-500">Pending</span>
                          )}
                        </td>
                        <td className="border-r border-slate-100 px-4 py-3">
                          {Number(entry.sales_billing) > 0 ? (
                            <div className="flex items-center justify-between gap-2">
                              <button
                                type="button"
                                onClick={() => openBillingEditModal(entry, 'sales')}
                                className="font-semibold text-indigo-700 hover:text-indigo-900 hover:underline transition"
                              >
                                ₹{Number(entry.sales_billing).toLocaleString(undefined, { maximumFractionDigits: 2 })}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteBillingType(entry, 'sales')}
                                className="text-red-500 transition hover:text-red-700"
                                title="Delete Sales Bill"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          ) : (
                            <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-500">Pending</span>
                          )}
                        </td>
                        <td className="border-r border-slate-100 px-4 py-3">
                          {Number(entry.purchase_billing) > 0 ? (
                            <div className="flex items-center justify-between gap-2">
                              <button
                                type="button"
                                onClick={() => openBillingEditModal(entry, 'purchase')}
                                className="font-semibold text-emerald-700 hover:text-emerald-900 hover:underline transition"
                              >
                                ₹{Number(entry.purchase_billing).toLocaleString(undefined, { maximumFractionDigits: 2 })}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteBillingType(entry, 'purchase')}
                                className="text-red-500 transition hover:text-red-700"
                                title="Delete Purchase Bill"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          ) : (
                            <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-500">Pending</span>
                          )}
                        </td>
                        <td className="border-r border-slate-100 px-4 py-3">
                          <button
                            type="button"
                            onClick={() => openInvoiceModal(Number(entry.billing_year), Number(entry.billing_month))}
                            className="text-left text-xs font-semibold text-amber-700 hover:text-amber-900 hover:underline transition"
                            title="Total Invoices"
                          >
                            ₹{Number((paygInvoiceTotalsByMonth[toYearMonthKey(Number(entry.billing_year), Number(entry.billing_month))] || 0) + (riInvoiceTotalsByMonth[toYearMonthKey(Number(entry.billing_year), Number(entry.billing_month))] || 0)).toLocaleString(undefined, { maximumFractionDigits: 2 })}
                          </button>
                        </td>
                        <td className="border-r border-slate-100 px-4 py-3 text-slate-700">{getDiscountPercentForMonth('PAYG', Number(entry.billing_year), Number(entry.billing_month))}%</td>
                        <td className="border-r border-slate-100 px-4 py-3 text-slate-700">{getDiscountPercentForMonth('RI', Number(entry.billing_year), Number(entry.billing_month))}%</td>
                        <td className="px-4 py-3 text-center">
                          {Number(entry.purchase_billing) > 0 ? (
                            <button
                              type="button"
                              onClick={() => openPurchaseViewSummary(entry)}
                              className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-emerald-50 hover:text-emerald-700"
                              title="View Purchase Bill Summary"
                            >
                              <Eye className="h-4 w-4" />
                              View
                            </button>
                          ) : (
                            <span className="text-slate-300">—</span>
                          )}
                        </td>
                      </tr>
                    );
                    })
                  )}
                </tbody>
                {sortedBillingEntries.length > 0 && (
                  <tfoot>
                    <tr className="bg-slate-100 font-semibold">
                      <td colSpan={2} className="border-r border-slate-200 px-4 py-3 text-slate-700 text-xs uppercase tracking-wider">Total</td>
                      <td className="border-r border-slate-200 px-4 py-3">
                        <span className="text-cyan-700 text-sm">₹{totalPortalBilling.toLocaleString(undefined, { maximumFractionDigits: 2 })}</span>
                      </td>
                      <td className="border-r border-slate-200 px-4 py-3">
                        <button
                          type="button"
                          className="font-bold text-indigo-700 hover:text-indigo-900 hover:underline transition text-sm"
                          onClick={() => {}}
                        >
                          ₹{totalSalesBilling.toLocaleString(undefined, { maximumFractionDigits: 2 })}
                        </button>
                      </td>
                      <td className="border-r border-slate-200 px-4 py-3">
                        <button
                          type="button"
                          className="font-bold text-emerald-700 hover:text-emerald-900 hover:underline transition text-sm"
                          onClick={() => {}}
                        >
                          ₹{totalPurchaseBilling.toLocaleString(undefined, { maximumFractionDigits: 2 })}
                        </button>
                      </td>
                      <td className="border-r border-slate-200 px-4 py-3">
                        <div className="flex flex-col gap-0.5">
                          {(hasPaygItems || (!hasPaygItems && !hasRiItems)) && (
                            <span className="text-xs font-bold text-amber-700"><span className="mr-1 text-slate-400 font-normal">PAYG</span>₹{totalPaygInvoiceAmount.toLocaleString(undefined, { maximumFractionDigits: 2 })}</span>
                          )}
                          {hasRiItems && (
                            <span className="text-xs font-bold text-violet-700"><span className="mr-1 text-slate-400 font-normal">RI</span>₹{totalRiInvoiceAmount.toLocaleString(undefined, { maximumFractionDigits: 2 })}</span>
                          )}
                        </div>
                      </td>
                      <td className="border-r border-slate-200 px-4 py-3 text-slate-500 text-xs">-</td>
                      <td className="border-r border-slate-200 px-4 py-3 text-slate-500 text-xs">-</td>
                      <td className="px-4 py-3 text-slate-500 text-xs">-</td>
                    </tr>
                  </tfoot>
                )}
              </table>
            </div>
          </div>
        )}
      </div>

      {billingModalType && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="relative w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
            <button
              type="button"
              onClick={closeBillingModal}
              className="absolute right-4 top-4 rounded-full p-1.5 text-gray-500 transition hover:bg-gray-100 hover:text-gray-700"
              aria-label="Close popup"
            >
              <X className="h-5 w-5" />
            </button>
            <h3 className="mb-2 text-lg font-bold text-gray-900">
              {billingModalType === 'portal'
                ? 'Create Portal Billing'
                : billingModalType === 'sales'
                  ? 'Create Sales Bill'
                  : 'Create Purchase Bill'}
            </h3>
            <p className="mb-4 text-sm text-gray-600">Select Year and Month</p>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-2 block text-sm font-semibold text-gray-700">Year</label>
                <select
                  value={billingForm.year}
                  onChange={(e) => {
                    const year = Number(e.target.value);
                    const months = getAllowedMonthsForYear(year);
                    setBillingForm({ year: e.target.value, month: String(months[0] || '') });
                    setBillingModalError('');
                  }}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:ring-2 focus:ring-cyan-500"
                >
                  {getAllowedYears().map((year) => (
                    <option key={year} value={year}>{year}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-2 block text-sm font-semibold text-gray-700">Month</label>
                <select
                  value={billingForm.month}
                  onChange={(e) => {
                    setBillingForm({ ...billingForm, month: e.target.value });
                    setBillingModalError('');
                  }}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:ring-2 focus:ring-cyan-500"
                >
                  {getAllowedMonthsForYear(Number(billingForm.year || getAllowedYears()[0])).map((month) => (
                    <option key={month} value={month}>
                      {MONTH_SHORT_NAMES[month - 1]}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {billingModalError && (
              <div className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                {billingModalError}
              </div>
            )}

            <div className="mt-5 flex gap-3">
              <button
                type="button"
                onClick={closeBillingModal}
                className="flex-1 rounded-lg bg-gray-200 px-4 py-2 font-semibold text-gray-700 transition hover:bg-gray-300"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleCreateBillingStep}
                className="flex-1 rounded-lg bg-cyan-600 px-4 py-2 font-semibold text-white transition hover:bg-cyan-700"
              >
                Create
              </button>
            </div>
          </div>
        </div>
      )}

      {billingEditContext && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="relative max-h-[90vh] w-full max-w-6xl overflow-y-auto rounded-xl bg-white p-6 shadow-xl">
            <button
              type="button"
              onClick={closeBillingEditModal}
              className="absolute right-4 top-4 rounded-full p-1.5 text-gray-500 transition hover:bg-gray-100 hover:text-gray-700"
              aria-label="Close popup"
            >
              <X className="h-5 w-5" />
            </button>
            <h3 className="mb-2 text-lg font-bold text-gray-900">
              {billingEditContext.type === 'portal'
                ? 'Edit Portal Billing'
                : billingEditContext.type === 'sales'
                  ? 'Edit Sales Bill'
                  : 'Edit Purchase Bill'}
            </h3>
            <p className="mb-4 text-sm text-gray-600">
              {MONTH_SHORT_NAMES[billingEditContext.entry.billing_month - 1]} {billingEditContext.entry.billing_year}
              {' — Old pricing is prefilled. You can edit and update.'}
            </p>

            <div className="overflow-x-auto rounded-xl border border-gray-200">
              {billingEditContext.type === 'sales' ? (
                <table className="min-w-full divide-y divide-gray-200 text-sm">
                  <thead className="bg-slate-100">
                    <tr>
                      <th className="border-r border-slate-200 px-3 py-2 text-left text-xs font-semibold uppercase tracking-wider text-slate-700">Sales Header</th>
                      <th className="border-r border-slate-200 px-3 py-2 text-left text-xs font-semibold uppercase tracking-wider text-slate-700">Items</th>
                      <th className="px-3 py-2 text-left text-xs font-semibold uppercase tracking-wider text-slate-700">Price</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 bg-white">
                    {salesBillingHeaderRows.length === 0 ? (
                      <tr>
                        <td colSpan={3} className="px-3 py-4 text-center text-gray-500">No sales headers with items available.</td>
                      </tr>
                    ) : (
                      salesBillingHeaderRows.map((row, idx) => (
                        <tr key={row.salesHeaderId} className={idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/40'}>
                          <td className="border-r border-slate-100 px-3 py-2 text-slate-700">{row.headerName}</td>
                          <td className="border-r border-slate-100 px-3 py-2 text-slate-700">{row.itemCount}</td>
                          <td className="px-3 py-2">
                            <input
                              type="text"
                              inputMode="decimal"
                              pattern="[0-9]*[.]?[0-9]*"
                              value={billingEditPriceInputs[row.salesHeaderId] ?? ''}
                              onChange={(e) => {
                                const sanitized = e.target.value.replace(/[^0-9.]/g, '');
                                setBillingEditPriceInputs((prev) => ({ ...prev, [row.salesHeaderId]: sanitized }));
                                setBillingEditError('');
                              }}
                              className="w-32 rounded-md border border-gray-300 px-2 py-1 text-sm focus:ring-2 focus:ring-cyan-500"
                              placeholder="0.00"
                            />
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              ) : (
                <table className="min-w-full divide-y divide-gray-200 text-sm">
                  <thead className="bg-slate-100">
                    <tr>
                      <th className="border-r border-slate-200 px-3 py-2 text-left text-xs font-semibold uppercase tracking-wider text-slate-700">Sales Header</th>
                      <th className="border-r border-slate-200 px-3 py-2 text-left text-xs font-semibold uppercase tracking-wider text-slate-700">Product Type</th>
                      <th className="border-r border-slate-200 px-3 py-2 text-left text-xs font-semibold uppercase tracking-wider text-slate-700">Product Name</th>
                      <th className="border-r border-slate-200 px-3 py-2 text-left text-xs font-semibold uppercase tracking-wider text-slate-700">Model</th>
                      <th className="border-r border-slate-200 px-3 py-2 text-left text-xs font-semibold uppercase tracking-wider text-slate-700">Quantity</th>
                      <th className="border-r border-slate-200 px-3 py-2 text-left text-xs font-semibold uppercase tracking-wider text-slate-700">Unit</th>
                      <th className="px-3 py-2 text-left text-xs font-semibold uppercase tracking-wider text-slate-700">Price</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 bg-white">
                    {projectItems.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="px-3 py-4 text-center text-gray-500">No project items available.</td>
                      </tr>
                    ) : (
                      projectItems.map((item, idx) => (
                        <tr key={item.id} className={idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/40'}>
                          <td className="border-r border-slate-100 px-3 py-2 text-slate-700">{salesHeaderNameById[item.sales_header_id] || '-'}</td>
                          <td className="border-r border-slate-100 px-3 py-2 text-slate-700">{item.product || '-'}</td>
                          <td className="border-r border-slate-100 px-3 py-2 text-slate-700">{item.type || '-'}</td>
                          <td className="border-r border-slate-100 px-3 py-2 text-slate-700">{item.model || '-'}</td>
                          <td className="border-r border-slate-100 px-3 py-2 text-slate-700">{item.quantity || '-'}</td>
                          <td className="border-r border-slate-100 px-3 py-2 text-slate-700">{item.unit_measure || '-'}</td>
                          <td className="px-3 py-2">
                            <input
                              type="text"
                              inputMode="decimal"
                              pattern="[0-9]*[.]?[0-9]*"
                              value={billingEditPriceInputs[item.id] ?? ''}
                              onChange={(e) => {
                                const sanitized = e.target.value.replace(/[^0-9.]/g, '');
                                setBillingEditPriceInputs((prev) => ({ ...prev, [item.id]: sanitized }));
                                setBillingEditError('');
                              }}
                              className="w-32 rounded-md border border-gray-300 px-2 py-1 text-sm focus:ring-2 focus:ring-cyan-500"
                              placeholder="0.00"
                            />
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              )}
            </div>

            <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700">
              Entered rows: <span className="font-semibold">{Object.values(billingEditPriceInputs).filter((v) => v !== '').length}</span>
              {' | '}New total: <span className="font-semibold">₹{Object.values(billingEditPriceInputs).map((v) => Number(v)).filter((n) => !Number.isNaN(n) && n >= 0).reduce((sum, value) => sum + value, 0).toLocaleString(undefined, { maximumFractionDigits: 2 })}</span>
            </div>

            {billingEditError && (
              <div className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                {billingEditError}
              </div>
            )}

            <div className="mt-5 flex gap-3">
              <button
                type="button"
                onClick={closeBillingEditModal}
                className="flex-1 rounded-lg bg-gray-200 px-4 py-2 font-semibold text-gray-700 transition hover:bg-gray-300"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleUpdateBillingFinal}
                className="flex-1 rounded-lg bg-cyan-600 px-4 py-2 font-semibold text-white transition hover:bg-cyan-700"
              >
                Update
              </button>
            </div>
          </div>
        </div>
      )}

      {purchaseMappingContext && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="relative max-h-[90vh] w-full max-w-7xl overflow-y-auto rounded-xl bg-white p-6 shadow-xl">
            <button
              type="button"
              onClick={closePurchaseMappingModal}
              className="absolute right-4 top-4 rounded-full p-1.5 text-gray-500 transition hover:bg-gray-100 hover:text-gray-700"
              aria-label="Close popup"
            >
              <X className="h-5 w-5" />
            </button>
            <h3 className="mb-2 text-lg font-bold text-gray-900">Create Purchase Bill - Step 1</h3>
            <p className="mb-4 text-sm text-gray-600">
              Map each project item to a purchase header for {MONTH_SHORT_NAMES[purchaseMappingContext.month - 1]} {purchaseMappingContext.year}
            </p>

            <div className="overflow-x-auto rounded-xl border border-gray-200">
              <table className="min-w-full divide-y divide-gray-200 text-sm">
                <thead className="bg-slate-100">
                  <tr>
                    <th className="border-r border-slate-200 px-3 py-2 text-left text-xs font-semibold uppercase tracking-wider text-slate-700">Sales Header</th>
                    <th className="border-r border-slate-200 px-3 py-2 text-left text-xs font-semibold uppercase tracking-wider text-slate-700">Product Type</th>
                    <th className="border-r border-slate-200 px-3 py-2 text-left text-xs font-semibold uppercase tracking-wider text-slate-700">Product Name</th>
                    <th className="border-r border-slate-200 px-3 py-2 text-left text-xs font-semibold uppercase tracking-wider text-slate-700">Quantity</th>
                    <th className="border-r border-slate-200 px-3 py-2 text-left text-xs font-semibold uppercase tracking-wider text-slate-700">Model</th>
                    <th className="border-r border-slate-200 px-3 py-2 text-left text-xs font-semibold uppercase tracking-wider text-slate-700">Portal Price</th>
                    <th className="px-3 py-2 text-left text-xs font-semibold uppercase tracking-wider text-slate-700">Purchase Header</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 bg-white">
                  {projectItems.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-3 py-4 text-center text-gray-500">No project items available.</td>
                    </tr>
                  ) : (
                    projectItems.map((item, idx) => (
                      <tr key={item.id} className={idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/40'}>
                        <td className="border-r border-slate-100 px-3 py-2 text-slate-700">{salesHeaderNameById[item.sales_header_id] || '-'}</td>
                        <td className="border-r border-slate-100 px-3 py-2 text-slate-700">{item.product || '-'}</td>
                        <td className="border-r border-slate-100 px-3 py-2 text-slate-700">{item.type || '-'}</td>
                        <td className="border-r border-slate-100 px-3 py-2 text-slate-700">{item.quantity || '-'}</td>
                        <td className="border-r border-slate-100 px-3 py-2 text-slate-700">{item.model || '-'}</td>
                        <td className="border-r border-slate-100 px-3 py-2 text-slate-700">₹{getPortalPriceForItem(item.id, purchaseMappingContext.year, purchaseMappingContext.month).toLocaleString(undefined, { maximumFractionDigits: 2 })}</td>
                        <td className="px-3 py-2">
                          <select
                            value={purchaseHeaderMap[item.id] || ''}
                            onChange={(e) => {
                              const headerId = Number(e.target.value || 0);
                              setPurchaseHeaderMap((prev) => ({
                                ...prev,
                                [item.id]: headerId,
                              }));
                              setPurchaseMappingError('');
                            }}
                            className="w-full rounded-md border border-gray-300 px-2 py-1 text-sm focus:ring-2 focus:ring-cyan-500"
                          >
                            <option value="">Select Purchase Header</option>
                            {projectPurchaseHeaders.map((header) => (
                              <option key={header.id} value={header.id}>{header.header_name}</option>
                            ))}
                          </select>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {purchaseMappingError && (
              <div className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                {purchaseMappingError}
              </div>
            )}

            <div className="mt-5 flex gap-3">
              <button
                type="button"
                onClick={closePurchaseMappingModal}
                className="flex-1 rounded-lg bg-gray-200 px-4 py-2 font-semibold text-gray-700 transition hover:bg-gray-300"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handlePurchaseMappingNext}
                className="flex-1 rounded-lg bg-cyan-600 px-4 py-2 font-semibold text-white transition hover:bg-cyan-700"
              >
                Save and Next
              </button>
            </div>
          </div>
        </div>
      )}

      {purchaseSummaryContext && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="relative max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-xl bg-white p-6 shadow-xl">
            <button
              type="button"
              onClick={closePurchaseSummaryModal}
              className="absolute right-4 top-4 rounded-full p-1.5 text-gray-500 transition hover:bg-gray-100 hover:text-gray-700"
              aria-label="Close popup"
            >
              <X className="h-5 w-5" />
            </button>
            <h3 className="mb-2 text-lg font-bold text-gray-900">Create Purchase Bill - Step 2</h3>
            <p className="mb-4 text-sm text-gray-600">
              {MONTH_SHORT_NAMES[purchaseSummaryContext.month - 1]} {purchaseSummaryContext.year} - Purchase Header wise totals with model discounts
            </p>

            <div className="overflow-x-auto rounded-xl border border-gray-200">
              <table className="min-w-full divide-y divide-gray-200 text-sm">
                <thead className="bg-slate-100">
                  <tr>
                    <th className="border-r border-slate-200 px-3 py-2 text-left text-xs font-semibold uppercase tracking-wider text-slate-700">Sales Header</th>
                    <th className="border-r border-slate-200 px-3 py-2 text-left text-xs font-semibold uppercase tracking-wider text-slate-700">Product Type</th>
                    <th className="border-r border-slate-200 px-3 py-2 text-left text-xs font-semibold uppercase tracking-wider text-slate-700">Model</th>
                    <th className="border-r border-slate-200 px-3 py-2 text-left text-xs font-semibold uppercase tracking-wider text-slate-700">Portal Price</th>
                    <th className="border-r border-slate-200 px-3 py-2 text-left text-xs font-semibold uppercase tracking-wider text-slate-700">Discount</th>
                    <th className="border-r border-slate-200 px-3 py-2 text-left text-xs font-semibold uppercase tracking-wider text-slate-700">Qty</th>
                    <th className="border-r border-slate-200 px-3 py-2 text-left text-xs font-semibold uppercase tracking-wider text-slate-700">Final Amount</th>
                    <th className="border-r border-slate-200 px-3 py-2 text-left text-xs font-semibold uppercase tracking-wider text-slate-700">Invoice Total</th>
                    <th className="px-3 py-2 text-left text-xs font-semibold uppercase tracking-wider text-slate-700">Deviation</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 bg-white">
                  {Object.keys(purchaseSummaryContext.headerTotals).length === 0 ? (
                    <tr>
                      <td colSpan={9} className="px-3 py-4 text-center text-gray-500">No mapped totals available.</td>
                    </tr>
                  ) : (
                    Object.entries(purchaseSummaryContext.headerTotals)
                      .sort((a, b) => Number(a[0]) - Number(b[0]))
                      .flatMap(([headerId, total], idx) => {
                        const numericHeaderId = Number(headerId);
                        const headerItems = projectItems.filter(
                          (item) => Number(purchaseHeaderMap[item.id]) === numericHeaderId
                        );
                        const adjustedItemAmounts = buildAdjustedPurchaseItemAmounts(purchaseSummaryContext, purchaseHeaderTotalInputs);
                        const invoiceTotal = getCombinedInvoiceTotalByHeader(
                          purchaseSummaryContext.year,
                          purchaseSummaryContext.month,
                          numericHeaderId
                        );
                        const desiredHeaderTotal = parseNumericAmount(
                          purchaseHeaderTotalInputs[numericHeaderId] ?? String(total || 0)
                        );
                        const deviation = getDeviationPercentage(desiredHeaderTotal, invoiceTotal);

                        const sectionRows: JSX.Element[] = [
                          <tr key={`header-${headerId}`} className="bg-cyan-50/60">
                            <td colSpan={5} className="border-r border-slate-100 px-3 py-2">
                              <div className="flex flex-col gap-1">
                                <span className="font-semibold text-cyan-900">{purchaseHeaderNameById[numericHeaderId] || `Header ${headerId}`}</span>
                              </div>
                            </td>
                            <td className="border-r border-slate-100 px-3 py-2 font-semibold text-cyan-900">
                              {headerItems.length} items
                            </td>
                            <td className="border-r border-slate-100 px-3 py-2">
                              <input
                                type="text"
                                inputMode="decimal"
                                value={purchaseHeaderTotalInputs[numericHeaderId] ?? String(total || 0)}
                                onChange={(e) => {
                                  const sanitized = e.target.value.replace(/[^0-9.]/g, '');
                                  setPurchaseHeaderTotalInputs((prev) => ({ ...prev, [numericHeaderId]: sanitized }));
                                  setBillingPricingError('');
                                }}
                                className="w-36 rounded-md border border-emerald-300 bg-white px-2 py-1 text-sm font-semibold text-emerald-700 focus:ring-2 focus:ring-emerald-500"
                              />
                            </td>
                            <td className="border-r border-slate-100 px-3 py-2 font-semibold text-amber-700">
                              {invoiceTotal > 0
                                ? `₹${invoiceTotal.toLocaleString(undefined, { maximumFractionDigits: 2 })}`
                                : '—'}
                            </td>
                            <td className={`px-3 py-2 font-semibold ${deviation !== null && deviation > 0 ? 'text-red-700' : 'text-slate-700'}`}>
                              {deviation === null
                                ? '—'
                                : `${deviation > 0 ? '+' : ''}${deviation.toLocaleString(undefined, { maximumFractionDigits: 2 })}%`}
                            </td>
                          </tr>,
                        ];

                        headerItems.forEach((item, itemIdx) => {
                          const modelRaw = String(item.model || '').toUpperCase();
                          const discountPercent = modelRaw.includes('PAYG')
                            ? getDiscountPercentForMonth('PAYG', purchaseSummaryContext.year, purchaseSummaryContext.month)
                            : (modelRaw.includes('RI') || modelRaw.includes('SAV'))
                              ? getDiscountPercentForMonth('RI', purchaseSummaryContext.year, purchaseSummaryContext.month)
                              : 0;

                          sectionRows.push(
                            <tr key={`item-${headerId}-${item.id}`} className={(idx + itemIdx) % 2 === 0 ? 'bg-white' : 'bg-slate-50/40'}>
                              <td className="border-r border-slate-100 px-3 py-2 text-slate-700">{salesHeaderNameById[item.sales_header_id] || '-'}</td>
                              <td className="border-r border-slate-100 px-3 py-2 text-slate-700">{item.type || '-'}</td>
                              <td className="border-r border-slate-100 px-3 py-2 text-slate-700">{item.model || '-'}</td>
                              <td className="border-r border-slate-100 px-3 py-2 text-slate-700">₹{getPortalPriceForItem(item.id, purchaseSummaryContext.year, purchaseSummaryContext.month).toLocaleString(undefined, { maximumFractionDigits: 2 })}</td>
                              <td className="border-r border-slate-100 px-3 py-2 text-slate-700">{discountPercent}%</td>
                              <td className="border-r border-slate-100 px-3 py-2 text-slate-700">{item.quantity || '-'}</td>
                              <td className="border-r border-slate-100 px-3 py-2">
                                <input
                                  type="text"
                                  value={`₹${Number((adjustedItemAmounts[item.id] ?? purchaseSummaryContext.itemAmounts[item.id] ?? 0)).toLocaleString(undefined, { maximumFractionDigits: 2 })}`}
                                  disabled
                                  className="w-36 rounded-md border border-slate-200 bg-slate-100 px-2 py-1 text-sm text-slate-700"
                                />
                              </td>
                              <td className="border-r border-slate-100 px-3 py-2"></td>
                              <td className="px-3 py-2"></td>
                            </tr>
                          );
                        });

                        return sectionRows;
                      })
                  )}
                </tbody>
              </table>
            </div>

            <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700">
              Final purchase billing total:{' '}
              <span className="font-semibold text-emerald-700">
                ₹{Object.keys(purchaseSummaryContext.headerTotals)
                  .reduce((sum, headerId) => sum + parseNumericAmount(purchaseHeaderTotalInputs[Number(headerId)] ?? purchaseSummaryContext.headerTotals[Number(headerId)]), 0)
                  .toLocaleString(undefined, { maximumFractionDigits: 2 })}
              </span>
            </div>

            {billingPricingError && (
              <div className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                {billingPricingError}
              </div>
            )}

            <div className="mt-5 flex gap-3">
              <button
                type="button"
                onClick={() => {
                  closePurchaseSummaryModal();
                  setPurchaseMappingContext({
                    year: purchaseSummaryContext.year,
                    month: purchaseSummaryContext.month,
                    mode: purchaseSummaryContext.mode,
                    entry: purchaseSummaryContext.entry,
                  });
                }}
                className="flex-1 rounded-lg bg-gray-200 px-4 py-2 font-semibold text-gray-700 transition hover:bg-gray-300"
              >
                Back
              </button>
              <button
                type="button"
                onClick={handleCreatePurchaseBillingFromSummary}
                className="flex-1 rounded-lg bg-cyan-600 px-4 py-2 font-semibold text-white transition hover:bg-cyan-700"
              >
                {purchaseSummaryContext.mode === 'edit' ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      )}

      {invoiceModalContext && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="relative max-h-[90vh] w-full max-w-6xl overflow-y-auto rounded-xl bg-white p-6 shadow-xl">
            <button
              type="button"
              onClick={closeInvoiceModal}
              className="absolute right-4 top-4 rounded-full p-1.5 text-gray-500 transition hover:bg-gray-100 hover:text-gray-700"
              aria-label="Close popup"
            >
              <X className="h-5 w-5" />
            </button>
            <h3 className="mb-2 text-lg font-bold text-gray-900">Manage Invoices</h3>
            <p className="mb-4 text-sm text-gray-600">
              {projectData?.project_name} · {MONTH_SHORT_NAMES[invoiceModalContext.month - 1]} {invoiceModalContext.year}
            </p>

            <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Project</p>
                <p className="mt-1 text-sm font-semibold text-slate-800">{projectData?.project_name || '-'}</p>
                <p className="mt-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Owner</p>
                <p className="mt-1 text-sm text-slate-700">{projectData?.owner_name || '-'}</p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Billing Month</p>
                <p className="mt-1 text-sm font-semibold text-slate-800">{MONTH_SHORT_NAMES[invoiceModalContext.month - 1]} {invoiceModalContext.year}</p>
                <p className="mt-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Invoice Total</p>
                <p className="mt-1 text-sm font-semibold text-amber-700">
                  ₹{Number(invoiceTotalsByMonth[toYearMonthKey(invoiceModalContext.year, invoiceModalContext.month)] || 0).toLocaleString(undefined, { maximumFractionDigits: 2 })}
                </p>
              </div>
            </div>

            <div className="mb-6 overflow-x-auto rounded-xl border border-gray-200">
              <table className="min-w-full divide-y divide-gray-200 text-sm">
                <thead className="bg-slate-100">
                  <tr>
                    <th className="border-r border-slate-200 px-3 py-2 text-left text-xs font-semibold uppercase tracking-wider text-slate-700">Reference No.</th>
                    <th className="border-r border-slate-200 px-3 py-2 text-left text-xs font-semibold uppercase tracking-wider text-slate-700">Type</th>
                    <th className="border-r border-slate-200 px-3 py-2 text-left text-xs font-semibold uppercase tracking-wider text-slate-700">Invoice Date</th>
                    <th className="border-r border-slate-200 px-3 py-2 text-left text-xs font-semibold uppercase tracking-wider text-slate-700">Amount (excl. GST)</th>
                    <th className="border-r border-slate-200 px-3 py-2 text-left text-xs font-semibold uppercase tracking-wider text-slate-700">Description</th>
                    <th className="px-3 py-2 text-left text-xs font-semibold uppercase tracking-wider text-slate-700">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 bg-white">
                  {projectInvoices.filter((invoice) => Number(invoice.billing_year) === invoiceModalContext.year && Number(invoice.billing_month) === invoiceModalContext.month).length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-3 py-4 text-center text-gray-500">No invoices added for this month.</td>
                    </tr>
                  ) : (
                    projectInvoices
                      .filter((invoice) => Number(invoice.billing_year) === invoiceModalContext.year && Number(invoice.billing_month) === invoiceModalContext.month)
                      .map((invoice, idx) => (
                        <tr key={invoice.id} className={idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/40'}>
                          <td className="border-r border-slate-100 px-3 py-2 text-slate-700">{invoice.invoice_reference_number}</td>
                          <td className="border-r border-slate-100 px-3 py-2 text-slate-700">{invoice.invoice_type}</td>
                          <td className="border-r border-slate-100 px-3 py-2 text-slate-700">{formatDateForDisplay(invoice.invoice_date)}</td>
                          <td className="border-r border-slate-100 px-3 py-2 text-slate-700">₹{parseNumericAmount(invoice.invoice_total_amount_excl_gst).toLocaleString(undefined, { maximumFractionDigits: 2 })}</td>
                          <td className="border-r border-slate-100 px-3 py-2 text-slate-700">{invoice.description || '-'}</td>
                          <td className="px-3 py-2">
                            <div className="flex items-center gap-2">
                              <button type="button" onClick={() => handleEditInvoice(invoice)} className="text-indigo-600 hover:text-indigo-800" title="Edit invoice">
                                <Edit className="h-4 w-4" />
                              </button>
                              <button type="button" onClick={() => handleDeleteInvoice(invoice.id)} className="text-red-600 hover:text-red-800" title="Delete invoice">
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                  )}
                </tbody>
              </table>
            </div>

            <div className="rounded-xl border border-gray-200 bg-slate-50 p-4">
              <h4 className="mb-4 text-sm font-bold text-slate-800">{editingInvoice ? 'Edit Invoice' : 'Add Invoice'}</h4>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-semibold text-gray-700">Invoice Reference Number</label>
                  <input
                    type="text"
                    value={invoiceForm.invoice_reference_number}
                    onChange={(e) => setInvoiceForm({ ...invoiceForm, invoice_reference_number: e.target.value })}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:ring-2 focus:ring-amber-500"
                    placeholder="Invoice reference number"
                  />
                </div>
                <div>
                  <label className="mb-2 block text-sm font-semibold text-gray-700">Invoice Total Amount (excl. GST)</label>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={invoiceForm.invoice_total_amount_excl_gst}
                    onChange={(e) => setInvoiceForm({ ...invoiceForm, invoice_total_amount_excl_gst: e.target.value.replace(/[^0-9.]/g, '') })}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:ring-2 focus:ring-amber-500"
                    placeholder="0.00"
                  />
                </div>
                <div>
                  <label className="mb-2 block text-sm font-semibold text-gray-700">Invoice Type</label>
                  <select
                    value={invoiceForm.invoice_type}
                    onChange={(e) => setInvoiceForm({ ...invoiceForm, invoice_type: e.target.value as 'PAYG' | 'RI' })}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:ring-2 focus:ring-amber-500"
                  >
                    <option value="PAYG">PAYG</option>
                    <option value="RI">RI</option>
                  </select>
                </div>
                <div>
                  <label className="mb-2 block text-sm font-semibold text-gray-700">Invoice Date</label>
                  <input
                    type="date"
                    value={invoiceForm.invoice_date}
                    onChange={(e) => setInvoiceForm({ ...invoiceForm, invoice_date: e.target.value })}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:ring-2 focus:ring-amber-500"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="mb-2 block text-sm font-semibold text-gray-700">Description</label>
                  <textarea
                    value={invoiceForm.description}
                    onChange={(e) => setInvoiceForm({ ...invoiceForm, description: e.target.value })}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:ring-2 focus:ring-amber-500"
                    rows={3}
                    placeholder="Description (optional)"
                  />
                </div>
              </div>
            </div>

            {invoiceError && (
              <div className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                {invoiceError}
              </div>
            )}

            <div className="mt-5 flex gap-3">
              <button
                type="button"
                onClick={closeInvoiceModal}
                className="flex-1 rounded-lg bg-gray-200 px-4 py-2 font-semibold text-gray-700 transition hover:bg-gray-300"
              >
                Close
              </button>
              {editingInvoice && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingInvoice(null);
                    resetInvoiceForm();
                    setInvoiceError('');
                  }}
                  className="flex-1 rounded-lg bg-slate-200 px-4 py-2 font-semibold text-slate-700 transition hover:bg-slate-300"
                >
                  Cancel Edit
                </button>
              )}
              <button
                type="button"
                onClick={handleSaveInvoice}
                className="flex-1 rounded-lg bg-amber-600 px-4 py-2 font-semibold text-white transition hover:bg-amber-700"
              >
                {editingInvoice ? 'Update Invoice' : 'Add Invoice'}
              </button>
            </div>
          </div>
        </div>
      )}

      {billingPricingContext && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="relative max-h-[90vh] w-full max-w-6xl overflow-y-auto rounded-xl bg-white p-6 shadow-xl">
            <button
              type="button"
              onClick={closeBillingPricingModal}
              className="absolute right-4 top-4 rounded-full p-1.5 text-gray-500 transition hover:bg-gray-100 hover:text-gray-700"
              aria-label="Close popup"
            >
              <X className="h-5 w-5" />
            </button>
            <h3 className="mb-2 text-lg font-bold text-gray-900">
              {billingPricingContext.type === 'portal'
                ? 'Create Portal Billing'
                : billingPricingContext.type === 'sales'
                  ? 'Create Sales Bill'
                  : 'Create Purchase Bill'}
            </h3>
            <p className="mb-4 text-sm text-gray-600">
              {MONTH_SHORT_NAMES[billingPricingContext.month - 1]} {billingPricingContext.year} - Add pricing from project items
            </p>

            <div className="overflow-x-auto rounded-xl border border-gray-200">
              {billingPricingContext.type === 'sales' ? (
                <table className="min-w-full divide-y divide-gray-200 text-sm">
                  <thead className="bg-slate-100">
                    <tr>
                      <th className="border-r border-slate-200 px-3 py-2 text-left text-xs font-semibold uppercase tracking-wider text-slate-700">Sales Header</th>
                      <th className="border-r border-slate-200 px-3 py-2 text-left text-xs font-semibold uppercase tracking-wider text-slate-700">Items</th>
                      <th className="px-3 py-2 text-left text-xs font-semibold uppercase tracking-wider text-slate-700">Price</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 bg-white">
                    {salesBillingHeaderRows.length === 0 ? (
                      <tr>
                        <td colSpan={3} className="px-3 py-4 text-center text-gray-500">No sales headers with items available.</td>
                      </tr>
                    ) : (
                      salesBillingHeaderRows.map((row, idx) => (
                        <tr key={row.salesHeaderId} className={idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/40'}>
                          <td className="border-r border-slate-100 px-3 py-2 text-slate-700">{row.headerName}</td>
                          <td className="border-r border-slate-100 px-3 py-2 text-slate-700">{row.itemCount}</td>
                          <td className="px-3 py-2">
                            <input
                              type="text"
                              inputMode="decimal"
                              pattern="[0-9]*[.]?[0-9]*"
                              value={billingPriceInputs[row.salesHeaderId] ?? ''}
                              onChange={(e) => {
                                const sanitized = e.target.value.replace(/[^0-9.]/g, '');
                                setBillingPriceInputs((prev) => ({ ...prev, [row.salesHeaderId]: sanitized }));
                                setBillingPricingError('');
                              }}
                              className="w-32 rounded-md border border-gray-300 px-2 py-1 text-sm focus:ring-2 focus:ring-cyan-500"
                              placeholder="0.00"
                            />
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              ) : (
                <table className="min-w-full divide-y divide-gray-200 text-sm">
                  <thead className="bg-slate-100">
                    <tr>
                      <th className="border-r border-slate-200 px-3 py-2 text-left text-xs font-semibold uppercase tracking-wider text-slate-700">Sales Header</th>
                      <th className="border-r border-slate-200 px-3 py-2 text-left text-xs font-semibold uppercase tracking-wider text-slate-700">Product Type</th>
                      <th className="border-r border-slate-200 px-3 py-2 text-left text-xs font-semibold uppercase tracking-wider text-slate-700">Product Name</th>
                      <th className="border-r border-slate-200 px-3 py-2 text-left text-xs font-semibold uppercase tracking-wider text-slate-700">Quantity</th>
                      <th className="border-r border-slate-200 px-3 py-2 text-left text-xs font-semibold uppercase tracking-wider text-slate-700">Unit</th>
                      <th className="px-3 py-2 text-left text-xs font-semibold uppercase tracking-wider text-slate-700">Price</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 bg-white">
                    {projectItems.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="px-3 py-4 text-center text-gray-500">
                          No project items available.
                        </td>
                      </tr>
                    ) : (
                      projectItems.map((item, idx) => (
                        <tr key={item.id} className={idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/40'}>
                          <td className="border-r border-slate-100 px-3 py-2 text-slate-700">{salesHeaderNameById[item.sales_header_id] || '-'}</td>
                          <td className="border-r border-slate-100 px-3 py-2 text-slate-700">{item.product || '-'}</td>
                          <td className="border-r border-slate-100 px-3 py-2 text-slate-700">{item.type || '-'}</td>
                          <td className="border-r border-slate-100 px-3 py-2 text-slate-700">{item.quantity || '-'}</td>
                          <td className="border-r border-slate-100 px-3 py-2 text-slate-700">{item.unit_measure || '-'}</td>
                          <td className="px-3 py-2">
                            <input
                              type="text"
                              inputMode="decimal"
                              pattern="[0-9]*[.]?[0-9]*"
                              value={billingPriceInputs[item.id] ?? ''}
                              onChange={(e) => {
                                const sanitized = e.target.value.replace(/[^0-9.]/g, '');
                                setBillingPriceInputs((prev) => ({ ...prev, [item.id]: sanitized }));
                                setBillingPricingError('');
                              }}
                              className="w-32 rounded-md border border-gray-300 px-2 py-1 text-sm focus:ring-2 focus:ring-cyan-500"
                              placeholder="0.00"
                            />
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              )}
            </div>

            <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700">
              Entered rows: <span className="font-semibold">{Object.values(billingPriceInputs).filter((v) => v !== '').length}</span>
              {' | '}Total pricing: <span className="font-semibold">₹{Object.values(billingPriceInputs).map((v) => Number(v)).filter((n) => !Number.isNaN(n) && n >= 0).reduce((sum, value) => sum + value, 0).toLocaleString(undefined, { maximumFractionDigits: 2 })}</span>
            </div>

            {billingPricingError && (
              <div className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                {billingPricingError}
              </div>
            )}

            <div className="mt-5 flex gap-3">
              <button
                type="button"
                onClick={closeBillingPricingModal}
                className="flex-1 rounded-lg bg-gray-200 px-4 py-2 font-semibold text-gray-700 transition hover:bg-gray-300"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleCreateBillingFinal}
                className="flex-1 rounded-lg bg-cyan-600 px-4 py-2 font-semibold text-white transition hover:bg-cyan-700"
              >
                Create
              </button>
            </div>
          </div>
        </div>
      )}

      {purchaseViewContext && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="relative max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-xl bg-white p-6 shadow-xl">
            <button
              type="button"
              onClick={closePurchaseViewModal}
              className="absolute right-4 top-4 rounded-full p-1.5 text-gray-500 transition hover:bg-gray-100 hover:text-gray-700"
              aria-label="Close popup"
            >
              <X className="h-5 w-5" />
            </button>
            <h3 className="mb-1 text-lg font-bold text-gray-900">Purchase Bill Summary</h3>
            <p className="mb-4 text-sm text-gray-600">
              {MONTH_SHORT_NAMES[purchaseViewContext.month - 1]} {purchaseViewContext.year} · Read-only view
            </p>

            <div className="overflow-x-auto rounded-xl border border-gray-200">
              <table className="min-w-full divide-y divide-gray-200 text-sm">
                <thead className="bg-slate-100">
                  <tr>
                    <th className="border-r border-slate-200 px-3 py-2 text-left text-xs font-semibold uppercase tracking-wider text-slate-700">Sales Header</th>
                    <th className="border-r border-slate-200 px-3 py-2 text-left text-xs font-semibold uppercase tracking-wider text-slate-700">Product Type</th>
                    <th className="border-r border-slate-200 px-3 py-2 text-left text-xs font-semibold uppercase tracking-wider text-slate-700">Model</th>
                    <th className="border-r border-slate-200 px-3 py-2 text-left text-xs font-semibold uppercase tracking-wider text-slate-700">Portal Price</th>
                    <th className="border-r border-slate-200 px-3 py-2 text-left text-xs font-semibold uppercase tracking-wider text-slate-700">Discount</th>
                    <th className="border-r border-slate-200 px-3 py-2 text-left text-xs font-semibold uppercase tracking-wider text-slate-700">Qty</th>
                    <th className="border-r border-slate-200 px-3 py-2 text-left text-xs font-semibold uppercase tracking-wider text-slate-700">Final Amount</th>
                    <th className="border-r border-slate-200 px-3 py-2 text-left text-xs font-semibold uppercase tracking-wider text-slate-700">Invoice Total</th>
                    <th className="px-3 py-2 text-left text-xs font-semibold uppercase tracking-wider text-slate-700">Deviation</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 bg-white">
                  {Object.keys(purchaseViewContext.headerTotals).length === 0 ? (
                    <tr>
                      <td colSpan={9} className="px-3 py-4 text-center text-gray-500">No purchase bill data available.</td>
                    </tr>
                  ) : (
                    Object.entries(purchaseViewContext.headerTotals)
                      .sort((a, b) => Number(a[0]) - Number(b[0]))
                      .flatMap(([headerId, headerTotal], idx) => {
                        const numericHeaderId = Number(headerId);
                        const headerItems = projectItems.filter(
                          (item) => Number(purchaseViewHeaderMap[item.id]) === numericHeaderId
                        );
                        const invoiceTotal = getCombinedInvoiceTotalByHeader(
                          purchaseViewContext.year,
                          purchaseViewContext.month,
                          numericHeaderId
                        );
                        const deviation = getDeviationPercentage(Number(headerTotal || 0), invoiceTotal);
                        const sectionRows: JSX.Element[] = [
                          <tr key={`view-header-${headerId}`} className="bg-cyan-50/60">
                            <td colSpan={5} className="border-r border-slate-100 px-3 py-2">
                              <div className="flex flex-col gap-1">
                                <span className="font-semibold text-cyan-900">{purchaseHeaderNameById[numericHeaderId] || `Header ${headerId}`}</span>
                              </div>
                            </td>
                            <td className="border-r border-slate-100 px-3 py-2 font-semibold text-cyan-900">
                              {headerItems.length} items
                            </td>
                            <td className="border-r border-slate-100 px-3 py-2 font-semibold text-emerald-700">
                              ₹{Number(headerTotal || 0).toLocaleString(undefined, { maximumFractionDigits: 2 })}
                            </td>
                            <td className="border-r border-slate-100 px-3 py-2 font-semibold text-amber-700">
                              {invoiceTotal > 0
                                ? `₹${invoiceTotal.toLocaleString(undefined, { maximumFractionDigits: 2 })}`
                                : '—'}
                            </td>
                            <td className={`px-3 py-2 font-semibold ${deviation !== null && deviation > 0 ? 'text-red-700' : 'text-slate-700'}`}>
                              {deviation === null
                                ? '—'
                                : `${deviation > 0 ? '+' : ''}${deviation.toLocaleString(undefined, { maximumFractionDigits: 2 })}%`}
                            </td>
                          </tr>,
                        ];
                        headerItems.forEach((item, itemIdx) => {
                          const modelRaw = String(item.model || '').toUpperCase();
                          const discountPercent = modelRaw.includes('PAYG')
                            ? getDiscountPercentForMonth('PAYG', purchaseViewContext.year, purchaseViewContext.month)
                            : (modelRaw.includes('RI') || modelRaw.includes('SAV'))
                              ? getDiscountPercentForMonth('RI', purchaseViewContext.year, purchaseViewContext.month)
                              : 0;
                          const finalAmount = Number(purchaseViewContext.itemAmounts[item.id] ?? 0);
                          sectionRows.push(
                            <tr key={`view-item-${headerId}-${item.id}`} className={(idx + itemIdx) % 2 === 0 ? 'bg-white' : 'bg-slate-50/40'}>
                              <td className="border-r border-slate-100 px-3 py-2 text-slate-700">{salesHeaderNameById[item.sales_header_id] || '-'}</td>
                              <td className="border-r border-slate-100 px-3 py-2 text-slate-700">{item.type || '-'}</td>
                              <td className="border-r border-slate-100 px-3 py-2 text-slate-700">{item.model || '-'}</td>
                              <td className="border-r border-slate-100 px-3 py-2 text-slate-700">₹{getPortalPriceForItem(item.id, purchaseViewContext.year, purchaseViewContext.month).toLocaleString(undefined, { maximumFractionDigits: 2 })}</td>
                              <td className="border-r border-slate-100 px-3 py-2 text-slate-700">{discountPercent}%</td>
                              <td className="border-r border-slate-100 px-3 py-2 text-slate-700">{item.quantity || '-'}</td>
                              <td className="border-r border-slate-100 px-3 py-2 font-semibold text-emerald-700">₹{finalAmount.toLocaleString(undefined, { maximumFractionDigits: 2 })}</td>
                              <td className="border-r border-slate-100 px-3 py-2"></td>
                              <td className="px-3 py-2"></td>
                            </tr>
                          );
                        });
                        return sectionRows;
                      })
                  )}
                </tbody>
                <tfoot>
                  <tr className="bg-slate-100">
                    <td colSpan={6} className="border-r border-slate-200 px-3 py-2 text-xs font-semibold uppercase tracking-wider text-slate-700">Total Purchase Bill</td>
                    <td className="border-r border-slate-200 px-3 py-2 font-bold text-emerald-700">
                      ₹{Object.values(purchaseViewContext.headerTotals).reduce((sum, v) => sum + Number(v || 0), 0).toLocaleString(undefined, { maximumFractionDigits: 2 })}
                    </td>
                    <td className="border-r border-slate-200 px-3 py-2 font-bold text-amber-700">
                      ₹{Object.keys(purchaseViewContext.headerTotals)
                        .reduce((sum, headerId) => sum + getCombinedInvoiceTotalByHeader(purchaseViewContext.year, purchaseViewContext.month, Number(headerId)), 0)
                        .toLocaleString(undefined, { maximumFractionDigits: 2 })}
                    </td>
                    <td className="px-3 py-2 font-bold text-slate-700">
                      {(() => {
                        const totalFinalAmount = Object.values(purchaseViewContext.headerTotals)
                          .reduce((sum, value) => sum + Number(value || 0), 0);
                        const totalInvoiceAmount = Object.keys(purchaseViewContext.headerTotals)
                          .reduce((sum, headerId) => sum + getCombinedInvoiceTotalByHeader(purchaseViewContext.year, purchaseViewContext.month, Number(headerId)), 0);
                        const totalDeviation = getDeviationPercentage(totalFinalAmount, totalInvoiceAmount);
                        if (totalDeviation === null) return '—';
                        return `${totalDeviation > 0 ? '+' : ''}${totalDeviation.toLocaleString(undefined, { maximumFractionDigits: 2 })}%`;
                      })()}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>

            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={closePurchaseViewModal}
                className="rounded-lg bg-slate-200 px-6 py-2 font-semibold text-slate-700 transition hover:bg-slate-300"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
