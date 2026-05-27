#!/bin/bash

echo "Applying nginx configuration for insurance portal integration..."

# Copy the updated config
sudo cp /home/vikas/Desktop/easyreminder/nginx-easyreminder-updated.conf /etc/nginx/sites-available/easyreminder.surbhi.net

# Test nginx configuration
echo "Testing nginx configuration..."
sudo nginx -t

if [ $? -eq 0 ]; then
    echo "Configuration test passed. Reloading nginx..."
    sudo systemctl reload nginx
    echo "✓ Nginx reloaded successfully"
    echo ""
    echo "Insurance portal is now accessible at:"
    echo "https://easyreminder.surbhi.net/insuranceportal"
else
    echo "✗ Configuration test failed. Please check the errors above."
    exit 1
fi
