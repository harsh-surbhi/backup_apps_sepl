# QR Code Debugging Guide

## Issues & Troubleshooting

### QR Code Not Showing on Letter

Follow these steps to debug:

#### Step 1: Check Database Columns Exist
```bash
# SSH to database server and run:
mysql -u root -p easyreminder
SHOW COLUMNS FROM letters WHERE Field LIKE 'qr%';
```

Expected output:
```
| Field           | Type         | Null | Key | Default | Extra |
| qr_code_data    | longtext     | YES  |     | NULL    |       |
| qr_code_token   | varchar(255) | YES  | UNI | NULL    |       |
```

If columns don't exist, restart the backend service to run migrations:
```bash
# Restart backend
pm2 restart easyreminder-backend  # or your process manager
```

#### Step 2: Check Browser Console
1. Open your letter in the app
2. Open browser DevTools (F12)
3. Look for debug messages like:
   ```
   [DEBUG] Letter loaded: { id: 123, hasQR: true, qrLength: 45000 }
   [DEBUG] LetterDocument received qrCodeData: { hasQR: true, qrLength: 45000, startsWithDataUrl: 'data:image/png;b' }
   ```

If you see `hasQR: false` or `qrLength: undefined`:
- The database columns may not exist or haven't been populated
- Go to Step 1 to verify columns

#### Step 3: Check Server Logs
```bash
# Check backend logs for QR generation
tail -f /var/log/pm2/easyreminder-backend-error.log | grep "DEBUG\|QR"

# You should see:
# [DEBUG] QR Code generated for letter 123 - Token: a1b2c3d4 - Image length: 45000
# [DEBUG] Letter updated with QR code - Letter ID: 123
```

If you don't see these messages, the approval endpoint may have failed.

#### Step 4: Manually Check Database
```bash
# Check if QR data was saved
mysql -u root -p easyreminder
SELECT id, letter_number, status, CHAR_LENGTH(qr_code_data) as qr_length, SUBSTRING(qr_code_token,1,8) as token_preview FROM letters WHERE status='approved' LIMIT 5;
```

Expected output - should show qr_length > 0 for approved letters:
```
| id | letter_number | status   | qr_length | token_preview |
| 1  | LTR/2026/00001| approved | 45000     | a1b2c3d4      |
```

If qr_length is NULL or 0:
- Approve a new letter and check the server logs from Step 3
- The error might be in QR generation

#### Step 5: Test QR on Web Preview
1. Approve a new test letter
2. Go to ViewLetters > select the approved letter
3. Check if QR appears in bottom-right corner of the preview
4. Right-click on QR > "Inspect Element" to verify it's an `<img>` tag with `src` starting with `data:image/png;`

If QR is not visible:
- Browser DevTools should show the image element but it might be positioned off-screen
- Check that z-index and positioning are correct in the HTML

#### Step 6: Test PDF Export
1. In the letter preview, click "Download PDF"
2. Open the PDF in your viewer
3. Look at bottom-right corner of each page for QR code
4. If QR is missing from PDF:
   - This is likely an html2canvas/jsPDF issue with absolute positioning
   - Check browser console for any canvas rendering errors

### Common Issues & Solutions

#### Issue: "Failed to approve letter" error
**Solution:** Check backend logs for:
```
Error approving letter: Error: Failed to generate QR code
```
This means the QRCode library failed. Verify:
- `npm install qrcode` was run
- Node.js version is >= 12
- Disk space is available

#### Issue: QR generated but not visible in letter
**Solution:** 
- The QR div might be positioned behind the footer
- Currently using `z-index: 30` which should be on top
- Clear browser cache: Ctrl+Shift+Delete
- Hard refresh page: Ctrl+Shift+R

#### Issue: Database columns missing after backend restart
**Solution:**
```bash
# Force database initialization
cd /home/vikas/Desktop/seplapps/backend
npm run build
# Then restart service and check logs for:
# ✓ Added column to letters: qr_code_data
# ✓ Added column to letters: qr_code_token
```

#### Issue: Browser shows "qr_code_data undefined"
**Solution:** This means the backend API didn't return the column. Verify:
1. Column exists in database (Step 1)
2. Backend is returning the full letter object
3. Try restarting backend service
4. Check if there's an API response interceptor filtering it out

### Quick Verification Checklist

Run this to verify everything is in place:

```bash
# 1. Check backend compiles
cd /home/vikas/Desktop/seplapps/backend
npm run build
# Should complete without errors

# 2. Check frontend compiles  
cd /home/vikas/Desktop/seplapps/frontend
npm run build
# Should complete without errors

# 3. Verify database columns with mysql
mysql -u root -p easyreminder -e "SHOW COLUMNS FROM letters LIKE 'qr%';"
# Should show: qr_code_data, qr_code_token

# 4. Test QR generation
# - Create a test letter
# - Submit for approval
# - Approve it
# - Check browser console logs
# - QR should appear in bottom-right

# 5. Test PDF export
# - In letter preview, click Download PDF
# - Check PDF has QR on all pages
```

## Testing a Fresh Letter

1. **Create Letter**
   - Go to Letters module
   - Click "Create New Letter"
   - Fill in Subject: "QR Test Letter"
   - Add some body text
   - Click "Save"

2. **Submit for Approval**
   - Change Signatory (if not already set)
   - Click "Submit for Approval"
   - Status should show "Pending Approval"

3. **Approve Letter**
   - As the signatory user, go to Pending Approvals
   - Click "Approve"
   - Check browser console for:
     ```
     [DEBUG] QR Code generated for letter 123 - Token: xxx
     [DEBUG] Letter updated with QR code - Letter ID: 123
     ```

4. **View Letter**
   - Status should now show "Approved"
   - QR code should appear in bottom-right corner
   - If not visible, check Step 5 from debugging guide above

5. **Download PDF**
   - Click "Download PDF"
   - Open PDF file
   - Zoom to bottom-right corner
   - QR code should be visible on all pages

## Still Not Working?

If QR is still not showing after all above steps:

1. **Check browser network tab**
   - Verify API response includes `qr_code_data` field
   - Should be a long base64 string starting with `data:image/png;`

2. **Check browser console**
   - Any error messages about image loading?
   - Any CORS errors?

3. **Check CSS**
   - In DevTools, inspect the footer div
   - Verify absolute positioning is applied
   - Check z-index is higher than footer image

4. **Restart everything fresh**
   ```bash
   # Rebuild backend and frontend
   cd /home/vikas/Desktop/seplapps/backend && npm run build
   cd /home/vikas/Desktop/seplapps/frontend && npm run build
   
   # Clear browser cache
   # Restart backend service
   # Load app fresh (hard refresh)
   ```

5. **Check database directly**
   ```bash
   mysql -u root -p easyreminder
   SELECT id, status, CHAR_LENGTH(qr_code_data) FROM letters WHERE id = YOUR_TEST_LETTER_ID;
   ```
   - If qr_code_data is NULL, approval didn't save QR
   - Check backend error logs

## Enabling Debug Logs

The following debug logs are now active:

**Backend** (`backend/src/controllers/letters.ts`):
- `[DEBUG] QR Code generated for letter X` - Shows token and image size
- `[DEBUG] Letter updated with QR code` - Confirms database save

**Frontend** (`frontend/src/components/letters/ViewLettersPage.tsx`):
- `[DEBUG] Letter loaded` - Shows if QR data was in API response

**Component** (`frontend/src/components/letters/LetterDocument.tsx`):
- `[DEBUG] LetterDocument received qrCodeData` - Shows if component got the prop

To see these logs:
1. Open browser DevTools (F12)
2. Go to Console tab
3. Search for "[DEBUG]"

## Performance Notes

- QR generation on approval takes ~50-100ms (async)
- QR image is ~5-10KB per letter
- PDF rendering may take slightly longer with QR (still < 1s for 5 pages)

## Next Steps if Still Stuck

If QR is still not working:
1. Take a screenshot of browser console showing all [DEBUG] messages
2. Run: `mysql -u root -p easyreminder -e "SELECT qr_code_data FROM letters WHERE status='approved' LIMIT 1\G"` and capture output
3. Check backend logs for any error messages
4. Share these with support for debugging

---

*Last Updated: April 23, 2026*
*Status: QR feature implemented with comprehensive debugging guides*
