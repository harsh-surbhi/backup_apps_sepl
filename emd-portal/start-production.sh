#!/bin/bash

# Production Deployment Script for apps.surbhi.net
# Starts all backend services

set -e

echo "==========================="
echo "Starting All Services"
echo "==========================="

# Colors
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

# Kill any existing Node.js processes on our ports
echo -e "${YELLOW}Stopping any existing services...${NC}"
sudo pkill -f "node.*5001" || true
sudo pkill -f "node.*5002" || true
sudo pkill -f "node.*5003" || true
sleep 2

# Start Main Backend (port 5001)
echo -e "${YELLOW}Starting Main Backend (port 5001)...${NC}"
cd /home/vikas/Desktop/seplapps/backend
nohup node dist/index.js > /tmp/backend-5001.log 2>&1 &
MAIN_PID=$!
echo -e "${GREEN}✓ Main Backend started (PID: $MAIN_PID)${NC}"

# Start Insurance Portal Backend (port 5002)
echo -e "${YELLOW}Starting Insurance Portal Backend (port 5002)...${NC}"
cd /home/vikas/Desktop/seplapps/insuranceportal/backend
nohup node server.js > /tmp/insurance-backend-5002.log 2>&1 &
INSURANCE_PID=$!
echo -e "${GREEN}✓ Insurance Backend started (PID: $INSURANCE_PID)${NC}"

# Start Billing Portal Backend (port 5003)
echo -e "${YELLOW}Starting Billing Portal Backend (port 5003)...${NC}"
cd /home/vikas/Desktop/seplapps/billingportal/backend
nohup node dist/index.js > /tmp/billing-backend-5003.log 2>&1 &
BILLING_PID=$!
echo -e "${GREEN}✓ Billing Backend started (PID: $BILLING_PID)${NC}"

# Wait for services to start
echo -e "${YELLOW}Waiting for services to initialize...${NC}"
sleep 5

# Check if services are running
echo ""
echo "==========================="
echo -e "${GREEN}Service Status${NC}"
echo "==========================="
ps aux | grep "node.*dist/index.js\|node.*server.js" | grep -v grep || echo "No services found!"

echo ""
echo "==========================="
echo -e "${GREEN}All services started!${NC}"
echo "==========================="
echo ""
echo "Access URLs:"
echo -e "  ${GREEN}Main App:${NC}             https://apps.surbhi.net/"
echo -e "  ${GREEN}Insurance Portal:${NC}     https://apps.surbhi.net/insurance/"
echo -e "  ${GREEN}Billing Portal:${NC}       https://apps.surbhi.net/billing/"
echo ""
echo "API Endpoints:"
echo -e "  ${GREEN}Main API:${NC}             https://apps.surbhi.net/api/"
echo -e "  ${GREEN}Insurance API:${NC}        https://apps.surbhi.net/insurance-api/"
echo -e "  ${GREEN}Billing API:${NC}          https://apps.surbhi.net/billing-api/"
echo ""
echo "Logs:"
echo -e "  ${YELLOW}Main Backend:${NC}         tail -f /tmp/backend-5001.log"
echo -e "  ${YELLOW}Insurance Backend:${NC}    tail -f /tmp/insurance-backend-5002.log"
echo -e "  ${YELLOW}Billing Backend:${NC}      tail -f /tmp/billing-backend-5003.log"
echo ""
echo "SSL Certificate expires: April 28, 2026"
echo ""
