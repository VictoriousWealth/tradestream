#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
stack() { bash scripts/stack.sh "$@"; }
if [[ "${LOCAL_JARS:-0}" != 1 ]]; then
  stack build
fi
start() { stack up --no-build -d --wait --wait-timeout 420 "$@"; }
start user-registration-service
start auth-service orders-service
start matching-engine market-data-consumer
start portfolio-service transaction-processor
start api-gateway
