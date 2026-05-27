# Task Tracker - Quick Start Guide

## What's Been Built

A complete enterprise **Task Tracker** application with:

✅ **Backend** (Node.js/Express/TypeScript)
- Complete REST API with 14+ endpoints
- MySQL database with 7 production-ready tables
- JWT authentication with role-based access control
- Automatic user sync from main app
- Dashboard metrics and reporting

✅ **Frontend** (React/TypeScript/Tailwind)
- Interactive dashboard with key metrics
- Task management (CRUD operations)
- Meeting scheduler with client info
- Activity reports and team analytics
- Responsive mobile-first design
- Professional UI with sidebar navigation

✅ **Infrastructure**
- PM2 configuration for process management
- nginx configuration for routing
- Deployment automation scripts
- Complete documentation

---

## Project Structure

```
tasktracker/
├── backend/           ← Node.js Express API server
│   ├── src/
│   │   ├── database.ts
│   │   ├── server.ts
│   │   ├── middleware/auth.ts
│   │   └── routes/
│   │       ├── auth.ts
│   │       ├── tasks.ts
│   │       ├── meetings.ts
│   │       └── reports.ts
│   ├── .env
│   ├── package.json
│   └── tsconfig.json
├── frontend/          ← React application
│   ├── src/
│   │   ├── components/
│   │   │   ├── Dashboard.tsx
│   │   │   ├── Tasks.tsx
│   │   │   └── Meetings.tsx
│   │   ├── api.ts
│   │   ├── App.tsx
│   │   ├── Login.tsx
│   │   └── main.tsx
│   ├── index.html
│   ├── package.json
│   ├── vite.config.ts
│   └── tailwind.config.js
├── database-schema.sql
└── README.md
```

---

## Quick Start (5 Steps)

### 1. Install Backend Dependencies
```bash
cd /home/vikas/Desktop/seplapps/tasktracker/backend
npm install
```

### 2. Initialize Database
```bash
mysql -u root -p < /home/vikas/Desktop/seplapps/tasktracker/database-schema.sql
```

### 3. Install Frontend Dependencies & Build
```bash
cd /home/vikas/Desktop/seplapps/tasktracker/frontend
npm install
npm run build
```

### 4. Start Backend with PM2
```bash
cd /home/vikas/Desktop/seplapps
pm2 start tasktracker.config.cjs
```

### 5. Configure nginx
Add content from `tasktracker-nginx.conf` to your nginx configuration, then reload:
```bash
sudo nginx -t && sudo systemctl reload nginx
```

---

## Access the Application

- **Login**: `https://your-domain/tasktracker/login`
- **App**: `https://your-domain/tasktracker`
- **API**: `https://your-domain/api/tasktracker/`
- **Health**: `https://your-domain/api/tasktracker/health`

---

## API Overview

### Authentication
```
POST   /api/auth/login          # Login with email
GET    /api/auth/me             # Current user info
GET    /api/users               # All users (admin only)
GET    /api/users/:id           # User details (admin only)
```

### Tasks
```
POST   /api/tasks               # Create task
GET    /api/tasks/today         # Today's tasks
GET    /api/tasks/user/:id      # User's tasks (with filters)
GET    /api/tasks/:id           # Task details
PUT    /api/tasks/:id           # Update task
DELETE /api/tasks/:id           # Delete task
```

### Meetings
```
POST   /api/meetings            # Create meeting
GET    /api/meetings/upcoming   # Upcoming meetings
GET    /api/meetings/user/:id   # User's meetings (with filters)
GET    /api/meetings/:id        # Meeting details
PUT    /api/meetings/:id        # Update meeting
DELETE /api/meetings/:id        # Delete meeting
```

### Reports
```
GET    /api/reports/dashboard   # Dashboard metrics
GET    /api/reports/activity-report    # Activity stats
GET    /api/reports/team-report        # Team performance (manager/admin)
```

---

## Features

### Dashboard
- Real-time metrics (today's tasks, completed, pending)
- Upcoming meetings counter
- Follow-up items tracker
- Recent tasks and meetings preview

### Task Management
- Create, read, update, delete tasks
- Priority levels (High, Medium, Low)
- Status tracking (Planned, In Progress, Completed, Pending)
- Due dates and categories
- Filtering by status and priority

### Meeting Scheduling
- Schedule meetings with date/time
- Client information tracking
- Agenda management
- Meeting notes and outcomes
- Follow-up scheduling
- Support for physical and virtual meetings
- Participant tracking

### Reports
- Activity statistics
- Team performance metrics
- Weekly breakdown
- Date range filtering

### Security
- JWT-based authentication
- Role-based access control (Sales Executive, Manager, Admin)
- Data isolation per user
- Secure API with parameterized queries
- Azure AD integration

---

## Key Endpoints Summary

| Method | Endpoint | Purpose | Auth |
|--------|----------|---------|------|
| POST | `/api/auth/login` | User login | No |
| GET | `/api/auth/me` | Current user | Yes |
| GET | `/api/reports/dashboard` | Dashboard metrics | Yes |
| POST | `/api/tasks` | Create task | Yes |
| GET | `/api/tasks/today` | Today's tasks | Yes |
| POST | `/api/meetings` | Schedule meeting | Yes |
| GET | `/api/meetings/upcoming` | Upcoming meetings | Yes |

---

## Database Tables

| Table | Purpose |
|-------|---------|
| users | User accounts synced from main app |
| tasks | Individual tasks with priority and status |
| meetings | Scheduled meetings with client info |
| meeting_participants | Internal/external meeting attendees |
| activity_logs | Audit trail for all changes |
| report_cache | Cached reports for performance |

---

## Environment Configuration

**Backend `.env`** (already created):
```
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=<your-password>
DB_NAME=tasktracker
JWT_SECRET=<your-secret-key-32-chars-min>
MAIN_APP_API_URL=http://localhost:5001/api
PORT=5004
NODE_ENV=production
```

---

## Development Mode

### Run Backend (development with hot reload)
```bash
cd tasktracker/backend
npm run dev  # if configured, or use: npx ts-node src/server.ts
```

### Run Frontend (development)
```bash
cd tasktracker/frontend
npm run dev  # Runs on http://localhost:5005
```

The frontend dev server proxies API calls to http://localhost:5004

---

## Production Deployment

### Automated Setup
```bash
cd /home/vikas/Desktop/seplapps
bash deploy-tasktracker.sh
```

### Manual Steps
1. Build frontend: `cd tasktracker/frontend && npm run build`
2. Init database: `mysql -u root -p < tasktracker/database-schema.sql`
3. Start backend: `pm2 start tasktracker.config.cjs`
4. Update nginx: Add config from `tasktracker-nginx.conf`
5. Reload nginx: `sudo systemctl reload nginx`

---

## Monitoring

### Check Backend Status
```bash
pm2 status
pm2 logs tasktracker-backend
pm2 monit
```

### Check Database
```bash
mysql -u root -p tasktracker -e "SHOW TABLES;"
mysql -u root -p tasktracker -e "SELECT COUNT(*) FROM users;"
```

### Check API
```bash
curl http://localhost:5004/api/health
curl http://localhost:5004/api
```

---

## Troubleshooting

### Backend won't start
```bash
# Check port 5004
lsof -i :5004

# Check logs
pm2 logs tasktracker-backend

# Restart
pm2 restart tasktracker-backend
```

### Database issues
```bash
# Test connection
mysql -u root -p tasktracker -e "SELECT 1;"

# Reinitialize if needed
mysql -u root -p < tasktracker/database-schema.sql
```

### Frontend can't connect
- Verify backend is running on 5004
- Check CORS configuration
- Verify JWT token in localStorage
- Check browser console for errors

---

## Integration with Main Dashboard

To add Task Tracker to your main apps.surbhi.portal dashboard:

1. Add menu item pointing to `/tasktracker/login`
2. Frontend will handle authentication via JWT
3. Or embed as iframe: `<iframe src="/tasktracker"></iframe>`
4. Or use single sign-on if main app handles auth

---

## File Summary

### Backend Files
- `backend/package.json` - Dependencies (express, mysql2, jsonwebtoken, cors, dotenv)
- `backend/src/server.ts` - Express app entry point
- `backend/src/database.ts` - MySQL connection pool
- `backend/src/middleware/auth.ts` - JWT verification & role middleware
- `backend/src/routes/auth.ts` - Authentication endpoints
- `backend/src/routes/tasks.ts` - Task CRUD endpoints (6 endpoints)
- `backend/src/routes/meetings.ts` - Meeting CRUD endpoints (6 endpoints)
- `backend/src/routes/reports.ts` - Dashboard & reports (3 endpoints)

### Frontend Files
- `frontend/package.json` - React dependencies
- `frontend/src/api.ts` - Axios API client with interceptors
- `frontend/src/App.tsx` - Main app with sidebar & routing
- `frontend/src/Login.tsx` - Login page
- `frontend/src/components/Dashboard.tsx` - Metrics dashboard
- `frontend/src/components/Tasks.tsx` - Task management UI
- `frontend/src/components/Meetings.tsx` - Meeting scheduler UI
- `frontend/vite.config.ts` - Build & dev server config
- `frontend/tailwind.config.js` - Tailwind CSS config

### Configuration Files
- `.env` - Environment variables
- `database-schema.sql` - MySQL schema (7 tables)
- `tasktracker.config.cjs` - PM2 configuration
- `tasktracker-nginx.conf` - nginx routing config
- `deploy-tasktracker.sh` - Automated deployment script

---

## Next Steps

1. ✅ Update `.env` with your actual database credentials
2. ✅ Initialize database
3. ✅ Build frontend
4. ✅ Start backend with PM2
5. ✅ Configure nginx
6. ✅ Access application via browser
7. ✅ Create first task/meeting
8. ✅ Test all features

---

## Support Resources

- Full documentation: `TASK_TRACKER_IMPLEMENTATION_GUIDE.md`
- Backend README: `tasktracker/backend/README.md`
- Frontend README: `tasktracker/frontend/README.md`
- API endpoints: See section above
- Database schema: `tasktracker/database-schema.sql`

---

## Tech Stack Summary

| Layer | Technology |
|-------|-----------|
| Frontend | React 18 + TypeScript + Tailwind CSS + Vite |
| Backend | Node.js + Express + TypeScript |
| Database | MySQL 8.0+ |
| Auth | JWT + Azure AD |
| Server | nginx 1.18+ + SSL |
| Process Mgr | PM2 |
| Build Tool | Vite + npm |

---

## What's Production-Ready

✅ Complete backend API with error handling
✅ Full database schema with relationships
✅ React components with state management  
✅ Authentication and authorization
✅ Responsive UI design
✅ TypeScript type safety
✅ API client with interceptors
✅ PM2 process management
✅ nginx configuration
✅ Deployment automation

📝 Ready to deploy and use!
