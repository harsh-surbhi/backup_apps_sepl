# Billing Portal

A comprehensive project and OEM management system for tracking billing, purchasing, and sales operations.

## Overview

The Billing Portal is designed to manage projects and Original Equipment Manufacturers (OEMs) with full CRUD operations, consolidated statistics, and financial tracking.

## Features

### 1. Dashboard
- **Total Project Count**: Real-time count of all projects
- **Total OEMs Count**: Real-time count of all OEM partnerships
- **Monthly Purchasing Value**: Aggregate purchasing value across all projects
- **Monthly Sales Value**: Aggregate sales value across all projects
- **Profit Margin**: Calculated profit margin and percentage
- **Average Project Value**: Average sales value per project
- **Back to Portal**: Quick navigation back to main portal

### 2. Manage Projects
- Add, edit, and delete projects
- Project fields:
  - Project Name
  - Start Date
  - End Date
  - Tenure (Years and Months)
  - Project Type (Licenses Only)
  - Project Owner (Name and Email from Active Directory)
  - Monthly Purchasing Value
  - Monthly Sales Value
- Search and filter functionality
- Table view with all project details

### 3. Manage OEMs
- Add, edit, and delete OEMs
- OEM fields:
  - OEM Name (unique)
  - Partnership Status (Active/Inactive)
- Active/Inactive partnership statistics
- Search functionality
- Status badge indicators

## Architecture

### Backend
- **Framework**: Node.js with Express and TypeScript
- **Database**: MySQL
- **Port**: 3004
- **API Endpoints**:
  - `GET /api/dashboard/stats` - Dashboard statistics
  - `GET /api/projects` - List all projects
  - `POST /api/projects` - Create project
  - `PUT /api/projects/:id` - Update project
  - `DELETE /api/projects/:id` - Delete project
  - `GET /api/oems` - List all OEMs
  - `POST /api/oems` - Create OEM
  - `PUT /api/oems/:id` - Update OEM
  - `DELETE /api/oems/:id` - Delete OEM

### Frontend
- **Framework**: React 18 with TypeScript
- **Build Tool**: Vite
- **Styling**: Tailwind CSS
- **Icons**: Lucide React
- **Port**: 3005
- **Pages**:
  - Dashboard (home page)
  - Manage Projects
  - Manage OEMs

## Database Schema

### Projects Table
```sql
- id (INT, AUTO_INCREMENT, PRIMARY KEY)
- project_name (VARCHAR 255)
- start_date (DATE)
- end_date (DATE)
- tenure_years (INT)
- tenure_months (INT)
- project_type (VARCHAR 100)
- owner_name (VARCHAR 255)
- owner_email (VARCHAR 255)
- monthly_purchasing_value (DECIMAL 15,2)
- monthly_sales_value (DECIMAL 15,2)
- created_at (TIMESTAMP)
- updated_at (TIMESTAMP)
```

### OEMs Table
```sql
- id (INT, AUTO_INCREMENT, PRIMARY KEY)
- oem_name (VARCHAR 255, UNIQUE)
- partnership_status (ENUM: Active, Inactive)
- created_at (TIMESTAMP)
- updated_at (TIMESTAMP)
```

## Installation & Setup

### Prerequisites
- Node.js 18+
- MySQL 8+
- PM2 (for process management)

### Backend Setup
```bash
cd billingportal/backend
npm install
cp .env.example .env
# Edit .env with your database credentials
npm run build
npm start
```

### Frontend Setup
```bash
cd billingportal/frontend
npm install
npm run build
npm run serve
```

### Database Setup
```bash
mysql -u root -p < billingportal/database/schema.sql
```

### PM2 Deployment
The Billing Portal is configured in the main `pm2.config.cjs`:
```bash
pm2 start pm2.config.cjs --only billingportal-backend,billingportal-frontend
```

## Development

### Backend Development
```bash
cd billingportal/backend
npm run dev
```

### Frontend Development
```bash
cd billingportal/frontend
npm run dev
```

## Environment Variables

### Backend (.env)
```
PORT=3004
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=root
DB_NAME=billingportal
NODE_ENV=development
```

### Frontend
- `VITE_API_URL`: Backend API URL (defaults to http://localhost:3004/api)

## Access URLs

- **Frontend**: http://localhost:3005
- **Backend API**: http://localhost:3004/api
- **Health Check**: http://localhost:3004/health

## Sample Data

The database schema includes sample data:
- 2 sample projects (Microsoft Azure Services, Office 365 Enterprise)
- 4 sample OEMs (Microsoft, Adobe, Autodesk, Oracle)

## Future Enhancements

- Active Directory integration for owner selection
- Additional project types
- Advanced filtering and reporting
- Export functionality for projects
- Project timeline visualization
- OEM contract management
- Email notifications
- Audit logs

## Support

For issues or questions, contact the development team.
