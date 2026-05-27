# Quick Start Guide

Follow these steps to get the Family Insurance Management Portal running on your local machine.

## Prerequisites Check

✅ Node.js (v16+): Open terminal and run `node --version`  
✅ npm (v7+): Run `npm --version`  
✅ MySQL (v8+): Ensure MySQL server is running (XAMPP or standalone)

## Step 1: Database Setup (5 minutes)

### Option A: Using XAMPP
1. Open XAMPP Control Panel
2. Start "MySQL" module
3. Click "Shell" button

### Option B: Standalone MySQL
1. Open Command Prompt as Administrator
2. Navigate to MySQL bin folder

### Create and Import Database
```bash
# Login to MySQL
mysql -u root -p
# (Press Enter if no password)

# Create database
CREATE DATABASE family_insurance_db;
exit

# Import schema (from project root)
cd c:\xampp\htdocs\newinsuranceportal
mysql -u root -p family_insurance_db < database\schema.sql
```

### Generate Password Hashes
```bash
cd database
npm install bcrypt
node generate-hashes.js
```

Copy the generated `UPDATE` statements and run them in MySQL:
```bash
mysql -u root -p family_insurance_db

# Paste the UPDATE statements here
# Example:
# UPDATE users SET password = '$2b$10$...' WHERE email = 'john.smith@email.com';

exit
```

## Step 2: Backend Setup (2 minutes)

Open a new terminal:
```bash
cd c:\xampp\htdocs\newinsuranceportal\backend

# Install dependencies
npm install

# Create .env file
copy .env.example .env

# Edit .env file (use notepad or any editor)
notepad .env

# Update these values in .env:
# DB_USER=root
# DB_PASSWORD=        (leave empty if no password)
# DB_NAME=family_insurance_db
# JWT_SECRET=change_this_to_a_random_secret_key_at_least_32_characters_long

# Save and close .env

# Start backend server
npm run dev
```

✅ Backend should now be running on http://localhost:5000

## Step 3: Frontend Setup (2 minutes)

Open another new terminal:
```bash
cd c:\xampp\htdocs\newinsuranceportal\frontend

# Install dependencies
npm install

# Start development server
npm run dev
```

✅ Frontend should now be running on http://localhost:3000

## Step 4: Test the Application

1. Open your browser
2. Go to http://localhost:3000
3. You should see the login page

### Test Credentials

**Admin Account:**
- Email: `john.smith@email.com`
- Password: `password123`

**Regular User Account:**
- Email: `jane.smith@email.com`
- Password: `password123`

## Verification Checklist

After logging in as admin, verify:

- ✅ Dashboard shows statistics (policies, coverage, premiums)
- ✅ Can see "Family Members" menu item (admin only)
- ✅ Policies page shows sample policies
- ✅ Charts are displaying on dashboard
- ✅ Can add/edit/delete policies

## Common Issues & Solutions

### Issue: "Cannot connect to database"
**Solution:**
- Verify MySQL is running (check XAMPP or Services)
- Check DB credentials in `backend/.env`
- Ensure database `family_insurance_db` exists

### Issue: "Invalid credentials" on login
**Solution:**
- Ensure you ran `generate-hashes.js` script
- Verify UPDATE statements were executed in MySQL
- Check users table: `SELECT email, password FROM users;`

### Issue: Port already in use
**Solution:**
- Backend: Change `PORT` in `backend/.env` to 5001
- Frontend: Vite will prompt - press 'y' to use alternative port

### Issue: Frontend shows blank page
**Solution:**
- Check browser console (F12) for errors
- Verify backend is running on port 5000
- Check API base URL in `frontend/src/services/api.js`

### Issue: "No authentication token" errors
**Solution:**
- Clear browser localStorage (F12 → Application → Local Storage → Clear)
- Login again to get new token

## Development Workflow

### Making Backend Changes
1. Edit files in `backend/`
2. Nodemon auto-restarts server
3. Test API endpoint with Postman or browser

### Making Frontend Changes
1. Edit files in `frontend/src/`
2. Vite hot-reloads changes instantly
3. Check browser for updates

### Database Changes
1. Edit `database/schema.sql`
2. Re-import: `mysql -u root -p family_insurance_db < database\schema.sql`
3. Restart backend server

## Next Steps

Now that everything is running:

1. **Explore as Admin**: View all family policies, add new members
2. **Test as User**: Logout, login as jane.smith@email.com, see limited access
3. **Add Policies**: Try creating new insurance policies
4. **Check Analytics**: View dashboard charts and statistics
5. **Review Code**: Open project in VS Code and explore the structure

## Getting Help

If you encounter issues:

1. Check the troubleshooting section above
2. Review `README.md` for detailed information
3. Check `API_DOCUMENTATION.md` for API details
4. Inspect browser console and terminal logs
5. Verify all prerequisites are correctly installed

## Stop the Application

To stop the servers:
- Press `Ctrl + C` in both terminal windows (backend and frontend)
- Stop MySQL service if needed

## Restart the Application

```bash
# Terminal 1 - Backend
cd c:\xampp\htdocs\newinsuranceportal\backend
npm run dev

# Terminal 2 - Frontend
cd c:\xampp\htdocs\newinsuranceportal\frontend
npm run dev
```

---

**Success!** Your Family Insurance Management Portal is now running! 🎉
