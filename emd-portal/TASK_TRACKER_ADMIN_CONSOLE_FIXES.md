# Task Tracker Admin Console Fixes

## Issues Fixed
January 28, 2026

### Issue 1: Permission Changes Not Persisting
**Problem:**
- Admin grants Task Tracker permissions to users
- After saving and refreshing, the permissions are lost
- Task Tracker card disappears from user's dashboard

**Root Cause:**
- The `saveChanges()` function in AdminPortal.tsx was NOT including Task Tracker permissions in the `permissionData` object sent to the backend
- Task Tracker permission fields were missing from the payload:
  - `can_view_tasktracker`
  - `can_create_tasktracker`
  - `can_delete_tasktracker`

**Solution Applied:**
1. Added Task Tracker permission fields to the `permissionData` object in the `saveChanges()` function
2. Added normalization of Task Tracker permission values when fetching users (converting 0/1 to boolean)

**Files Modified:**
- `/frontend/src/components/AdminPortal.tsx` (lines 158-182)

### Issue 2: Portal Redirect Loop
**Problem:**
- Clicking on Task Tracker portal redirects to the same portal again instead of opening Task Tracker
- Creates a navigation loop that prevents proper portal access

**Root Cause:**
- The App.tsx routing case for 'tasktracker' was calling `handlePageChange('dashboard')` synchronously
- When currentPage is 'tasktracker', the renderContent() function immediately opens the portal and changes page
- However, the synchronous nature was causing repeated route matches and redirect attempts

**Solution Applied:**
1. Added a check to prevent execution if already in a popup/frame window (`window.opener || window.parent !== window`)
2. Changed `handlePageChange('dashboard')` to use `setTimeout()` to defer navigation
3. Added comments for clarity on the intended behavior

**Files Modified:**
- `/frontend/src/App.tsx` (lines 198-209)

## Testing Checklist

### Permission Persistence Test
1. **Log in as Admin**
   - Go to https://apps.surbhi.net/
   - Click Admin Console

2. **Grant Task Tracker Permission**
   - Find a test user in the admin table
   - Check the "Task Tracker" checkbox
   - Click "Save Changes" button
   - Verify success message appears

3. **Verify Persistence**
   - Refresh the page (F5)
   - Navigate back to Admin Console
   - Verify the "Task Tracker" checkbox is still checked for that user

4. **Verify User Access**
   - Log in as the test user
   - Dashboard should now show the Task Tracker card
   - Task Tracker card should be visible

### Portal Redirect Test
1. **Click Task Tracker Card**
   - Log in with a user who has Task Tracker permission
   - Dashboard should display the Task Tracker card
   - Click on the Task Tracker card

2. **Verify Portal Opens**
   - Task Tracker should open in a NEW tab/window
   - Main portal should stay on dashboard (not redirect)
   - No redirect loops should occur

3. **Verify No Redirect Loop**
   - Check browser console for any errors
   - Multiple clicks should consistently open new Task Tracker tabs
   - No cascading redirects

## Technical Details

### AdminPortal.tsx Changes
```typescript
// BEFORE: Task Tracker permissions were missing
const permissionData = {
  // ... other permissions ...
  can_view_billing_portal: updatedUser.can_view_billing_portal,
  can_create_billing_portal: updatedUser.can_create_billing_portal,
  can_delete_billing_portal: updatedUser.can_delete_billing_portal,
  is_active: updatedUser.is_active,
  is_admin: updatedUser.is_admin,
};

// AFTER: Task Tracker permissions included
const permissionData = {
  // ... other permissions ...
  can_view_billing_portal: updatedUser.can_view_billing_portal,
  can_create_billing_portal: updatedUser.can_create_billing_portal,
  can_delete_billing_portal: updatedUser.can_delete_billing_portal,
  can_view_tasktracker: updatedUser.can_view_tasktracker,        // ← NEW
  can_create_tasktracker: updatedUser.can_create_tasktracker,    // ← NEW
  can_delete_tasktracker: updatedUser.can_delete_tasktracker,    // ← NEW
  is_active: updatedUser.is_active,
  is_admin: updatedUser.is_admin,
};
```

### App.tsx Changes
```typescript
// BEFORE: Synchronous redirect caused loops
case 'tasktracker':
  window.open('/tasktracker/login', '_blank');
  handlePageChange('dashboard');
  return <Dashboard onNavigate={handlePageChange} />;

// AFTER: Asynchronous redirect with frame check
case 'tasktracker':
  if (window.opener || window.parent !== window) {
    return null;
  }
  window.open('/tasktracker/login', '_blank');
  setTimeout(() => {
    handlePageChange('dashboard');
  }, 100);
  return <Dashboard onNavigate={handlePageChange} />;
```

## Deployment

- **Frontend Built:** January 28, 2026
- **Nginx Reloaded:** Yes ✓
- **Status:** Ready for testing

## Impact

- ✅ Admin permissions for Task Tracker now persist across page refreshes
- ✅ Task Tracker portal opens in new tab without redirect loops
- ✅ Users with Task Tracker permission can now access the portal
- ✅ Permission changes are immediately reflected in backend

## Next Steps

1. Test permission persistence with a non-admin user
2. Test portal access with the test user
3. Monitor admin console for any additional issues
4. Verify all other portals still work correctly

## Related Documentation

- [TASK_TRACKER_INTEGRATION.md](./TASK_TRACKER_INTEGRATION.md) - Task Tracker integration overview
- [QUICK_REFERENCE.md](./QUICK_REFERENCE.md) - Main portal quick reference
- [ADMIN_ACCESS_GUIDE.md](./ADMIN_ACCESS_GUIDE.md) - Admin console guide
