# Admin Portal Access Guide

## Your Admin Account Created ✅

**Email:** vikas@surbhi.net  
**Status:** Admin with full access  
**Permissions:**
- ✅ View Products Dashboard
- ✅ View Tasks Portal
- ✅ Admin Portal (Manage users)

---

## How to Access the Admin Portal

### Step 1: Log In
1. Visit: **https://easyreminder.surbhi.net/**
2. Click "Login with Microsoft"
3. Sign in with your Azure AD account: `vikas@surbhi.net`

### Step 2: Navigate to Admin Portal
1. Once logged in, look at the **left sidebar**
2. You'll see a menu option: **"Admin Portal"** with a shield icon 🛡️
3. Click on **"Admin Portal"**

### Step 3: Manage Users
In the Admin Portal you can:
- **Search users** by name or email
- **View all AD users** in your organization
- **Grant permissions** to users:
  - ✅ **Products** - Access to Product Dashboard
  - ✅ **Tasks** - Access to Task Reminders
  - ✅ **Admin** - Give them admin rights
- **Save changes** with one click

---

## Admin Portal Features

### User Management Table
Shows all registered users with:
- User name and email
- Checkboxes for Products access
- Checkboxes for Tasks access
- Checkboxes for Admin privileges
- Last login timestamp

### Search & Filter
- Search users by name or email
- Real-time filtering

### Bulk Updates
- Make changes to multiple users
- Click "Save Changes" to persist all updates

---

## Quick Example: Grant Access to Another User

1. In Admin Portal, find a user (e.g., "lakshya@surbhi.net")
2. Check the **"Products"** checkbox
3. Check the **"Tasks"** checkbox
4. Click **"Save Changes"** at the bottom right
5. That user now sees both dashboards!

---

## Database Info (For Reference)

**Your User ID:** 7  
**Database User:** root  
**Database:** easyreminder

If you need to add admins manually via SQL:
```sql
INSERT INTO user_permissions (user_id, can_view_products, can_view_tasks, is_admin) 
VALUES (user_id_here, true, true, true);
```

---

## Troubleshooting

### "Admin Portal" option not showing?
- Log out completely
- Clear browser cache (Ctrl+Shift+Del)
- Log back in

### Can't modify users?
- Make sure you're logged in as an admin
- Check that your `is_admin` flag is set to 1 in the database

### Need to check admin status?
```sql
SELECT user_id, email, is_admin FROM user_permissions 
JOIN users ON users.id = user_permissions.user_id;
```

---

## Support

The admin portal allows you to manage all user access without touching the database. Everything is point-and-click!
