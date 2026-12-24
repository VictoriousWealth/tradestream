#!/usr/bin/env bash
set -euo pipefail
exec bash "$(dirname "$0")/../scripts/stack.sh" up --build --wait --wait-timeout 360 -d "$@"
