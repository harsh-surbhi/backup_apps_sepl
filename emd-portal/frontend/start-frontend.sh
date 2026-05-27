#!/bin/bash

# Easy Reminder Frontend Startup Script
# Starts the frontend with SPA routing configuration

cd /home/vikas/Desktop/easyreminder/frontend

# Ensure build directory and serve.json exist
if [ ! -d "build" ]; then
    echo "Error: build directory not found. Run 'npm run build' first."
    exit 1
fi

# Copy serve.json to build if it doesn't exist
if [ ! -f "build/serve.json" ]; then
    cp serve.json build/serve.json
fi

# Start serve with SPA configuration
nohup serve -c serve.json -s build -l 3000 > /tmp/frontend.log 2>&1 &

echo "Frontend started with PID $!"
echo "Logs available at /tmp/frontend.log"
