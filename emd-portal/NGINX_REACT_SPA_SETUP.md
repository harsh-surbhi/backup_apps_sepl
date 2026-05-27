# Easy Reminder - Nginx & React SPA Setup Guide

## Issue Fixed: 404 Error on `/login` Route

### Problem
When accessing `https://easyreminder.surbhi.net/login`, the frontend was returning a 404 error because the static file server (`serve`) wasn't configured to handle React Router SPA routing.

### Solution Implemented

#### 1. **Created `serve.json` Configuration**
Location: `/home/vikas/Desktop/easyreminder/frontend/serve.json`

This configuration file tells the `serve` static server to:
- Rewrite all non-API requests to `index.html`
- Let React Router handle routing on the client side
- Preserve API routes (`/api/*`)
- Set proper caching headers for static assets

**Key Configuration:**
```json
{
  "rewrites": [
    {
      "source": "!(/api|/assets|/favicon.svg)",
      "destination": "/index.html"
    }
  ]
}
```

#### 2. **Updated Frontend Startup**
The frontend now starts with:
```bash
serve -c serve.json -s build -l 3000
```

The `-c serve.json` flag tells serve to use the SPA configuration.

#### 3. **Verified Nginx Configuration**
File: `/etc/nginx/sites-available/easyreminder.surbhi.net`

The Nginx config properly:
- Routes `/api/*` requests to backend (port 5001)
- Routes all other requests to frontend (port 3000)
- Handles SSL/TLS certificates
- Sets security headers

---

## Current Setup Architecture

```
Internet (HTTPS)
    ↓
Nginx (easyreminder.surbhi.net:443)
    ├─→ /api/* → Backend (localhost:5001)
    ├─→ / → Frontend (localhost:3000)
    └─→ /ws → WebSocket support
    
Frontend (localhost:3000)
    └─→ serve -s build (with serve.json SPA config)
    
Backend (localhost:5001)
    └─→ Node.js Express API
```

---

## How It Works Now

### Frontend SPA Routing
1. User accesses `https://easyreminder.surbhi.net/login`
2. Nginx proxies request to `http://localhost:3000/login`
3. `serve` (with serve.json) rewrites `/login` → `/index.html`
4. React app loads and React Router renders the login page
5. ✅ No more 404 error!

### API Requests
1. Frontend JS calls `/api/tasks`
2. Nginx detects `/api/*` and proxies to backend
3. Backend processes request and returns JSON
4. Frontend receives data and renders it
5. ✅ API communication works!

---

## File Changes Made

### New Files Created:
1. **`/home/vikas/Desktop/easyreminder/frontend/serve.json`**
   - SPA routing configuration for serve
   - Also copied to `build/serve.json` automatically

2. **`/home/vikas/Desktop/easyreminder/frontend/public/favicon.svg`**
   - Favicon for the application

3. **`/home/vikas/Desktop/easyreminder/frontend/start-frontend.sh`**
   - Startup script for easy restarting

### Modified Files:
1. **`/home/vikas/Desktop/easyreminder/frontend/public/index.html`**
   - Added favicon link

---

## How to Restart Services

### Restart Frontend Only
```bash
/home/vikas/Desktop/easyreminder/frontend/start-frontend.sh
```

Or manually:
```bash
pkill -f "serve.*build"
cd /home/vikas/Desktop/easyreminder/frontend
nohup serve -c serve.json -s build -l 3000 > /tmp/frontend.log 2>&1 &
```

### Restart Backend
```bash
pkill -f "node.*dist/index"
cd /home/vikas/Desktop/easyreminder/backend
npm start > /tmp/backend.log 2>&1 &
```

### Restart Nginx
```bash
sudo systemctl restart nginx
# or
sudo service nginx restart
```

---

## Testing

### Test Frontend SPA Routes Locally
```bash
# Test /login route
curl http://localhost:3000/login

# Test /dashboard route
curl http://localhost:3000/dashboard

# Both should return full HTML (index.html)
```

### Test Backend API
```bash
# Test backend (will return error for missing token, which is correct)
curl http://localhost:5001/api/tasks
```

### Test Full Stack on Production
Open browser:
- https://easyreminder.surbhi.net (should load login)
- https://easyreminder.surbhi.net/login (should load login, not 404)
- https://easyreminder.surbhi.net/dashboard (should redirect to login or load dashboard)

---

## Why This Happens with React Router

### Without serve.json ❌
```
Request: /login
serve: "I don't have a /login file!"
serve: Returns 404
```

### With serve.json ✅
```
Request: /login
serve: "This isn't /api, so it's a SPA route!"
serve: "Let me return /index.html"
React Router: "I got the index.html! Let me render /login page"
User: "Perfect! Login page loaded!"
```

---

## Monitoring

### Check Services Status
```bash
# Frontend
ps aux | grep "serve.*build"

# Backend
ps aux | grep "node.*dist/index"

# Nginx
sudo systemctl status nginx
```

### View Logs

**Frontend logs:**
```bash
tail -f /tmp/frontend.log
```

**Backend logs:**
```bash
tail -f /tmp/backend.log
```

**Nginx access logs:**
```bash
tail -f /var/log/nginx/access.log
```

**Nginx error logs:**
```bash
tail -f /var/log/nginx/error.log
```

---

## Performance Notes

### Caching Strategy (via serve.json)
- **index.html:** No cache (max-age=0) - Always fresh
- **Static files:** 1 year cache (immutable) - Long-term caching
- **API responses:** Handled by backend cache headers

This ensures:
- Users always get latest code (index.html)
- Static assets (JS, CSS, fonts) are cached forever
- Better performance on repeat visits

---

## Security Features

Configured in serve.json and Nginx:
- ✅ X-Content-Type-Options: nosniff (prevents MIME type sniffing)
- ✅ X-Frame-Options: SAMEORIGIN (prevents clickjacking)
- ✅ X-XSS-Protection: 1; mode=block (XSS protection)
- ✅ HTTPS/TLS 1.2+ (encryption in transit)
- ✅ Security headers in Nginx

---

## Troubleshooting

### Still getting 404 on /login?
1. Verify serve.json exists in `build/` folder:
   ```bash
   ls -la /home/vikas/Desktop/easyreminder/frontend/build/serve.json
   ```
2. Restart frontend with `-c serve.json` flag
3. Check frontend logs for errors

### Frontend not responding on https://easyreminder.surbhi.net?
1. Verify Nginx is running:
   ```bash
   sudo systemctl status nginx
   ```
2. Check Nginx config:
   ```bash
   sudo nginx -t
   ```
3. Check if frontend is running on localhost:3000:
   ```bash
   curl http://localhost:3000/
   ```

### API calls returning 404?
1. Verify backend is running on localhost:5001
2. Check if request path matches `/api/*` pattern
3. Review Nginx API proxy configuration
4. Check backend logs for errors

---

## Summary of Changes

| Item | Status | Location |
|------|--------|----------|
| serve.json created | ✅ | `frontend/serve.json` and `frontend/build/serve.json` |
| favicon added | ✅ | `frontend/public/favicon.svg` |
| Frontend startup script | ✅ | `frontend/start-frontend.sh` |
| Frontend SPA routing | ✅ | Working with React Router |
| Nginx configuration | ✅ | Already correct at `/etc/nginx/sites-available/easyreminder.surbhi.net` |
| Backend API | ✅ | Running on localhost:5001 |
| HTTPS/SSL | ✅ | Configured in Nginx |

---

## Next Steps

1. **Test the site:**
   - Open https://easyreminder.surbhi.net
   - Try navigating to different pages
   - Check browser console (F12) for any errors

2. **Monitor logs:**
   - Keep logs open while testing
   - Look for any error messages

3. **Verify all features:**
   - Test login
   - Test creating tasks
   - Test API calls
   - Test all navigation routes

4. **Production Deployment:**
   - Ensure `serve.json` is in the build folder when deploying
   - Use startup script for consistent restarts
   - Monitor logs for any issues

---

## Additional Resources

### React Router Documentation
- https://reactrouter.com/docs

### Serve Package Documentation
- https://github.com/vercel/serve

### Nginx SPA Configuration
- https://dev.to/pavlosisaris/deploy-a-react-app-using-nginx-3dga

---

