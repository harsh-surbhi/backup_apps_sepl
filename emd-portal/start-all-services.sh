#!/bin/bash

# Script to start all EasyReminder and Insurance Portal services

set -e

echo "==========================="
echo "Starting All Services"
echo "==========================="

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Kill any existing services
echo -e "${YELLOW}Stopping any existing services...${NC}"
killall -9 node npm 2>/dev/null || true
sleep 2

# Start Main Backend
echo -e "${YELLOW}Starting Main Backend (port 5001)...${NC}"
cd /home/vikas/Desktop/easyreminder/backend
npm run build > /dev/null 2>&1
nohup node dist/index.js > /tmp/backend-5001.log 2>&1 &
MAIN_BACKEND_PID=$!
echo -e "${GREEN}✓ Main Backend started (PID: $MAIN_BACKEND_PID)${NC}"

# Start Main Frontend
echo -e "${YELLOW}Starting Main Frontend (port 3000)...${NC}"
cd /home/vikas/Desktop/easyreminder/frontend
DANGEROUSLY_DISABLE_HOST_CHECK=true nohup npm start > /tmp/frontend.log 2>&1 &
MAIN_FRONTEND_PID=$!
echo -e "${GREEN}✓ Main Frontend started (PID: $MAIN_FRONTEND_PID)${NC}"

# Wait for main backend to be ready
echo -e "${YELLOW}Waiting for Main Backend to be ready...${NC}"
for i in {1..30}; do
  if curl -s http://localhost:5001/api/health > /dev/null 2>&1; then
    echo -e "${GREEN}✓ Main Backend is ready${NC}"
    break
  fi
  echo -n "."
  sleep 1
done

# Insurance Backend should be managed by systemd
echo -e "${YELLOW}Checking Insurance Backend (systemd service)...${NC}"
if systemctl is-active --quiet insurance-backend; then
  echo -e "${GREEN}✓ Insurance Backend is running${NC}"
else
  echo -e "${YELLOW}! Insurance Backend not active via systemd${NC}"
  echo -e "${YELLOW}  To start manually: sudo systemctl start insurance-backend${NC}"
fi

# Wait for frontend
echo -e "${YELLOW}Waiting for Main Frontend to be ready (this may take a minute)...${NC}"
for i in {1..60}; do
  if curl -s http://localhost:3000/ > /dev/null 2>&1; then
    echo -e "${GREEN}✓ Main Frontend is ready${NC}"
    break
  fi
  echo -n "."
  sleep 1
done

echo ""
echo "==========================="
echo -e "${GREEN}All services started!${NC}"
echo "==========================="
echo ""
echo "URLs:"
echo -e "  ${GREEN}Main App:${NC}             https://easyreminder.surbhi.net/"
echo -e "  ${GREEN}Insurance Portal:${NC}     https://easyreminder.surbhi.net/insurance/"
echo ""
echo "Logs:"
echo -e "  ${YELLOW}Main Backend:${NC}         tail -f /tmp/backend-5001.log"
echo -e "  ${YELLOW}Main Frontend:${NC}        tail -f /tmp/frontend.log"
echo -e "  ${YELLOW}Insurance Backend:${NC}    tail -f /tmp/insuranceportal-backend.log"
echo ""
echo "Nginx config:"
echo -e "  ${YELLOW}Main:${NC}                 /etc/nginx/sites-enabled/easyreminder.surbhi.net"
echo ""
