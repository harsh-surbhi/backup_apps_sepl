# Azure AD Setup Guide for User Sync

## Current Issue
The application needs Microsoft Graph API permissions to read all users from Azure AD directory.

**Error**: "Insufficient privileges to complete the operation"

---

## How to Fix (Grant Permissions)

### Step 1: Go to Azure Portal
1. Open: https://portal.azure.com
2. Sign in with your admin account

### Step 2: Navigate to App Registration
1. Search for **"Azure Active Directory"** in the top search bar
2. Click **"App registrations"** in the left menu
3. Click **"All applications"**
4. Find your app:
   - **Name**: EasyReminder (or similar)
   - **Application (client) ID**: `a5a957d9-8df3-48bd-9acd-f35e96e2e2a3`

### Step 3: Add API Permissions
1. Click on your application
2. In the left menu, click **"API permissions"**
3. Click **"+ Add a permission"**
4. Select **"Microsoft Graph"**
5. Select **"Application permissions"** (NOT Delegated)
6. Search for: **`User.Read.All`**
7. Check the box next to **`User.Read.All`**
8. Click **"Add permissions"**

### Step 4: Grant Admin Consent
1. Back on the "API permissions" page
2. Click **"Grant admin consent for [Your Organization Name]"**
3. Click **"Yes"** to confirm
4. Wait for the status to show **"Granted for [Organization]"**

### Step 5: Verify Permissions
You should now see:
```
API / Permission name           Type          Status
Microsoft Graph
  User.Read.All                 Application   ✓ Granted for [Org]
```

### Step 6: Test the Sync
1. Wait **5 minutes** for permissions to propagate
2. Go back to Easy Reminder Admin Portal
3. Click **"Refresh"** button
4. Try the sync again (if button was re-enabled)

---

## Alternative: Current Workaround

**Users are automatically added when they log in!**

- ✅ No Graph API permissions needed
- ✅ Users appear in admin portal after first login
- ✅ You can pre-assign permissions for existing users
- ✅ New users get default permissions (no access)

### How It Works:
1. **User logs in** → Automatically added to database
2. **You see them** in the Admin Portal table
3. **You grant permissions** by checking boxes
4. **They get access** to Products/Tasks as configured

---

## Why User.Read.All Permission?

This permission allows the app to:
- ✅ Read basic profile of all users in your organization
- ✅ Get display names, emails, and user principal names
- ✅ List all Azure AD users for admin management

**Security Note**: This is Application permission (not user-delegated), meaning the app acts on behalf of itself, not the logged-in user. Only admins can grant this permission.

---

## Common Issues

### "Need admin consent" error
- Only Azure AD Global Admins can grant this permission
- Contact your IT administrator if you don't have rights

### Permission not working after grant
- Wait 5-10 minutes for Azure to propagate the change
- Try logging out and back in

### Still getting errors
- Verify the Client Secret hasn't expired
- Check that Application ID matches in .env file
- Ensure Tenant ID is correct

---

## Current Application Details

From your `.env` file:
```
AZURE_CLIENT_ID=a5a957d9-8df3-48bd-9acd-f35e96e2e2a3
AZURE_TENANT_ID=a45225bb-727c-4f0c-ab9f-29fb2bf13802
```

Use these to find your application in Azure Portal.
