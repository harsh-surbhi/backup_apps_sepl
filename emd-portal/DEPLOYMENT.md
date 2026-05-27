# Deployment Guide

## Pre-Deployment Checklist

- [ ] All tests passing
- [ ] No console.log statements in production code
- [ ] Environment variables set for production
- [ ] Database backups configured
- [ ] SSL certificate obtained
- [ ] Domain DNS configured
- [ ] Azure AD redirect URI updated
- [ ] Email service credentials verified
- [ ] Monitoring and logging setup

## Environment Setup

### Create Production Environment Files

**Backend .env**:
```env
NODE_ENV=production
PORT=5000

# Database
DB_HOST=prod-mysql-host
DB_USER=prod_user
DB_PASSWORD=<strong-password>
DB_NAME=easyreminder

# Azure AD
AZURE_CLIENT_ID=<production-client-id>
AZURE_TENANT_ID=<production-tenant-id>
AZURE_CLIENT_SECRET=<production-client-secret>

# JWT
JWT_SECRET=<long-random-string-min-32-chars>

# Email
EMAIL_SERVICE=gmail
EMAIL_USER=<production-email>
EMAIL_PASSWORD=<app-password>
EMAIL_FROM=noreply@easyreminder.com

# URLs
FRONTEND_URL=https://easyreminder.surbhi.net
BACKEND_URL=https://api.easyreminder.surbhi.net
EXPIRY_WARNING_DAYS=30
```

**Frontend .env.production**:
```env
REACT_APP_API_URL=https://api.easyreminder.surbhi.net/api
REACT_APP_AZURE_CLIENT_ID=<production-client-id>
REACT_APP_AZURE_TENANT_ID=<production-tenant-id>
REACT_APP_REDIRECT_URI=https://easyreminder.surbhi.net/auth-callback
```

## Build Process

### Backend Build
```bash
cd backend
npm install --production
npm run build
```

Output: `/backend/dist/` contains compiled code

### Frontend Build
```bash
cd frontend
npm install
npm run build
```

Output: `/frontend/dist/` contains optimized production files

## Deployment Options

### Option 1: Docker (Recommended)

**Backend Dockerfile**:
```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY backend/package*.json ./
RUN npm ci --only=production
COPY backend/dist ./dist
EXPOSE 5000
CMD ["node", "dist/index.js"]
```

**Frontend Dockerfile**:
```dockerfile
FROM node:18-alpine as build
WORKDIR /app
COPY frontend .
RUN npm install && npm run build

FROM nginx:alpine
COPY --from=build /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
```

**Build and run**:
```bash
# Backend
docker build -f Dockerfile.backend -t easyreminder-backend .
docker run -d --env-file .env -p 5000:5000 easyreminder-backend

# Frontend
docker build -f Dockerfile.frontend -t easyreminder-frontend .
docker run -d -p 80:80 easyreminder-frontend
```

### Option 2: Traditional Server (VPS/EC2)

1. **SSH to server**:
   ```bash
   ssh user@easyreminder.surbhi.net
   ```

2. **Install Node.js**:
   ```bash
   curl -sL https://deb.nodesource.com/setup_18.x | sudo -E bash -
   sudo apt-get install -y nodejs
   ```

3. **Install MySQL**:
   ```bash
   sudo apt-get install mysql-server
   ```

4. **Clone repository**:
   ```bash
   git clone <repo-url> /var/www/easyreminder
   cd /var/www/easyreminder
   ```

5. **Setup backend**:
   ```bash
   cd backend
   npm install --production
   npm run build
   ```

6. **Setup frontend**:
   ```bash
   cd frontend
   npm install
   npm run build
   ```

7. **Use PM2 for process management**:
   ```bash
   sudo npm install -g pm2
   pm2 start dist/index.js --name "easyreminder-api"
   pm2 startup
   pm2 save
   ```

8. **Setup Nginx reverse proxy**:
   ```nginx
   upstream api {
     server localhost:5000;
   }

   server {
     listen 443 ssl http2;
     server_name api.easyreminder.surbhi.net;

     ssl_certificate /etc/letsencrypt/live/api.easyreminder.surbhi.net/fullchain.pem;
     ssl_certificate_key /etc/letsencrypt/live/api.easyreminder.surbhi.net/privkey.pem;

     location / {
       proxy_pass http://api;
       proxy_http_version 1.1;
       proxy_set_header Upgrade $http_upgrade;
       proxy_set_header Connection 'upgrade';
       proxy_set_header Host $host;
       proxy_cache_bypass $http_upgrade;
     }
   }

   server {
     listen 443 ssl http2;
     server_name easyreminder.surbhi.net;

     ssl_certificate /etc/letsencrypt/live/easyreminder.surbhi.net/fullchain.pem;
     ssl_certificate_key /etc/letsencrypt/live/easyreminder.surbhi.net/privkey.pem;

     root /var/www/easyreminder/frontend/dist;
     index index.html;

     location / {
       try_files $uri $uri/ /index.html;
     }
   }
   ```

9. **SSL with Let's Encrypt**:
   ```bash
   sudo apt-get install certbot python3-certbot-nginx
   sudo certbot certonly -a standalone -d easyreminder.surbhi.net -d api.easyreminder.surbhi.net
   ```

### Option 3: Cloud Platform (Vercel, Heroku, etc.)

**For Vercel (Frontend)**:
```json
{
  "buildCommand": "npm run build",
  "outputDirectory": "dist",
  "env": {
    "REACT_APP_API_URL": "@api_url",
    "REACT_APP_AZURE_CLIENT_ID": "@azure_client_id"
  }
}
```

**For Heroku (Backend)**:
```procfile
web: npm run start
```

## Database Migration

1. **Backup production database**:
   ```bash
   mysqldump -u root -p easyreminder > backup.sql
   ```

2. **Create new schema**:
   ```bash
   mysql -u root -p < database-schema.sql
   ```

3. **Verify data**:
   ```sql
   SELECT COUNT(*) FROM products;
   SELECT COUNT(*) FROM users;
   ```

## Post-Deployment Verification

1. **Health check**:
   ```bash
   curl https://api.easyreminder.surbhi.net/health
   ```

2. **Test authentication**:
   - Open https://easyreminder.surbhi.net
   - Verify login redirect to Azure AD
   - Check dashboard loads after login

3. **Test API endpoints**:
   ```bash
   TOKEN=$(curl -X POST https://api.easyreminder.surbhi.net/api/auth/azure-callback ...)
   curl -H "Authorization: Bearer $TOKEN" https://api.easyreminder.surbhi.net/api/products
   ```

4. **Monitor logs**:
   ```bash
   pm2 logs easyreminder-api
   ```

## Monitoring & Maintenance

### Setup Monitoring
- Use monitoring service (DataDog, New Relic, or similar)
- Monitor CPU, memory, disk usage
- Setup alerts for high resource usage
- Monitor error rates and response times

### Regular Maintenance
- Daily: Check error logs
- Weekly: Database optimization
- Monthly: Review usage metrics
- Quarterly: Security updates, dependency updates

### Backup Strategy
- Daily automated database backups
- Keep 30 days of backups
- Test restore procedure monthly
- Store backups in separate location (S3, cloud storage)

## Rollback Procedure

1. **Keep previous version**:
   ```bash
   git tag v1.0.0-prod
   git push origin v1.0.0-prod
   ```

2. **If issues occur**:
   ```bash
   git checkout v1.0.0-prod
   npm run build
   pm2 restart easyreminder-api
   ```

## Performance Optimization

1. **Frontend**:
   - Enable gzip compression in Nginx
   - Use CDN for static assets
   - Implement service workers for offline support
   - Code splitting for routes

2. **Backend**:
   - Enable database query caching
   - Use connection pooling
   - Implement Redis for session storage
   - Add API rate limiting

3. **Database**:
   - Regular ANALYZE and OPTIMIZE
   - Proper indexing strategy
   - Archive old notifications
   - Query optimization

## Security Hardening

1. **SSL/TLS**:
   - Use TLS 1.2+
   - Strong cipher suites
   - HSTS headers enabled

2. **Application**:
   - Update dependencies regularly
   - Use security headers (CSP, X-Frame-Options, etc.)
   - Rate limiting on API endpoints
   - Input validation and sanitization

3. **Database**:
   - Limit database user permissions
   - Use encrypted connections
   - Regular security patches
   - Audit logging enabled

---

For updates and detailed procedures, refer to other documentation files.
