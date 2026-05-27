# L1 Bid Details - Database Migration

## Issue
The "Mark as Lost" feature with L1 (lowest competitor bid) tracking requires new database columns:
- `l1_cost` - The L1 competitor's bid cost
- `l1_company_name` - The L1 competitor's company name

Additionally, the "Edit Quoted Amount" feature requires these columns (if they don't exist):
- `quotation_amount` - The quoted amount for submitted bids
- `gst_inclusive` - GST inclusion flag
- `pricing_model` - Pricing model type
- `ra` - Resource Augmentation flag
- `submission_date` - Bid submission date

## Error
You're getting 500 errors when trying to update quoted amount or save L1 details because these columns don't exist in the database.

## Solution
Run this migration to add the missing columns:

```bash
# Using mysql command line (you'll be prompted for password):
mysql -uroot -p < database/migration-add-l1-fields.sql

# OR if you have the password in an environment variable:
mysql -uroot -p$MYSQL_PASSWORD < database/migration-add-l1-fields.sql

# OR if there's no password:
mysql -u root < database/migration-add-l1-fields.sql
```

## Verification
After running the migration, verify the columns were created:

```bash
mysql -uroot -p
use easyreminder;
DESCRIBE sepl_opportunities;
# Look for: l1_cost, l1_company_name, quotation_amount, gst_inclusive, pricing_model, ra, submission_date
```

## What Changed

### Backend (sepl.ts)
- Added handling for `l1_cost` and `l1_company_name` fields in updateOpportunity
- Added these fields to the SELECT queries in both getOpportunities and getOpportunity functions
- These fields are now optional in the update payload

### Frontend (SEPLFunnel.tsx)
- L1 modal accepts L1 Cost and L1 Company Name
- When marking as Lost, these details are saved to the database
- Edit Quoted Amount modal allows updating the quotation_amount field

### Database
- New migration file: `database/migration-add-l1-fields.sql`
- Adds L1 fields and related quotation/pricing fields
- Uses IF NOT EXISTS so it's safe to run multiple times
