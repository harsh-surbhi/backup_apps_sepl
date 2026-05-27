#!/usr/bin/env bash
# =============================================================================
#  SEPL Apps - Full Automated Installer
#  Version: 1.0.0  |  Date: 2026-05-22
#
#  Usage:
#    chmod +x install.sh
#    sudo ./install.sh
#
#  What this script does:
#    1. Installs system dependencies (Node.js 20, npm, MySQL, Nginx, PM2, etc.)
#    2. Clones or updates the repository from GitHub
#    3. Prompts for all environment variables (DB, Azure AD, JWT, etc.)
#    4. Creates .env files for all modules
#    5. Installs npm dependencies for all modules
#    6. Builds all frontend & backend apps
#    7. Imports MySQL databases from dump files
#    8. Configures Nginx virtual host
#    9. Obtains SSL certificate via Certbot (optional)
#   10. Starts all PM2 services and saves them on system boot
# =============================================================================

set -euo pipefail

# ─── Colors ────────────────────────────────────────────────────────────────────
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
CYAN='\033[0;36m'
BOLD='\033[1m'
RESET='\033[0m'

log()     { echo -e "${GREEN}[✔]${RESET} $*"; }
info()    { echo -e "${BLUE}[i]${RESET} $*"; }
warn()    { echo -e "${YELLOW}[!]${RESET} $*"; }
error()   { echo -e "${RED}[✘]${RESET} $*" >&2; }
section() { echo -e "\n${CYAN}${BOLD}══════════════════════════════════════════════${RESET}"; echo -e "${CYAN}${BOLD}  $*${RESET}"; echo -e "${CYAN}${BOLD}══════════════════════════════════════════════${RESET}\n"; }
ask()     { echo -e "${YELLOW}[?]${RESET} $*"; }

# ─── Root Check ────────────────────────────────────────────────────────────────
if [[ $EUID -ne 0 ]]; then
  error "This installer must be run as root. Use: sudo ./install.sh"
  exit 1
fi

# ─── Configuration ─────────────────────────────────────────────────────────────
GITHUB_REPO="https://github.com/seplvikas/emd-portal.git"
APP_DIR="/opt/seplapps"
APP_USER="seplapps"
NODE_VERSION="20"
NGINX_CONF_NAME="seplapps"

# ─── Banner ────────────────────────────────────────────────────────────────────
clear
echo -e "${CYAN}${BOLD}"
echo "  ╔═══════════════════════════════════════════════════════╗"
echo "  ║         SEPL Apps - Automated Server Installer        ║"
echo "  ║                                                       ║"
echo "  ║  Modules: Main Portal · Insurance · Billing ·         ║"
echo "  ║           Task Tracker · Letters · EMD/ePBG ·         ║"
echo "  ║           SEPL Funnel · HR Recruitment · Admin        ║"
echo "  ╚═══════════════════════════════════════════════════════╝"
echo -e "${RESET}"
echo ""
echo -e "  Repository : ${GITHUB_REPO}"
echo -e "  Install Dir: ${APP_DIR}"
echo ""
read -rp "Press [Enter] to start the installation, or Ctrl+C to cancel..."

# ─── Step 1: Collect Configuration ─────────────────────────────────────────────
section "STEP 1: Collect Configuration"

# Helper to prompt with default
prompt() {
  local var_name="$1"
  local prompt_text="$2"
  local default_val="${3:-}"
  local is_secret="${4:-false}"
  local value=""

  if [[ "$is_secret" == "true" ]]; then
    ask "${prompt_text}${default_val:+ [default: ${default_val}]}: "
    read -rs value
    echo ""
  else
    ask "${prompt_text}${default_val:+ [default: ${default_val}]}: "
    read -r value
  fi

  if [[ -z "$value" && -n "$default_val" ]]; then
    value="$default_val"
  fi

  # Export to environment
  export "$var_name"="$value"
}

echo -e "${BOLD}── Domain & Server ──${RESET}"
prompt DOMAIN         "Your domain name (e.g. apps.example.com)"  "apps.surbhi.net"
prompt ENABLE_SSL     "Enable SSL via Let's Encrypt? (yes/no)"     "yes"
prompt CERTBOT_EMAIL  "Email for Let's Encrypt certificate"        "admin@${DOMAIN}"

echo ""
echo -e "${BOLD}── MySQL Database ──${RESET}"
prompt DB_HOST     "MySQL host"       "localhost"
prompt DB_PORT     "MySQL port"       "3306"
prompt DB_USER     "MySQL username"   "root"
prompt DB_PASSWORD "MySQL password"   "" "true"

echo ""
echo -e "${BOLD}── Azure AD / Microsoft Entra ID ──${RESET}"
info "Required for authentication. Get these from Azure Portal → App Registrations."
prompt AZURE_CLIENT_ID     "Azure Client ID (Application ID)"
prompt AZURE_TENANT_ID     "Azure Tenant ID (Directory ID)"
prompt AZURE_CLIENT_SECRET "Azure Client Secret"  "" "true"

echo ""
echo -e "${BOLD}── Azure Blob Storage (optional, leave blank to use local disk) ──${RESET}"
prompt AZURE_BLOB_UPLOADS_SAS_URL  "Azure Blob SAS URL for uploads container (optional)" ""
prompt AZURE_BLOB_LETTERS_SAS_URL  "Azure Blob SAS URL for letters container (optional)"  ""

echo ""
echo -e "${BOLD}── JWT Secrets ──${RESET}"
# Auto-generate JWT secrets if not provided
DEFAULT_JWT=$(openssl rand -hex 48)
DEFAULT_JWT_INS=$(openssl rand -hex 48)
DEFAULT_JWT_BILL=$(openssl rand -hex 48)
DEFAULT_JWT_TASK=$(openssl rand -hex 48)
prompt JWT_SECRET           "JWT secret for main backend"      "$DEFAULT_JWT"         "true"
prompt JWT_SECRET_INSURANCE "JWT secret for insurance backend" "$DEFAULT_JWT_INS"     "true"
prompt JWT_SECRET_BILLING   "JWT secret for billing backend"   "$DEFAULT_JWT_BILL"    "true"
prompt JWT_SECRET_TASKTRACK "JWT secret for task tracker"      "$DEFAULT_JWT_TASK"    "true"

echo ""
echo -e "${BOLD}── Email (optional) ──${RESET}"
prompt EMAIL_SERVICE  "Email service (gmail/smtp)"  "gmail"
prompt EMAIL_USER     "Email address"               ""
prompt EMAIL_PASSWORD "Email app password"          "" "true"
prompt EMAIL_FROM     "From address"                "noreply@${DOMAIN}"

echo ""
log "Configuration collected."

# ─── Step 2: System Dependencies ───────────────────────────────────────────────
section "STEP 2: Installing System Dependencies"

export DEBIAN_FRONTEND=noninteractive

info "Updating apt package list..."
apt-get update -qq

info "Installing base packages (curl, git, unzip, build-essential)..."
apt-get install -y -qq curl git unzip build-essential software-properties-common \
  ca-certificates gnupg lsb-release

# Node.js
if ! command -v node &>/dev/null || [[ "$(node -e 'process.exit(parseInt(process.version.slice(1)) < 20 ? 1 : 0)' 2>&1; echo $?)" == "1" ]]; then
  info "Installing Node.js ${NODE_VERSION}.x..."
  curl -fsSL "https://deb.nodesource.com/setup_${NODE_VERSION}.x" | bash - >/dev/null
  apt-get install -y -qq nodejs
else
  log "Node.js $(node --version) already installed."
fi

# MySQL
if ! command -v mysql &>/dev/null; then
  info "Installing MySQL Server..."
  apt-get install -y -qq mysql-server
  systemctl enable mysql
  systemctl start mysql
  # Secure MySQL and set root password if provided
  if [[ -n "$DB_PASSWORD" ]]; then
    mysql -e "ALTER USER 'root'@'localhost' IDENTIFIED WITH mysql_native_password BY '${DB_PASSWORD}'; FLUSH PRIVILEGES;" 2>/dev/null || \
    mysqladmin -u root password "${DB_PASSWORD}" 2>/dev/null || true
  fi
else
  log "MySQL already installed."
fi

# Nginx
if ! command -v nginx &>/dev/null; then
  info "Installing Nginx..."
  apt-get install -y -qq nginx
  systemctl enable nginx
  systemctl start nginx
else
  log "Nginx already installed."
fi

# PM2
if ! command -v pm2 &>/dev/null; then
  info "Installing PM2..."
  npm install -g pm2 --silent
else
  log "PM2 $(pm2 --version) already installed."
fi

# Certbot (for SSL)
if [[ "$ENABLE_SSL" == "yes" ]]; then
  if ! command -v certbot &>/dev/null; then
    info "Installing Certbot..."
    apt-get install -y -qq certbot python3-certbot-nginx
  else
    log "Certbot already installed."
  fi
fi

log "System dependencies ready."

# ─── Step 3: Create Application User & Directory ───────────────────────────────
section "STEP 3: Setting Up Application Directory"

if ! id "$APP_USER" &>/dev/null; then
  info "Creating system user: ${APP_USER}..."
  useradd -r -m -d "$APP_DIR" -s /bin/bash "$APP_USER"
else
  log "User ${APP_USER} already exists."
fi

# Ensure app dir exists
mkdir -p "$APP_DIR"
chown "$APP_USER":"$APP_USER" "$APP_DIR"

# ─── Step 4: Clone or Update Repository ────────────────────────────────────────
section "STEP 4: Fetching Application Code"

if [[ -d "${APP_DIR}/.git" ]]; then
  info "Repository already exists. Pulling latest code..."
  cd "$APP_DIR"
  sudo -u "$APP_USER" git pull origin main
else
  info "Cloning repository from GitHub..."
  sudo -u "$APP_USER" git clone "$GITHUB_REPO" "$APP_DIR"
  cd "$APP_DIR"
fi

log "Code is up to date."

# ─── Step 5: Create .env Files ─────────────────────────────────────────────────
section "STEP 5: Writing Environment Configuration Files"

FRONTEND_URL="https://${DOMAIN}"
BACKEND_URL="https://${DOMAIN}"

# ── Main Backend .env ──
info "Writing backend/.env ..."
cat > "${APP_DIR}/backend/.env" <<EOF
# Main Backend Environment
NODE_ENV=production
PORT=5001

# Database
DB_HOST=${DB_HOST}
DB_PORT=${DB_PORT}
DB_USER=${DB_USER}
DB_PASSWORD=${DB_PASSWORD}
DB_NAME=easyreminder

# Azure AD
AZURE_CLIENT_ID=${AZURE_CLIENT_ID}
AZURE_TENANT_ID=${AZURE_TENANT_ID}
AZURE_CLIENT_SECRET=${AZURE_CLIENT_SECRET}

# Azure Blob Storage
AZURE_BLOB_UPLOADS_SAS_URL=${AZURE_BLOB_UPLOADS_SAS_URL}
AZURE_UPLOADS_SAS_URL=${AZURE_BLOB_UPLOADS_SAS_URL}
AZURE_BLOB_LETTERS_SAS_URL=${AZURE_BLOB_LETTERS_SAS_URL}
AZURE_LETTERS_SAS_URL=${AZURE_BLOB_LETTERS_SAS_URL}

# JWT
JWT_SECRET=${JWT_SECRET}

# Email
EMAIL_SERVICE=${EMAIL_SERVICE}
EMAIL_USER=${EMAIL_USER}
EMAIL_PASSWORD=${EMAIL_PASSWORD}
EMAIL_FROM=${EMAIL_FROM}

# URLs
FRONTEND_URL=${FRONTEND_URL}
BACKEND_URL=${BACKEND_URL}
EXPIRY_WARNING_DAYS=30
EOF

# ── Main Frontend .env ──
info "Writing frontend/.env ..."
cat > "${APP_DIR}/frontend/.env" <<EOF
REACT_APP_API_URL=${FRONTEND_URL}/api
REACT_APP_AZURE_CLIENT_ID=${AZURE_CLIENT_ID}
REACT_APP_AZURE_TENANT_ID=${AZURE_TENANT_ID}
REACT_APP_REDIRECT_URI=${FRONTEND_URL}/auth-callback
REACT_APP_NATIVE_REDIRECT_URI=${FRONTEND_URL}/auth-callback
REACT_APP_BACKEND_URL=${FRONTEND_URL}
EOF

# ── Insurance Backend .env ──
info "Writing insuranceportal/backend/.env ..."
cat > "${APP_DIR}/insuranceportal/backend/.env" <<EOF
NODE_ENV=production
PORT=5002
DB_HOST=${DB_HOST}
DB_PORT=${DB_PORT}
DB_USER=${DB_USER}
DB_PASSWORD=${DB_PASSWORD}
DB_NAME=family_insurance_db
JWT_SECRET=${JWT_SECRET_INSURANCE}
JWT_EXPIRE=7d
AZURE_CLIENT_ID=${AZURE_CLIENT_ID}
AZURE_TENANT_ID=${AZURE_TENANT_ID}
AZURE_CLIENT_SECRET=${AZURE_CLIENT_SECRET}
FRONTEND_URL=${FRONTEND_URL}/insurance
EOF

# ── Insurance Frontend .env ──
info "Writing insuranceportal/frontend/.env ..."
INSURANCE_ENV="${APP_DIR}/insuranceportal/frontend/.env"
cat > "$INSURANCE_ENV" <<EOF
VITE_API_BASE_URL=${FRONTEND_URL}/insurance-api
VITE_APP_URL=${FRONTEND_URL}/insurance
EOF

# ── Billing Backend .env ──
info "Writing billingportal/backend/.env ..."
cat > "${APP_DIR}/billingportal/backend/.env" <<EOF
NODE_ENV=production
PORT=5003
DB_HOST=${DB_HOST}
DB_PORT=${DB_PORT}
DB_USER=${DB_USER}
DB_PASSWORD=${DB_PASSWORD}
DB_NAME=billingportal
JWT_SECRET=${JWT_SECRET_BILLING}
AZURE_CLIENT_ID=${AZURE_CLIENT_ID}
AZURE_TENANT_ID=${AZURE_TENANT_ID}
AZURE_CLIENT_SECRET=${AZURE_CLIENT_SECRET}
FRONTEND_URL=${FRONTEND_URL}/billing
EOF

# ── Billing Frontend .env ──
info "Writing billingportal/frontend/.env ..."
cat > "${APP_DIR}/billingportal/frontend/.env" <<EOF
REACT_APP_API_URL=${FRONTEND_URL}/billing-api
REACT_APP_AZURE_CLIENT_ID=${AZURE_CLIENT_ID}
REACT_APP_AZURE_TENANT_ID=${AZURE_TENANT_ID}
REACT_APP_REDIRECT_URI=${FRONTEND_URL}/billing/auth-callback
EOF

# ── Task Tracker Backend .env ──
info "Writing portals/activity-management-portal/backend/.env ..."
cat > "${APP_DIR}/portals/activity-management-portal/backend/.env" <<EOF
NODE_ENV=production
PORT=5004
DB_HOST=${DB_HOST}
DB_PORT=${DB_PORT}
DB_USER=${DB_USER}
DB_PASSWORD=${DB_PASSWORD}
DB_NAME=tasktracker
JWT_SECRET=${JWT_SECRET_TASKTRACK}
JWT_EXPIRY=7d
AZURE_CLIENT_ID=${AZURE_CLIENT_ID}
AZURE_TENANT_ID=${AZURE_TENANT_ID}
AZURE_CLIENT_SECRET=${AZURE_CLIENT_SECRET}
FRONTEND_URL=${FRONTEND_URL}/tasktracker
EOF

# Set ownership on all .env files
find "$APP_DIR" -name ".env" -exec chown "$APP_USER":"$APP_USER" {} \;

log "All .env files written."

# ─── Step 6: Create Databases ──────────────────────────────────────────────────
section "STEP 6: Creating MySQL Databases"

MYSQL_CMD="mysql -h${DB_HOST} -P${DB_PORT} -u${DB_USER}"
[[ -n "$DB_PASSWORD" ]] && MYSQL_CMD="${MYSQL_CMD} -p${DB_PASSWORD}"

DATABASES=("easyreminder" "family_insurance_db" "billingportal" "tasktracker" "funnel")
for DB in "${DATABASES[@]}"; do
  info "Creating database: ${DB} ..."
  ${MYSQL_CMD} -e "CREATE DATABASE IF NOT EXISTS \`${DB}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;" 2>/dev/null && log "Database '${DB}' ready."
done

# ─── Step 7: Import Database Dumps ─────────────────────────────────────────────
section "STEP 7: Importing Database Dumps"

DUMP_DIR="${APP_DIR}/database-dumps"
declare -A DUMP_MAP=(
  [easyreminder]="easyreminder.sql"
  [family_insurance_db]="family_insurance_db.sql"
  [billingportal]="billingportal.sql"
  [tasktracker]="tasktracker.sql"
  [funnel]="funnel.sql"
)

for DB in "${!DUMP_MAP[@]}"; do
  DUMP_FILE="${DUMP_DIR}/${DUMP_MAP[$DB]}"
  if [[ -f "$DUMP_FILE" ]]; then
    info "Importing ${DUMP_MAP[$DB]} → database '${DB}'..."
    ${MYSQL_CMD} "$DB" < "$DUMP_FILE" && log "Imported '${DB}' successfully."
  else
    warn "Dump file not found: ${DUMP_FILE} — skipping."
  fi
done

# ─── Step 8: Install npm Dependencies ──────────────────────────────────────────
section "STEP 8: Installing npm Dependencies"

run_npm() {
  local dir="$1"
  local label="$2"
  if [[ -d "${APP_DIR}/${dir}" ]]; then
    info "Installing npm packages in ${label}..."
    cd "${APP_DIR}/${dir}"
    sudo -u "$APP_USER" npm install --legacy-peer-deps --silent
    log "${label} dependencies installed."
  else
    warn "Directory not found: ${APP_DIR}/${dir} — skipping."
  fi
}

run_npm "backend"                                             "Main Backend"
run_npm "frontend"                                            "Main Frontend"
run_npm "insuranceportal/backend"                             "Insurance Backend"
run_npm "insuranceportal/frontend"                            "Insurance Frontend"
run_npm "billingportal/backend"                               "Billing Backend"
run_npm "billingportal/frontend"                              "Billing Frontend"
run_npm "portals/activity-management-portal/backend"          "Task Tracker Backend"
run_npm "portals/activity-management-portal/frontend"         "Task Tracker Frontend"

# ─── Step 9: Build Applications ────────────────────────────────────────────────
section "STEP 9: Building All Applications"

run_build() {
  local dir="$1"
  local label="$2"
  if [[ -d "${APP_DIR}/${dir}" ]]; then
    info "Building ${label}..."
    cd "${APP_DIR}/${dir}"
    sudo -u "$APP_USER" npm run build --silent && log "${label} build complete."
  else
    warn "Directory not found: ${APP_DIR}/${dir} — skipping build."
  fi
}

run_build "backend"                                             "Main Backend"
run_build "frontend"                                            "Main Frontend"
run_build "billingportal/backend"                               "Billing Backend"
run_build "billingportal/frontend"                              "Billing Frontend"
run_build "insuranceportal/frontend"                            "Insurance Frontend"
run_build "portals/activity-management-portal/backend"          "Task Tracker Backend"
run_build "portals/activity-management-portal/frontend"         "Task Tracker Frontend"

# ─── Step 10: Create PM2 Ecosystem Config ──────────────────────────────────────
section "STEP 10: Configuring PM2 Process Manager"

info "Writing PM2 ecosystem config..."
cat > "${APP_DIR}/pm2-ecosystem.config.js" <<EOF
module.exports = {
  apps: [
    {
      name: 'main-backend',
      script: '${APP_DIR}/backend/dist/index.js',
      cwd: '${APP_DIR}/backend',
      instances: 1,
      exec_mode: 'cluster',
      env: { NODE_ENV: 'production', PORT: 5001 },
      error_file: '/var/log/seplapps/main-backend-error.log',
      out_file: '/var/log/seplapps/main-backend-out.log',
      log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
      merge_logs: true,
      autorestart: true,
      watch: false,
      max_memory_restart: '500M',
    },
    {
      name: 'easyreminder-frontend',
      script: 'serve',
      args: '-s build -l 3000',
      cwd: '${APP_DIR}/frontend',
      env: { NODE_ENV: 'production' },
      error_file: '/var/log/seplapps/main-frontend-error.log',
      out_file: '/var/log/seplapps/main-frontend-out.log',
      log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
      autorestart: true,
      watch: false,
    },
    {
      name: 'insurance-backend',
      script: '${APP_DIR}/insuranceportal/backend/server.js',
      cwd: '${APP_DIR}/insuranceportal/backend',
      instances: 1,
      exec_mode: 'cluster',
      env: { NODE_ENV: 'production', PORT: 5002 },
      error_file: '/var/log/seplapps/insurance-backend-error.log',
      out_file: '/var/log/seplapps/insurance-backend-out.log',
      log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
      merge_logs: true,
      autorestart: true,
      watch: false,
      max_memory_restart: '500M',
    },
    {
      name: 'billing-backend',
      script: '${APP_DIR}/billingportal/backend/dist/index.js',
      cwd: '${APP_DIR}/billingportal/backend',
      instances: 1,
      exec_mode: 'cluster',
      env: { NODE_ENV: 'production', PORT: 5003 },
      error_file: '/var/log/seplapps/billing-backend-error.log',
      out_file: '/var/log/seplapps/billing-backend-out.log',
      log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
      merge_logs: true,
      autorestart: true,
      watch: false,
      max_memory_restart: '500M',
    },
    {
      name: 'tasktracker-backend',
      script: '${APP_DIR}/portals/activity-management-portal/backend/dist/server.js',
      cwd: '${APP_DIR}/portals/activity-management-portal/backend',
      instances: 1,
      exec_mode: 'cluster',
      env: { NODE_ENV: 'production', PORT: 5004 },
      error_file: '/var/log/seplapps/tasktracker-backend-error.log',
      out_file: '/var/log/seplapps/tasktracker-backend-out.log',
      log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
      merge_logs: true,
      autorestart: true,
      watch: false,
      max_memory_restart: '500M',
    },
  ],
};
EOF

# Install 'serve' package for CRA frontend
npm install -g serve --silent

# Create log directory
mkdir -p /var/log/seplapps
chown "$APP_USER":"$APP_USER" /var/log/seplapps

# Start all services
info "Starting PM2 services..."
cd "$APP_DIR"
sudo -u "$APP_USER" pm2 delete all 2>/dev/null || true
sudo -u "$APP_USER" pm2 start "${APP_DIR}/pm2-ecosystem.config.js"

# Save PM2 config and enable startup
sudo -u "$APP_USER" pm2 save
pm2 startup systemd -u "$APP_USER" --hp "/home/${APP_USER}" | tail -1 | bash || true
log "PM2 services started and configured for auto-start."

# ─── Step 11: Configure Nginx ──────────────────────────────────────────────────
section "STEP 11: Configuring Nginx"

NGINX_CONF="/etc/nginx/sites-available/${NGINX_CONF_NAME}"
info "Writing Nginx configuration to ${NGINX_CONF}..."

cat > "$NGINX_CONF" <<NGINXEOF
# ── Upstream Backends ──────────────────────────────────────────────────────────
upstream main_backend     { server localhost:5001; }
upstream insurance_backend { server localhost:5002; }
upstream billing_backend  { server localhost:5003; }
upstream tasktracker_backend { server localhost:5004; }

# ── HTTP → HTTPS Redirect ──────────────────────────────────────────────────────
server {
    listen 80;
    server_name ${DOMAIN};
    location /.well-known/acme-challenge/ { root /var/www/html; }
    location / { return 301 https://\$host\$request_uri; }
}

# ── HTTPS Server ───────────────────────────────────────────────────────────────
server {
    listen 443 ssl http2;
    server_name ${DOMAIN};

    client_max_body_size 150m;

    # SSL — will be filled by Certbot or manually placed
    ssl_certificate     /etc/letsencrypt/live/${DOMAIN}/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/${DOMAIN}/privkey.pem;
    ssl_protocols       TLSv1.2 TLSv1.3;
    ssl_ciphers         HIGH:!aNULL:!MD5;
    ssl_prefer_server_ciphers on;

    # Security Headers
    add_header X-Frame-Options        "SAMEORIGIN"    always;
    add_header X-Content-Type-Options "nosniff"       always;
    add_header X-XSS-Protection       "1; mode=block" always;
    add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;

    # ── Main API ──
    location /api/ {
        client_max_body_size 150m;
        proxy_request_buffering off;
        proxy_pass         http://main_backend;
        proxy_http_version 1.1;
        proxy_set_header   Upgrade \$http_upgrade;
        proxy_set_header   Connection 'upgrade';
        proxy_set_header   Host \$host;
        proxy_set_header   X-Real-IP \$remote_addr;
        proxy_set_header   X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header   X-Forwarded-Proto \$scheme;
        proxy_read_timeout 120;
    }

    # ── Insurance API ──
    location /insurance-api/ {
        rewrite ^/insurance-api/(.*)$ /api/\$1 break;
        proxy_pass         http://insurance_backend;
        proxy_http_version 1.1;
        proxy_set_header   Host \$host;
        proxy_set_header   X-Real-IP \$remote_addr;
        proxy_set_header   X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header   X-Forwarded-Proto \$scheme;
        proxy_read_timeout 90;
    }

    # ── Billing API ──
    location /billing-api/ {
        rewrite ^/billing-api/(.*)$ /api/\$1 break;
        proxy_pass         http://billing_backend;
        proxy_http_version 1.1;
        proxy_set_header   Host \$host;
        proxy_set_header   X-Real-IP \$remote_addr;
        proxy_set_header   X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header   X-Forwarded-Proto \$scheme;
        proxy_read_timeout 90;
    }

    # ── Task Tracker API ──
    location /api/tasktracker/ {
        proxy_pass         http://tasktracker_backend/api/;
        proxy_http_version 1.1;
        proxy_set_header   Host \$host;
        proxy_set_header   X-Real-IP \$remote_addr;
        proxy_set_header   X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header   X-Forwarded-Proto \$scheme;
        proxy_read_timeout 90;
    }

    # ── Insurance Frontend ──
    location /insurance/ {
        alias     ${APP_DIR}/insuranceportal/frontend/dist/;
        try_files \$uri \$uri/ /insurance/index.html;
        add_header Cache-Control "no-cache";
    }
    location = /insurance { return 301 /insurance/; }

    # ── Billing Frontend ──
    location /billing/ {
        alias     ${APP_DIR}/billingportal/frontend/build/;
        try_files \$uri \$uri/ /billing/index.html;
        add_header Cache-Control "no-cache";
    }
    location = /billing { return 301 /billing/; }

    # ── Task Tracker Frontend ──
    location /tasktracker/ {
        alias     ${APP_DIR}/portals/activity-management-portal/frontend/dist/;
        try_files \$uri \$uri/ /tasktracker/index.html;
        add_header Cache-Control "no-cache";
    }
    location = /tasktracker { return 301 /tasktracker/; }

    # ── Main React App (served via PM2 'serve') ──
    location / {
        proxy_pass         http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header   Upgrade \$http_upgrade;
        proxy_set_header   Connection "upgrade";
        proxy_set_header   Host \$host;
        proxy_set_header   X-Real-IP \$remote_addr;
        proxy_set_header   X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header   X-Forwarded-Proto \$scheme;
        add_header         Cache-Control "no-cache";
    }
}
NGINXEOF

# Enable site
ln -sf "$NGINX_CONF" "/etc/nginx/sites-enabled/${NGINX_CONF_NAME}"
rm -f /etc/nginx/sites-enabled/default 2>/dev/null || true

# Test nginx config
nginx -t && log "Nginx configuration is valid."

# ─── Step 12: SSL Certificate ──────────────────────────────────────────────────
section "STEP 12: SSL Certificate"

if [[ "$ENABLE_SSL" == "yes" ]]; then
  info "Obtaining SSL certificate for ${DOMAIN} via Let's Encrypt..."

  # Temporarily use HTTP-only config for certbot
  cat > "/etc/nginx/sites-available/${NGINX_CONF_NAME}-temp" <<TEMPEOF
server {
    listen 80;
    server_name ${DOMAIN};
    root /var/www/html;
    location /.well-known/acme-challenge/ { root /var/www/html; }
    location / { return 200 'ok'; add_header Content-Type text/plain; }
}
TEMPEOF
  ln -sf "/etc/nginx/sites-available/${NGINX_CONF_NAME}-temp" "/etc/nginx/sites-enabled/${NGINX_CONF_NAME}-temp"
  nginx -s reload 2>/dev/null || systemctl restart nginx

  if certbot certonly --webroot -w /var/www/html \
      -d "${DOMAIN}" \
      --email "${CERTBOT_EMAIL}" \
      --agree-tos \
      --non-interactive \
      --quiet; then
    log "SSL certificate obtained for ${DOMAIN}."
  else
    warn "Certbot failed. You can run it manually later:"
    warn "  certbot --nginx -d ${DOMAIN} --email ${CERTBOT_EMAIL} --agree-tos"
    # Fall back to self-signed for now
    mkdir -p "/etc/letsencrypt/live/${DOMAIN}"
    openssl req -x509 -nodes -days 365 -newkey rsa:2048 \
      -keyout "/etc/letsencrypt/live/${DOMAIN}/privkey.pem" \
      -out "/etc/letsencrypt/live/${DOMAIN}/fullchain.pem" \
      -subj "/CN=${DOMAIN}" 2>/dev/null
    warn "Self-signed certificate created as fallback."
  fi

  rm -f "/etc/nginx/sites-enabled/${NGINX_CONF_NAME}-temp"
  rm -f "/etc/nginx/sites-available/${NGINX_CONF_NAME}-temp"
else
  warn "SSL skipped. Nginx will only serve HTTP on port 80."
  # Replace HTTPS config with HTTP-only version
  cat > "$NGINX_CONF" <<HTTP_ONLY
upstream main_backend        { server localhost:5001; }
upstream insurance_backend   { server localhost:5002; }
upstream billing_backend     { server localhost:5003; }
upstream tasktracker_backend { server localhost:5004; }

server {
    listen 80;
    server_name ${DOMAIN};
    client_max_body_size 150m;

    location /api/             { proxy_pass http://main_backend; proxy_set_header Host \$host; proxy_set_header X-Real-IP \$remote_addr; proxy_read_timeout 120; }
    location /insurance-api/   { rewrite ^/insurance-api/(.*)$ /api/\$1 break; proxy_pass http://insurance_backend; proxy_set_header Host \$host; }
    location /billing-api/     { rewrite ^/billing-api/(.*)$ /api/\$1 break; proxy_pass http://billing_backend; proxy_set_header Host \$host; }
    location /api/tasktracker/ { proxy_pass http://tasktracker_backend/api/; proxy_set_header Host \$host; }

    location /insurance/   { alias ${APP_DIR}/insuranceportal/frontend/dist/; try_files \$uri \$uri/ /insurance/index.html; }
    location /billing/     { alias ${APP_DIR}/billingportal/frontend/build/; try_files \$uri \$uri/ /billing/index.html; }
    location /tasktracker/ { alias ${APP_DIR}/portals/activity-management-portal/frontend/dist/; try_files \$uri \$uri/ /tasktracker/index.html; }
    location / { proxy_pass http://127.0.0.1:3000; proxy_set_header Host \$host; proxy_set_header X-Real-IP \$remote_addr; }
}
HTTP_ONLY
fi

# Final Nginx reload
systemctl reload nginx
log "Nginx reloaded with final configuration."

# ─── Step 13: File Permissions ─────────────────────────────────────────────────
section "STEP 13: Setting File Permissions"

chown -R "$APP_USER":"$APP_USER" "$APP_DIR"
find "$APP_DIR" -type d -exec chmod 755 {} \;
find "$APP_DIR" -name "*.sh" -exec chmod +x {} \;

# Create upload directories
mkdir -p "${APP_DIR}/backend/uploads/letters-mapped"
mkdir -p "${APP_DIR}/backend/uploads/letters-json"
mkdir -p "${APP_DIR}/backend/uploads/hr-jd"
chown -R "$APP_USER":"$APP_USER" "${APP_DIR}/backend/uploads"
log "Permissions set."

# ─── Step 14: Firewall ─────────────────────────────────────────────────────────
section "STEP 14: Configuring Firewall"

if command -v ufw &>/dev/null; then
  ufw allow OpenSSH    2>/dev/null || true
  ufw allow 'Nginx Full' 2>/dev/null || true
  ufw --force enable   2>/dev/null || true
  log "UFW firewall configured (SSH + HTTP/HTTPS allowed)."
else
  warn "UFW not found. Please configure your firewall manually to allow ports 22, 80, 443."
fi

# ─── Step 15: Verify Services ──────────────────────────────────────────────────
section "STEP 15: Verifying Running Services"

sleep 3
info "PM2 process status:"
sudo -u "$APP_USER" pm2 list

info "Nginx status:"
systemctl is-active nginx && log "Nginx is running." || warn "Nginx is NOT running."

info "MySQL status:"
systemctl is-active mysql && log "MySQL is running." || \
systemctl is-active mysqld && log "MySQL (mysqld) is running." || \
warn "MySQL is NOT running."

# ─── Done ──────────────────────────────────────────────────────────────────────
echo ""
echo -e "${GREEN}${BOLD}"
echo "  ╔═══════════════════════════════════════════════════════╗"
echo "  ║           INSTALLATION COMPLETE! 🎉                  ║"
echo "  ╚═══════════════════════════════════════════════════════╝"
echo -e "${RESET}"
echo ""
echo -e "  ${BOLD}Your application is now running at:${RESET}"
echo -e "  ${CYAN}  Main Portal       →  https://${DOMAIN}/${RESET}"
echo -e "  ${CYAN}  Insurance Portal  →  https://${DOMAIN}/insurance/${RESET}"
echo -e "  ${CYAN}  Billing Portal    →  https://${DOMAIN}/billing/${RESET}"
echo -e "  ${CYAN}  Task Tracker      →  https://${DOMAIN}/tasktracker/${RESET}"
echo ""
echo -e "  ${BOLD}Useful Commands:${RESET}"
echo -e "  ${YELLOW}  pm2 list${RESET}                    — View all running services"
echo -e "  ${YELLOW}  pm2 logs${RESET}                    — View live logs"
echo -e "  ${YELLOW}  pm2 restart all${RESET}             — Restart all services"
echo -e "  ${YELLOW}  pm2 reload pm2-ecosystem.config.js${RESET} — Reload config"
echo -e "  ${YELLOW}  nginx -t && systemctl reload nginx${RESET} — Reload Nginx"
echo ""
echo -e "  ${BOLD}Log Files:${RESET}"
echo -e "  ${YELLOW}  /var/log/seplapps/       ${RESET}— All application logs"
echo ""
echo -e "  ${BOLD}App Directory:${RESET} ${APP_DIR}"
echo ""
if [[ "$ENABLE_SSL" == "yes" ]]; then
  echo -e "  ${BOLD}SSL Auto-Renewal:${RESET}"
  echo -e "  ${YELLOW}  Certbot renewal is handled automatically via systemd timer.${RESET}"
  echo -e "  ${YELLOW}  Test with: certbot renew --dry-run${RESET}"
fi
echo ""
