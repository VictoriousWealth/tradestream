#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
for dir in services/*; do
  [[ -f "$dir/gradlew" ]] || continue
  echo "Testing $dir"
  bash "$dir/gradlew" -p "$dir" --max-workers=2 test bootJar --rerun-tasks
done
