#!/usr/bin/env bash
# Wipe all demo data from both MySQL databases and re-seed defaults.
# Containers stay running — no rebuild required.
# Usage: ./scripts/purge-data.sh

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(dirname "$SCRIPT_DIR")"

cd "$ROOT_DIR"

# Load the root .env so we have MYSQL_ROOT_PASSWORD
if [[ -f .env ]]; then
  set -o allexport
  source .env
  set +o allexport
fi

MYSQL_ROOT_PASSWORD="${MYSQL_ROOT_PASSWORD:-dpdp_demo_secret}"

echo "Checking containers are running..."
if ! docker compose ps --services --filter status=running | grep -q mysql; then
  echo "ERROR: MySQL container is not running. Start the demo first with: ./start.sh"
  exit 1
fi

echo "Purging openfgc_db..."
docker compose exec -T mysql mysql -u root -p"${MYSQL_ROOT_PASSWORD}" openfgc_db <<'SQL'
SET FOREIGN_KEY_CHECKS = 0;
TRUNCATE TABLE CONSENT_ELEMENT_APPROVAL;
TRUNCATE TABLE PURPOSE_CONSENT_MAPPING;
TRUNCATE TABLE PURPOSE_ELEMENT_MAPPING;
TRUNCATE TABLE PURPOSE_PROPERTY;
TRUNCATE TABLE ELEMENT_PROPERTY;
TRUNCATE TABLE CONSENT_HISTORY;
TRUNCATE TABLE CONSENT_STATUS_AUDIT;
TRUNCATE TABLE CONSENT_AUTH_RESOURCE;
TRUNCATE TABLE CONSENT_ATTRIBUTE;
TRUNCATE TABLE CONSENT;
TRUNCATE TABLE PURPOSE;
TRUNCATE TABLE ELEMENT;
SET FOREIGN_KEY_CHECKS = 1;
SQL

echo "Purging portal_db..."
docker compose exec -T mysql mysql -u root -p"${MYSQL_ROOT_PASSWORD}" portal_db <<'SQL'
SET FOREIGN_KEY_CHECKS = 0;
TRUNCATE TABLE user_pii;
TRUNCATE TABLE grievances;
TRUNCATE TABLE data_processors;
TRUNCATE TABLE users;
TRUNCATE TABLE dpo;
SET FOREIGN_KEY_CHECKS = 1;
SQL

echo "Restarting portal-backend to re-seed defaults (admin user, DPO)..."
docker compose restart portal-backend

echo ""
echo "Done. All demo data wiped."
echo "Default accounts restored:"
echo "  admin  → http://localhost:5173 (Admin / DPO view)"
echo "  <any>  → http://localhost:5173 (Customer view)"
