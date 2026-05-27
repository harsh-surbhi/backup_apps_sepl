#!/usr/bin/env bash
set -euo pipefail

# Usage:
#   DB_PASSWORD=your_password JWT_SECRET=your_secret bash setup_gcp.sh
# Optional:
#   API_PORT=5000 FRONTEND_DIR=/home/vikas/Desktop/insuranceportal/frontend BACKEND_DIR=/home/vikas/Desktop/insuranceportal/backend SERVER_NAME=34.93.37.198

API_PORT=${API_PORT:-5000}
SERVER_NAME=${SERVER_NAME:-34.93.37.198}
FRONTEND_DIR=${FRONTEND_DIR:-/home/vikas/Desktop/insuranceportal/frontend}
BACKEND_DIR=${BACKEND_DIR:-/home/vikas/Desktop/insuranceportal/backend}
DB_PASSWORD=${DB_PASSWORD:-Sepltest@1234}
JWT_SECRET=${JWT_SECRET:-6c8f1b9c87c84a84b21f2f34a788a1c33f808b6f5e8dd1f5b4e0d9a85c87d2ef}

# System deps
sudo apt update && sudo apt install -y nodejs build-essential mysql-server nginx

# MySQL setup
sudo mysql <<SQL
CREATE DATABASE IF NOT EXISTS family_insurance_db;
CREATE USER IF NOT EXISTS 'insurance_user'@'localhost' IDENTIFIED BY '${DB_PASSWORD}';
GRANT ALL PRIVILEGES ON family_insurance_db.* TO 'insurance_user'@'localhost';
FLUSH PRIVILEGES;
SQL

# Import schema
mysql -u insurance_user -p"${DB_PASSWORD}" family_insurance_db < "$(dirname "$0")/../database/schema.sql"

# Backend env file
cat >"${BACKEND_DIR}/.env" <<ENV
PORT=${API_PORT}
NODE_ENV=production
CORS_ORIGIN=http://${SERVER_NAME}
DB_HOST=127.0.0.1
DB_USER=insurance_user
DB_PASSWORD=${DB_PASSWORD}
DB_NAME=family_insurance_db
DB_PORT=3306
JWT_SECRET=${JWT_SECRET}
JWT_EXPIRE=7d
ENV

# Install backend deps
pushd "$BACKEND_DIR" >/dev/null
npm ci
popd >/dev/null

# Build frontend
pushd "$FRONTEND_DIR" >/dev/null
npm ci
npm run build
popd >/dev/null

# Systemd service
sudo cp "$(dirname "$0")/insurance-backend.service" /etc/systemd/system/insurance-backend.service
sudo systemctl daemon-reload
sudo systemctl enable insurance-backend
sudo systemctl restart insurance-backend

# Nginx site
sudo cp "$(dirname "$0")/nginx-site.conf" /etc/nginx/sites-available/insurance-portal
sudo ln -sf /etc/nginx/sites-available/insurance-portal /etc/nginx/sites-enabled/insurance-portal
sudo nginx -t
sudo systemctl reload nginx

# Firewall
sudo ufw allow OpenSSH || true
sudo ufw allow 80/tcp || true
sudo ufw allow 443/tcp || true
sudo ufw enable || true

# Health checks
curl -s "http://127.0.0.1:${API_PORT}/api/health" || true
curl -s "http://${SERVER_NAME}/api/health" || true

echo "Setup complete. Visit http://${SERVER_NAME}"