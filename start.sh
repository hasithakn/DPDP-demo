#!/usr/bin/env bash
set -euo pipefail

CMD=${1:-run}

case "$CMD" in
  run)
    docker compose up --build -d
    echo ""
    echo "Demo is running:"
    echo "  Consent Portal   → http://localhost:5173"
    echo "  Insurance Portal → http://localhost:3020"
    ;;
  start)
    docker compose up -d
    echo ""
    echo "Demo is running:"
    echo "  Consent Portal   → http://localhost:5173"
    echo "  Insurance Portal → http://localhost:3020"
    ;;
  stop)
    docker compose down -v
    echo "All containers and volumes removed."
    ;;
  *)
    echo "Usage: ./start.sh [run|start|stop]"
    echo ""
    echo "  run     Build and start (default)"
    echo "  start   Start already-built containers"
    echo "  stop    Stop containers and delete all data"
    exit 1
    ;;
esac
