#!/usr/bin/env bash
set -euo pipefail

# Backup all databases with current data to a directory
# This creates SQL dumps that can be easily copied to the new VM and imported

# ----- Configuration -----
BACKUP_DIR="$(pwd)/database_dumps"
TIMESTAMP=$(date +%Y%m%d_%H%M%S)
BACKUP_LOG="${BACKUP_DIR}/backup_summary_${TIMESTAMP}.txt"

# Database credentials (read from .env or use defaults)
DB_HOST="${DB_HOST:-localhost}"
DB_USER="${DB_USER:-root}"
DB_PASSWORD="${DB_PASSWORD:-root}"

# Primary database
DB_NAME="${DB_NAME:-easyreminder}"

# Funnel database (optional)
FUNNEL_DB_HOST="${FUNNEL_DB_HOST:-$DB_HOST}"
FUNNEL_DB_USER="${FUNNEL_DB_USER:-$DB_USER}"
FUNNEL_DB_PASSWORD="${FUNNEL_DB_PASSWORD:-$DB_PASSWORD}"
FUNNEL_DB_NAME="${FUNNEL_DB_NAME:-funnel}"

# ----- Helpers -----
log(){ echo "[+] $*" | tee -a "$BACKUP_LOG"; }
err(){ echo "[-] ERROR: $*" >&2; exit 1; }

# Create backup directory
mkdir -p "$BACKUP_DIR"
echo "=== Database Backup $(date) ===" > "$BACKUP_LOG"

log "Backup directory: $BACKUP_DIR"

# ----- Backup primary database (easyreminder) -----
log "Backing up primary database: $DB_NAME"
BACKUP_FILE="${BACKUP_DIR}/${DB_NAME}.sql"

if mysqldump -h"$DB_HOST" -u"$DB_USER" -p"$DB_PASSWORD" \
  --single-transaction --quick --lock-tables=false \
  "$DB_NAME" > "$BACKUP_FILE" 2>/dev/null; then
  SIZE=$(du -h "$BACKUP_FILE" | cut -f1)
  log "✓ Primary DB backup: $BACKUP_FILE ($SIZE)"
else
  err "Failed to backup primary database $DB_NAME"
fi

# ----- Backup funnel database (if exists) -----
log "Backing up funnel database: $FUNNEL_DB_NAME"
FUNNEL_BACKUP_FILE="${BACKUP_DIR}/${FUNNEL_DB_NAME}.sql"

if mysql -h"$FUNNEL_DB_HOST" -u"$FUNNEL_DB_USER" -p"$FUNNEL_DB_PASSWORD" \
  -e "SELECT 1 FROM information_schema.SCHEMATA WHERE SCHEMA_NAME='$FUNNEL_DB_NAME'" 2>/dev/null | grep -q 1; then
  
  if mysqldump -h"$FUNNEL_DB_HOST" -u"$FUNNEL_DB_USER" -p"$FUNNEL_DB_PASSWORD" \
    --single-transaction --quick --lock-tables=false \
    "$FUNNEL_DB_NAME" > "$FUNNEL_BACKUP_FILE" 2>/dev/null; then
    SIZE=$(du -h "$FUNNEL_BACKUP_FILE" | cut -f1)
    log "✓ Funnel DB backup: $FUNNEL_BACKUP_FILE ($SIZE)"
  else
    err "Failed to backup funnel database $FUNNEL_DB_NAME"
  fi
else
  log "⚠ Funnel database '$FUNNEL_DB_NAME' does not exist; skipping"
  rm -f "$FUNNEL_BACKUP_FILE"
fi

# ----- Create info file -----
cat >> "$BACKUP_LOG" << EOF

=== Backup Summary ===
Timestamp: $TIMESTAMP
Location: $BACKUP_DIR

Files created:
- $(ls -1 ${BACKUP_DIR}/*.sql 2>/dev/null | xargs -I {} basename {} || echo "(no SQL files)")

Databases backed up:
  Primary: $DB_NAME (host: $DB_HOST, user: $DB_USER)
  Funnel:  $FUNNEL_DB_NAME (host: $FUNNEL_DB_HOST, user: $FUNNEL_DB_USER)

To migrate to new VM:
1. Copy the entire /home/vikas/Desktop/easyreminder folder to the new VM
2. SSH into new VM as 'vikas' user
3. Run: bash /home/vikas/Desktop/easyreminder/scripts/migrate_to_new_vm.sh

The migration script will:
- Install Node.js, PM2, Nginx, MySQL
- Create databases and users
- Import these SQL dumps automatically
- Build and start all services
EOF

log "✓ Backup complete!"
log "Summary saved to: $BACKUP_LOG"
cat "$BACKUP_LOG"
