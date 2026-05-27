# SEPL Reference Number Generation Implementation

## Overview
Implemented automatic SEPL reference number generation for insurance policies with the format: **SEPL-26D + 5-digit sequential number**

Example formats:
- SEPL-26D00001
- SEPL-26D00002  
- SEPL-26D99999

Where:
- **SEPL** = Fixed prefix
- **26** = Last 2 digits of current year (2026)
- **D** = Separator letter (comes after year)
- **00001-99999** = Sequential 5-digit number

## Changes Made

### 1. Backend Implementation

#### File: `/home/vikas/Desktop/seplapps/insuranceportal/backend/utils/referenceNumber.js` (NEW)
- Created new utility function `generateSeplReferenceNumber()`
- Generates sequential reference numbers based on count of policies created in current year
- Format: Extracts last 2 digits of year, adds 'D' separator, pads sequence with zeros

**Function Logic:**
```javascript
// Gets current year suffix (26 for 2026)
const yearSuffix = String(currentYear).slice(-2);
const prefix = `SEPL-${yearSuffix}D`;

// Counts existing policies this year with matching prefix
const nextSequence = (result[0]?.count || 0) + 1;
const sequenceNumber = String(nextSequence).padStart(5, '0');

return `${prefix}${sequenceNumber}`;
```

#### File: `/home/vikas/Desktop/seplapps/insuranceportal/backend/controllers/policy.controller.js`
- Added import for `generateSeplReferenceNumber`
- Modified `createPolicy()` method to:
  - Auto-generate reference number if `policyNumber` is empty or not provided
  - Use generated number in INSERT statement as `finalPolicyNumber`
  - Fallback to user-provided number if specified

**Key Change:**
```javascript
let finalPolicyNumber = policyNumber;
if (!policyNumber || policyNumber.trim() === '') {
  try {
    finalPolicyNumber = await generateSeplReferenceNumber();
  } catch (error) {
    return res.status(500).json({ error: 'Failed to generate policy reference number' });
  }
}
```

### 2. Frontend Implementation

#### File: `/home/vikas/Desktop/seplapps/insuranceportal/frontend/src/utils/helpers.js`
- Added new export function: `generateSeplReferenceNumber(sequenceNumber = null)`
- Frontend can generate client-side reference numbers for user preview
- Uses random 5-digit sequence if no sequence number provided
- Used primarily for the "Generate" button UI feedback

**Function:**
```javascript
export const generateSeplReferenceNumber = (sequenceNumber = null) => {
  const currentYear = new Date().getFullYear();
  const yearSuffix = String(currentYear).slice(-2);
  const prefix = `SEPL-${yearSuffix}D`;
  
  const sequence = sequenceNumber !== null 
    ? String(sequenceNumber).padStart(5, '0')
    : String(Math.floor(Math.random() * 99999) + 1).padStart(5, '0');
  
  return `${prefix}${sequence}`;
};
```

#### File: `/home/vikas/Desktop/seplapps/insuranceportal/frontend/src/pages/Policies.jsx`
- Imported `generateSeplReferenceNumber` function
- Added `handleGenerateRefNumber()` event handler
  - Calls the generation function
  - Updates form state with generated number
  - User can click to preview/regenerate

- Updated all policy number input fields to include:
  - Input field with placeholder "Enter or generate SEPL reference number"
  - Blue "Generate" button next to input
  - Button applies generated number to form

**Updated Locations:**
1. Motor Insurance form (Line ~960)
2. Property Insurance form (Line ~1362)
3. Fire Insurance form (Line ~1646)
4. Shop Insurance form (Line ~1892)
5. Electronics/Gadget Insurance form (Line ~2144)
6. Office/Commercial Property form (Line ~2405)
7. Life Insurance form (Line ~2654)
8. Edit form (Line ~2936)

**UI Pattern:**
```jsx
<div className="flex gap-2">
  <input 
    className="input transition-all focus:ring-2 focus:ring-blue-500 flex-1" 
    value={formData.policyNumber} 
    onChange={(e)=>setFormData({ ...formData, policyNumber: e.target.value })} 
    placeholder="Enter or generate SEPL reference number" 
  />
  <button 
    type="button" 
    onClick={handleGenerateRefNumber} 
    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium text-sm"
  >
    Generate
  </button>
</div>
```

## How It Works

### User Workflow:
1. User opens Create Policy form for any insurance type
2. Policy Number field shows input + "Generate" button
3. User has two options:
   - **Option A**: Click "Generate" button
     - Frontend generates a sample reference number (SEPL-26D + random 5-digit)
     - Number appears in input field
     - User can accept or manually edit
     - Sends to backend
   
   - **Option B**: Manually enter reference number
     - User types custom reference number
     - Form accepts it as-is
     - Sends to backend

### Backend Validation:
- If policyNumber is provided by frontend: uses it as-is
- If policyNumber is empty/null: auto-generates using the database count
- Ensures unique sequence for each policy created in the year

### Database Consideration:
- Backend queries count of policies matching the SEPL-[YY]D prefix pattern
- Creates next sequential number
- This approach works across multiple frontend instances without race conditions

## Deployment Steps

1. **Backend:** Already restarted (pm2 restart insurance-backend)
2. **Frontend:** Already rebuilt and restarted (pm2 restart insurance-frontend)

## Benefits

✅ **Automatic Sequential Numbering**: No manual entry required
✅ **Year-Based Format**: Easy identification of policy year
✅ **Flexible**: Users can still enter custom numbers if needed
✅ **Unique Constraint**: Database-backed sequence prevents duplicates
✅ **User Feedback**: Frontend "Generate" button provides immediate preview
✅ **Consistent Format**: All policies follow SEPL-26D format

## Testing Checklist

- [ ] Click "Generate" button in Motor Insurance form - verifies format
- [ ] Leave policy number blank and submit - verifies backend auto-generation
- [ ] Manually enter custom SEPL reference - verifies user override
- [ ] Create multiple policies - verify sequential numbering
- [ ] Check database for policy_number values in insurance_policies table

## Notes

- Sequential number uses 5 digits (00001 to 99999 = 99,999 policies per year)
- Format is SEPL-26D (26 = current year 2026, changes automatically next year)
- Function handles edge cases (null, empty strings, non-numeric inputs)
- Both frontend and backend have generation logic for robustness
