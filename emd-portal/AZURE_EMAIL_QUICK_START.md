# Azure Email Notifications - Quick Reference

## ✅ What's Implemented

Email notifications are automatically sent when:

1. **New Task Created** → All assigned users receive "New Task Created" email
2. **User Added to Task** → New assignee receives "Task Assigned to You" email

## 📧 Email Recipients

Emails are sent to users specified in:
- `notification_email` - Single recipient (string)
- `notification_emails` - Multiple recipients (array)

## 🔧 How to Use

### Create a Task with Email Notification
```javascript
// Frontend API call
await fetch('/api/tasks', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    title: 'Review Documentation',
    description: 'Please review the API docs',
    due_at: '2024-02-25T18:00:00Z',
    severity: 'High',
    notification_email: 'user@company.com',  // Single user
    notification_emails: ['user1@company.com', 'user2@company.com']  // Multiple users
  })
});
```

### Update Task & Assign to New Users
```javascript
// When adding new users to notification_emails
await fetch(`/api/tasks/${taskId}`, {
  method: 'PUT',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    notification_emails: ['existing@company.com', 'newuser@company.com']
  })
});
// Only 'newuser@company.com' receives assignment email (not existing user)
```

## 📨 Email Details

### Task Created Email
- **From**: DoNotReply@seplapplicationcs.india.communication.azure.com
- **Subject**: New Task Created: [Task Title]
- **Content**: Task details with green header

### Task Assigned Email
- **From**: DoNotReply@seplapplicationcs.india.communication.azure.com
- **Subject**: Task Assigned to You: [Task Title]
- **Content**: Task details with blue header and action required message

## ⚙️ Backend Configuration

**No action needed!** Everything is pre-configured:
- Azure SDK: `@azure/communication-email` ✅ Installed
- Connection: Using provided connection string ✅
- Service: Initialized on startup ✅
- Status: `pm2 status` shows `easyreminder-backend` online ✅

## 🔍 Verify Email Service

Check if emails are being sent:
```bash
# View backend logs
pm2 logs easyreminder-backend | grep -i email

# Look for these messages:
# ✓ Azure Communication Services email initialized
# ✓ Task created email sent to user@company.com
# Successfully sent task creation emails to X/Y recipients
```

## 🚨 Troubleshooting

### Emails Not Sending?

1. **Check backend is running**
   ```bash
   pm2 status
   # easyreminder-backend should show "online"
   ```

2. **Check for errors**
   ```bash
   pm2 logs easyreminder-backend | tail -50
   ```

3. **Verify email format**
   - Must be valid email: `user@company.com`
   - Duplicates are auto-removed
   - Empty strings are ignored

4. **Test manually**
   ```bash
   # Create a test task
   curl -X POST http://localhost:5001/api/tasks \
     -H "Authorization: Bearer YOUR_TOKEN" \
     -H "Content-Type: application/json" \
     -d '{
       "title": "Test",
       "due_at": "2024-02-25T18:00:00Z",
       "notification_email": "your-email@company.com"
     }'
   ```

## 📊 Email Content Includes

- ✅ Task Title
- ✅ Task Description (if provided)
- ✅ Due Date & Time
- ✅ Severity Level (High/Medium/Low)
- ✅ Created timestamp
- ✅ Professional HTML formatting

## 🎨 Severity Color Coding

- **High**: 🔴 Red (#f44336)
- **Medium**: 🟠 Orange (#ff9800)
- **Low**: 🟢 Green (#8bc34a)

## 📱 Email Compatibility

- ✅ Desktop email clients (Outlook, Gmail, etc.)
- ✅ Mobile email apps (iPhone Mail, Gmail app, etc.)
- ✅ Plain text fallback for basic clients
- ✅ Responsive design

## 🔐 Security

- Connection string stored securely
- Email addresses validated before sending
- Azure HTTPS endpoint only
- Professional sender address (no-reply format)

## 📈 Performance

- **Non-blocking**: Emails sent in background
- **Task creation**: Still completes in < 100ms
- **Bulk sending**: Efficient for multiple recipients
- **Deduplication**: Automatic duplicate removal

## ✨ Key Features

1. **Automatic**: No manual configuration needed
2. **Smart**: Only sends to newly assigned users on updates
3. **Formatted**: Beautiful HTML emails with proper branding
4. **Reliable**: Error handling and logging
5. **Fast**: Non-blocking async execution

## 📞 Support

For issues:
1. Check PM2 logs: `pm2 logs easyreminder-backend`
2. Verify Azure credentials are correct
3. Test email validity
4. Check Azure portal for quota usage

---

**Status**: ✅ Ready to Use
**Backend**: Running on port 5001
**Service**: Azure Communication Services Active
