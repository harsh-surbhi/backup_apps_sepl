# Motor Insurance - Developer Quick Start

## 5-Minute Overview

### What exists now:
✅ Motor Insurance category (ID: 7)
✅ 5 subcategories with IDs 40-44
✅ Database columns for all motor fields
✅ Form configuration files

### What needs to be done:
⏳ Update Policies.jsx (frontend form)
⏳ Update policy.controller.js (backend handler)
⏳ Build and deploy

---

## Category Reference

```
Motor Insurance (ID: 7)
├── Car Insurance (40) - 20 fields
├── Two-Wheeler Insurance (41) - 15 fields
├── Commercial Vehicle Insurance (42) - 12 fields
├── Third Party Only Insurance (43) - 10 fields
└── Comprehensive Insurance (44) - 15 fields
```

---

## Quick Database Check

```bash
# All Motor Insurance categories created?
mysql -h localhost -u root -proot family_insurance_db << EOF
SELECT id, name FROM policy_subcategories WHERE category_id = 7 ORDER BY id;
EOF

# Should output:
# 40  Car Insurance
# 41  Two-Wheeler Insurance
# 42  Commercial Vehicle Insurance
# 43  Third Party Only Insurance
# 44  Comprehensive Insurance
```

---

## Frontend Changes Needed

### File: `insuranceportal/frontend/src/pages/Policies.jsx`

#### 1. Add to initialForm (around line 50):
```javascript
// Motor Insurance fields
vehicle_make: '',
vehicle_model: '',
registration_number: '',
chassis_number: '',
engine_number: '',
manufacture_year: '',
registration_date: '',
insurable_value: '',
own_damage_cover: '',
third_party_cover: '',
vehicle_type: '',
vehicle_details: '',
third_party_limit: '',
deductible: '',
```

#### 2. Add to handleEdit function (around line 270):
```javascript
// Motor Insurance fields
vehicle_make: policy?.vehicle_make || '',
vehicle_model: policy?.vehicle_model || '',
registration_number: policy?.registration_number || '',
chassis_number: policy?.chassis_number || '',
engine_number: policy?.engine_number || '',
manufacture_year: policy?.manufacture_year || '',
registration_date: policy?.registration_date || '',
insurable_value: policy?.insurable_value || '',
own_damage_cover: policy?.own_damage_cover || '',
third_party_cover: policy?.third_party_cover || '',
vehicle_type: policy?.vehicle_type || '',
vehicle_details: policy?.vehicle_details || '',
third_party_limit: policy?.third_party_limit || '',
deductible: policy?.deductible || '',
```

#### 3. Add Conditional Form Rendering (after Life Insurance form):

```javascript
{/* CAR INSURANCE - SUBCATEGORY 40 */}
{policyType === 'Motor Insurance' && subCategory === '40' && (
  <div className="form-section">
    <h3>Car Insurance Details</h3>
    <div className="form-row">
      <div className="form-group">
        <label>Vehicle Make *</label>
        <input
          type="text"
          name="vehicle_make"
          value={formData.vehicle_make}
          onChange={handleChange}
          placeholder="e.g., Maruti, Hyundai, Toyota"
          required
        />
      </div>
      <div className="form-group">
        <label>Vehicle Model *</label>
        <input
          type="text"
          name="vehicle_model"
          value={formData.vehicle_model}
          onChange={handleChange}
          placeholder="e.g., Swift, Creta"
          required
        />
      </div>
    </div>
    <div className="form-row">
      <div className="form-group">
        <label>Registration Number *</label>
        <input
          type="text"
          name="registration_number"
          value={formData.registration_number}
          onChange={handleChange}
          placeholder="e.g., DL01AB1234"
          required
        />
      </div>
      <div className="form-group">
        <label>Chassis Number *</label>
        <input
          type="text"
          name="chassis_number"
          value={formData.chassis_number}
          onChange={handleChange}
          required
        />
      </div>
    </div>
    <div className="form-row">
      <div className="form-group">
        <label>Engine Number *</label>
        <input
          type="text"
          name="engine_number"
          value={formData.engine_number}
          onChange={handleChange}
          required
        />
      </div>
      <div className="form-group">
        <label>Manufacture Year *</label>
        <input
          type="number"
          name="manufacture_year"
          value={formData.manufacture_year}
          onChange={handleChange}
          min="1980"
          max={new Date().getFullYear()}
          required
        />
      </div>
    </div>
    <div className="form-row">
      <div className="form-group">
        <label>Registration Date *</label>
        <input
          type="date"
          name="registration_date"
          value={formData.registration_date}
          onChange={handleChange}
          required
        />
      </div>
      <div className="form-group">
        <label>Insurable Value (₹) *</label>
        <input
          type="number"
          name="insurable_value"
          value={formData.insurable_value}
          onChange={handleChange}
          step="0.01"
          required
        />
      </div>
    </div>
    <div className="form-row">
      <div className="form-group">
        <label>Own Damage Cover *</label>
        <select
          name="own_damage_cover"
          value={formData.own_damage_cover}
          onChange={handleChange}
          required
        >
          <option value="">Select coverage</option>
          <option value="Yes">Yes</option>
          <option value="No">No</option>
          <option value="Partial">Partial</option>
        </select>
      </div>
      <div className="form-group">
        <label>Third Party Cover *</label>
        <select
          name="third_party_cover"
          value={formData.third_party_cover}
          onChange={handleChange}
          required
        >
          <option value="">Select coverage</option>
          <option value="Yes">Yes</option>
          <option value="No">No</option>
        </select>
      </div>
    </div>
  </div>
)}

{/* TWO-WHEELER INSURANCE - SUBCATEGORY 41 */}
{policyType === 'Motor Insurance' && subCategory === '41' && (
  <div className="form-section">
    <h3>Two-Wheeler Insurance Details</h3>
    <div className="form-row">
      <div className="form-group">
        <label>Vehicle Make *</label>
        <input
          type="text"
          name="vehicle_make"
          value={formData.vehicle_make}
          onChange={handleChange}
          placeholder="e.g., Hero, Bajaj, Honda"
          required
        />
      </div>
      <div className="form-group">
        <label>Vehicle Model *</label>
        <input
          type="text"
          name="vehicle_model"
          value={formData.vehicle_model}
          onChange={handleChange}
          placeholder="e.g., Splendor, Pulsar"
          required
        />
      </div>
    </div>
    <div className="form-row">
      <div className="form-group">
        <label>Registration Number *</label>
        <input
          type="text"
          name="registration_number"
          value={formData.registration_number}
          onChange={handleChange}
          placeholder="e.g., DL01AB1234"
          required
        />
      </div>
      <div className="form-group">
        <label>Engine Number *</label>
        <input
          type="text"
          name="engine_number"
          value={formData.engine_number}
          onChange={handleChange}
          required
        />
      </div>
    </div>
    <div className="form-row">
      <div className="form-group">
        <label>Manufacture Year *</label>
        <input
          type="number"
          name="manufacture_year"
          value={formData.manufacture_year}
          onChange={handleChange}
          min="1980"
          max={new Date().getFullYear()}
          required
        />
      </div>
      <div className="form-group">
        <label>Insurable Value (₹) *</label>
        <input
          type="number"
          name="insurable_value"
          value={formData.insurable_value}
          onChange={handleChange}
          step="0.01"
          required
        />
      </div>
    </div>
  </div>
)}

{/* Similar patterns for subcategories 42, 43, 44... */}
```

#### 4. Update handleSubmit (around line 350):
```javascript
const handleSubmit = async (e) => {
  e.preventDefault();
  
  const payload = {
    // ... existing fields ...
    
    // Motor Insurance fields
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
  };
  
  // ... rest of function ...
};
```

---

## Backend Changes Needed

### File: `insuranceportal/backend/controllers/policy.controller.js`

#### 1. Update createPolicy columns (around line 110):
```javascript
const columns = [
  'policy_number',
  'insurer_name',
  'agency_name',
  'policy_holder_name',
  'policyType',
  'sub_category',
  'premium_amount',
  'start_date',
  'end_date',
  'payment_method',
  'contact_number',
  'documents',
  'created_by',
  // Motor Insurance fields
  'vehicle_make',
  'vehicle_model',
  'registration_number',
  'chassis_number',
  'engine_number',
  'manufacture_year',
  'registration_date',
  'insurable_value',
  'own_damage_cover',
  'third_party_cover',
  'vehicle_type',
  'vehicle_details',
  'third_party_limit',
  'deductible',
];
```

#### 2. Update createPolicy values (around line 125):
```javascript
const values = [
  req.body.policy_number,
  req.body.insurer_name,
  req.body.agency_name,
  req.body.policy_holder_name,
  req.body.policyType,
  req.body.sub_category,
  req.body.premium_amount,
  req.body.start_date,
  req.body.end_date,
  req.body.payment_method || null,
  req.body.contact_number,
  req.body.documents || null,
  req.user?.id || null,
  // Motor Insurance fields
  req.body.vehicle_make || null,
  req.body.vehicle_model || null,
  req.body.registration_number || null,
  req.body.chassis_number || null,
  req.body.engine_number || null,
  req.body.manufacture_year || null,
  req.body.registration_date || null,
  req.body.insurable_value || null,
  req.body.own_damage_cover || null,
  req.body.third_party_cover || null,
  req.body.vehicle_type || null,
  req.body.vehicle_details || null,
  req.body.third_party_limit || null,
  req.body.deductible || null,
];
```

#### 3. Update updatePolicy (around line 270):
```javascript
let updateFields = [];
let updateValues = [];

if (req.body.premium_amount) {
  updateFields.push('premium_amount = ?');
  updateValues.push(req.body.premium_amount);
}

// ... existing updates ...

// Motor Insurance fields
if (req.body.vehicle_make) {
  updateFields.push('vehicle_make = ?');
  updateValues.push(req.body.vehicle_make);
}
if (req.body.vehicle_model) {
  updateFields.push('vehicle_model = ?');
  updateValues.push(req.body.vehicle_model);
}
if (req.body.registration_number) {
  updateFields.push('registration_number = ?');
  updateValues.push(req.body.registration_number);
}
if (req.body.chassis_number) {
  updateFields.push('chassis_number = ?');
  updateValues.push(req.body.chassis_number);
}
if (req.body.engine_number) {
  updateFields.push('engine_number = ?');
  updateValues.push(req.body.engine_number);
}
if (req.body.manufacture_year) {
  updateFields.push('manufacture_year = ?');
  updateValues.push(req.body.manufacture_year);
}
if (req.body.registration_date) {
  updateFields.push('registration_date = ?');
  updateValues.push(req.body.registration_date);
}
if (req.body.insurable_value) {
  updateFields.push('insurable_value = ?');
  updateValues.push(req.body.insurable_value);
}
if (req.body.own_damage_cover) {
  updateFields.push('own_damage_cover = ?');
  updateValues.push(req.body.own_damage_cover);
}
if (req.body.third_party_cover) {
  updateFields.push('third_party_cover = ?');
  updateValues.push(req.body.third_party_cover);
}
if (req.body.vehicle_type) {
  updateFields.push('vehicle_type = ?');
  updateValues.push(req.body.vehicle_type);
}
if (req.body.vehicle_details) {
  updateFields.push('vehicle_details = ?');
  updateValues.push(req.body.vehicle_details);
}
if (req.body.third_party_limit) {
  updateFields.push('third_party_limit = ?');
  updateValues.push(req.body.third_party_limit);
}
if (req.body.deductible) {
  updateFields.push('deductible = ?');
  updateValues.push(req.body.deductible);
}
```

---

## Testing Checklist

```
Motor Insurance (ID: 7)
├── ✅ Category exists in database
├── ✅ All 5 subcategories created (IDs 40-44)
├── ✅ Database columns added (14 new fields)
├── ⏳ Car Insurance form displays correctly
├── ⏳ Two-Wheeler Insurance form displays correctly
├── ⏳ Commercial Vehicle Insurance form displays correctly
├── ⏳ Third Party Only Insurance form displays correctly
├── ⏳ Comprehensive Insurance form displays correctly
├── ⏳ Create new Car Insurance policy
├── ⏳ Edit Car Insurance policy
├── ⏳ Create new Two-Wheeler policy
├── ⏳ Edit Two-Wheeler policy
├── ⏳ Test document upload
├── ⏳ Verify data saves to database
└── ⏳ Verify edit form loads saved data
```

---

## Common Patterns Already in Code

### Pattern 1: Conditional Rendering
```javascript
{policyType === 'Health Insurance' && (
  <div>
    {/* Form fields */}
  </div>
)}
```
**Reuse for:** Motor Insurance subcategories

### Pattern 2: Select with Auto-fill
```javascript
<AsyncSelect
  options={agenciesOptions}
  onChange={(selected) => {
    setFormData({
      ...formData,
      agency_name: selected.label,
      agent_name: selected.agent_name,
      agent_country_code: selected.agent_country_code,
      agent_number: selected.agent_number,
      agent_email: selected.agent_email,
    });
  }}
/>
```
**Reuse for:** Motor Insurance forms (already works)

### Pattern 3: Field Mapping
```javascript
if (req.body.premium_amount) {
  updateFields.push('premium_amount = ?');
  updateValues.push(req.body.premium_amount);
}
```
**Reuse for:** All Motor Insurance fields in updatePolicy

---

## Database Connection Info

```
Hostname: localhost
Username: root
Password: root
Database: family_insurance_db
Port: 3306
```

---

## Form Configuration Reference

See these files for complete field specifications:
- `motor-insurance-forms.json` - Machine-readable config
- `MOTOR_INSURANCE_SCHEMA.md` - Detailed documentation
- `MOTOR_INSURANCE_IMPLEMENTATION_GUIDE.md` - Step-by-step guide

---

## File Locations

| File | Path |
|------|------|
| Frontend | `insuranceportal/frontend/src/pages/Policies.jsx` |
| Backend | `insuranceportal/backend/controllers/policy.controller.js` |
| Config | `motor-insurance-forms.json` |
| Schema | `MOTOR_INSURANCE_SCHEMA.md` |
| Guide | `MOTOR_INSURANCE_IMPLEMENTATION_GUIDE.md` |

---

## Deploy Commands

```bash
# Frontend build
cd insuranceportal/frontend
npm run build

# Backend restart (if using PM2)
pm2 restart insurance-portal-backend

# Or manually
cd insuranceportal/backend
npm start
```

---

## What to Test First

1. Create a new Car Insurance (ID: 40) policy
2. Verify all 20 fields save to database
3. Edit that policy
4. Verify all 20 fields load in edit form
5. Update a field and save
6. Verify the update works

This validates the complete flow for Motor Insurance.
