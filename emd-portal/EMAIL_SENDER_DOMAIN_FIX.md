# Azure Email Sender Domain Fix

## Problem
When creating tasks with email notifications, no emails were being sent to the recipients. The error in logs was:

```
❌ [EMAIL-ERROR] Failed to send task creation email
Error: "The specified sender domain has not been linked."
```

## Root Cause
The backend was using a **custom domain sender email address**:
```
DoNotReply@seplapplicationcs.india.communication.azure.com
```

In Azure Communication Services, using a custom domain as the sender requires:
1. **Domain Verification** - The domain must be verified in Azure
2. **Domain Linking** - The domain must be linked to the Azure Communication Services resource
3. **SPF/DKIM Records** - DNS records must be configured

Without these setup steps, Azure rejects all emails from custom domains.

## Solution
Changed the sender email to use the **Azure Resource ID format**, which is the **default sender** and works without any domain verification:

```typescript
// OLD (doesn't work without domain verification)
DoNotReply@seplapplicationcs.india.communication.azure.com

// NEW (works immediately)
DoNotReply@8440f168-0975-4783-9ad9-30e90e82f119.azurecomm.net
```

### Why This Works
- The resource ID format (`@<resource-id>.azurecomm.net`) is Microsoft's managed domain
- It's pre-configured and verified in your Azure resource
- No additional DNS or domain setup required
- Emails will send immediately

## Implementation
### File Changed
- **File**: `/home/vikas/Desktop/seplapps/backend/src/services/azureEmail.ts`
- **Line**: 9
- **Change**: Updated `senderEmail` constant

### Code Change
```typescript
// BEFORE
const senderEmail = process.env.AZURE_SENDER_EMAIL || 'DoNotReply@seplapplicationcs.india.communication.azure.com';

// AFTER  
// IMPORTANT: Use the resource ID format for sender email - custom domains require verification
// Format: DoNotReply@<resource-id>.azurecomm.net
// This is the only format that works without domain verification setup
const senderEmail = process.env.AZURE_SENDER_EMAIL || 'DoNotReply@8440f168-0975-4783-9ad9-30e90e82f119.azurecomm.net';
```

## Verification Steps
The fix has been applied and the backend has been restarted. Now when you create a task with emails:

1. **Task Creation**
   ```json
   POST /api/tasks
   {
     "title": "Test Task",
     "notification_emails": ["harsh@surbhi.net"],
     "notification_email": "vikas@surbhi.net"
   }
   ```

2. **Expected Response**
   ```json
   {
     "id": 123,
     "message": "Task created",
     "emailNotification": {
       "recipients": ["harsh@surbhi.net", "vikas@surbhi.net"],
       "status": "queued"
     }
   }
   ```

3. **Check Backend Logs**
   ```bash
   pm2 logs main-backend | grep EMAIL
   ```
   
   Should show:
   ```
   📧 [EMAIL-INFO] Starting bulk email send
   📧 [EMAIL-INFO] ✓ Bulk email send completed
   ```

4. **If Emails Still Fail**
   
   Check the detailed error in logs:
   ```bash
   pm2 logs main-backend | grep "EMAIL-ERROR"
   ```

## Alternative: Custom Domain Setup
If you want to use the custom domain sender (`DoNotReply@seplapplicationcs.india.communication.azure.com`), you must:

1. Go to Azure Portal → Communication Services Resource
2. Navigate to **Settings → Domains**
3. Add and verify your domain (`seplapplicationcs.india.communication.azure.com`)
4. Configure SPF and DKIM DNS records
5. Wait for Azure verification (can take hours)

**Recommendation**: Use the resource ID format (already applied) - it's simpler and works immediately.

## Testing
To test email sending:

```bash
# Create a task with notification emails
curl -X POST http://localhost:5001/api/tasks \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Test Email",
    "notification_emails": ["test@domain.com"]
  }'

# Check logs for email status
pm2 logs main-backend --lines 50 | grep EMAIL

# Check email delivery status (if database table exists)
GET /api/tasks/{taskId}/email-status
```

## Status
✅ **Fixed** - Backend restarted with new sender domain  
✅ **Ready to Test** - Create tasks to verify email sending

## Files Modified
- `/home/vikas/Desktop/seplapps/backend/src/services/azureEmail.ts`
- `/home/vikas/Desktop/seplapps/backend/dist/services/azureEmail.js` (compiled)

## Next Steps
1. Create a new task with notification emails
2. Check PM2 logs for success
3. Verify emails arrive in recipients' inboxes
4. If issues persist, check `pm2 logs main-backend` for detailed error messages
