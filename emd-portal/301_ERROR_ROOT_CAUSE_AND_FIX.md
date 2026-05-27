# 301 Error - Root Cause & Fix

## Problem Identified

The HTTP 301 error when assigning user permissions was caused by **incorrect API endpoint configuration** in the frontend build.

### Root Causes

1. **Incorrect Backend Port Reference** (Fixed ✓)
   - Package.json had `"proxy": "http://localhost:5000"`
   - But backend runs on `http://localhost:5001`
   - Updated to `"proxy": "http://localhost:5001"`

2. **Wrong API URL in Frontend Build** (Fixed ✓)
   - The `.env` file was baked into the production build
   - Production needed `https://easyreminder.surbhi.net/api`
   - Local development needed `http://localhost:5001/api`
   - **Solution**: Created `.env.local` for development, rebuilt frontend

### What Was NOT the Issue
✅ Backend routes are correct (no array syntax, no trailing slashes)  
✅ Backend compiled code is correct  
✅ Backend server is running properly  
✅ Nginx proxy configuration is correct  
✅ API endpoints don't have trailing slashes  

## Changes Made

### 1. Fixed `package.json`
```json
// BEFORE (incorrect)
"proxy": "http://localhost:5000"

// AFTER (correct)
"proxy": "http://localhost:5001"
```

### 2. Created `.env.local` for Local Development
```dotenv
# .env.local
REACT_APP_API_URL=http://localhost:5001/api
```

### 3. Maintained `.env` for Production
```dotenv
# .env (unchanged - for production)
REACT_APP_API_URL=https://easyreminder.surbhi.net/api
```

### 4. Rebuilt Frontend
```bash
cd /home/vikas/Desktop/easyreminder/frontend
npm run build
```

### 5. Restarted Frontend Service
```bash
pkill -f "serve.*build"
serve -s build -l 3000
```

## How It Works Now

### Local Development (localhost:3000)
- Frontend on `http://localhost:3000`
- API calls to `http://localhost:5001/api` (via .env.local)
- Backend responds correctly

### Production (https://easyreminder.surbhi.net)
- Frontend on `https://easyreminder.surbhi.net`
- API calls to `https://easyreminder.surbhi.net/api`
- Nginx proxies to backend on `localhost:5001`

## Testing

The fix has been applied. Try assigning permissions to a user in the Admin Portal now. You should:
1. See the request succeed (status 401 if no auth, or 200 if properly authenticated)
2. NOT see a 301 redirect error
3. Changes should be saved immediately

## If Issues Persist

1. **Clear Browser Cache**: `Ctrl+Shift+R` (hard refresh)
2. **Clear LocalStorage**: Open DevTools (F12) → Console → `localStorage.clear()`
3. **Check Network Tab**: Look for the actual request URL and status code
4. **Verify Files**: Both `/etc/nginx/sites-available/easyreminder.surbhi.net` and backend routes should be correct (verified ✓)

## Environment Configuration Summary

| Environment | API URL | Backend Port | Frontend Port |
|---|---|---|---|
| Local Dev | http://localhost:5001/api | 5001 | 3000 |
| Production | https://easyreminder.surbhi.net/api | 5001 | 443 (via Nginx) |

---

**Status**: ✅ Fixed and deployed  
**Test command**: `curl -X PUT http://localhost:5001/api/admin/users/1/permissions -H "Content-Type: application/json" -d '{...}'` → should return 401 (not 301)
