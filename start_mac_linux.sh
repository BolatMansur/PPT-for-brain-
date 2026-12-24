#!/usr/bin/env bash
set -e
cd "$(dirname "$0")"
echo "Starting Guide to Humans 3D Presentation at http://localhost:8766/"
if command -v python3 >/dev/null 2>&1; then
  (sleep 1 && (open "http://localhost:8766/" 2>/dev/null || xdg-open "http://localhost:8766/" 2>/dev/null || true)) &
  python3 -m http.server 8766
elif command -v node >/dev/null 2>&1; then
  (sleep 1 && (open "http://localhost:8766/" 2>/dev/null || xdg-open "http://localhost:8766/" 2>/dev/null || true)) &
  node serve.js
else
  echo "Open Guide_to_Humans_3D_Standalone.html directly in your browser."
fi
