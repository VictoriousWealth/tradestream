# Verification for the simulation protocol

Run `bash scripts/unit.sh` with JDK 17. The gateway uses JDK 21 in Docker. Startup tests use H2 with broker listeners off. Auth uses a mock signer for startup and a fresh RSA pair in the token test. For quick service retests after the first full Docker build, run the unit script to generate bootJars and use LOCAL_JARS=1 bash scripts/start.sh after stopping the previous stack. This mounts read-only jars from the host, not a gateway build; rebuild the gateway separately if changed. Compose health checks exercise full application startup with real dependencies.

Use a fresh dedicated Compose project with no unrelated orders. Run `bash scripts/stack.sh up -d --build --wait --wait-timeout 360`, then `node scripts/verify.mjs` with Node 20+. This creates synthetic accounts and trades. The suite checks authorization, concurrent idempotency, rejected and partially filled orders, settlement, projections, cache reads and revocation. The older shell entry points run this same suite, not independent verification rounds.

Run `node scripts/recovery.mjs` only in the dedicated test project. It restarts Matching, posts malformed test input, verifies quarantine and replays real test messages. It requires the broker CLI inside Redpanda and asserts zero lag and empty outboxes. Do not run in parallel with the desk, benchmark or liquidity provider.

For acceptance, rerun service tests and the public suite after corrections. Exercise a fresh project, replays and restart recovery, the desk, and persistence after restart. Keep failures separate from final passes. See [delivery evidence](simulation-delivery.md).
