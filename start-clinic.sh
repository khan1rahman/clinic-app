#!/bin/bash
set -euo pipefail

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
