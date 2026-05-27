# License Project Details - Feature Walkthrough

## Visual Layout & User Interface

### 1. Projects List Page
```
┌─────────────────────────────────────────────────────────────┐
│ Manage Projects                              [+ Add Project] │
├─────────────────────────────────────────────────────────────┤
│ Project Type: License                    [3 Projects]        │
├─────────────────────────────────────────────────────────────┤
│
│ ┌──────────────────┐  ┌──────────────────┐  ┌──────────────┐
│ │ Project Name     │  │ Project Name     │  │ Project Name │
│ │ Ref: PRJ-001     │  │ Ref: PRJ-002     │  │ Ref: PRJ-003 │
│ │ Click to manage  │  │ Click to manage  │  │ Click to manage
│ │ billing →        │  │ billing →        │  │ billing →     
│ │                  │  │                  │  │               
│ │ Start: 2024-01-01│  │ Start: 2025-01-01│  │ Start: 2026-01
│ │ End: 2027-01-01  │  │ End: 2028-01-01  │  │ End: 2029-01-01
│ │ Tenure: 3Y 0M    │  │ Tenure: 3Y 0M    │  │ Tenure: 3Y 0M 
│ │ Owner: John Doe  │  │ Owner: Jane Doe  │  │ Owner: Bob Smith
│ │                  │  │                  │  │               
│ │ [Edit] [Delete]  │  │ [Edit] [Delete]  │  │ [Edit] [Delete]
│ └──────────────────┘  └──────────────────┘  └──────────────┘
│
└─────────────────────────────────────────────────────────────┘
```

### 2. Missing License Details Modal
```
┌───────────────────────────────────────────────────────────┐
│ ⚠️  License Details Required                              │
├───────────────────────────────────────────────────────────┤
│                                                            │
│ This license project requires essential billing            │
│ information before you can manage billing entries.          │
│ Please complete the license details below to proceed.      │
│                                                            │
├───────────────────────────────────────────────────────────┤
│                                                            │
│ License List Price (₹)           Vendor Discount (%)      │
│ [________________________]        [_____________]          │
│  e.g., 50000                      e.g., 15                 
│                                                            │
│ Pricing Model                    Billing Frequency        │
│ [▼ Select Pricing Model]         [▼ Monthly▼]             │
│  - Subscription                  - Monthly                 │
│  - Perpetual                      - Quarterly              │
│  - Usage-based                    - Yearly                 │
│  - Hybrid                         - Perpetual              │
│                                                            │
├───────────────────────────────────────────────────────────┤
│                      [Continue to Project]                │
│                                                            │
└───────────────────────────────────────────────────────────┘
```

### 3. License Project Detail Page - Overview
```
┌─────────────────────────────────────────────────────────────┐
│ ← Back to Projects                                          │
│ BEST MS OFFICE                                              │
│ License Project Details • DMM/T-I/GEN/01/03948              │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│ LICENSE CONFIGURATION              [✎ Edit]                │
│ ┌──────────────────────────────────────────────────────────┐│
│ │                                                            ││
│ │ ┌────────────────┐  ┌────────────────┐                   ││
│ │ │License List    │  │Vendor Discount │                   ││
│ │ │Price           │  │                │                   ││
│ │ │                │  │                │                   ││
│ │ │₹10,000.00      │  │15%              │                   ││
│ │ └────────────────┘  └────────────────┘                   ││
│ │                                                            ││
│ │ ┌────────────────┐  ┌────────────────┐                   ││
│ │ │Pricing Model   │  │Billing Freq    │                   ││
│ │ │                │  │                │                   ││
│ │ │Subscription    │  │Yearly          │                   ││
│ │ └────────────────┘  └────────────────┘                   ││
│ │                                                            ││
│ └──────────────────────────────────────────────────────────┘│
│                                                              │
├─────────────────────────────────────────────────────────────┤
│ FINANCIAL SUMMARY                                            │
│                                                              │
│ ┌──────────────────────┐  ┌──────────────────────┐          │
│ │$ Total Project Value │  │✓ Total Sales Invoices│          │
│ │                      │  │                      │          │
│ │₹1,50,000.00         │  │2                      │          │
│ │                      │  │                      │          │
│ │Based on sales        │  │Number of sales       │          │
│ │billing entries       │  │billing entries       │          │
│ └──────────────────────┘  └──────────────────────┘          │
│                                                              │
├─────────────────────────────────────────────────────────────┤
│ BILLING STATISTICS                                           │
│                                                              │
│ ┌────────────────┐  ┌────────────────┐  ┌────────────────┐ │
│ │Total Expected  │  │Completed       │  │Pending         │ │
│ │Billings        │  │Billings        │  │Billings        │ │
│ │4                │  │2                │  │2               │ │
│ │                │  │                │  │                │ │
│ │Based on tenure │  │50% Complete    │  │Remaining       │ │
│ └────────────────┘  └────────────────┘  └────────────────┘ │
│                                                              │
└─────────────────────────────────────────────────────────────┘
```

### 4. License Details Edit Mode
```
┌─────────────────────────────────────────────────────────────┐
│ LICENSE CONFIGURATION              [✎ Edit]                │
│ ┌──────────────────────────────────────────────────────────┐│
│ │ License List Price (₹)           Vendor Discount (%) *   ││
│ │ [_____________________]          [_______________]        ││
│ │                                                            ││
│ │ Pricing Model *                  Billing Frequency *      ││
│ │ [▼ Subscription]                 [▼ Yearly]              ││
│ │                                                            ││
│ │                  [Cancel] [Save Changes]                  ││
│ └──────────────────────────────────────────────────────────┘│
└─────────────────────────────────────────────────────────────┘
```

### 5. Add Billing Entry Form
```
┌─────────────────────────────────────────────────────────────┐
│ ADD BILLING ENTRY                                            │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│ Billing Year *                   Billing Month *            │
│ [▼ 2026      ]                   [▼ January ]               │
│                                                              │
│ Purchase Billing (₹)             Sales Billing (₹)          │
│ [________________]               [________________]          │
│  0                                0                          │
│                                                              │
│                 [Add Billing Entry]                         │
│                                                              │
└─────────────────────────────────────────────────────────────┘
```

### 6. Billing Entries Table
```
┌─────────────────────────────────────────────────────────────┐
│ BILLING ENTRIES                                              │
├────────────────────────────────────────────────────────────┤
│ Year │ Month      │ Purchase (₹) │ Sales (₹)   │ Action    │
├────────────────────────────────────────────────────────────┤
│ 2026 │ January    │ ₹50,000.00   │ ₹75,000.00  │ Delete    │
│ 2026 │ February   │ ₹50,000.00   │ ₹75,000.00  │ Delete    │
│ 2026 │ March      │ ₹0.00        │ ₹0.00       │ Delete    │
│ 2026 │ April      │ ₹0.00        │ ₹0.00       │ Delete    │
├────────────────────────────────────────────────────────────┤
│ Total: 4 entries | 2 with sales | 2 pending                │
└────────────────────────────────────────────────────────────┘
```

## Color Scheme

### UI Elements
- **License Configuration Section**: Emerald/Green gradient background
- **Financial Summary Cards**: 
  - Total Value: Purple left border (#A020F0)
  - Sales Invoices: Indigo left border (#4F46E5)
- **Billing Statistics Cards**:
  - Total Expected: Blue (#3B82F6)
  - Completed: Green (#10B981)
  - Pending: Orange (#F97316)
- **Table Header**: Green to Teal gradient
- **Buttons**: Emerald (#059669) with darker hover state
- **Error Messages**: Red (#DC2626)

## Interactive Elements

### License Details Card
- **Read-Only State**: Click-to-edit via Edit button
- **Edit Button Location**: Top-right corner
- **Edit Icon**: Pencil with rounded background
- **Hover State**: Button color deepens
- **Edit Mode**: Inline form with Cancel/Save buttons

### Project Cards
- **License Projects**: 
  - Clickable entire card
  - Cursor changes to pointer
  - Border highlights on hover (emerald)
  - Shows "Click to manage billing →" hint
- **Other Project Types**: 
  - Not clickable
  - Normal cursor
  - Edit/Delete buttons still work

### Buttons
- **Primary**: Emerald background, white text
- **Secondary**: Gray background, dark gray text
- **Delete**: Red text on hover
- **Disabled State**: Reduced opacity (50%)
- **Loading State**: Text changes to "Saving..." or "Loading..."

## Animation & Transitions

- **Modal Appearance**: 0.2s fade-in
- **Edit Toggle**: Instant (no animation needed)
- **Form Submission**: Button shows spinner during save
- **Row Hover**: Subtle shadow increase on table rows
- **Error Display**: Slide down with color alert

## Responsive Design

### Desktop (>1024px)
- 3-column project card layout
- Full-width form sections
- Side-by-side financial summary
- Table with full row display

### Tablet (768px-1024px)
- 2-column project card layout
- Stacked form sections
- Stacked financial summary
- Responsive table (mobile-friendly column wrapping)

### Mobile (<768px)
- 1-column project card layout
- Single form field per line
- Stacked financial summary (2 rows)
- Horizontal scrolling table
- Touch-friendly button spacing

## Accessibility

### Keyboard Navigation
- Tab: Navigate through form fields
- Enter: Submit forms
- Escape: Close modals/cancel edit mode
- Space: Activate buttons

### Screen Readers
- Form labels properly associated
- Button intents clear
- Table headers marked
- Error messages announced
- Loading states indicated

### Visual
- Color not sole indicator (icons used)
- Sufficient contrast ratios
- Focus states clearly visible
- Large touch targets (44px minimum)

## Data Flow Diagram

```
User Views Project List
        ↓
    [Click License Card]
        ↓
    Check License Details
        ↓
    Missing? → Show Modal → Enter Details → Update DB → Continue
        ↓
    Existing? → Continue
        ↓
    Load Project Details Page
        ↓
    Display:
    - License Config (read-only or edit)
    - Financial Summary
    - Billing Stats
    - Add Billing Form
    - Billing Entries Table
        ↓
    User Actions:
    - Edit License Details
    - Add Billing Entry
    - View/Delete Entries
```

## Error States

### Missing Required Field
```
┌──────────────────────────────────┐
│ ⚠ All license details are required
│
│ Please fill in all fields before 
│ continuing.
└──────────────────────────────────┘
```

### Network Error
```
┌──────────────────────────────────┐
│ ✗ Failed to load project details
│
│ Error: Connection timeout.
│ Please try again.
│                        [×]
└──────────────────────────────────┘
```

### Validation Error
```
┌──────────────────────────────────┐
│ ✗ Invalid billing entry
│
│ Please ensure year and month are
│ within project date range.
│                        [×]
└──────────────────────────────────┘
```

## Loading States

- **Page Loading**: "Loading project details..." centered spinner
- **Form Submission**: Button text → "Saving..." with disabled state
- **Table Loading**: "Loading..." placeholder until data arrives
- **Search/Filter**: Debounced (300ms) with loading indicator

---

This visual guide provides a comprehensive overview of the License Project Details feature's user interface, interactions, and visual design.
