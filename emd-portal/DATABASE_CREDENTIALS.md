# Database Credentials & Configuration

## Production Database

### Main Database (easyreminder)
- **Host**: localhost
- **Database**: easyreminder
- **User**: root
- **Password**: root
- **Port**: 3306 (default)
- **Connection String**: 
  ```bash
  mysql -u root -proot easyreminder
  ```

### Connection Examples

#### CLI Connection
```bash
mysql -u root -proot easyreminder
```

#### Execute SQL File
```bash
mysql -u root -proot easyreminder < database/migration-file.sql
```

#### Execute Inline SQL
```bash
mysql -u root -proot easyreminder << 'EOF'
SELECT * FROM sepl_opportunities;
EOF
```

#### With Sudo (if needed)
```bash
sudo mysql -u root -proot easyreminder
```

---

## Databases in This Project

### 1. **easyreminder** (Main Database)
- **Location**: `/home/vikas/Desktop/easyreminder/database/`
- **Schema Files**:
  - `reset-sepl-funnel.sql` - SEPL funnel schema
  - `migration-*.sql` - Database migrations
  - `sepl-funnel-schema.sql` - Alternative SEPL schema
- **Tables**: 
  - `sepl_opportunities`
  - `sepl_stage_history`
  - `user_permissions`
  - And others...

### 2. **family_insurance_db** (Insurance Portal)
- **Location**: `/home/vikas/Desktop/easyreminder/insuranceportal/database/`
- **User**: (Check insuranceportal/.env)
- **Password**: (Check insuranceportal/.env)

### 3. **billing_portal_db** (Billing Portal)
- **Location**: `/home/vikas/Desktop/easyreminder/billingportal/database/`
- **User**: (Check billingportal/.env)
- **Password**: (Check billingportal/.env)

---

## Backend Configuration Files

### Main Backend (.env)
**Location**: `/home/vikas/Desktop/easyreminder/backend/.env`

```dotenv
# Database Configuration
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=root
DB_NAME=easyreminder
DB_PORT=3306 (default)

# Server Configuration
PORT=5001
NODE_ENV=production

# Authentication
JWT_SECRET=your-super-secret-jwt-key-change-in-production-min-32-chars

# Application URLs
FRONTEND_URL=https://easyreminder.surbhi.net
BACKEND_URL=https://easyreminder.surbhi.net/api
```

---

## Common Database Operations

### List All Databases
```bash
mysql -u root -proot -e "SHOW DATABASES;"
```

### List Tables in easyreminder
```bash
mysql -u root -proot easyreminder -e "SHOW TABLES;"
```

### Backup Database
```bash
mysqldump -u root -proot easyreminder > backup-easyreminder-$(date +%Y%m%d).sql
```

### Restore Database
```bash
mysql -u root -proot easyreminder < backup-easyreminder-20260115.sql
```

### View Table Structure
```bash
mysql -u root -proot easyreminder -e "DESCRIBE sepl_opportunities;"
```

---

## Important Notes

1. **MySQL Server Status**:
   ```bash
   sudo service mysql status
   sudo service mysql start
   sudo service mysql stop
   ```

2. **Check Running Processes**:
   ```bash
   ps aux | grep mysql
   ```

3. **Running Backend Server**:
   - Backend runs on `PORT=5001` (configured in .env)
   - Connects to database using credentials above
   - Process: `ts-node-dev --respawn src/index.ts`

4. **Migration Files Applied**:
   - `migration-drop-serial-number-unique.sql` - Removes obsolete serial_number column/index
   - Other migration files in `/home/vikas/Desktop/easyreminder/database/`

5. **User Permissions in easyreminder**:
   - Table: `user_permissions`
   - Columns: `can_view_sepl`, `can_create_sepl`, `can_delete_sepl`, etc.
   - Admin users get full SEPL access

---

## Troubleshooting

### Access Denied Errors
- Verify MySQL is running: `sudo service mysql status`
- Check credentials in `.env` file
- Ensure database exists: `mysql -u root -proot -e "SHOW DATABASES;"`

### Connection Timeout
- Check if MySQL service is running
- Verify localhost is accessible
- Check firewall rules if remote access needed

### Duplicate Key Errors
- Check for unique indexes/constraints on tables
- View table structure: `DESCRIBE table_name;`
- Migration file created: `database/migration-drop-serial-number-unique.sql`

---

## Important Files Location

- Main Backend Config: `/home/vikas/Desktop/easyreminder/backend/.env`
- Insurance Backend Config: `/home/vikas/Desktop/easyreminder/insuranceportal/backend/.env`
- Billing Backend Config: `/home/vikas/Desktop/easyreminder/billingportal/backend/.env`
- Database Schemas: `/home/vikas/Desktop/easyreminder/database/`
- Migrations: `/home/vikas/Desktop/easyreminder/database/migration-*.sql`

---

**Last Updated**: January 15, 2026  
**Created By**: GitHub Copilot  
**Status**: Production Credentials
