-- Add Billing Portal Permission Columns to user_permissions table
-- Migration for Billing Portal Access Control

ALTER TABLE user_permissions 
ADD COLUMN can_view_billing_portal BOOLEAN DEFAULT FALSE AFTER can_delete_insurance,
ADD COLUMN can_create_billing_portal BOOLEAN DEFAULT FALSE AFTER can_view_billing_portal,
ADD COLUMN can_delete_billing_portal BOOLEAN DEFAULT FALSE AFTER can_create_billing_portal;

-- Set admin user (vikas@surbhi.net - ID 7) with all billing portal permissions for testing
UPDATE user_permissions 
SET can_view_billing_portal = TRUE, 
    can_create_billing_portal = TRUE, 
    can_delete_billing_portal = TRUE 
WHERE user_id = 7;
