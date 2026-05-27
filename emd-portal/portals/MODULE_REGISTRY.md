# Module Registry

This is the current module inventory and location map.

## Independent portal folders (already segregated)

1. **Activity Management Portal**
   - Location: `portals/activity-management-portal`
   - Legacy compatibility path: `tasktracker`

2. **Insurance Portal**
   - Location: `portals/insurance-portal`
   - Legacy compatibility path: `insuranceportal`

3. **Billing Portal**
   - Location: `portals/billing-portal`
   - Legacy compatibility path: `billingportal`

## Main portal modules (currently hosted in main app)

Main portal location:
- `frontend` (legacy canonical runtime path)
- `portals/main-portal/frontend` (portal alias path)

### Modules currently present in main portal codebase

1. **Daily Task Tracker**
   - Primary components include: `TaskTrackerPortal.tsx`, `TaskTrackerDashboard.tsx`, `TaskReminder.tsx`

2. **Product Reminder Portal**
   - Primary components include: `ProductReminder.tsx`, `ProductDashboard.tsx`, `ProductNotifications.tsx`

3. **EMD / ePBG Reminder Portal**
   - Primary components include: `EMDPortal.tsx`, `EMDManagement.tsx`, `EMDProcessing.tsx`, `EMDNotifications.tsx`

4. **SEPL Funnel Portal**
   - Primary components include: `SEPLFunnel.tsx`, `SEPLFunnelApp.tsx`, `SEPLHome.tsx`

5. **Enroll Applicant**
   - Primary component includes: `HRRecruitementPortal.tsx`

6. **Letter Generation Module**
   - Primary component includes: `LetterGenerationModule.tsx`
   - Supporting pages under: `frontend/src/components/letters`

7. **Admin Console**
   - Primary components include: `AdminPortal.tsx`, `AdminOrganization.tsx`, `AdminDashboard.tsx`

## Notes

- All original runtime paths remain valid.
- Compatibility links were preserved to avoid functional break during folder segregation.
- This registry is the source-of-truth list for phase-wise extraction into fully isolated folders (if needed later).
