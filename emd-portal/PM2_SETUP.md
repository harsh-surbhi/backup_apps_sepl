# PM2 Process Management Setup

## Status: ✅ Running with PM2

All three backend services are now managed by PM2 for production reliability.

### Running Services

```
│ id │ name                 │ status    │ cpu    │ mem      │
├────┼──────────────────────┼───────────┼────────┼──────────┤
│ 0  │ main-backend         │ online    │ 0%     │ 88.1mb   │
│ 1  │ insurance-backend    │ online    │ 0%     │ 89.3mb   │
│ 2  │ billing-backend      │ online    │ 0%     │ 78.1mb   │
```

### Key Features Enabled

✅ **Auto-restart** - Services automatically restart if they crash
✅ **Memory limits** - 500MB max per service to prevent memory leaks
✅ **Cluster mode** - Load balancing across instances
✅ **Auto-startup** - Services restart on system reboot
✅ **Logging** - Separate error and output logs per service
✅ **Monitoring** - Real-time process monitoring via PM2

### Useful PM2 Commands

```bash
# View all services
pm2 status

# View logs (last 50 lines)
pm2 logs

# View specific service logs
pm2 logs insurance-backend
pm2 logs main-backend
pm2 logs billing-backend

# Real-time monitoring
pm2 monit

# Restart a service
pm2 restart insurance-backend
pm2 restart main-backend
pm2 restart billing-backend

# Stop all services
pm2 stop all

# Start all services
pm2 start pm2-ecosystem.config.js

# Reload services (zero downtime)
pm2 reload all

# Delete a service
pm2 delete service-name

# Save current state
pm2 save

# Resurrect saved state
pm2 resurrect
```

### Log Files

PM2 logs are stored at:
- Main Backend Error: `/tmp/pm2-main-backend-error.log`
- Main Backend Output: `/tmp/pm2-main-backend-out.log`
- Insurance Backend Error: `/tmp/pm2-insurance-backend-error.log`
- Insurance Backend Output: `/tmp/pm2-insurance-backend-out.log`
- Billing Backend Error: `/tmp/pm2-billing-backend-error.log`
- Billing Backend Output: `/tmp/pm2-billing-backend-out.log`

### Configuration File

`/home/vikas/Desktop/seplapps/pm2-ecosystem.config.js`

All services are configured with:
- NODE_ENV: production
- Auto-restart on crash
- Memory restart threshold: 500MB
- Cluster mode enabled
- Logging configured

### Web Dashboard (Optional)

To monitor services via web dashboard:
```bash
pm2 web
# Access at http://localhost:9615
```

### System Auto-Startup

PM2 is configured to auto-start on system reboot:
```bash
# Service: pm2-vikas.service
sudo systemctl status pm2-vikas
```

---

**Setup Date**: January 28, 2026  
**Total Managed Services**: 3  
**Status**: All services running ✅
