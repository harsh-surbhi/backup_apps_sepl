# Production QR Code Testing Checklist

## Pre-Test Verification ✅

- [x] Backend restarted and running (PID: 516251)
- [x] Frontend restarted and running (PID: 516656)
- [x] Database columns created (qr_code_data, qr_code_token)
- [x] Access logs table exists
- [x] No critical errors in backend logs

## Test Scenario 1: Create & Approve Test Letter

### Steps:
1. [ ] Login to production app
2. [ ] Navigate to Letters module
3. [ ] Click "Create New Letter"
4. [ ] Fill fields:
   - Subject: "QR Code Production Test - April 23"
   - Body: "Testing QR code functionality in production"
   - Letter Date: Today
   - Department: General
5. [ ] Click "Save" and verify letter created (draft status)
6. [ ] Select a signatory user
7. [ ] Click "Submit for Approval"
8. [ ] Verify status changed to "Pending Approval"

### Expected Result:
- ✅ Letter saved as draft
- ✅ Status changed to pending approval
- ✅ Signatory assigned

---

## Test Scenario 2: Approve Letter & Verify QR Generation

### Steps:
1. [ ] **Switch to signatory user account** (different user)
2. [ ] Go to "Pending Approvals" section
3. [ ] Find the test letter
4. [ ] Click "Approve" button
5. [ ] Check browser console (F12 > Console tab) for debug messages:
   ```
   [DEBUG] QR Code generated for letter X - Token: xxx
   [DEBUG] Letter updated with QR code - Letter ID: X
   ```

### Expected Result:
- ✅ Letter status changed to "Approved"
- ✅ Console shows QR generation debug messages
- ✅ No errors in console

### If Not Working:
- [ ] Check backend logs: `pm2 logs easyreminder-backend | tail -20`
- [ ] Verify database: `mysql -u root -proot easyreminder -e "SELECT qr_code_data FROM letters WHERE id=X;"`
- [ ] Clear browser cache (Ctrl+Shift+Delete) and refresh

---

## Test Scenario 3: View Letter & Check QR Display

### Steps:
1. [ ] Go back to original user account
2. [ ] Go to "View Letters"
3. [ ] Filter by "Approved" status
4. [ ] Find the test letter and click to open
5. [ ] Look at the bottom-right corner of the letter preview

### Expected Result:
- ✅ QR code visible in bottom-right corner
- ✅ QR code is inside a white box with border
- ✅ QR code approximately 100×100px in size
- ✅ Visible on all pages if multi-page letter

### If QR Not Visible:
- [ ] Right-click on letter area > Inspect Element
- [ ] Check console for errors: `[DEBUG] LetterDocument received qrCodeData`
- [ ] Try hard refresh: Ctrl+Shift+R
- [ ] Check database QR size: `mysql -u root -proot easyreminder -e "SELECT id, CHAR_LENGTH(qr_code_data) FROM letters WHERE id=X;"`

---

## Test Scenario 4: Download PDF & Verify QR in PDF

### Steps:
1. [ ] While viewing the approved letter
2. [ ] Click "Download PDF" button
3. [ ] Wait for download to complete
4. [ ] Open PDF file in viewer (Adobe Reader, Preview, etc.)
5. [ ] Go to last page
6. [ ] Look at bottom-right corner

### Expected Result:
- ✅ PDF contains all letter pages
- ✅ QR code visible in bottom-right corner of each page
- ✅ QR code scannable with mobile device camera

### If QR Missing from PDF:
- [ ] Check browser console for errors during PDF generation
- [ ] Verify canvas rendering completed: look for "Exporting..." messages
- [ ] Try downloading again
- [ ] Check file size is > 50KB (should include QR images)

---

## Test Scenario 5: Scan QR Code

### Steps:
1. [ ] Use mobile device camera or QR scanner app
2. [ ] Point at QR code in PDF or on screen
3. [ ] Scan the QR code
4. [ ] Tap the notification/link that appears

### Expected Result:
- ✅ Browser opens to `https://yourdomain.com/qr-letter/{token}`
- ✅ Letter displays with security indicators
- ✅ Blue banner shows "Secure Access Verified"
- ✅ Lock icons visible throughout page

### If Scan Fails:
- [ ] Check QR code quality in PDF (should be clear black & white)
- [ ] Try zooming in on QR in PDF first
- [ ] Manually visit URL: `https://yourdomain.com/qr-letter/[TOKEN]`
  - Find token from database: `SELECT qr_code_token FROM letters WHERE id=X;`

---

## Test Scenario 6: Verify Access Logging

### Steps:
1. [ ] From QR access page, note the access
2. [ ] Check backend logs for access logging
3. [ ] Query database for access logs:
   ```bash
   mysql -u root -proot easyreminder
   SELECT * FROM letter_access_logs 
   WHERE letter_id=X AND access_type='qr_scan' 
   ORDER BY accessed_at DESC LIMIT 5;
   ```

### Expected Result:
- ✅ Entry created in letter_access_logs
- ✅ IP address recorded
- ✅ User agent recorded
- ✅ Access timestamp recorded
- ✅ access_type = 'qr_scan'

### If Logs Missing:
- [ ] Check backend logs for errors during access logging
- [ ] Verify table exists: `SHOW TABLES LIKE 'letter_access_logs';`
- [ ] Check letter_id is correct

---

## Test Scenario 7: PDF Download from QR Access Page

### Steps:
1. [ ] Access letter via QR (follow Test Scenario 5)
2. [ ] Click "Download PDF" on QR access page
3. [ ] Open downloaded PDF

### Expected Result:
- ✅ PDF downloads successfully
- ✅ PDF contains letter content with QR code
- ✅ File size reasonable (50-100KB for typical letter)

### If Download Fails:
- [ ] Check browser console for JavaScript errors
- [ ] Check backend logs for API errors
- [ ] Verify permissions allow PDF generation

---

## Performance Checks

- [ ] QR generation time: Should be < 5 seconds from approval click
- [ ] PDF download time: Should be < 10 seconds
- [ ] QR access page load: Should be < 2 seconds
- [ ] Database queries responsive (< 1 second)

### Monitor:
```bash
# Watch backend performance
pm2 logs easyreminder-backend

# Check database size growth
mysql -u root -proot easyreminder -e \
  "SELECT table_name, ROUND(((data_length + index_length) / 1024 / 1024), 2) AS size_mb 
   FROM information_schema.tables 
   WHERE table_schema='easyreminder' 
   ORDER BY size_mb DESC;"
```

---

## Post-Testing Verification

### Database State:
```bash
# 1. Check approved letters have QR codes
mysql -u root -proot easyreminder -e \
  "SELECT COUNT(*) as approved_with_qr 
   FROM letters 
   WHERE status='approved' AND qr_code_data IS NOT NULL;"

# 2. Check access logs are being recorded
mysql -u root -proot easyreminder -e \
  "SELECT access_type, COUNT(*) as count 
   FROM letter_access_logs 
   GROUP BY access_type;"

# 3. Verify token uniqueness
mysql -u root -proot easyreminder -e \
  "SELECT COUNT(DISTINCT qr_code_token) as unique_tokens, COUNT(*) as total_tokens 
   FROM letters 
   WHERE qr_code_token IS NOT NULL;"
```

### Expected:
- ✅ All approved test letters have qr_code_data populated
- ✅ Access logs showing QR scans
- ✅ Tokens are unique

---

## Issues Found & Resolution

| Issue | Status | Resolution |
|-------|--------|-----------|
| QR not showing | [ ] | Clear cache, hard refresh, check logs |
| PDF missing QR | [ ] | Check canvas rendering, try again |
| Access logs empty | [ ] | Verify table exists, check backend logs |
| Slow performance | [ ] | Check database indexes, restart services |
| Other: _________ | [ ] | See QR_CODE_DEBUGGING_GUIDE.md |

---

## Sign-Off

- **Tested By:** _______________
- **Date:** _______________
- **All Tests Passed:** [ ] YES  [ ] NO
- **Issues Found:** _______________
- **Ready for Production Use:** [ ] YES  [ ] NO

---

## Next Actions

- [ ] Inform team of QR feature availability
- [ ] Update documentation for end users
- [ ] Monitor for any issues over next 24 hours
- [ ] Set up analytics dashboard (optional enhancement)
- [ ] Schedule follow-up testing with end users

---

*Testing Guide Created: April 23, 2026*
*Production Deployment Status: Awaiting Test Results*
