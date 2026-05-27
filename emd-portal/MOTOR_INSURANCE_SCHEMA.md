# Motor Insurance Category - Comprehensive Schema & Configuration

## Database Information

**Category ID:** 7  
**Category Name:** Motor Insurance  
**Created:** 2026-02-10

---

## Subcategories

| ID  | Name | Description |
|-----|------|-------------|
| 40  | Car Insurance | Insurance coverage for automobiles and personal cars |
| 41  | Two-Wheeler Insurance | Insurance for motorcycles, scooters, and two-wheeled vehicles |
| 42  | Commercial Vehicle Insurance | Insurance for commercial vehicles and fleet coverage |
| 43  | Third Party Only Insurance | Third-party liability coverage for motor vehicles |
| 44  | Comprehensive Insurance | Full comprehensive coverage including own damage and third party |

---

## Form Field Definitions

### Common Fields (All Motor Insurance Types)
All motor insurance policies share these base fields:

```json
{
  "policy_number": {
    "type": "text",
    "required": true,
    "label": "Policy Number",
    "validation": "alphanumeric",
    "maxLength": 20,
    "placeholder": "Enter policy number"
  },
  "insurer_name": {
    "type": "select",
    "required": true,
    "label": "Insurer Name",
    "source": "insurers_table",
    "searchable": true,
    "validation": "non-empty"
  },
  "agency_name": {
    "type": "select",
    "required": false,
    "label": "Agency Name",
    "source": "agencies_table",
    "searchable": true,
    "autoFill": ["agent_name", "agent_country_code", "agent_number", "agent_email"],
    "validation": "none"
  },
  "policy_holder_name": {
    "type": "text",
    "required": true,
    "label": "Policy Holder Name",
    "maxLength": 100,
    "placeholder": "Enter full name"
  },
  "premium_amount": {
    "type": "number",
    "required": true,
    "label": "Premium Amount (₹)",
    "min": 0,
    "step": 0.01,
    "placeholder": "Enter premium amount"
  },
  "start_date": {
    "type": "date",
    "required": true,
    "label": "Start Date"
  },
  "end_date": {
    "type": "date",
    "required": true,
    "label": "End Date",
    "validation": "after_start_date"
  },
  "contact_number": {
    "type": "tel",
    "required": true,
    "label": "Contact Number",
    "validation": "phone",
    "placeholder": "10-digit number"
  },
  "documents": {
    "type": "file",
    "required": false,
    "label": "Documents",
    "accept": [".pdf", ".jpg", ".jpeg", ".png"],
    "maxSize": 5242880
  },
  "payment_method": {
    "type": "select",
    "required": false,
    "label": "Payment Method",
    "options": ["Online", "Cheque", "NEFT", "Cash"]
  }
}
```

---

## Subcategory-Specific Forms

### 1. Car Insurance (ID: 40)

**Form Type:** Specialized  
**Description:** Comprehensive car insurance form with detailed vehicle information

**Fields:**

```json
{
  "subcategory_id": 40,
  "name": "Car Insurance",
  "baseFields": [
    "policy_number",
    "insurer_name",
    "agency_name",
    "policy_holder_name",
    "premium_amount",
    "start_date",
    "end_date",
    "payment_method",
    "contact_number",
    "documents"
  ],
  "specificFields": [
    {
      "field_name": "vehicle_make",
      "type": "text",
      "required": true,
      "label": "Vehicle Make",
      "placeholder": "e.g., Maruti, Hyundai, Toyota",
      "maxLength": 50
    },
    {
      "field_name": "vehicle_model",
      "type": "text",
      "required": true,
      "label": "Vehicle Model",
      "placeholder": "e.g., Swift, Creta, Fortuner",
      "maxLength": 50
    },
    {
      "field_name": "registration_number",
      "type": "text",
      "required": true,
      "label": "Registration Number",
      "placeholder": "e.g., DL01AB1234",
      "validation": "registration_format",
      "maxLength": 20
    },
    {
      "field_name": "chassis_number",
      "type": "text",
      "required": true,
      "label": "Chassis Number",
      "placeholder": "Enter chassis number",
      "maxLength": 30
    },
    {
      "field_name": "engine_number",
      "type": "text",
      "required": true,
      "label": "Engine Number",
      "placeholder": "Enter engine number",
      "maxLength": 30
    },
    {
      "field_name": "manufacture_year",
      "type": "number",
      "required": true,
      "label": "Manufacture Year",
      "min": 1980,
      "max": 2026,
      "placeholder": "YYYY"
    },
    {
      "field_name": "registration_date",
      "type": "date",
      "required": true,
      "label": "Registration Date"
    },
    {
      "field_name": "insurable_value",
      "type": "number",
      "required": true,
      "label": "Insurable Value (₹)",
      "min": 0,
      "step": 0.01,
      "placeholder": "Current market value"
    },
    {
      "field_name": "own_damage_cover",
      "type": "select",
      "required": true,
      "label": "Own Damage Cover",
      "options": ["Yes", "No", "Partial"],
      "placeholder": "Select coverage type"
    },
    {
      "field_name": "third_party_cover",
      "type": "select",
      "required": true,
      "label": "Third Party Cover",
      "options": ["Yes", "No"],
      "placeholder": "Select coverage"
    }
  ],
  "databaseColumns": [
    "policy_number",
    "insurer_name",
    "agency_name",
    "policy_holder_name",
    "vehicle_make",
    "vehicle_model",
    "registration_number",
    "chassis_number",
    "engine_number",
    "manufacture_year",
    "registration_date",
    "insurable_value",
    "own_damage_cover",
    "third_party_cover",
    "premium_amount",
    "start_date",
    "end_date",
    "payment_method",
    "contact_number",
    "documents"
  ]
}
```

---

### 2. Two-Wheeler Insurance (ID: 41)

**Form Type:** Specialized  
**Description:** Simplified form for motorcycles and scooters

**Fields:**

```json
{
  "subcategory_id": 41,
  "name": "Two-Wheeler Insurance",
  "baseFields": [
    "policy_number",
    "insurer_name",
    "agency_name",
    "policy_holder_name",
    "premium_amount",
    "start_date",
    "end_date",
    "contact_number",
    "documents"
  ],
  "specificFields": [
    {
      "field_name": "vehicle_make",
      "type": "text",
      "required": true,
      "label": "Vehicle Make",
      "placeholder": "e.g., Hero, Bajaj, Honda",
      "maxLength": 50
    },
    {
      "field_name": "vehicle_model",
      "type": "text",
      "required": true,
      "label": "Vehicle Model",
      "placeholder": "e.g., Splendor, Pulsar, CB Shine",
      "maxLength": 50
    },
    {
      "field_name": "registration_number",
      "type": "text",
      "required": true,
      "label": "Registration Number",
      "placeholder": "e.g., DL01AB1234",
      "validation": "registration_format",
      "maxLength": 20
    },
    {
      "field_name": "engine_number",
      "type": "text",
      "required": true,
      "label": "Engine Number",
      "placeholder": "Enter engine number",
      "maxLength": 30
    },
    {
      "field_name": "manufacture_year",
      "type": "number",
      "required": true,
      "label": "Manufacture Year",
      "min": 1980,
      "max": 2026,
      "placeholder": "YYYY"
    },
    {
      "field_name": "insurable_value",
      "type": "number",
      "required": true,
      "label": "Insurable Value (₹)",
      "min": 0,
      "step": 0.01,
      "placeholder": "Current market value"
    }
  ],
  "databaseColumns": [
    "policy_number",
    "insurer_name",
    "agency_name",
    "policy_holder_name",
    "vehicle_make",
    "vehicle_model",
    "registration_number",
    "engine_number",
    "manufacture_year",
    "insurable_value",
    "premium_amount",
    "start_date",
    "end_date",
    "contact_number",
    "documents"
  ]
}
```

---

### 3. Commercial Vehicle Insurance (ID: 42)

**Form Type:** Specialized  
**Description:** Form for trucks, buses, and commercial vehicles

**Fields:**

```json
{
  "subcategory_id": 42,
  "name": "Commercial Vehicle Insurance",
  "baseFields": [
    "policy_number",
    "insurer_name",
    "agency_name",
    "policy_holder_name",
    "premium_amount",
    "start_date",
    "end_date",
    "contact_number",
    "documents"
  ],
  "specificFields": [
    {
      "field_name": "vehicle_type",
      "type": "select",
      "required": true,
      "label": "Vehicle Type",
      "options": ["Truck", "Bus", "Tempo", "Commercial Van", "Taxi", "Auto-Rickshaw", "Other"],
      "placeholder": "Select vehicle type"
    },
    {
      "field_name": "vehicle_make",
      "type": "text",
      "required": true,
      "label": "Vehicle Make",
      "placeholder": "e.g., Ashok Leyland, TATA, Mahindra",
      "maxLength": 50
    },
    {
      "field_name": "registration_number",
      "type": "text",
      "required": true,
      "label": "Registration Number",
      "placeholder": "e.g., DL01AB1234",
      "validation": "registration_format",
      "maxLength": 20
    },
    {
      "field_name": "insurable_value",
      "type": "number",
      "required": true,
      "label": "Insurable Value (₹)",
      "min": 0,
      "step": 0.01,
      "placeholder": "Current market value"
    }
  ],
  "databaseColumns": [
    "policy_number",
    "insurer_name",
    "agency_name",
    "policy_holder_name",
    "vehicle_type",
    "vehicle_make",
    "registration_number",
    "insurable_value",
    "premium_amount",
    "start_date",
    "end_date",
    "contact_number",
    "documents"
  ]
}
```

---

### 4. Third Party Only Insurance (ID: 43)

**Form Type:** Specialized  
**Description:** Basic liability coverage form

**Fields:**

```json
{
  "subcategory_id": 43,
  "name": "Third Party Only Insurance",
  "baseFields": [
    "policy_number",
    "insurer_name",
    "agency_name",
    "policy_holder_name",
    "premium_amount",
    "start_date",
    "end_date",
    "contact_number",
    "documents"
  ],
  "specificFields": [
    {
      "field_name": "vehicle_details",
      "type": "textarea",
      "required": true,
      "label": "Vehicle Details",
      "placeholder": "Enter vehicle make, model, and registration details",
      "rows": 4,
      "maxLength": 500
    },
    {
      "field_name": "third_party_limit",
      "type": "select",
      "required": true,
      "label": "Third Party Liability Limit",
      "options": ["₹5 Lakhs", "₹10 Lakhs", "₹15 Lakhs", "₹20 Lakhs", "₹25 Lakhs", "₹50 Lakhs"],
      "placeholder": "Select liability limit"
    }
  ],
  "databaseColumns": [
    "policy_number",
    "insurer_name",
    "agency_name",
    "policy_holder_name",
    "vehicle_details",
    "third_party_limit",
    "premium_amount",
    "start_date",
    "end_date",
    "contact_number",
    "documents"
  ]
}
```

---

### 5. Comprehensive Insurance (ID: 44)

**Form Type:** Specialized  
**Description:** Full comprehensive coverage including own damage and third party

**Fields:**

```json
{
  "subcategory_id": 44,
  "name": "Comprehensive Insurance",
  "baseFields": [
    "policy_number",
    "insurer_name",
    "agency_name",
    "policy_holder_name",
    "premium_amount",
    "start_date",
    "end_date",
    "contact_number",
    "documents"
  ],
  "specificFields": [
    {
      "field_name": "vehicle_make",
      "type": "text",
      "required": true,
      "label": "Vehicle Make",
      "placeholder": "e.g., Maruti, Hyundai, Toyota",
      "maxLength": 50
    },
    {
      "field_name": "vehicle_model",
      "type": "text",
      "required": true,
      "label": "Vehicle Model",
      "placeholder": "e.g., Swift, Creta, Fortuner",
      "maxLength": 50
    },
    {
      "field_name": "registration_number",
      "type": "text",
      "required": true,
      "label": "Registration Number",
      "placeholder": "e.g., DL01AB1234",
      "validation": "registration_format",
      "maxLength": 20
    },
    {
      "field_name": "insurable_value",
      "type": "number",
      "required": true,
      "label": "Insurable Value (₹)",
      "min": 0,
      "step": 0.01,
      "placeholder": "Current market value"
    },
    {
      "field_name": "deductible",
      "type": "select",
      "required": true,
      "label": "Deductible Amount",
      "options": ["₹0", "₹5000", "₹10000", "₹15000", "₹20000"],
      "placeholder": "Select deductible"
    }
  ],
  "databaseColumns": [
    "policy_number",
    "insurer_name",
    "agency_name",
    "policy_holder_name",
    "vehicle_make",
    "vehicle_model",
    "registration_number",
    "insurable_value",
    "deductible",
    "premium_amount",
    "start_date",
    "end_date",
    "contact_number",
    "documents"
  ]
}
```

---

## Database Schema - Motor Insurance Fields

### New Columns to Add to insurance_policies Table

```sql
-- Car Insurance specific fields
ALTER TABLE insurance_policies ADD COLUMN IF NOT EXISTS vehicle_make VARCHAR(50);
ALTER TABLE insurance_policies ADD COLUMN IF NOT EXISTS vehicle_model VARCHAR(50);
ALTER TABLE insurance_policies ADD COLUMN IF NOT EXISTS registration_number VARCHAR(20);
ALTER TABLE insurance_policies ADD COLUMN IF NOT EXISTS chassis_number VARCHAR(30);
ALTER TABLE insurance_policies ADD COLUMN IF NOT EXISTS engine_number VARCHAR(30);
ALTER TABLE insurance_policies ADD COLUMN IF NOT EXISTS manufacture_year INT;
ALTER TABLE insurance_policies ADD COLUMN IF NOT EXISTS registration_date DATE;
ALTER TABLE insurance_policies ADD COLUMN IF NOT EXISTS insurable_value DECIMAL(12, 2);
ALTER TABLE insurance_policies ADD COLUMN IF NOT EXISTS own_damage_cover VARCHAR(20);
ALTER TABLE insurance_policies ADD COLUMN IF NOT EXISTS third_party_cover VARCHAR(20);

-- Commercial Vehicle specific fields
ALTER TABLE insurance_policies ADD COLUMN IF NOT EXISTS vehicle_type VARCHAR(50);

-- Third Party Only specific fields
ALTER TABLE insurance_policies ADD COLUMN IF NOT EXISTS vehicle_details TEXT;
ALTER TABLE insurance_policies ADD COLUMN IF NOT EXISTS third_party_limit VARCHAR(20);

-- Comprehensive Insurance specific fields
ALTER TABLE insurance_policies ADD COLUMN IF NOT EXISTS deductible VARCHAR(20);
```

---

## Validation Rules

### Field Validations

| Field | Rule | Type |
|-------|------|------|
| policy_number | Alphanumeric, max 20 chars | Text |
| policy_holder_name | Text, required | Text |
| vehicle_make | Text, max 50 chars | Text |
| vehicle_model | Text, max 50 chars | Text |
| registration_number | Format: XX00XX0000 | Regex |
| chassis_number | Max 30 chars | Text |
| engine_number | Max 30 chars | Text |
| manufacture_year | 1980-current year | Number |
| registration_date | Valid date, before start_date | Date |
| insurable_value | Positive number | Number |
| premium_amount | Positive number | Number |
| start_date | Valid date, before end_date | Date |
| end_date | Valid date, after start_date | Date |
| contact_number | 10 digits | Phone |
| documents | PDF, JPG, PNG, max 5MB | File |
| deductible | Select from list | Dropdown |
| third_party_limit | Select from list | Dropdown |

---

## File Upload Specifications

- **Supported Formats:** PDF, JPG, JPEG, PNG
- **Max File Size:** 5 MB
- **Required For:** No (optional across all forms)
- **Allowed Uploads:** Multiple documents recommended
- **Storage:** Document management system (external or internal)

---

## Integration with Existing System

### Frontend Integration (React)

The Motor Insurance forms should be added to `Policies.jsx` with:
- Conditional rendering based on `subCategory` value
- Dynamic form fields populated from configuration
- Insurer and Agency auto-fill functionality
- Proper state management and validation

### Backend Integration (Node.js/Express)

The backend `createPolicy` and `updatePolicy` methods should:
- Accept all motor insurance specific fields
- Validate field types and required fields
- Store data in corresponding database columns
- Handle optional fields gracefully

### Database Integration

New columns are defined above and should be added to the `insurance_policies` table to accommodate Motor Insurance data.

---

## Testing Checklist

- [ ] All 5 subcategories appear in insurance portal
- [ ] Car Insurance form loads with all 10 specific fields
- [ ] Two-Wheeler Insurance form displays correctly
- [ ] Commercial Vehicle Insurance form works
- [ ] Third Party Only Insurance form validates
- [ ] Comprehensive Insurance form loads deductible dropdown
- [ ] Insurer dropdown populates from database
- [ ] Agency dropdown auto-fills agent details
- [ ] Document upload accepts PDF/JPG/PNG
- [ ] Date validation prevents invalid dates
- [ ] Required fields show validation errors
- [ ] Forms reset after successful submission
- [ ] Edit functionality loads all previous data
- [ ] All fields save to database correctly

---

## Version Control

**Document Version:** 1.0  
**Created:** 2026-02-10  
**Last Updated:** 2026-02-10  
**Status:** Ready for Implementation
