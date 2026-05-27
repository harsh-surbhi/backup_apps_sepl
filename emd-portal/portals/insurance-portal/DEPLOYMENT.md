# Deployment Guide: GCP VM (Public IP 34.93.37.198)

This guide prepares the Family Insurance Management Portal for production on a Google Compute Engine VM running Linux.

## 1) Prerequisites
- VM with public IP: 34.93.37.198
- Linux (Ubuntu/Debian recommended)
- Node.js 20+
- MySQL 8+
- Nginx (for frontend and reverse proxy)

## 2) System Setup
```bash
# Update system
sudo apt update && sudo apt upgrade -y

# Install Node.js (use nvm or distro packages)
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs build-essential

# Install MySQL Server
sudo apt install -y mysql-server

# Install Nginx
sudo apt install -y nginx
```

## 3) Database Setup
```bash
# Secure MySQL (optional interactive)
sudo mysql_secure_installation

# Create DB and user
sudo mysql <<'SQL'
CREATE DATABASE IF NOT EXISTS family_insurance_db;
CREATE USER IF NOT EXISTS 'insurance_user'@'localhost' IDENTIFIED BY 'REPLACE_WITH_STRONG_PASSWORD';
GRANT ALL PRIVILEGES ON family_insurance_db.* TO 'insurance_user'@'localhost';
FLUSH PRIVILEGES;
SQL

# Import schema (run from repo root)
mysql -u insurance_user -p family_insurance_db < database/schema.sql
```

## 4) Backend Env
Create `/home/vikas/Desktop/insuranceportal/backend/.env` (or wherever the repo lives on the VM):
```
PORT=5000
NODE_ENV=production
CORS_ORIGIN=http://34.93.37.198
DB_HOST=127.0.0.1
DB_USER=insurance_user
DB_PASSWORD=REPLACE_WITH_STRONG_PASSWORD
DB_NAME=family_insurance_db
DB_PORT=3306
JWT_SECRET=REPLACE_WITH_SUPER_SECRET
JWT_EXPIRE=7d
```

## 5) Frontend Env
Create `/home/vikas/Desktop/insuranceportal/frontend/.env.production`:
```
VITE_API_BASE_URL=http://34.93.37.198:5000/api
```

## 6) Build Frontend
```bash
cd frontend
npm ci
npm run build
# Result in frontend/dist
```

## 7) Install Backend deps and run via systemd
```bash
cd backend
npm ci
```
Create a systemd service `/etc/systemd/system/insurance-backend.service`:
```
[Unit]
Description=Family Insurance Backend
After=network.target

[Service]
Type=simple
WorkingDirectory=/home/vikas/Desktop/insuranceportal/backend
ExecStart=/usr/bin/node /home/vikas/Desktop/insuranceportal/backend/server.js
EnvironmentFile=/home/vikas/Desktop/insuranceportal/backend/.env
Restart=always
User=www-data
Group=www-data

[Install]
WantedBy=multi-user.target
```
```bash
sudo systemctl daemon-reload
sudo systemctl enable insurance-backend
sudo systemctl start insurance-backend
sudo systemctl status insurance-backend --no-pager
```

## 8) Nginx Config
Serve frontend and proxy backend API:
Create `/etc/nginx/sites-available/insurance-portal`:
```
server {
    listen 80;
    server_name 34.93.37.198;

    # Serve built frontend
    root /home/vikas/Desktop/insuranceportal/frontend/dist;
    index index.html;

    location / {
        try_files $uri /index.html;
    }

    # Proxy API
    location /api/ {
        proxy_pass http://127.0.0.1:5000/api/;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```
```bash
sudo ln -s /etc/nginx/sites-available/insurance-portal /etc/nginx/sites-enabled/insurance-portal
sudo nginx -t
sudo systemctl reload nginx
```

## 9) Firewall
```bash
sudo ufw allow OpenSSH
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw allow 5000/tcp  # optional if you access API directly
sudo ufw enable
sudo ufw status
```

## 10) Health Checks
- Backend: `curl http://127.0.0.1:5000/api/health`
- Public: `curl http://34.93.37.198/api/health`

## 11) Logs & Troubleshooting
```bash
# Backend service logs
journalctl -u insurance-backend -f --no-pager

# Nginx logs
sudo tail -f /var/log/nginx/access.log /var/log/nginx/error.log
```

## 12) Optional: TLS
Use certbot to set up HTTPS with a domain.
```bash
sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx -d your.domain
```
