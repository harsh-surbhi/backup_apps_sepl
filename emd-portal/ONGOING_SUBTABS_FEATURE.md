# Ongoing Sub-tabs and Owner Filtering Feature

## Overview
Enhanced the SEPL Sales Funnel with sub-tab navigation within the Ongoing stage and owner-based filtering to better track bid progress and status.

## Features Implemented

### 1. Ongoing Sub-tabs
Four sub-tabs within the Ongoing main tab:
- **🚀 Active** - Opportunities currently being worked on
- **📨 Submitted** - Bids that have been submitted
- **🏆 Won** - Successfully won bids
- **❌ Lost** - Lost opportunities

### 2. Owner Filter
- **Search by name or email** - Filter opportunities by the assigned owner
- **Real-time filtering** - Updates as you type
- **Clear button** - Quick reset of the filter
- **Persistent across sub-tabs** - Filter remains active when switching between sub-tabs

### 3. Stage Transitions
From **Active** sub-tab, users can:
- Move to Submitted (`current_stage: 'Submitted'`)
- Mark as Won (`current_stage: 'Won'`)
- Mark as Lost (`current_stage: 'Lost'`)
- Archive the opportunity

From **Submitted/Won/Lost** sub-tabs:
- Only Archive option available

### 4. Workflow Restrictions
- **No Back to Bucket** - Once an opportunity moves to Ongoing, it cannot be moved back to Bucket
- This ensures proper workflow discipline and prevents regression in the sales funnel

## Technical Implementation

### Database Schema
Uses `current_stage` field in `sepl_opportunities` table:
- Values: `'On Going'`, `'Submitted'`, `'Won'`, `'Lost'`
- The `status` field remains for main tab tracking (`'Bucket'`, `'On Going'`, `'Archived'`)

### State Management
```typescript
type OngoingSubTab = 'Active' | 'Submitted' | 'Won' | 'Lost';

const [ongoingSubTab, setOngoingSubTab] = useState<OngoingSubTab>('Active');
const [ownerFilter, setOwnerFilter] = useState('');
const [filteredOpportunities, setFilteredOpportunities] = useState<Opportunity[]>([]);
```

### Filtering Logic
```typescript
const applyFilters = () => {
  let filtered = [...opportunities];
  
  if (activeTab === 'On Going') {
    // Filter by sub-tab
    if (ongoingSubTab === 'Active') {
      filtered = filtered.filter(opp => opp.current_stage === 'On Going');
    } else if (ongoingSubTab === 'Submitted') {
      filtered = filtered.filter(opp => opp.current_stage === 'Submitted');
    } else if (ongoingSubTab === 'Won') {
      filtered = filtered.filter(opp => opp.current_stage === 'Won');
    } else if (ongoingSubTab === 'Lost') {
      filtered = filtered.filter(opp => opp.current_stage === 'Lost');
    }
    
    // Filter by owner
    if (ownerFilter) {
      filtered = filtered.filter(opp => 
        opp.case_owner_name?.toLowerCase().includes(ownerFilter.toLowerCase()) ||
        opp.case_owner_email?.toLowerCase().includes(ownerFilter.toLowerCase())
      );
    }
  }
  
  setFilteredOpportunities(filtered);
};
```

### Data Loading
When Ongoing tab is active, fetches all four stages in parallel:
```typescript
const [activeRes, submittedRes, wonRes, lostRes] = await Promise.all([
  seplApi.listOpportunities('On Going', status),
  seplApi.listOpportunities('Submitted', status),
  seplApi.listOpportunities('Won', status),
  seplApi.listOpportunities('Lost', status)
]);

setOpportunities([...activeRes.data, ...submittedRes.data, ...wonRes.data, ...lostRes.data]);
```

## UI Components

### Sub-tab Pills
Modern gradient-styled pills with emojis:
- Blue gradient for Active
- Amber/Orange for Submitted  
- Green/Emerald for Won
- Red/Rose for Lost

### Owner Filter Input
- User icon on the left
- Clear button (✕) when filter has value
- Full-width on mobile, 384px on desktop
- Focus state with indigo border

### Action Buttons
Conditional rendering based on current sub-tab:

**Active Stage:**
- 📨 Move to Submitted (amber gradient)
- 🏆 Mark as Won (green gradient)
- ❌ Mark as Lost (red gradient)
- Archive (gray gradient)

**Submitted/Won/Lost Stages:**
- Archive only (gray gradient)

## User Benefits

1. **Better Organization** - Clear visibility of bid status at each stage
2. **Quick Access** - Filter by owner to see specific person's bids
3. **Workflow Control** - Prevents moving bids back to Bucket
4. **Status Tracking** - Easy to see which bids are submitted, won, or lost
5. **Performance Tracking** - Can analyze win/loss ratios by looking at Won vs Lost sub-tabs

## API Usage

### Updating Stage
```typescript
// Move to Submitted
await seplApi.updateOpportunity(oppId, { current_stage: 'Submitted' });

// Mark as Won
await seplApi.updateOpportunity(oppId, { current_stage: 'Won' });

// Mark as Lost
await seplApi.updateOpportunity(oppId, { current_stage: 'Lost' });
```

### Filtering by Stage
```typescript
// Fetch all opportunities in a specific stage
const response = await seplApi.listOpportunities('Submitted', 'On Going');
```

## Testing Checklist

- [ ] Navigate between sub-tabs and verify correct opportunities display
- [ ] Filter by owner name and verify results
- [ ] Filter by owner email and verify results
- [ ] Clear owner filter and verify all opportunities return
- [ ] Move Active bid to Submitted and verify it appears in Submitted sub-tab
- [ ] Mark Active bid as Won and verify it appears in Won sub-tab
- [ ] Mark Active bid as Lost and verify it appears in Lost sub-tab
- [ ] Verify "Back to Bucket" button is removed from all Ongoing views
- [ ] Archive bid from each sub-tab and verify it moves to Archived tab
- [ ] Restore archived bid and verify it returns to Ongoing (Active)
- [ ] Test filter persistence when switching between sub-tabs

## Deployment

**Frontend Restart:** #293
**Date:** $(date)
**Files Changed:**
- `frontend/src/components/SEPLFunnel.tsx`

## Future Enhancements

Potential improvements for future versions:
1. **Analytics Dashboard** - Win/loss ratios, average time in each stage
2. **Batch Operations** - Move multiple opportunities at once
3. **Stage Comments** - Add notes when moving between stages
4. **Email Notifications** - Notify owners when their bids change stage
5. **Export Reports** - Generate reports by stage for management review
