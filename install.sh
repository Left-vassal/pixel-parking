#!/usr/bin/env sh
set -eu

SCRIPT_DIR="$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)"

if ! command -v node >/dev/null 2>&1; then
  echo "Error: Node.js 22+ is required. Please install Node.js 22+ first." >&2
  exit 1
fi

NODE_MAJOR="$(node -p "Number(process.versions.node.split('.')[0])")"
if [ "$NODE_MAJOR" -lt 22 ]; then
  echo "Error: Node.js 22+ is required (found $(node -v))." >&2
  exit 1
fi

node "$SCRIPT_DIR/scripts/install-plugin.mjs" "$@"

echo ""
echo "Quick start:"
echo "  1) Try instant interactive sandbox:  node \"$SCRIPT_DIR/bin/pixel-parking.mjs\" --demo"
echo "  2) Launch web console for your work: node \"$SCRIPT_DIR/bin/pixel-parking.mjs\""
