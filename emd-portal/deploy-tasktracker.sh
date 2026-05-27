#!/bin/bash

# Task Tracker Deployment Script
# This script handles the complete deployment of Task Tracker application

set -e

echo "================================"
echo "Task Tracker Deployment Script"
echo "================================"
echo ""

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Paths
SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
BACKEND_DIR="$SCRIPT_DIR/tasktracker/backend"
FRONTEND_DIR="$SCRIPT_DIR/tasktracker/frontend"

echo -e "${YELLOW}1. Installing Backend Dependencies...${NC}"
cd "$BACKEND_DIR"
npm install
echo -e "${GREEN}✓ Backend dependencies installed${NC}"
echo ""

echo -e "${YELLOW}2. Installing Frontend Dependencies...${NC}"
cd "$FRONTEND_DIR"
npm install
echo -e "${GREEN}✓ Frontend dependencies installed${NC}"
echo ""

echo -e "${YELLOW}3. Building Frontend...${NC}"
cd "$FRONTEND_DIR"
npm run build
echo -e "${GREEN}✓ Frontend built successfully${NC}"
echo ""

echo -e "${YELLOW}4. Initializing Database...${NC}"
read -p "Enter MySQL root password: " -s DB_PASSWORD
echo ""
mysql -u root -p"$DB_PASSWORD" < "$SCRIPT_DIR/tasktracker/database-schema.sql" 2>/dev/null || {
    echo -e "${RED}✗ Database initialization failed${NC}"
    echo "Make sure MySQL is running and password is correct"
    exit 1
}
echo -e "${GREEN}✓ Database initialized${NC}"
echo ""

echo -e "${YELLOW}5. Starting Services with PM2...${NC}"
cd "$SCRIPT_DIR"
if command -v pm2 &> /dev/null; then
    pm2 start tasktracker.config.cjs
    pm2 save
    echo -e "${GREEN}✓ PM2 services started${NC}"
else
    echo -e "${RED}✗ PM2 not found. Install globally: npm install -g pm2${NC}"
    exit 1
fi
echo ""

echo -e "${YELLOW}6. nginx Configuration...${NC}"
echo -e "${YELLOW}To complete setup, add the following to your nginx config:${NC}"
echo ""
echo "File: /etc/nginx/sites-available/default"
echo "---"
cat "$SCRIPT_DIR/tasktracker-nginx.conf"
echo "---"
echo ""
echo -e "${YELLOW}Then reload nginx:${NC}"
echo "sudo nginx -t && sudo systemctl reload nginx"
echo ""

echo -e "${GREEN}================================${NC}"
echo -e "${GREEN}Deployment Complete!${NC}"
echo -e "${GREEN}================================${NC}"
echo ""
echo "Backend: http://localhost:5004"
echo "Frontend: http://your-domain/tasktracker"
echo "Login: http://your-domain/tasktracker/login"
echo ""
echo "Monitor: pm2 monit"
echo "Logs: pm2 logs tasktracker-backend"
echo ""
