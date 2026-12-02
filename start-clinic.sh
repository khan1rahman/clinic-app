#!/bin/bash
set -euo pipefail

database_path="${CLINIC_DATABASE_PATH:-/app/database/clinic.db}"
database_seed="/app/database-seed/clinic.db"

if [[ ! -e "$database_path" ]]; then
  mkdir -p "$(dirname "$database_path")"
  cp -n "$database_seed" "$database_path"
fi

if [[ ! -s "$database_path" ]]; then
  echo "Clinic database is missing or empty at $database_path; refusing to create or overwrite it." >&2
  exit 1
fi

/opt/venv/bin/uvicorn main:app --app-dir /app/backend --host 127.0.0.1 --port 8000 &
backend_pid=$!

(
  cd /app/clinic-management-ui/clinic_frontend
  npm run start -- --hostname 0.0.0.0 --port 3000
) &
frontend_pid=$!

terminate_children() {
  kill "$backend_pid" "$frontend_pid" 2>/dev/null || true
}
trap terminate_children TERM INT

set +e
wait -n "$backend_pid" "$frontend_pid"
status=$?
set -e

terminate_children
wait "$backend_pid" "$frontend_pid" 2>/dev/null || true
exit "$status"
