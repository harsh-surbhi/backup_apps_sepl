#!/bin/bash

# Script to start all EasyReminder, Insurance Portal, and other services

set -e

echo "==========================="
echo "Starting All Services"
echo "==========================="

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

BASE_DIR="/home/vikas/Desktop/seplapps"

# Kill any existing node processes (except VS Code)
echo -e "${YELLOW}Stopping any existing services...${NC}"
pkill -9 -f "node.*dist/index.js" 2>/dev/null || true
pkill -9 -f "node.*server.js" 2>/dev/null || true
sleep 2

# Start Main Backend (EasyReminder)
echo -e "${YELLOW}Starting Main Backend (port 5001)...${NC}"
cd "$BASE_DIR/backend"
nohup node dist/index.js > /tmp/main-backend.log 2>&1 &
MAIN_BACKEND_PID=$!
echo -e "${GREEN}✓ Main Backend started (PID: $MAIN_BACKEND_PID)${NC}"

# Wait for main backend to be ready
echo -e "${YELLOW}Waiting for Main Backend to be ready...${NC}"
for i in {1..30}; do
  if curl -s http://localhost:5001/api/admin/status 2>/dev/null | grep -q "error\|data" > /dev/null 2>&1; then
    echo -e "${GREEN}✓ Main Backend is ready${NC}"
    break
  fi
  if [ $i -eq 30 ]; then
    echo -e "${RED}✗ Main Backend failed to start${NC}"
    exit 1
  fi
  echo -n "."
  sleep 1
done

# Start Insurance Portal Backend
echo -e "${YELLOW}Starting Insurance Portal Backend (port 5002)...${NC}"
cd "$BASE_DIR/insuranceportal/backend"
nohup node server.js > /tmp/insurance-backend.log 2>&1 &
INSURANCE_BACKEND_PID=$!
echo -e "${GREEN}✓ Insurance Portal Backend started (PID: $INSURANCE_BACKEND_PID)${NC}"

# Wait for insurance backend to be ready
echo -e "${YELLOW}Waiting for Insurance Portal Backend to be ready...${NC}"
for i in {1..30}; do
  if curl -s http://localhost:5002/api/health 2>/dev/null | grep -q "status\|error" > /dev/null 2>&1; then
    echo -e "${GREEN}✓ Insurance Portal Backend is ready${NC}"
    break
  fi
  if [ $i -eq 30 ]; then
    echo -e "${RED}✗ Insurance Portal Backend failed to start${NC}"
    exit 1
  fi
  echo -n "."
  sleep 1
done

echo ""
echo "==========================="
echo "All Services Started!"
echo "==========================="
echo -e "${GREEN}✓ Main Backend (port 5001)${NC}"
echo -e "${GREEN}✓ Insurance Portal Backend (port 5002)${NC}"
echo ""
echo "Access the application at:"
echo "  - Main App: https://apps.surbhi.net"
echo "  - Insurance Portal: https://apps.surbhi.net/insurance/"
echo ""
echo "Logs available at:"
echo "  - Main Backend: /tmp/main-backend.log"
echo "  - Insurance Backend: /tmp/insurance-backend.log"
echo ""
