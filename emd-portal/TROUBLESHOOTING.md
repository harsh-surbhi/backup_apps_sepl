# Easy Reminder - Troubleshooting Guide

## Common Issues and Solutions

### "Failed to Load User" Error

This error typically occurs when the backend server is not running or is unresponsive.

#### Solution:

1. **Check if Backend is Running:**
   ```bash
   curl http://localhost:5001/health
   ```
   If you get a connection refused error, the backend is down.

2. **Restart Backend:**
   ```bash
   cd /home/vikas/Desktop/easyreminder/backend
   npm run build
   node dist/index.js > backend.log 2>&1 &
   ```

3. **Check Backend Logs:**
   ```bash
   tail -50 /home/vikas/Desktop/easyreminder/backend/backend.log
   ```

4. **Restart Frontend:**
   ```bash
   pkill -f "serve.*build"
   cd /home/vikas/Desktop/easyreminder/frontend
   npm run build
   serve -s build -l 3000 > frontend.log 2>&1 &
   ```

### API Token Issues

If you're seeing "Invalid token" errors:

1. Clear browser cache and localStorage:
   - Open DevTools (F12)
   - Go to Application → Storage → Clear All
   - Refresh the page

2. Log out and log back in:
   - Click the Logout button
   - Sign in again with your Microsoft account

### Database Connection Errors

If seeing database connection errors:

1. Check MySQL is running:
   ```bash
   ps aux | grep mysql
   ```

2. Verify database exists:
   ```bash
   mysql -u root -ppassword -e "SHOW DATABASES LIKE 'easyreminder';"
   ```

3. Check tables were created:
   ```bash
   mysql -u root -ppassword easyreminder -e "SHOW TABLES;"
   ```

## Automated Monitoring

Use the included monitoring script to check and restart services:

```bash
/home/vikas/Desktop/easyreminder/monitor.sh
```

This script will:
- Check if backend is running on port 5001
- Check if frontend is running on port 3000
- Automatically restart any service that is down
- Rebuild the application if needed

## Service Status Check

### Check Backend Status:
```bash
curl -s http://localhost:5001/health
# Should return: {"status":"ok"}
```

### Check Frontend Status:
```bash
curl -s http://localhost:3000 | head -5
# Should return HTML with doctype
```

### Check Production:
```bash
curl -s https://easyreminder.surbhi.net | head -5
```

## Logs Location

- **Backend Log:** `/home/vikas/Desktop/easyreminder/backend/backend.log`
- **Frontend Log:** `/home/vikas/Desktop/easyreminder/frontend/frontend.log`

## Quick Restart All Services

```bash
# Kill all running services
pkill -f "node dist/index.js"
pkill -f "serve.*build"
sleep 1

# Start backend
cd /home/vikas/Desktop/easyreminder/backend
npm run build
node dist/index.js > backend.log 2>&1 &

# Start frontend
cd /home/vikas/Desktop/easyreminder/frontend
npm run build
serve -s build -l 3000 > frontend.log 2>&1 &

# Verify services are running
sleep 2
echo "Checking services..."
curl -s http://localhost:5001/health && echo " ✓ Backend OK" || echo " ✗ Backend FAILED"
curl -s http://localhost:3000 > /dev/null && echo "✓ Frontend OK" || echo "✗ Frontend FAILED"
```

## Production Deployment

The application is deployed at: **https://easyreminder.surbhi.net**

The production site is served through Nginx which proxies to:
- Frontend: `localhost:3000`
- Backend: `localhost:5001`

Check Nginx status:
```bash
sudo systemctl status nginx
```

## Features Status

- ✅ Azure SSO Authentication
- ✅ Product Expiry Reminders
- ✅ Task Reminders
- ✅ Team Sharing by Email
- ✅ Activity Timeline & Audit Log
- ✅ Notifications Center
- ✅ Admin Portal (for admins)

## Need Help?

1. Check the logs for specific error messages
2. Restart all services using the quick restart command
3. Clear browser cache and try again
4. Check MongoDB/MySQL is running
5. Verify JWT_SECRET is set in .env files
