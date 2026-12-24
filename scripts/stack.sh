#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
umask 077
mkdir -p secrets
if [[ ! -e secrets/jwt_private.pem && ! -e secrets/jwt_public.pem ]]; then
  openssl genpkey -algorithm RSA -pkeyopt rsa_keygen_bits:3072 -out secrets/jwt_private.pem
  openssl pkey -in secrets/jwt_private.pem -pubout -out secrets/jwt_public.pem
fi
if [[ ! -e secrets/internal ]]; then
  openssl rand -hex 32 > secrets/internal
fi
export INTERNAL_TOKEN="$(<secrets/internal)"
export COMPOSE_PROJECT_NAME="${COMPOSE_PROJECT_NAME:-tradestream-v2}"
export GATEWAY_PORT="${GATEWAY_PORT:-18080}"
export COMPOSE_PARALLEL_LIMIT="${COMPOSE_PARALLEL_LIMIT:-1}"
if [[ "${LOCAL_JARS:-0}" == 1 ]]; then
  exec docker compose -f docker-compose.yml -f compose.local-jars.yml "$@"
fi
exec docker compose "$@"
