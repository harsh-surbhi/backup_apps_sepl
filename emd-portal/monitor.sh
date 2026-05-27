#!/bin/bash

# Service monitoring and restart script for Easy Reminder

BACKEND_DIR="/home/vikas/Desktop/easyreminder/backend"
FRONTEND_DIR="/home/vikas/Desktop/easyreminder/frontend"
BACKEND_PORT="5001"
FRONTEND_PORT="3000"

echo "Easy Reminder Service Monitor - $(date)"
echo "======================================"

# Check backend
echo -n "Checking backend on port $BACKEND_PORT... "
if curl -s http://localhost:$BACKEND_PORT/health > /dev/null 2>&1; then
    echo "✓ Running"
else
    echo "✗ Down - Restarting..."
    pkill -f "node dist/index.js"
    cd $BACKEND_DIR && npm run build > /dev/null 2>&1
    node dist/index.js > backend.log 2>&1 &
    sleep 2
    if curl -s http://localhost:$BACKEND_PORT/health > /dev/null 2>&1; then
        echo "  ✓ Backend restarted successfully"
    else
        echo "  ✗ Failed to restart backend - check logs"
    fi
fi

# Check frontend
echo -n "Checking frontend on port $FRONTEND_PORT... "
if curl -s http://localhost:$FRONTEND_PORT > /dev/null 2>&1; then
    echo "✓ Running"
else
    echo "✗ Down - Restarting..."
    pkill -f "serve.*build"
    cd $FRONTEND_DIR
    npm run build > /dev/null 2>&1
    serve -s build -l $FRONTEND_PORT > frontend.log 2>&1 &
    sleep 2
    if curl -s http://localhost:$FRONTEND_PORT > /dev/null 2>&1; then
        echo "  ✓ Frontend restarted successfully"
    else
        echo "  ✗ Failed to restart frontend - check logs"
    fi
fi

echo ""
echo "Monitor check complete at $(date)"
