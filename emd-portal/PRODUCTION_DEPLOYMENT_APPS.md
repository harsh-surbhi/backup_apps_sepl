# ✅ Production Deployment Complete - apps.surbhi.net

## Deployment Status: **LIVE** 🚀

All applications have been successfully deployed to **https://apps.surbhi.net**

---

## 🌐 Access URLs

### Main Application (EasyReminder)
- **URL**: https://apps.surbhi.net/
- **API**: https://apps.surbhi.net/api/

### Insurance Portal
- **URL**: https://apps.surbhi.net/insurance/
- **API**: https://apps.surbhi.net/insurance-api/

### Billing Portal
- **URL**: https://apps.surbhi.net/billing/
- **API**: https://apps.surbhi.net/billing-api/

---

## 🔧 Backend Services

| Service | Port | Status | Log File |
|---------|------|--------|----------|
| Main Backend | 5001 | ✅ Running | `/tmp/backend-5001.log` |
| Insurance Backend | 5002 | ✅ Running | `/tmp/insurance-backend-5002.log` |
| Billing Backend | 5003 | ✅ Running | `/tmp/billing-backend-5003.log` |

### Check Service Status
```bash
ps aux | grep "node.*dist/index.js\|node.*server.js" | grep -v grep
```

### View Logs
```bash
# Main Backend
tail -f /tmp/backend-5001.log

# Insurance Backend
tail -f /tmp/insurance-backend-5002.log

# Billing Backend
tail -f /tmp/billing-backend-5003.log
```

### Restart All Services
```bash
/home/vikas/Desktop/seplapps/start-production.sh
```

---

## 🗄️ Database Configuration

### MySQL Databases
- `easyreminder` - Main application database
- `family_insurance_db` - Insurance portal database
- `billingportal` - Billing portal database

### MySQL Credentials
- **Host**: localhost
- **User**: root
- **Password**: root (⚠️ Change for production security)

### Database Access
```bash
mysql -uroot -proot easyreminder
mysql -uroot -proot family_insurance_db
mysql -uroot -proot billingportal
```

---

## 🔐 SSL Certificate

- **Issued By**: Let's Encrypt
- **Domain**: apps.surbhi.net
- **Expires**: April 28, 2026
- **Auto-Renewal**: ✅ Enabled (certbot timer)
- **Certificate**: `/etc/letsencrypt/live/apps.surbhi.net/fullchain.pem`
- **Private Key**: `/etc/letsencrypt/live/apps.surbhi.net/privkey.pem`

### Manual Renewal
```bash
sudo certbot renew
```

---

## 🌐 Nginx Configuration

- **Config File**: `/etc/nginx/sites-available/apps.surbhi.net`
- **Enabled Link**: `/etc/nginx/sites-enabled/apps.surbhi.net`

### Nginx Commands
```bash
# Test configuration
sudo nginx -t

# Reload nginx
sudo systemctl reload nginx

# Restart nginx
sudo systemctl restart nginx

# Check status
sudo systemctl status nginx
```

---

## 📁 Application Locations

### Main Application
- **Frontend Build**: `/home/vikas/Desktop/seplapps/frontend/build`
- **Backend**: `/home/vikas/Desktop/seplapps/backend`
- **Environment**: `/home/vikas/Desktop/seplapps/backend/.env`

### Insurance Portal
- **Frontend Build**: `/home/vikas/Desktop/seplapps/insuranceportal/frontend/dist`
- **Backend**: `/home/vikas/Desktop/seplapps/insuranceportal/backend`
- **Environment**: `/home/vikas/Desktop/seplapps/insuranceportal/backend/.env`

### Billing Portal
- **Frontend Build**: `/home/vikas/Desktop/seplapps/billingportal/frontend/build`
- **Backend**: `/home/vikas/Desktop/seplapps/billingportal/backend`
- **Environment**: `/home/vikas/Desktop/seplapps/billingportal/backend/.env`

---

## 🔄 Deployment Workflow

### 1. Make Code Changes
Edit your source files as needed.

### 2. Build Applications
```bash
# Main Application
cd /home/vikas/Desktop/seplapps/backend && npm run build
cd /home/vikas/Desktop/seplapps/frontend && npm run build

# Insurance Portal
cd /home/vikas/Desktop/seplapps/insuranceportal/frontend && npm run build

# Billing Portal
cd /home/vikas/Desktop/seplapps/billingportal/backend && npm run build
cd /home/vikas/Desktop/seplapps/billingportal/frontend && npm run build
```

### 3. Restart Services
```bash
/home/vikas/Desktop/seplapps/start-production.sh
```

### 4. Reload Nginx
```bash
sudo systemctl reload nginx
```

---

## 🛠️ Troubleshooting

### Backend Not Starting
```bash
# Check logs for errors
tail -100 /tmp/backend-5001.log
tail -100 /tmp/insurance-backend-5002.log
tail -100 /tmp/billing-backend-5003.log

# Check if port is in use
lsof -ti:5001
lsof -ti:5002
lsof -ti:5003

# Kill process on port
lsof -ti:5001 | xargs sudo kill -9
```

### Nginx Errors
```bash
# Check nginx error log
sudo tail -100 /var/log/nginx/error.log

# Test configuration
sudo nginx -t

# Check nginx status
sudo systemctl status nginx
```

### Database Issues
```bash
# Check MySQL status
sudo systemctl status mysql

# Restart MySQL
sudo systemctl restart mysql

# Check database connectivity
mysql -uroot -proot -e "SHOW DATABASES;"
```

### SSL Certificate Issues
```bash
# Check certificate expiry
sudo certbot certificates

# Renew certificate
sudo certbot renew

# Test renewal
sudo certbot renew --dry-run
```

---

## 📊 System Requirements

- **Node.js**: v24.13.0
- **npm**: v11.6.2
- **MySQL**: 8.0.44
- **Nginx**: 1.18.0
- **Certbot**: 1.21.0
- **OS**: Ubuntu 22.04 LTS

---

## ⚠️ Security Notes

1. **Change MySQL root password** from default 'root' to a strong password
2. **Configure Azure AD credentials** in environment files for authentication
3. **Review and update JWT secrets** in all backend .env files
4. **Set up proper email credentials** for notifications
5. **Enable firewall** and restrict access to database ports
6. **Regular backups** of databases should be configured
7. **Monitor SSL certificate** expiry and renewal

---

## 📝 Environment Variables

### Main Backend (.env)
```env
PORT=5001
NODE_ENV=production
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=root
DB_NAME=easyreminder
AZURE_CLIENT_ID=your-azure-client-id
AZURE_TENANT_ID=your-azure-tenant-id
AZURE_CLIENT_SECRET=your-azure-client-secret
JWT_SECRET=change-this-to-secure-secret
```

### Insurance Backend (.env)
```env
PORT=5002
NODE_ENV=production
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=root
DB_NAME=family_insurance_db
JWT_SECRET=change-this-to-secure-secret
```

### Billing Backend (.env)
```env
PORT=5003
NODE_ENV=production
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=root
DB_NAME=billingportal
```

---

## ✅ Deployment Checklist

- [x] Node.js and npm installed
- [x] All dependencies installed
- [x] Production builds created
- [x] MySQL installed and configured
- [x] Databases created and schemas imported
- [x] Environment files configured
- [x] Backend services started
- [x] Nginx configured
- [x] SSL certificate obtained
- [x] Domain DNS configured
- [ ] Azure AD credentials configured (required for authentication)
- [ ] Email service configured (for notifications)
- [ ] Production secrets updated

---

## 📞 Support

For issues or questions:
1. Check application logs in `/tmp/`
2. Review nginx logs in `/var/log/nginx/`
3. Verify all services are running with the status commands above
4. Ensure database is accessible and contains required tables

---

**Deployment Date**: January 28, 2026  
**Deployed By**: Automated Deployment Script  
**Version**: 1.0.0  
**Status**: ✅ Production Ready
