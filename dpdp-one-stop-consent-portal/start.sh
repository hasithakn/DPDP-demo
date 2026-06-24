#!/usr/bin/env bash

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BACKEND_DIR="$SCRIPT_DIR/backend"
FRONTEND_DIR="$SCRIPT_DIR/frontend"
DB_FILE="$BACKEND_DIR/portal.db"
PID_FILE="$SCRIPT_DIR/.portal.pids"

BACKEND_PORT=3001
FRONTEND_PORT=5173

# Kill every process listening on a given TCP port (handles multiple PIDs)
kill_port() {
  local port="$1"
  local pids
  pids=$(lsof -ti tcp:"$port" 2>/dev/null || true)
  if [ -n "$pids" ]; then
    echo "  Freeing port $port (PID(s): $(echo "$pids" | tr '\n' ' '))..."
    echo "$pids" | xargs kill -9 2>/dev/null || true
    sleep 0.4
  fi
}

# ── stop ──────────────────────────────────────────────────────────────────────
stop() {
  local killed=0

  # Try PID file first
  if [ -f "$PID_FILE" ]; then
    while read -r pid; do
      if [ -n "$pid" ] && kill -0 "$pid" 2>/dev/null; then
        kill "$pid" 2>/dev/null || true
        echo "  Stopped PID $pid"
        killed=1
      fi
    done < "$PID_FILE"
    rm -f "$PID_FILE"
  fi

  # Always also kill by port — catches orphaned processes the PID file missed
  kill_port "$BACKEND_PORT"
  kill_port "$FRONTEND_PORT"

  if [ "$killed" -eq 0 ] && ! lsof -ti tcp:"$BACKEND_PORT" >/dev/null 2>&1 && ! lsof -ti tcp:"$FRONTEND_PORT" >/dev/null 2>&1; then
    echo "No running portal found."
  else
    echo "Portal stopped."
  fi
}

# ── start ─────────────────────────────────────────────────────────────────────
start() {
  # Stop anything already running
  stop

  # Fresh database
  if [ -f "$DB_FILE" ]; then
    echo "Removing existing database..."
    rm "$DB_FILE"
  fi

  # Install dependencies if needed
  if [ ! -d "$BACKEND_DIR/node_modules" ]; then
    echo "Installing backend dependencies..."
    (cd "$BACKEND_DIR" && npm install)
  fi
  if [ ! -d "$FRONTEND_DIR/node_modules" ]; then
    echo "Installing frontend dependencies..."
    (cd "$FRONTEND_DIR" && pnpm install)
  fi

  echo "Starting backend on http://localhost:$BACKEND_PORT ..."
  cd "$BACKEND_DIR"
  node server.js > "$SCRIPT_DIR/backend.log" 2>&1 &
  BACKEND_PID=$!
  cd "$SCRIPT_DIR"

  sleep 1

  echo "Starting frontend on http://localhost:$FRONTEND_PORT ..."
  cd "$FRONTEND_DIR"
  pnpm dev > "$SCRIPT_DIR/frontend.log" 2>&1 &
  FRONTEND_PID=$!
  cd "$SCRIPT_DIR"

  # Write one PID per line
  printf '%s\n' "$BACKEND_PID" "$FRONTEND_PID" > "$PID_FILE"

  echo ""
  echo "Both services are running."
  echo "  Backend  → http://localhost:$BACKEND_PORT"
  echo "  Frontend → http://localhost:$FRONTEND_PORT"
  echo "  Logs     → backend.log / frontend.log"
  echo ""
  echo "Run './start.sh stop' to stop everything."
}

# ── dispatch ──────────────────────────────────────────────────────────────────
case "${1:-start}" in
  stop)  stop  ;;
  start) start ;;
  *)
    echo "Usage: $0 [start|stop]"
    exit 1
    ;;
esac
