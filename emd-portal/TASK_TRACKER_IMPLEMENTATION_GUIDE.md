# Task Tracker - Complete Implementation Guide

## Project Overview

Task Tracker is a comprehensive enterprise task management system built for sales personnel with role-based access, meeting scheduling, task tracking, and advanced reporting capabilities.

### Stack

- **Backend**: Node.js + Express + TypeScript
- **Frontend**: React 18 + TypeScript + Tailwind CSS
- **Database**: MySQL 8.0+
- **Authentication**: Azure AD OAuth2 + JWT
- **Server**: nginx 1.18+ with SSL
- **Process Management**: PM2

---

## Directory Structure

```
/tasktracker/
├── backend/
│   ├── src/
│   │   ├── database.ts              # MySQL connection pool
│   │   ├── middleware/
│   │   │   └── auth.ts              # JWT + role-based middleware
│   │   ├── routes/
│   │   │   ├── auth.ts              # Authentication endpoints
│   │   │   ├── tasks.ts             # Task CRUD operations
│   │   │   ├── meetings.ts          # Meeting CRUD operations
│   │   │   └── reports.ts           # Dashboard and reports
│   │   └── server.ts                # Express server
│   ├── .env                         # Environment variables
│   ├── package.json                 # Dependencies
│   ├── tsconfig.json                # TypeScript config
│   └── README.md                    # Backend documentation
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── Dashboard.tsx        # Dashboard with metrics
│   │   │   ├── Tasks.tsx            # Tasks management UI
│   │   │   └── Meetings.tsx         # Meetings scheduler UI
│   │   ├── api.ts                   # Axios API client
│   │   ├── App.tsx                  # Main app component
│   │   ├── Login.tsx                # Login page
│   │   ├── main.tsx                 # Entry point
│   │   └── index.css                # Global styles
│   ├── index.html                   # HTML template
│   ├── vite.config.ts               # Vite config
│   ├── tailwind.config.js           # Tailwind config
│   ├── package.json                 # Dependencies
│   ├── tsconfig.json                # TypeScript config
│   └── README.md                    # Frontend documentation
├── database-schema.sql              # MySQL schema
└── README.md                        # This file
```

---

## Installation & Setup

### Prerequisites

- Node.js 16+ and npm
- MySQL 8.0+
- nginx 1.18+
- PM2 globally installed (`npm install -g pm2`)

### Backend Setup

1. **Install dependencies**:
```bash
cd /home/vikas/Desktop/seplapps/tasktracker/backend
npm install
```

2. **Configure environment** (`.env` already created):
```bash
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=tasktracker
DB_PORT=3306
JWT_SECRET=your-secret-key-min-32-chars
MAIN_APP_API_URL=http://localhost:5001/api
AZURE_TENANT_ID=your-tenant-id
AZURE_CLIENT_ID=your-client-id
PORT=5004
NODE_ENV=production
```

3. **Initialize database**:
```bash
mysql -u root -p < /home/vikas/Desktop/seplapps/tasktracker/database-schema.sql
```

4. **Build backend** (if using TypeScript compilation):
```bash
npm run build
```

5. **Start backend** (development):
```bash
npm start
```

### Frontend Setup

1. **Install dependencies**:
```bash
cd /home/vikas/Desktop/seplapps/tasktracker/frontend
npm install
```

2. **Development mode**:
```bash
npm run dev
# Runs on http://localhost:5005 with API proxy to http://localhost:5004
```

3. **Production build**:
```bash
npm run build
# Creates optimized dist/ folder (~200KB gzipped)
```

---

## Database Schema

### Tables (7 total)

#### users
- `id` (PK): Auto-increment
- `email`: Unique email from Azure AD
- `name`: User full name
- `role`: 'sales_executive' | 'admin' | 'manager'
- `department`: Department name
- `phone`: Phone number
- `is_active`: Boolean (default: true)
- Indexed: `email`, `role`

#### tasks
- `id` (PK): Auto-increment
- `user_id` (FK): References users.id
- `title`: Task title (required)
- `description`: Detailed description
- `status`: 'planned' | 'in_progress' | 'completed' | 'pending'
- `priority`: 'high' | 'medium' | 'low'
- `assigned_date`: When task was assigned
- `due_date`: When task is due
- `category`: Task category
- `notes`: Additional notes
- `created_at`: Timestamp
- `updated_at`: Timestamp
- Indexed: `user_id`, `status`, `priority`, `due_date`

#### meetings
- `id` (PK): Auto-increment
- `organizer_id` (FK): References users.id
- `client_name`: External client name
- `client_email`: Client email
- `client_phone`: Client phone
- `meeting_date`: When meeting is scheduled
- `duration_minutes`: Meeting duration
- `agenda`: What to discuss
- `meeting_notes`: Notes during meeting
- `outcome`: Meeting result
- `follow_up_date`: Next follow-up date
- `status`: 'scheduled' | 'completed' | 'cancelled' | 'rescheduled'
- `location`: Meeting location
- `meeting_link`: Video call link
- `created_at`: Timestamp
- `updated_at`: Timestamp
- Indexed: `organizer_id`, `status`, `meeting_date`

#### meeting_participants
- `id` (PK): Auto-increment
- `meeting_id` (FK): References meetings.id
- `user_id` (FK): References users.id (nullable for external)
- `email`: Participant email
- `name`: Participant name
- `participant_type`: 'internal' | 'external'
- `created_at`: Timestamp

#### activity_logs
- `id` (PK): Auto-increment
- `user_id` (FK): References users.id
- `activity_type`: 'create' | 'update' | 'delete' | 'view'
- `entity_type`: 'task' | 'meeting' | 'report'
- `entity_id`: ID of changed entity
- `description`: Change description
- `created_at`: Timestamp
- Indexed: `user_id`, `activity_type`, `created_at`

#### report_cache
- `id` (PK): Auto-increment
- `report_type`: 'dashboard' | 'activity' | 'team'
- `user_id` (FK): References users.id (nullable for team reports)
- `date`: Report generation date
- `data`: JSON report data
- `created_at`: Timestamp
- Indexed: `report_type`, `user_id`, `date`

---

## API Endpoints

All endpoints require JWT token in header: `Authorization: Bearer <token>`

### Authentication (POST /api/auth)

- **POST /api/auth/login**
  - Body: `{ email: string }`
  - Response: `{ token: string, user: User }`
  - Syncs user from main app via Azure AD

- **GET /api/auth/me**
  - Response: `{ id, email, name, role, department, phone }`
  - Current authenticated user

- **GET /api/users** (admin/manager only)
  - Response: `User[]`
  - All users in system

- **GET /api/users/:id** (admin/manager only)
  - Response: `User`
  - Specific user details

### Tasks (POST /api/tasks)

- **POST /api/tasks**
  - Required: `title`, `assigned_date`
  - Creates new task
  - Response: `{ id, ...Task }`

- **GET /api/tasks/today**
  - Today's tasks sorted by priority
  - Response: `Task[]`

- **GET /api/tasks/user/:userId?status=X&priority=Y&dateFrom=X&dateTo=Y**
  - Filtered user tasks
  - Query filters: status, priority, dateFrom, dateTo
  - Response: `Task[]`

- **GET /api/tasks/:id**
  - Single task details
  - Response: `Task`

- **PUT /api/tasks/:id**
  - Update task (partial updates supported)
  - Response: `{ success: true, message: string }`

- **DELETE /api/tasks/:id**
  - Delete task (must be owner)
  - Response: `{ success: true }`

### Meetings (POST /api/meetings)

- **POST /api/meetings**
  - Required: `client_name`, `meeting_date`
  - Creates new meeting
  - Response: `{ id, ...Meeting }`

- **GET /api/meetings/upcoming**
  - Upcoming meetings for user
  - Response: `Meeting[]`

- **GET /api/meetings/user/:userId?status=X&dateFrom=X&dateTo=Y**
  - Filtered user meetings
  - Response: `Meeting[]`

- **GET /api/meetings/:id**
  - Single meeting details
  - Response: `Meeting`

- **PUT /api/meetings/:id**
  - Update meeting
  - Updatable: client_name, agenda, outcome, follow_up_date, status, location, meeting_link
  - Response: `{ success: true }`

- **DELETE /api/meetings/:id**
  - Delete meeting (must be organizer)
  - Response: `{ success: true }`

### Reports (GET /api/reports)

- **GET /api/reports/dashboard**
  - Dashboard metrics
  - Response: `{ today_tasks_count, completed_today, pending_tasks_count, upcoming_meetings_count, pending_followups_count, recent_tasks, recent_meetings }`

- **GET /api/reports/activity-report?dateFrom=X&dateTo=Y**
  - Activity statistics
  - Response: `{ stats_by_status, stats_by_priority, weekly_breakdown }`

- **GET /api/reports/team-report?dateFrom=X&dateTo=Y** (admin/manager only)
  - Team activity report
  - Response: `{ team_stats, user_stats }`

---

## Authentication Flow

1. User enters email on login page
2. Backend calls main app API to fetch user details from Azure AD
3. If user exists and has role assigned, JWT token is generated
4. Token stored in localStorage and sent with all requests
5. Automatic logout on 401 response (invalid/expired token)

---

## Deployment

### 1. Build Frontend

```bash
cd /home/vikas/Desktop/seplapps/tasktracker/frontend
npm run build
# Creates: tasktracker/frontend/dist/
```

### 2. Configure PM2

```bash
pm2 start tasktracker.config.cjs
pm2 save
pm2 startup
```

### 3. Configure nginx

Add content from `tasktracker-nginx.conf` to your nginx config:

```bash
# Edit your main nginx config
sudo nano /etc/nginx/sites-available/default
# Add the tasktracker configuration blocks
sudo nginx -t
sudo systemctl reload nginx
```

### 4. Start Services

```bash
# Backend (via PM2)
pm2 start tasktracker.config.cjs

# Frontend is served via nginx
# Access at: https://your-domain/tasktracker
```

---

## Features

### Dashboard
- **Key Metrics**: Today's tasks, completed, pending, upcoming meetings, follow-ups
- **Recent Items**: Latest 5 tasks and meetings
- **Visual Cards**: Color-coded by priority/status
- **Quick Overview**: Start day with instant visibility

### Task Management
- **Full CRUD**: Create, read, update, delete tasks
- **Filtering**: By status, priority, date range
- **Priority Levels**: High, medium, low
- **Status Tracking**: Planned, in-progress, completed, pending
- **Categories**: Custom task categorization
- **Due Dates**: Track deadlines
- **Notes**: Add additional context

### Meeting Scheduling
- **Schedule Meetings**: With date, time, duration
- **Client Information**: Track client details (name, email, phone)
- **Agenda Tracking**: Define agenda before meeting
- **Meeting Notes**: Record notes during meeting
- **Outcomes**: Document meeting results
- **Follow-ups**: Schedule follow-up dates
- **Status Management**: Scheduled, completed, cancelled, rescheduled
- **Locations & Links**: Support physical and virtual meetings
- **Participants**: Track internal and external attendees

### Reports
- **Activity Report**: Task and meeting statistics by time period
- **Team Report**: Manager/admin view of team activity
- **Dashboard Metrics**: Real-time key metrics

### Role-Based Access
- **Sales Executive**: Own tasks/meetings, can create new items
- **Manager**: View team's tasks/meetings, team reports
- **Admin**: Full access to all users, tasks, meetings, and reports

---

## Environment Variables

**Backend `.env`**:
```
# Database
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=password
DB_NAME=tasktracker
DB_PORT=3306

# JWT
JWT_SECRET=your-secret-key-minimum-32-characters-long

# Main App Integration
MAIN_APP_API_URL=http://localhost:5001/api

# Azure AD
AZURE_TENANT_ID=your-tenant-id
AZURE_CLIENT_ID=your-client-id

# Server
PORT=5004
NODE_ENV=production
```

**Frontend `.env`** (optional):
```
VITE_API_URL=http://localhost:5004/api
```

---

## Troubleshooting

### Backend won't start
```bash
# Check if port 5004 is in use
lsof -i :5004
# Kill process if needed
kill -9 <PID>

# Check logs
pm2 logs tasktracker-backend
```

### Frontend can't connect to API
- Verify backend is running: `curl http://localhost:5004/api/health`
- Check CORS configuration in `server.ts`
- Verify token is stored: Check browser localStorage for `tt_token`

### Database errors
```bash
# Test connection
mysql -u root -p -e "USE tasktracker; SELECT COUNT(*) FROM users;"

# Check schema
mysql -u root -p tasktracker < /path/to/database-schema.sql
```

### Login fails
- Verify JWT_SECRET in `.env` is at least 32 characters
- Check main app API URL is correct
- Verify user exists in main app with assigned role

---

## Performance Considerations

- **Database Indexing**: All FK and frequently-queried columns are indexed
- **API Caching**: Report cache table for performance
- **Frontend**: ~200KB gzipped, lazy-loaded components
- **Connection Pool**: 10 max connections to MySQL
- **Memory Limit**: 500MB per PM2 process with autorestart

---

## Security

- **JWT Authentication**: Secure token-based auth
- **Role-Based Access**: Data isolation by user/role
- **SQL Injection Prevention**: Parameterized queries throughout
- **CORS**: Properly configured cross-origin requests
- **HTTPS**: Enforced via nginx
- **Token Expiry**: 7-day token validity
- **Password**: Never stored (Azure AD based)

---

## Future Enhancements

1. Email notifications for tasks/meetings
2. Calendar integration (Google, Outlook)
3. Meeting recording storage
4. Advanced analytics and forecasting
5. Mobile app (React Native)
6. Real-time notifications (WebSockets)
7. AI-powered task suggestions
8. Integration with CRM systems

---

## Support & Maintenance

- Monitor PM2 processes: `pm2 monit`
- Backup database regularly
- Update dependencies: `npm update`
- Review logs: `pm2 logs`
- Monitor server resources: `htop`

---

## License

Proprietary - All Rights Reserved
