#!/usr/bin/env bash
set -euo pipefail

CMD=${1:-run}

case "$CMD" in
  build)
    docker compose build
    ;;
  start)
    docker compose up -d
    echo ""
    echo "Demo is running:"
    echo "  Consent Portal   → http://localhost:5173"
    echo "  Insurance Portal → http://localhost:3020"
    ;;
  run)
    docker compose up --build -d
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
    echo "Usage: ./start.sh [build|start|run|stop]"
    echo ""
    echo "  build   Build all Docker images"
    echo "  start   Start already-built containers"
    echo "  run     Build and start (default)"
    echo "  stop    Stop containers and delete all data"
    exit 1
    ;;
esac
