import express from 'express';
import {
  getAllProjects,
  getProjectById,
  createProject,
  updateProject,
  deleteProject,
} from '../controllers/projects';
import {
  updateLicenseDetails,
  getBillingStats,
  getBillingEntries,
  upsertBillingEntry,
  deleteBillingEntry,
  deleteBillingEntryType,
  getProjectInvoices,
  upsertProjectInvoice,
  deleteProjectInvoice,
} from '../controllers/licenseDetails';
import { listDiscounts, upsertDiscount, deleteDiscount } from '../controllers/cloudDiscounts';
import { 
  listSalesHeaders, 
  createSalesHeader, 
  updateSalesHeader, 
  deleteSalesHeader 
} from '../controllers/salesHeaders';
import {
  listProjectItems,
  createProjectItem,
  updateProjectItem,
  deleteProjectItem,
  toggleProjectItem
} from '../controllers/projectItems';

const router = express.Router();

// Project CRUD
router.get('/', getAllProjects);
router.get('/:id', getProjectById);
router.post('/', createProject);
router.put('/:id', updateProject);
router.delete('/:id', deleteProject);

// License details
router.put('/:projectId/license-details', updateLicenseDetails);

// Billing stats and entries
router.get('/:projectId/billing-stats', getBillingStats);
router.get('/:projectId/billing-entries', getBillingEntries);
router.post('/:projectId/billing-entries', upsertBillingEntry);
router.delete('/:projectId/billing-entries/:entryId', deleteBillingEntry);
router.delete('/:projectId/billing-entries/:entryId/:billingType', deleteBillingEntryType);
router.get('/:projectId/invoices', getProjectInvoices);
router.post('/:projectId/invoices', upsertProjectInvoice);
router.delete('/:projectId/invoices/:invoiceId', deleteProjectInvoice);

// Cloud Discounts
router.get('/:projectId/discounts', listDiscounts);
router.post('/:projectId/discounts', upsertDiscount);
router.delete('/:projectId/discounts/:id', deleteDiscount);

// Sales Headers
router.get('/:projectId/sales-headers', listSalesHeaders);
router.post('/:projectId/sales-headers', createSalesHeader);
router.put('/:projectId/sales-headers/:headerId', updateSalesHeader);
router.delete('/:projectId/sales-headers/:headerId', deleteSalesHeader);

// Project Items
router.get('/:projectId/sales-headers/:headerId/items', listProjectItems);
router.post('/:projectId/sales-headers/:headerId/items', createProjectItem);
router.put('/:projectId/sales-headers/:headerId/items/:itemId', updateProjectItem);
router.delete('/:projectId/sales-headers/:headerId/items/:itemId', deleteProjectItem);
router.patch('/:projectId/sales-headers/:headerId/items/:itemId/toggle', toggleProjectItem);

export default router;
