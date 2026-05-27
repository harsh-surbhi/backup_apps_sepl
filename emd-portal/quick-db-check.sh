#!/bin/bash
# Check current statuses - connect via localhost socket without password
mysql -u root easyreminder -e "SELECT 'EMD STATUS CHECK:'; SELECT DISTINCT status FROM emd; SELECT 'EPBG STATUS CHECK:'; SELECT DISTINCT status FROM epbg;" 2>/dev/null || echo "MySQL connection failed, trying alternate method..."
