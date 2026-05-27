#!/usr/bin/env bash
set -euo pipefail

# One-shot setup for a fresh Ubuntu VM to run the EasyReminder stack.
# Run this ON the new VM from the project root after copying the repo and .env files.
# Adjust variables below as needed before running.

# ----- Configurable bits -----
DB_USER="easyreminder"
DB_PASS="Code20@!"
DBS=("easyreminder" "funnel")  # add more DB names if you have them
DB_DUMP_DIR="/home/vikas/Desktop/easyreminder/database_dumps" # path where you place your .sql dumps on the VM
NODE_VERSION="18"  # set to 18 or 20 per your preference

# ----- Helpers -----
log(){ echo "[+] $*"; }
run(){ echo "[cmd] $*"; eval "$*"; }

# ----- Pre-flight -----
if [[ $(id -u) -eq 0 ]]; then
  echo "Do not run as root. Use a normal user with sudo privileges." >&2
  exit 1
fi

log "Updating apt cache"
run "sudo apt-get update -y"

log "Installing base packages"
run "sudo apt-get install -y curl gnupg ca-certificates lsb-release software-properties-common"

log "Installing Node.js ${NODE_VERSION}"
run "curl -fsSL https://deb.nodesource.com/setup_${NODE_VERSION}.x | sudo -E bash -"
run "sudo apt-get install -y nodejs"
run "sudo npm install -g pm2"

log "Installing Nginx"
run "sudo apt-get install -y nginx"

log "Installing MySQL Server"
run "sudo apt-get install -y mysql-server"

log "Securing MySQL (non-interactive minimal)"
run "sudo mysql -e \"ALTER USER 'root'@'localhost' IDENTIFIED WITH mysql_native_password BY '${DB_PASS}'; FLUSH PRIVILEGES;\""

log "Creating MySQL app user and databases"
for db in "${DBS[@]}"; do
  run "sudo mysql -uroot -p'${DB_PASS}' -e \"CREATE DATABASE IF NOT EXISTS ${db} DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;\""
  run "sudo mysql -uroot -p'${DB_PASS}' -e \"CREATE USER IF NOT EXISTS '${DB_USER}'@'%' IDENTIFIED BY '${DB_PASS}'; GRANT ALL PRIVILEGES ON ${db}.* TO '${DB_USER}'@'%'; FLUSH PRIVILEGES;\""

  dump_file="${DB_DUMP_DIR}/${db}.sql"
  if [[ -f "${dump_file}" ]]; then
    log "Importing dump for ${db} from ${dump_file}"
    run "sudo mysql -u${DB_USER} -p'${DB_PASS}' ${db} < ${dump_file}"
  else
    log "No dump found for ${db} at ${dump_file}; skipping import"
  fi
done

log "(Optional) Allow remote MySQL access by binding to 0.0.0.0"
log "Edit /etc/mysql/mysql.conf.d/mysqld.cnf and set bind-address = 0.0.0.0 if needed, then restart MySQL"

log "Installing project dependencies"
run "cd /home/vikas/Desktop/easyreminder/backend && npm ci"
run "cd /home/vikas/Desktop/easyreminder/frontend && npm ci"
run "cd /home/vikas/Desktop/easyreminder/insuranceportal/backend && npm ci"
run "cd /home/vikas/Desktop/easyreminder/insuranceportal/frontend && npm ci"
run "cd /home/vikas/Desktop/easyreminder/billingportal/backend && npm ci"
run "cd /home/vikas/Desktop/easyreminder/billingportal/frontend && npm ci"

log "Building frontends (served via pm2/nginx as needed)"
run "cd /home/vikas/Desktop/easyreminder/frontend && npm run build"
run "cd /home/vikas/Desktop/easyreminder/insuranceportal/frontend && npm run build"
run "cd /home/vikas/Desktop/easyreminder/billingportal/frontend && npm run build"

log "Starting services via PM2"
run "cd /home/vikas/Desktop/easyreminder && pm2 start pm2.config.cjs"
run "pm2 save"
run "pm2 startup systemd -u $USER --hp $HOME || true"

log "Nginx sample setup"
log "- Backend proxy example: proxy /api to http://localhost:5001"
log "- SPA hosting example: root /home/vikas/Desktop/easyreminder/frontend/build; try_files $uri /index.html;"
log "Remember to reload Nginx after updating sites-available: sudo systemctl reload nginx"

log "Smoke test: curl http://localhost:5001/api/auth/me (expect auth error but HTTP 200/401)"
log "Smoke test: browse http://<server>:3000 or configured domain"

log "Done. Adjust .env files as needed before running builds if values differ on new VM."
