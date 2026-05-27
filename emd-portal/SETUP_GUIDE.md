# Easy Reminder - Setup Guide

## Quick Start

### 1. Clone and Install
```bash
git clone <repository-url>
cd easyreminder
npm install
```

### 2. Configure Environment
#### Backend (.env)
```bash
cd backend
cp .env.example .env
# Edit .env with your credentials:
# - MySQL connection details
# - Azure AD Client ID, Tenant ID, Secret
# - Email service credentials (Gmail, SendGrid, etc.)
```

#### Frontend (.env)
```bash
cd frontend
cp .env.example .env
# Edit .env with your Azure AD credentials:
# - REACT_APP_AZURE_CLIENT_ID
# - REACT_APP_AZURE_TENANT_ID
```

### 3. Database Setup
```bash
# From project root
mysql -u root -p < database-schema.sql
```

### 4. Run Development Servers
```bash
# From project root
npm run dev

# Or separately:
# Terminal 1: npm run backend-dev
# Terminal 2: npm run frontend-dev
```

### 5. Access Application
- Frontend: http://localhost:3000
- Backend API: http://localhost:5000
- API Health: http://localhost:5000/health

## Azure AD Configuration

### Steps to Register Application:
1. Go to [Azure Portal](https://portal.azure.com)
2. Navigate to **Azure Active Directory** > **App registrations**
3. Click **New registration**
4. Enter Application name: "Easy Reminder"
5. Select **Accounts in this organizational directory only**
6. Set Redirect URI: `http://localhost:3000/auth-callback`
7. Click **Register**

### Get Credentials:
1. In App overview, copy **Application (client) ID**
2. Go to **Manage** > **Certificates & secrets**
3. Create **New client secret**, copy the value
4. Go to **Manage** > **Branding**, note the **Tenant ID**

### Set Backend Permissions:
1. Go to **API permissions**
2. Click **Add a permission**
3. Select **Microsoft Graph**
4. Click **Delegated permissions**
5. Search and select **User.Read**
6. Click **Add permissions**

## Database Schema Overview

### Tables:
1. **users** - Registered users
2. **products** - Product inventory
3. **notification_emails** - Email recipients per product
4. **notifications** - Notification send log
5. **email_config** - User preferences

### Key Relationships:
```
users (1) ──→ (many) products
users (1) ──→ (many) notifications
users (1) ──→ (1) email_config
products (1) ──→ (many) notification_emails
products (1) ──→ (many) notifications
```

## Email Service Setup

### Gmail (Recommended):
1. Enable 2-Factor Authentication
2. Go to [Google Account](https://myaccount.google.com)
3. Select **Security** > **App passwords**
4. Select **Mail** and **Windows Computer**
5. Copy the 16-character password
6. In backend `.env`:
   ```
   EMAIL_SERVICE=gmail
   EMAIL_USER=your-email@gmail.com
   EMAIL_PASSWORD=<16-char-password>
   EMAIL_FROM=your-email@gmail.com
   ```

### Other Services:
- **SendGrid**: Use API key as password
- **AWS SES**: Use access key ID and secret access key
- **Office 365**: Use your Microsoft account email and app password

## Scheduled Jobs

### Background Tasks:
- **Expiry Checker**: Runs daily at 9 AM
  - Checks products expiring within 30 days
  - Sends email notifications
  - Records in database

- **Cleanup**: Runs weekly (Sunday 2 AM)
  - Removes old notifications (>90 days)
  - Optimizes database

## Production Deployment

### Using Docker (Optional):
```dockerfile
# Dockerfile for backend
FROM node:18
WORKDIR /app
COPY backend .
RUN npm install
RUN npm run build
CMD ["npm", "start"]
```

### Deployment Steps:
1. Update `.env` with production values
2. Set up SSL/HTTPS certificate
3. Configure domain DNS (easyreminder.surbhi.net)
4. Deploy backend and frontend separately
5. Update Azure AD redirect URI to production URL
6. Set up database backups
7. Configure monitoring and logging

### Environment Variables for Production:
```bash
NODE_ENV=production
FRONTEND_URL=https://easyreminder.surbhi.net
BACKEND_URL=https://api.easyreminder.surbhi.net
JWT_SECRET=<strong-random-key>
DB_HOST=<production-db-host>
DB_USER=<production-db-user>
DB_PASSWORD=<production-db-password>
```

## Troubleshooting

### Database Connection Failed
- Check MySQL is running: `mysql -u root -p`
- Verify credentials in `.env`
- Ensure database is created: `mysql -u root -p < database-schema.sql`

### Azure AD Login Not Working
- Verify Client ID and Tenant ID
- Check Redirect URI matches exactly (including protocol)
- Ensure user is part of the Azure AD directory

### Emails Not Sending
- Check email credentials are correct
- For Gmail, verify app-specific password is used
- Check email logs in terminal output
- Ensure "Less secure apps" is enabled (if using Gmail)

### Port Already in Use
```bash
# Kill process on port 5000
lsof -ti:5000 | xargs kill -9
# Kill process on port 3000
lsof -ti:3000 | xargs kill -9
```

## Testing

### Backend Testing:
```bash
cd backend
npm run typecheck  # TypeScript check
npm test           # Run tests
```

### Frontend Testing:
```bash
cd frontend
npm test           # Run tests
npm run build      # Build for production
```

## Monitoring

### Logs Location:
- Backend logs: Console output
- Email logs: Console output with timestamps
- Database logs: MySQL error log

### Health Check:
```bash
curl http://localhost:5000/health
# Expected response: { "status": "ok" }
```

## Performance Tips

1. **Database Indexes**: Already configured for common queries
2. **Email Batching**: Notifications are processed once daily
3. **Caching**: Implement Redis for user sessions (future)
4. **CDN**: Use for static frontend assets in production
5. **Database Optimization**: Regular backups and maintenance

---

For detailed documentation, see README.md
