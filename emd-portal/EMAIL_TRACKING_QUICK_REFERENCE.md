# Email Error Tracking - Quick Reference

## New Features

### 1. Detailed Logging
Every email send is logged with timestamp, status, error details, and more.

**Log Format:**
```
📧 [TIMESTAMP] [EMAIL-LEVEL] Message { details }
```

### 2. Database Tracking
New table `email_delivery_log` stores all email activity for debugging.

### 3. Email Status API
Check delivery status of all emails for a task.

### 4. Retry API
Manually retry failed emails.

### 5. Enhanced API Responses
Task creation/update now include email notification status.

---

## Quick Troubleshooting

### Check Email Logs
```bash
pm2 logs easyreminder-backend | grep -i email
```

### Check Email Status for Task
```bash
curl -H "Authorization: Bearer TOKEN" \
  http://localhost:5001/api/tasks/{taskId}/email-status
```

### Retry Failed Emails
```bash
curl -X POST \
  -H "Authorization: Bearer TOKEN" \
  http://localhost:5001/api/tasks/{taskId}/retry-emails
```

### View Database Records
```bash
# View all email logs
mysql -u root -p tasktracker -e \
  "SELECT recipient_email, status, error_message FROM email_delivery_log LIMIT 10;"

# View failed emails
mysql -u root -p tasktracker -e \
  "SELECT task_id, recipient_email, error_message FROM email_delivery_log WHERE status='failed';"
```

---

## Common Errors & Solutions

| Error | Cause | Fix |
|-------|-------|-----|
| Invalid email format | Bad email address | Check frontend validation |
| Email client not initialized | Azure connection failed | Check connection string, restart |
| Connection timeout | Azure unreachable | Check network, verify endpoint |
| Unknown error | Unexpected issue | Check full error message in logs |

---

## Task Status Codes

### Creation Response
```json
{
  "id": 12345,
  "emailNotification": {
    "recipients": ["...@company.com"],
    "status": "queued",
    "note": "Email notifications queued for sending"
  }
}
```

### Email Status Response
```json
{
  "summary": {
    "total": 5,
    "sent": 4,
    "failed": 1,
    "pending": 0
  }
}
```

---

## Log Levels

- **📧 INFO**: Successful operations
- **⚠️ WARN**: Non-critical issues (invalid email, etc)
- **❌ ERROR**: Critical failures

---

## Daily Monitoring Commands

```bash
# Check success rate today
pm2 logs easyreminder-backend | grep "bulk email send completed"

# Count errors
pm2 logs easyreminder-backend | grep "EMAIL-ERROR" | wc -l

# Show all email activity
pm2 logs easyreminder-backend | grep "[EMAIL-"
```

---

## New API Endpoints

1. **GET /api/tasks/:id/email-status** - Check email delivery status
2. **POST /api/tasks/:id/retry-emails** - Retry failed emails

---

## For More Details

See: `EMAIL_TRACKING_AND_ERROR_HANDLING.md`

---

**Status**: ✅ Active
**Last Updated**: Feb 23, 2024
