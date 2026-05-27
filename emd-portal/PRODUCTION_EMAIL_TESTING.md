# Production Email Testing Guide

## ✅ Status
Your production site **https://apps.surbhi.net** is now properly configured to send emails via Azure Communication Services.

## How to Test Email Sending

### Step 1: Login to Your Production Site
1. Navigate to: **https://apps.surbhi.net/?page=tasks**
2. Login with your credentials

### Step 2: Create a Test Task with Email Notifications
1. Click **"Create Task"** or **"New Task"**
2. Fill in the task details:
   - **Title**: "Test Email - $(date)"
   - **Description**: "Testing email notifications"
   - **Due Date**: Pick a date (e.g., 2026-02-25)
   - **Notification Emails**: Enter email addresses to notify
     - Example: `harsh@surbhi.net`, `vikas@surbhi.net`
   - **Severity**: "Medium"
   - **Notify**: Enable (toggle ON)

3. Click **"Create"** or **"Save"**

### Step 3: Check if Emails Were Sent
The system will:
1. ✅ Create the task
2. ✅ Queue emails for sending (shown in response)
3. ✅ Send emails asynchronously to recipients

### Step 4: Verify Email Delivery
Check your email inbox for an email like:

**Subject**: `New Task Created: [Task Title]`

**From**: `DoNotReply@8440f168-0975-4783-9ad9-30e90e82f119.azurecomm.net`

**Content**: Professional HTML email with task details

---

## Backend Configuration

### API Endpoint
- **URL**: `https://apps.surbhi.net/api/tasks`
- **Method**: `POST`
- **Authentication**: Required (Bearer token)

### Request Format
```json
{
  "title": "Test Task",
  "description": "Testing email delivery",
  "due_at": "2026-02-25T23:59",
  "notify": true,
  "frequency": "once",
  "notification_email": "primary@domain.com",
  "notification_emails": ["user1@domain.com", "user2@domain.com"],
  "severity": "Medium"
}
```

### Response Format
```json
{
  "id": 12345,
  "message": "Task created",
  "emailNotification": {
    "recipients": ["user1@domain.com", "user2@domain.com"],
    "status": "queued",
    "note": "Email notifications queued for sending"
  }
}
```

---

## Email Service Details

### Sender Configuration
- **Service**: Azure Communication Services
- **Sender Email**: `DoNotReply@8440f168-0975-4783-9ad9-30e90e82f119.azurecomm.net`
- **Resource**: seplapplicationcs (India region)
- **Status**: ✅ Active and verified

### Email Types Sent
1. **Task Created** - Sent to `notification_emails` array
2. **Task Assigned** - Sent when collaborators are added
3. **Task Updated** - Sent when task changes (configurable)

### Email Content
Each email includes:
- Task title and description
- Due date and severity
- Created by / Assigned by user
- Action buttons (if configured)
- Professional HTML formatting

---

## Testing Checklist

- [ ] Create task with single notification email
  - [ ] Email received in inbox
  - [ ] Subject line shows task title
  - [ ] Email formatted properly

- [ ] Create task with multiple notification emails
  - [ ] All recipients get the email
  - [ ] No emails rejected

- [ ] Test with invalid email format
  - [ ] System rejects invalid emails
  - [ ] Shows error or warning

- [ ] Check backend logs
  ```bash
  pm2 logs main-backend | grep EMAIL
  ```
  - [ ] Should show `EMAIL-INFO` for successful sends
  - [ ] Should show `EMAIL-ERROR` for failures

---

## Troubleshooting

### Emails Not Received

1. **Check Spam Folder**
   - Azure emails might go to spam initially
   - Mark as "Not Spam" to whitelist sender

2. **Check Backend Logs**
   ```bash
   pm2 logs main-backend --lines 100 | grep -i "email"
   ```
   
   Look for patterns:
   - ✅ `EMAIL-INFO` ✓ Task creation email sent successfully
   - ❌ `EMAIL-ERROR` Failed to send task creation email

3. **Verify Email Address Format**
   - Must be valid: `user@domain.com`
   - No spaces or special characters
   - Must be actual email address

4. **Check Azure Service Health**
   - Visit Azure Portal
   - Navigate to Communication Services
   - Check resource status

### Email Takes Too Long

- Emails are sent **asynchronously**
- May take 5-30 seconds to arrive
- Check logs to confirm send was initiated

### Wrong Sender Email

- If emails show different sender, backend wasn't restarted
- Run: `pm2 restart main-backend`
- Verify logs show correct initialization

---

## Production Architecture

```
https://apps.surbhi.net (Your Domain)
           ↓
   Nginx Reverse Proxy
  (Port 443 / SSL TLS)
           ↓
   /api/* → localhost:5001
           ↓
   main-backend (Node.js)
   src/services/azureEmail.ts
           ↓
   Azure Communication Services
           ↓
   SMTP → Email Provider
           ↓
   Recipient Inbox
```

---

## API Usage Examples

### Using cURL
```bash
# Create task with email notifications
curl -X POST https://apps.surbhi.net/api/tasks \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Urgent Task",
    "description": "This is a test task",
    "due_at": "2026-02-25T18:00",
    "notification_emails": ["user@domain.com"],
    "severity": "High",
    "notify": true
  }'
```

### Using JavaScript/Frontend
```javascript
const response = await fetch('https://apps.surbhi.net/api/tasks', {
  method: 'POST',
  headers: {
    'Authorization': `Bearer ${jwtToken}`,
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    title: 'New Task',
    notification_emails: ['recipient@domain.com'],
    due_at: '2026-02-25T23:59',
    notify: true
  })
});

const data = await response.json();
console.log('Task created:', data.id);
console.log('Email status:', data.emailNotification.status);
```

---

## Monitoring & Maintenance

### Daily Checks
```bash
# Check service status
pm2 list

# View recent email activity
pm2 logs main-backend --lines 50 | grep EMAIL

# Check error count
pm2 logs main-backend | grep EMAIL-ERROR | wc -l
```

### Weekly Maintenance
- Monitor email delivery success rate
- Check for recurring errors
- Review Azure billing

### Performance Metrics
- Email send latency: <5 seconds
- Success rate: >95%
- Error recovery: Automatic retry (max 3 attempts)

---

## Additional Resources

- [Azure Communication Services Docs](https://learn.microsoft.com/en-us/azure/communication-services/)
- [Email Delivery Tracking](./EMAIL_TRACKING_AND_ERROR_HANDLING.md)
- [Sender Domain Configuration](./EMAIL_SENDER_DOMAIN_FIX.md)
- [Backend API Documentation](./API_DOCUMENTATION.md)

---

## Support

If emails are not being sent:

1. **Check logs**: `pm2 logs main-backend | grep EMAIL`
2. **Verify domain**: Sender should be `DoNotReply@8440f168-0975-4783-9ad9-30e90e82f119.azurecomm.net`
3. **Restart backend**: `pm2 restart main-backend`
4. **Check Azure**: Verify Azure Communication Services resource is healthy

---

**Last Updated**: February 23, 2026  
**Status**: ✅ Production Ready  
**Email Service**: ✅ Active  
**Domain**: ✅ apps.surbhi.net  
