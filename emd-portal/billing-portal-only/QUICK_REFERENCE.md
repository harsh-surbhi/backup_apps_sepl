# Billing Portal - Quick Reference

## URLs
- **Frontend**: http://localhost:3005
- **Backend API**: http://localhost:3004/api
- **Health Check**: http://localhost:3004/health

## PM2 Commands
```bash
# View all services
pm2 list

# Start Billing Portal
pm2 start pm2.config.cjs --only billingportal-backend,billingportal-frontend

# Restart Billing Portal
pm2 restart billingportal-backend billingportal-frontend

# Stop Billing Portal
pm2 stop billingportal-backend billingportal-frontend

# View logs
pm2 logs billingportal-backend
pm2 logs billingportal-frontend

# Monitor
pm2 monit
```

## Database Commands
```bash
# Access database
mysql -u root -proot billingportal

# View tables
SHOW TABLES;

# View projects
SELECT * FROM projects;

# View OEMs
SELECT * FROM oems;
```

## API Endpoints

### Dashboard
- `GET /api/dashboard/stats` - Get statistics

### Projects
- `GET /api/projects` - List all projects
- `GET /api/projects/:id` - Get single project
- `POST /api/projects` - Create project
- `PUT /api/projects/:id` - Update project
- `DELETE /api/projects/:id` - Delete project

### OEMs
- `GET /api/oems` - List all OEMs
- `GET /api/oems/:id` - Get single OEM
- `POST /api/oems` - Create OEM
- `PUT /api/oems/:id` - Update OEM
- `DELETE /api/oems/:id` - Delete OEM

## Testing APIs with curl

### Get Dashboard Stats
```bash
curl http://localhost:3004/api/dashboard/stats
```

### List Projects
```bash
curl http://localhost:3004/api/projects
```

### Create Project
```bash
curl -X POST http://localhost:3004/api/projects \
  -H "Content-Type: application/json" \
  -d '{
    "project_name": "New Project",
    "start_date": "2026-01-01",
    "end_date": "2028-12-31",
    "tenure_years": 3,
    "tenure_months": 0,
    "project_type": "Licenses Only",
    "owner_name": "John Doe",
    "owner_email": "john@example.com",
    "monthly_purchasing_value": 100000,
    "monthly_sales_value": 120000
  }'
```

### List OEMs
```bash
curl http://localhost:3004/api/oems
```

### Create OEM
```bash
curl -X POST http://localhost:3004/api/oems \
  -H "Content-Type: application/json" \
  -d '{
    "oem_name": "Google LLC",
    "partnership_status": "Active"
  }'
```

## Troubleshooting

### Backend Not Starting
```bash
# Check logs
pm2 logs billingportal-backend --lines 50

# Verify database connection
mysql -u root -proot -e "USE billingportal; SHOW TABLES;"

# Check .env file
cat billingportal/backend/.env
```

### Frontend Not Loading
```bash
# Check logs
pm2 logs billingportal-frontend --lines 50

# Verify build exists
ls -la billingportal/frontend/build/

# Rebuild if needed
cd billingportal/frontend
npm run build
pm2 restart billingportal-frontend
```

### Database Errors
```bash
# Verify database exists
mysql -u root -proot -e "SHOW DATABASES LIKE 'billingportal';"

# Recreate database
mysql -u root -proot < billingportal/database/schema.sql
```

### Port Already in Use
```bash
# Check what's using port 3004
lsof -i :3004

# Check what's using port 3005
lsof -i :3005

# Kill process if needed
kill -9 <PID>
```

## Development Workflow

### Making Backend Changes
```bash
cd billingportal/backend
# Make changes to src/
npm run build
pm2 restart billingportal-backend
```

### Making Frontend Changes
```bash
cd billingportal/frontend
# Make changes to src/
npm run build
pm2 restart billingportal-frontend
```

## Ports Summary
- **3000**: EasyReminder Frontend
- **3001**: Insurance Portal Frontend
- **3004**: Billing Portal Backend API
- **3005**: Billing Portal Frontend
- **5000**: Insurance Portal Backend API
- **5001**: EasyReminder Backend API

## Default Credentials
- Database User: root
- Database Password: root
- Database Name: billingportal

## Logs Location
- PM2 Logs: `~/.pm2/logs/`
- Backend Out: `~/.pm2/logs/billingportal-backend-out.log`
- Backend Error: `~/.pm2/logs/billingportal-backend-error.log`
- Frontend Out: `~/.pm2/logs/billingportal-frontend-out.log`
- Frontend Error: `~/.pm2/logs/billingportal-frontend-error.log`
