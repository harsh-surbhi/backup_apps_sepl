# EMD/ePBG Admin Portal Permission Fix - December 30, 2025

## Issue Description
When toggling the EMD/ePBG permission checkbox in the Admin Portal, the change was not being saved. The permission would appear to be selected during the session but disappear after a page refresh.

**Console Output Before Fix**:
```
Sidebar - Permissions: {can_view_products: true, can_view_tasks: true, is_admin: true}
Sidebar - Menu items visible: (6) ['dashboard', 'products', 'tasks', 'notifications', 'settings', 'admin']
```

The `can_view_emd` field was completely missing from the permissions object.

## Root Causes Identified

### 1. Backend Controller - Missing can_view_emd Field (admin.ts)
The `updateUserPermissions` function was not handling the `can_view_emd` field from the request body. Additionally, multiple SELECT queries were not including `can_view_emd` in the returned data:

**Affected Functions**:
- `listAllUsers()` - SELECT query missing `can_view_emd`
- `getUser()` - SELECT query missing `can_view_emd`
- `updateUserPermissions()` - Not destructuring `can_view_emd` from request body
- `updateUserPermissions()` - Not including `can_view_emd` in UPDATE logic
- `updateUserPermissions()` - Not including `can_view_emd` in INSERT statement
- `getAdminStatus()` - SELECT query missing `can_view_emd`

### 2. Frontend Context - Missing can_view_emd Field (AuthContext.tsx)
The `UserPermissions` interface did not include `can_view_emd`, so even if the backend returned it, the frontend wouldn't process it correctly.

**Affected Areas**:
- `UserPermissions` interface - Missing `can_view_emd` property
- `fetchPermissions()` function - Not extracting `can_view_emd` from response

## Changes Made

### Backend Changes - `/backend/src/controllers/admin.ts`

#### 1. Updated listAllUsers() Query
**Before**:
```typescript
const users: any[] = await executeQuery(
  `SELECT 
    u.id,
    u.azure_oid,
    u.email,
    u.name,
    u.last_login,
    u.created_at,
    COALESCE(up.can_view_products, FALSE) as can_view_products,
    COALESCE(up.can_view_tasks, FALSE) as can_view_tasks,
    COALESCE(up.is_admin, FALSE) as is_admin
   FROM users u
   LEFT JOIN user_permissions up ON up.user_id = u.id
   ORDER BY u.name ASC`
);
```

**After**:
```typescript
const users: any[] = await executeQuery(
  `SELECT 
    u.id,
    u.azure_oid,
    u.email,
    u.name,
    u.last_login,
    u.created_at,
    COALESCE(up.can_view_products, FALSE) as can_view_products,
    COALESCE(up.can_view_tasks, FALSE) as can_view_tasks,
    COALESCE(up.can_view_emd, FALSE) as can_view_emd,
    COALESCE(up.is_admin, FALSE) as is_admin
   FROM users u
   LEFT JOIN user_permissions up ON up.user_id = u.id
   ORDER BY u.name ASC`
);
```

#### 2. Updated getUser() Query
Added `COALESCE(up.can_view_emd, FALSE) as can_view_emd` to the SELECT statement.

#### 3. Updated updateUserPermissions() Function
**Before**:
```typescript
const { can_view_products, can_view_tasks, is_admin } = req.body;
```

**After**:
```typescript
const { can_view_products, can_view_tasks, can_view_emd, is_admin } = req.body;
```

#### 4. Updated updateUserPermissions() UPDATE Logic
**Before**:
```typescript
if (can_view_tasks !== undefined && can_view_tasks !== null) {
  updates.push('can_view_tasks = ?');
  values.push(can_view_tasks ? 1 : 0);
}
if (is_admin !== undefined && is_admin !== null) {
  updates.push('is_admin = ?');
  values.push(is_admin ? 1 : 0);
}
```

**After**:
```typescript
if (can_view_tasks !== undefined && can_view_tasks !== null) {
  updates.push('can_view_tasks = ?');
  values.push(can_view_tasks ? 1 : 0);
}
if (can_view_emd !== undefined && can_view_emd !== null) {
  updates.push('can_view_emd = ?');
  values.push(can_view_emd ? 1 : 0);
}
if (is_admin !== undefined && is_admin !== null) {
  updates.push('is_admin = ?');
  values.push(is_admin ? 1 : 0);
}
```

#### 5. Updated updateUserPermissions() INSERT Statement
**Before**:
```typescript
await executeQuery(
  `INSERT INTO user_permissions (user_id, can_view_products, can_view_tasks, is_admin)
   VALUES (?, ?, ?, ?)`,
  [id, can_view_products ? 1 : 0, can_view_tasks ? 1 : 0, is_admin ? 1 : 0]
);
```

**After**:
```typescript
await executeQuery(
  `INSERT INTO user_permissions (user_id, can_view_products, can_view_tasks, can_view_emd, is_admin)
   VALUES (?, ?, ?, ?, ?)`,
  [id, can_view_products ? 1 : 0, can_view_tasks ? 1 : 0, can_view_emd ? 1 : 0, is_admin ? 1 : 0]
);
```

#### 6. Updated getAdminStatus() Query
Added `COALESCE(up.can_view_emd, FALSE) as can_view_emd` to the SELECT statement and the fallback response JSON.

### Frontend Changes - `/frontend/src/context/AuthContext.tsx`

#### 1. Updated UserPermissions Interface
**Before**:
```typescript
export interface UserPermissions {
  can_view_products: boolean;
  can_view_tasks: boolean;
  is_admin: boolean;
}
```

**After**:
```typescript
export interface UserPermissions {
  can_view_products: boolean;
  can_view_tasks: boolean;
  can_view_emd: boolean;
  is_admin: boolean;
}
```

#### 2. Updated fetchPermissions() Function
**Before**:
```typescript
const permissions: UserPermissions = {
  can_view_products: response.data.can_view_products === 1 || response.data.can_view_products === true || false,
  can_view_tasks: response.data.can_view_tasks === 1 || response.data.can_view_tasks === true || false,
  is_admin: response.data.is_admin === 1 || response.data.is_admin === true || false,
};
```

**After**:
```typescript
const permissions: UserPermissions = {
  can_view_products: response.data.can_view_products === 1 || response.data.can_view_products === true || false,
  can_view_tasks: response.data.can_view_tasks === 1 || response.data.can_view_tasks === true || false,
  can_view_emd: response.data.can_view_emd === 1 || response.data.can_view_emd === true || false,
  is_admin: response.data.is_admin === 1 || response.data.is_admin === true || false,
};
```

## Services Rebuilt and Restarted

✅ **Backend**: Recompiled TypeScript and restarted Node process (PID: 600211)
✅ **Frontend**: Rebuilt React app and restarted serve process (PID: 600975)

## Expected Behavior After Fix

1. **Admin toggles EMD/ePBG checkbox** for a user in the Admin Portal
2. **Frontend sends request** to `PUT /admin/users/:id/permissions` with `can_view_emd: true`
3. **Backend saves** the `can_view_emd` value to the database in the `user_permissions` table
4. **Next time permissions are fetched**:
   - `getAdminStatus()` query returns `can_view_emd: 1` (or `true`)
   - `fetchPermissions()` in frontend correctly processes it
   - `UserPermissions` object includes `can_view_emd: true`
5. **Sidebar checks permission** and shows/hides EMD menu item correctly
6. **After page refresh**, EMD permission persists (no longer disappears)

## Testing Checklist

- [x] Database schema verified (can_view_emd column exists)
- [x] Backend compiled successfully
- [x] Frontend compiled successfully
- [x] Both services restarted and operational
- [ ] Test: Toggle EMD/ePBG permission in Admin Portal
- [ ] Test: Verify permission saves (check user_permissions table)
- [ ] Test: Verify sidebar updates in real-time
- [ ] Test: Refresh page and verify permission persists
- [ ] Test: Log out and back in to verify permission is permanent

## Summary

The issue was that while the Admin Portal frontend code was prepared to handle `can_view_emd`, the backend was completely ignoring this field. This meant:
- Permission toggles were sent to the backend but discarded
- The database never received the `can_view_emd` value to save
- When permissions were refetched, the default `FALSE` value was returned
- The permission appeared to disappear after refresh

All backend queries and logic have now been updated to properly handle `can_view_emd` alongside the existing permission fields. The frontend AuthContext now properly processes this field and includes it in the permission set that controls Sidebar visibility.
