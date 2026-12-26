# Verification for the simulation protocol

For the [public sandbox](../public-demo/README.md), run `node --test scripts/sandbox.test.mjs scripts/video.test.mjs`
and `node public-demo/build.mjs`. CI builds the site but does not publish it.
The sandbox tests replay the narrated API calls in order, including the
intentional errors, and check the closing cash and inventory. The site build
checks caption text against the script before generating chapter links.
Verify the walkthrough with desktop and mobile browsers and check session isolation.

Run `node --test scripts/terminal.test.mjs` with Node 22+ for the browser request
language. The public integration suite checks that terminal assets are nonempty,
have browser-compatible MIME types and the retired desk is unavailable. In Chrome, check
the initial health response, history, Tab completion, masked credentials,
explicit vs implicit auth, status assertions, order placement and cancellation,
and logout. Use a fresh synthetic account. Never post live credentials.

Run `bash scripts/unit.sh` with JDK 17. The gateway uses JDK 21 in Docker. Startup tests use H2 with broker listeners off. Auth uses a mock signer for startup and a fresh RSA pair in the token test. For quick service retests after the first full Docker build, run the unit script to generate bootJars and use LOCAL_JARS=1 bash scripts/start.sh after stopping the previous stack. This mounts read-only jars from the host, not a gateway build; rebuild the gateway separately if changed. Compose health checks exercise full application startup with real dependencies.

## Isolated integration run

Use a fresh project with no unrelated orders and an unused loopback port. In a dedicated shell from the repository root:

```bash
export COMPOSE_PROJECT_NAME=tradestream-test-release
export GATEWAY_PORT=18081
bash scripts/start.sh
node scripts/verify.mjs
node scripts/recovery.mjs
bash scripts/stack.sh down
```

Keep both variables set for the whole run. Choose a new project name beginning with `tradestream-test` for a clean repeat; stopping the stack retains volumes. [CI](../.github/workflows/ci.yml) uses an isolated runner with the default project and port.

The public suite creates synthetic accounts and trades. The suite checks authorization, concurrent idempotency, rejected and partially filled orders, settlement, projections, cache reads and revocation. The older shell entry points run this same suite, not independent verification rounds.

Run `node scripts/recovery.mjs` only in the dedicated test project. It restarts Matching, temporarily stops and restores Transactions, posts malformed test input, verifies quarantine and replays real test messages. It requires the broker CLI inside Redpanda and asserts zero lag and empty outboxes. Do not run in parallel with terminal trading, the benchmark or liquidity provider.

For acceptance, rerun service tests and the public suite after corrections. Exercise a fresh project, replays and restart recovery, the terminal, and persistence after restart. Keep failures separate from final passes. See [delivery evidence](simulation-delivery.md).
