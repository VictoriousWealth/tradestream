# Verification for the simulation protocol

## Browser and video checks

From the repository root with Node 22+, no Docker or Cloudflare account required:

```bash
node --test scripts/terminal.test.mjs scripts/sandbox.test.mjs scripts/video.test.mjs
node public-demo/build.mjs
```

The tests exercise the shared parser, replay the recorded API commands including intentional errors, check guest isolation and test MP4 byte ranges. The build checks caption count and wording against [the script](../public-demo/story.cjs) and generates chapters and the transcript. CI builds the site but does not publish it. Neither command plays the MP4 or verifies its timing.

On the [local preview](../public-demo/README.md#preview-and-publish) and [public site](https://tradestream.nick-efe-oni.dev/), check desktop, portrait and landscape layouts:

1. Select **View Demo**, confirm audible narration, enable captions and jump between chapters. Check a long order and a short command: each must be fully visible before Enter and the response must match the narration.
2. Expand **Text walkthrough**, close the dialog and reopen it. Playback should stop on close and restart from the beginning. Watching must not submit commands or change the guest balance.
3. Run the [guest exercise](terminal.md#buy-and-sell-in-the-sandbox) in a fresh tab. Expect $9,998 and ten AAPL after one round trip, not the full recording's $9,988. Check another tab still starts at $10,000. Reload to reset.
4. Confirm static files and media load without API fetches or XHR. Check [MP4 range delivery](../public-demo/README.md#maintain-the-deployment) separately.

## Local gateway and services

The local gateway integration suite checks that terminal assets are nonempty,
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

The gateway suite creates synthetic accounts and trades. It checks authorization, concurrent idempotency, rejected and partially filled orders, settlement, projections, cache reads and revocation. The older shell entry points run this same suite, not independent verification rounds.

Run `node scripts/recovery.mjs` only in the dedicated test project. It restarts Matching, temporarily stops and restores Transactions, posts malformed test input, verifies quarantine and replays real test messages. It requires the broker CLI inside Redpanda and asserts zero lag and empty outboxes. Do not run in parallel with terminal trading, the benchmark or liquidity provider.

For acceptance, rerun service tests and the gateway suite after corrections. Exercise a fresh project, replays and restart recovery, the terminal, and persistence after restart. Keep failures separate from final passes. See [delivery evidence](simulation-delivery.md).
