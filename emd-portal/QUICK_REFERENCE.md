# Quick Reference Guide

## 📋 Common Commands

### Installation
```bash
# Install all dependencies
npm install

# Install frontend dependencies
cd frontend && npm install

# Install backend dependencies
cd backend && npm install
```

### Development
```bash
# Run both frontend and backend
npm run dev

# Run backend only
npm run backend-dev

# Run frontend only
npm run frontend-dev

# TypeScript type checking (backend)
cd backend && npm run typecheck
```

### Build
```bash
# Build entire project
npm run build

# Build backend
cd backend && npm run build

# Build frontend
cd frontend && npm run build
```

### Database
```bash
# Initialize database
mysql -u root -p < database-schema.sql

# Backup database
mysqldump -u root -p easyreminder > backup.sql

# Restore database
mysql -u root -p easyreminder < backup.sql

# Connect to MySQL
mysql -u root -p easyreminder
```

### Environment Setup
```bash
# Backend
cd backend && cp .env.example .env

# Frontend
cd frontend && cp .env.example .env
```

---

## 🔑 Environment Variables

### Backend (.env)
```env
PORT=5000
NODE_ENV=development

DB_HOST=localhost
DB_USER=root
DB_PASSWORD=password
DB_NAME=easyreminder

AZURE_CLIENT_ID=<your-client-id>
AZURE_TENANT_ID=<your-tenant-id>
AZURE_CLIENT_SECRET=<your-secret>

JWT_SECRET=<your-secret>

EMAIL_SERVICE=gmail
EMAIL_USER=your-email@gmail.com
EMAIL_PASSWORD=<app-password>
EMAIL_FROM=noreply@easyreminder.com

FRONTEND_URL=http://localhost:3000
BACKEND_URL=http://localhost:5000
EXPIRY_WARNING_DAYS=30
```

### Frontend (.env)
```env
REACT_APP_API_URL=http://localhost:5000/api
REACT_APP_AZURE_CLIENT_ID=<your-client-id>
REACT_APP_AZURE_TENANT_ID=<your-tenant-id>
REACT_APP_REDIRECT_URI=http://localhost:3000/auth-callback
```

---

## 🗄️ Database Quick Reference

### Create Tables
```bash
mysql -u root -p < database-schema.sql
```

### View All Products
```sql
SELECT * FROM products;
```

### View User Products
```sql
SELECT p.* FROM products p
JOIN users u ON p.user_id = u.id
WHERE u.email = 'user@example.com';
```

### Find Expiring Products
```sql
SELECT name, expiry_date, DATEDIFF(expiry_date, NOW()) as days_left
FROM products
WHERE expiry_date > DATE_SUB(NOW(), INTERVAL 1 DAY)
  AND expiry_date <= DATE_ADD(NOW(), INTERVAL 30 DAY)
ORDER BY expiry_date ASC;
```

### View Notifications
```sql
SELECT * FROM notifications ORDER BY created_at DESC LIMIT 10;
```

### Delete Old Notifications
```sql
DELETE FROM notifications WHERE created_at < DATE_SUB(NOW(), INTERVAL 90 DAY);
```

---

## 🔌 API Quick Reference

### Authentication
```bash
# Login via Azure AD (frontend handles this)
curl -X POST http://localhost:5000/api/auth/azure-callback \
  -H "Content-Type: application/json" \
  -d '{"id_token":"...", "email":"...", "name":"...", "oid":"..."}'

# Get current user
curl -X GET http://localhost:5000/api/auth/me \
  -H "Authorization: Bearer <token>"
```

### Products
```bash
TOKEN="your-jwt-token"

# Get all products
curl http://localhost:5000/api/products \
  -H "Authorization: Bearer $TOKEN"

# Filter products
curl "http://localhost:5000/api/products?filter=expiring-soon" \
  -H "Authorization: Bearer $TOKEN"

# Search products
curl "http://localhost:5000/api/products?search=antivirus" \
  -H "Authorization: Bearer $TOKEN"

# Get single product
curl http://localhost:5000/api/products/1 \
  -H "Authorization: Bearer $TOKEN"

# Create product
curl -X POST http://localhost:5000/api/products \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Norton Antivirus",
    "vendor": "Symantec",
    "expiry_date": "2024-12-31",
    "notification_emails": ["admin@company.com"]
  }'

# Update product
curl -X PUT http://localhost:5000/api/products/1 \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Norton Antivirus 2024",
    "expiry_date": "2025-12-31"
  }'

# Delete product
curl -X DELETE http://localhost:5000/api/products/1 \
  -H "Authorization: Bearer $TOKEN"

# Get dashboard stats
curl http://localhost:5000/api/products/dashboard-stats \
  -H "Authorization: Bearer $TOKEN"
```

---

## 🎨 Component Locations

### Frontend Components
- **Sidebar**: `frontend/src/components/Sidebar.tsx`
- **Dashboard**: `frontend/src/components/Dashboard.tsx`
- **ProductList**: `frontend/src/components/ProductList.tsx`
- **ProductModal**: `frontend/src/components/ProductModal.tsx`
- **Settings**: `frontend/src/components/Settings.tsx`
- **Notifications**: `frontend/src/components/Notifications.tsx`

### Pages
- **LoginPage**: `frontend/src/pages/LoginPage.tsx`
- **AuthCallback**: `frontend/src/pages/AuthCallback.tsx`

---

## 🛠️ File Locations

### Backend
- **Database config**: `backend/src/config/database.ts`
- **Auth config**: `backend/src/config/auth.ts`
- **Auth middleware**: `backend/src/middleware/auth.ts`
- **Email service**: `backend/src/services/email.ts`
- **Auth controller**: `backend/src/controllers/auth.ts`
- **Products controller**: `backend/src/controllers/products.ts`
- **Expiry job**: `backend/src/jobs/expiryChecker.ts`
- **Main server**: `backend/src/index.ts`

### Frontend
- **MSAL config**: `frontend/src/config/msal.ts`
- **API client**: `frontend/src/services/api.ts`
- **Auth context**: `frontend/src/context/AuthContext.tsx`
- **Main app**: `frontend/src/App.tsx`
- **Entry point**: `frontend/src/main.tsx`

---

## 📊 System URLs

| Service | URL | Port |
|---------|-----|------|
| Frontend (Dev) | http://localhost:3000 | 3000 |
| Backend API (Dev) | http://localhost:5000 | 5000 |
| MySQL | localhost | 3306 |
| Frontend (Prod) | https://easyreminder.surbhi.net | 443 |
| Backend API (Prod) | https://api.easyreminder.surbhi.net | 443 |

---

## 🔐 Azure AD Setup Checklist

- [ ] Register application in Azure Portal
- [ ] Copy Application (Client) ID
- [ ] Create client secret
- [ ] Note Tenant ID
- [ ] Add Redirect URI: `http://localhost:3000/auth-callback`
- [ ] Grant Microsoft Graph API permissions (User.Read)
- [ ] Update .env files with credentials

---

## 📧 Email Service Checklist

- [ ] Choose email service (Gmail, SendGrid, AWS SES, etc.)
- [ ] Get email credentials
- [ ] For Gmail: Enable 2FA and create app password
- [ ] Update EMAIL_SERVICE in .env
- [ ] Update EMAIL_USER in .env
- [ ] Update EMAIL_PASSWORD in .env
- [ ] Test by creating a product with notification email

---

## 🚀 Deployment Checklist

- [ ] Build backend: `cd backend && npm run build`
- [ ] Build frontend: `cd frontend && npm run build`
- [ ] Test production build locally
- [ ] Update production .env files
- [ ] Set up database on production server
- [ ] Run database schema: `mysql < database-schema.sql`
- [ ] Configure SSL/HTTPS
- [ ] Update Azure AD redirect URI
- [ ] Deploy backend to server
- [ ] Deploy frontend static files
- [ ] Test all functionality
- [ ] Set up monitoring and logging
- [ ] Enable database backups

---

## 🐛 Debug Tips

### Check Backend Logs
```bash
# Terminal running backend will show logs
# Look for errors in console output
```

### Check Frontend Logs
```bash
# Browser console (F12)
# Application > LocalStorage to see stored data
# Network tab to see API calls
```

### Database Debug
```bash
# Connect to MySQL
mysql -u root -p easyreminder

# Check tables exist
SHOW TABLES;

# Check user records
SELECT * FROM users;

# Check products
SELECT * FROM products;

# Check notification logs
SELECT * FROM notifications ORDER BY created_at DESC;
```

### Test Email Service
```bash
# Backend logs will show if email sending succeeded
# Check console for "Email sent to..." messages
```

---

## 📖 Documentation Index

| Document | Purpose |
|----------|---------|
| README.md | Main project overview and features |
| SETUP_GUIDE.md | Step-by-step setup instructions |
| API_DOCUMENTATION.md | Complete API reference |
| DEPLOYMENT.md | Deployment procedures |
| CONTRIBUTING.md | Contributing guidelines |
| PROJECT_SUMMARY.md | Project completion status |
| ARCHITECTURE.md | Architecture decisions |

---

## 💡 Tips & Tricks

### Local Development
- Use `npm run dev` to run both servers at once
- Keep browser DevTools open (F12) for debugging
- Check console for errors and warnings

### Testing Emails
- Use test email addresses during development
- Check `EMAIL_USER` has access to send emails
- Look for "Email sent to..." in backend logs

### Database Optimization
- Run `ANALYZE TABLE products;` regularly
- Check indexes with `SHOW INDEX FROM products;`
- Use `EXPLAIN` to analyze queries

### Performance
- Frontend bundle: Check with `npm run build`
- Backend: Monitor memory with `top` or `htop`
- Database: Check slow query log

---

**Last Updated**: December 2024  
**Version**: 1.0.0  
**Status**: Complete & Ready for Use
