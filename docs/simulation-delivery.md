# Simulation delivery record

For the current release, see the [chapter guide](videos/README.md#walkthrough-chapters), [guest exercise](terminal.md#buy-and-sell-in-the-sandbox) and [verification procedure](test-strategy.md#browser-and-video-checks). The earlier recordings and implementation notes below are historical.

## Narrated public sandbox tour

Documentation check against `752187d`: replayed the 11 guest exercise lines
in a fresh simulator. Cash and AAPL moved from $10,000 and 10 to $9,899 and
11, then $9,998 and 10. All seven chapter labels and times matched the
generated player. The ten Node tests and public build passed. This was a
documentation check, not a new deployment or a rerun of the Java suites.

The seven-chapter tour replaces the short single-buy video. One real public
browser session covers all sandbox routes, buy and sell orders, fill policies,
holds, cancellations, retries, the journal, portfolio and terminal controls.
Private backend services and credentials are not used. After two round trips
the guest retains ten Apple shares and $9,988 of the initial $10,000.

Production: local Kokoro bf_emma at 0.97, 82 measured speech cues and English
captions. The recorder enlarges each live textarea value before Enter. All
37 submitted commands held at full magnification for at least 31 frames.
Proof review corrected the scroll target on long lists, wrapping of order
fields, button contrast and the asynchronous tour opening. The final mix
removes 60 ms of trailing padding. Picture and audio both end at 291.24 s.

Verification: ten Node tests passed, including replay of the recorded API
requests. The 7,281-frame H.264/AAC export passed media checks (-16.18 LUFS,
-1.55 dBTP). Still intervals reflect deliberate reading holds. Review included
sampled frames, local speech recognition and spot listening, not continuous
human playback. Cloudflare served the identical 14,661,135-byte file and
correct 206 ranges. Headless Chrome on the preview and live site verified
audio decoding, captions, chapter seeking, replay, command transcript,
unchanged guest state and interactive practice at 1360x850, 390x850 and
844x390. No console errors or fetch/XHR calls occurred.

## Recorded sandbox tutorial

**Superseded by the narrated tour.** The silent recording, file size and test counts in this section refer to commit `b2e21dc`.

Record a clean browser tab at the public terminal. Follow a single simulated
AAPL buy from the examples list to its order result and new position. The
header button will play this capture; the demo command keeps the guided tour.
No desktop, microphone, session credentials or private gateway data are needed.
The proof showed initial page load. Locate the first caption in the recorded
frames, zoom the text and move the pointer off the execution response.
The first full take exceeded the cue detector buffer. Restrict detection to the
opening and show the pointer only while pointing, not during page scroll.
On the release take, frame 36 at 25 fps is the first instruction. Trimmed the
loading frames and trailing idle time for a 43.6-second silent H.264 MP4.
The first mobile pause check showed controls covering the last instruction.
Reserve player space below the capture and handle media errors on the video.
The local Cloudflare preview passed playback, seek, replay and account isolation
at 1360x850, 390x850 and 844x390. Size the landscape heading to the dialog.
All seven sandbox and terminal tests passed.
The initial live deployment passed the same browser checks, but an HTTP
bytes=0-1 probe returned the entire recording. Route the MP4 through a
range handler and exercise it in CI before rechecking the live response.

Release verification: all nine Node tests passed. The live MP4 returned
206 for the first two and last 64 bytes, and 200 for the full 1,659,389
bytes. All three responses matched the local export byte for byte.
Headless Chrome repeated all three viewport checks on the custom domain.
Playback, seek, replay, close, the text alternative and the interactive
`demo` command passed with no console errors, fetch or XHR calls.

## Public terminal sandbox

**Initial deployment (`ada818c`).** This section predates the video player. The interactive walkthrough is now available through the `demo` command.

Target: tradestream.nick-efe-oni.dev on Cloudflare Workers Static Assets.
Keep visitors isolated from the local Compose stack and from each other.
Only demo assets should be uploaded; do not collect credentials or proxy requests.
Verify guest commands and the View Demo order walkthrough before sharing the URL.
The browser uses the same command parser, a guest-only simulator and a separate
walkthrough session. The local terminal continues to call the Java gateway.
Preview adjustment: use a short sandbox health response on entry so a long
quote does not scroll the banner out of view.
Cloudflare returned HTTPS 200. The walkthrough passed in Chrome at 1360 and
390 pixels with no fetch or XHR calls. A regression test caught a misleading
401 on explicit login: reject credential routes before checking sandbox auth.
Final deployment: [public terminal](https://tradestream.nick-efe-oni.dev/).
All seven served assets matched the build. Seven Node tests passed, and the
desktop and mobile Chrome rerun passed after the correction. The local page
with the updated shared script still called the real gateway health endpoint.

## V2 publication

The release combines the terminal-only application with the [previous main branch](https://github.com/VictoriousWealth/tradestream/tree/64c32d49e61975285631e64e214ec1d9f48794ac). The demo and historic review are preserved as v1 evidence. Use the [current setup](../README.md) and [test procedure](test-strategy.md), not intermediate instructions below. The chronological notes include superseded interfaces, failed checks and local-only builds.

## Terminal-only interface

Removed the visual desk, its assets, navigation and public gateway exceptions.
Four parser tests and two gateway tests passed. After rebuilding and restarting
only the gateway, the terminal, its three assets and health returned 200. The
root page had no desk link and the three retired URLs returned 401.
The earlier delivery entries below describe historical builds, not current routes.

## Browser API terminal (verified locally)

Serve a command-line HTTP client at the gateway root. Preserve the paper desk at
/desk.html. Exercise real public routes, including failure responses, without
adding a host shell, proxy, persistent credentials or internal service routes.
Parser tests caught a trailing brace in braced variable expansion. Corrected
the parser and retained the regression case in scripts/terminal.test.mjs.
The first image build timed out during the revoked-session test under load.
Limit Maven and its test fork to two processors and 384 MiB heap each in the
build stage only. No changes to runtime settings or test expectations.
The bounded build passed both session tests. The packaged gateway served .mjs
as application/octet-stream; use .js for the browser module and verify MIME
types against the running gateway, not just a static preview.

Final checks: four Node parser tests and two Maven session tests passed. All
seven static assets returned 200 with the expected content types. The desktop
and 390px previews returned real health data. Registration timed out in the
initial loaded preview; a fresh Chrome run against the final packaged image
passed health and unauthenticated assertions, Tab and history, registration,
login, refresh, explicit bearer balances, portfolio summary, quotes, candles,
transactions, a $0.01 AAPL paper limit buy, NEW to CANCELED, password and JWT
scrollback checks, logout and desk navigation. Only the gateway was recreated.
The full isolated trading and broker recovery suites below were not rerun for
this browser change.

Base 037fb73. Branch feat/trading-simulation-hardening. Historical reviews, diagrams and benchmark captures describe the previous protocol. This record tracks the replacement and its evidence.

## Plan before implementation

- Correctness (in progress). Single ordered command stream per symbol, transaction-local price/time queues, idempotent outcomes, database-backed outboxes, wallet reservation and settlement. Test no-liquidity, expiry, replay, cancellation and failed transactions.
- Access control (planned). Bind commands and reads to verified identities, rotate refresh sessions, protect internal calls. Test wrong-owner, wrong-token and logout cases.
- Product (planned). Market catalogue, quotes, orders, executions, account and portfolio reporting, simulated liquidity and live dashboard.
- Operations (planned). Repeatable builds, migrations, integration assertions, monitoring, recovery, benchmark timing and CI.
- Acceptance (pending). Four successful verification passes on the final changes, followed by the requested email. Record failures and reruns separately.

Keep the simulation local, isolated from real trading and existing Docker volumes. Use the existing Spring service boundaries. Reservations belong with Orders to avoid a distributed transaction on placement.


## Transport in progress

Compose builds from services/ to include shared HTTP, Kafka and outbox sources. The gateway builds its own Java 21 jar. Use a new Compose project, fresh databases and a private INTERNAL_TOKEN. Delivery is at least once. Failed listeners block the partition rather than skipping financial records; inspect logs, lag and oldest outbox age before restarting. No historical wallet backfill is implied.

## Orders implemented, pending tests

Accounts start with 10,000 USD and 10 AAPL at 100. Orders reserves funds or inventory, checks precision and caps market buys at 1,000 USD/share. GET /api/orders and /api/orders/balances are owner-only. An optional Idempotency-Key binds a request to one order. A cancel returns 202; only the engine can finalize it. Remaining holds are released on final rejection or cancellation.

## Matching and projections implemented, pending tests

order.commands.v2 (PLACE/CANCEL, keyed by ticker) -> execution.result.v2 (fills and terminal outcomes) -> trade.settled.v2 (both owners, stable trade ID) -> transaction.recorded.v2 (stable transaction ID, user:ticker key). A command rebuilds a private book excluding its owner. Candle open/close use event time; cache invalidation runs after commit. Portfolio rejects an impossible sell instead of silently truncating it.

## Identity implemented, pending tests

Registration owns auth migrations. Gateway validates issuer, audience, access type, scope and live session; downstream services require the shared internal token. Refresh consumes the previous session atomically; logout removes all sessions for that user. Auth must be reachable on protected requests. Only health and the static desk are public GET routes.

## First checks and correction

Orders Gradle suite passed before expanded coverage. The single-stock grant made the remaining symbols unusable. All six symbols now start at ten shares each with a reference price of 100; portfolio marks update from settled trades. Added order fill, book priority, FOK, market and UTC boundary checks. Compose build started; no acceptance round counted yet.

## Validation in progress

Added scripts/unit.sh and scripts/verify.mjs, wired into CI. The latter uses the gateway only and unique accounts; run in isolation. Existing database-bound smoke contexts require RUN_CONTEXT_TESTS=true. Orders retains its H2 context check by default.

Added default registration, JWT, journal deduplication and long-only position tests. Fixed whitespace from the auth edit and pointed the local deploy helper at the same Compose project.

## Desk in progress

The same-origin gateway serves a polling desk at /. The quote endpoint groups active depth by price and removes the caller's own orders. Tokens are in memory only. The account can submit orders, cancel outstanding quantities and inspect fills and positions. Market data is simulated, not a live exchange feed.

## Resuming verification

The preflight was interrupted for disk pressure before full verification. Restart from zero rounds. Corrected the transaction processor shared source locations and added explicit JUnit launchers to its build and Market Data. Run unit and Docker builds in sequence. Then verify persistence, fault recovery, repeatability and the desk against isolated simulation data.

Docker preflight: use a locked Gradle build cache, a Maven cache, the installed broker digest, one Compose worker and explicit execution topic. Use MockitoBean for the Spring MVC slice.

## Lifecycle and recovery checks

Preflight: seven Gradle builds successful, 19 passed, six environment-bound startup checks skipped. Restore DAY (midnight UTC), poison-record quarantine, broker replay, engine restart and IOC partial-fill coverage before counting acceptance. Expiry must share the order command queue. Only undecodable records may bypass normal retries, after an acknowledged diagnostic copy.

Added optional, bounded demo liquidity via normal user orders (node scripts/liquidity.mjs), a wall-clock benchmark (bash bench.sh) and public checks for depth, concurrent reservation, immediate cancel and partial market IOC. Do not run the demo or benchmark during verification. Historical benchmark artifacts are not current performance evidence.

Added a separate local recovery exercise: restart with a resting order, quarantine a malformed command, fill the recovered order, replay all four event types and check lag, queues, cash and projections. Bounded individual JVM heap and processor use for the local stack. Existing Docker workloads remain untouched.

## Documentation migration

Root quickstart, API, event contracts, security, limitations, testing and runbook now describe v2. Existing service-specific notes below their migration notices are historical. Performance numbers must be regenerated on the current protocol.

## Test isolation

Replace the six conditional startup checks with a shared H2 test profile. Authentication mocks only its key-dependent signer in the context test. The unit runner also packages bootJars; an optional local Compose overlay can use those exact files for iterative checks. Normal CI and the default launcher build from source.

Serialized login, refresh and logout using a per-user row lock. Added a database transaction regression that fails the second leg, checks holds, orders, outbox and replay markers, then retries the corrected event twice. Settlement now requires both pre-opened balance rows.

Gateway tests now sign ephemeral PS256 fixtures, use a loopback session stub, check a read-only principal, and reject refresh, expired, wrong-audience and revoked tokens. Access expiry must be present.

Preflight failure: H2 did not recognize PostgreSQL TIMESTAMPTZ in the outbox fixture. Added a test-only type alias before executing the actual SQL files, preserving Flyway migration checksums. Retry required.

The corrected H2 settlement rollback and replay test passed. Initial Compose preflight timed out before Spring opened the HTTP ports under concurrent startup. Migrations were running, not a successful acceptance. Added JVM startup limits, probe grace periods and a staged startup helper. Stopped just the four preflight applications while building corrected jars.

## Integrated preflight

Staged launch healthy across 16 containers. Gradle: 27 passed, 0 skipped. Maven: 2 passed, 0 skipped. Public preflight passed trading, validation, ownership, cached reads, journal and concurrency but failed logout with a redirect to auth-service. Disable the default servlet logout handler to reach database revocation. Reject redirects in the API client. Acceptance not yet counted.

Logout correction passed the full public suite. All 16 containers healthy. Recovery preflight hit a 12-second registration timeout before any order. Set bounded 30-second client and 60-second projection deadlines, and allow up to 240 seconds for the isolated restart. No financial assertions removed.

Engine restarted with the original AMZN order, malformed command quarantined and two shares filled at 105 (verified in Orders PostgreSQL). HTTP polling failed with 504 despite settlement. Replaced shorthand circuit breaker parameters with explicit names and fallback URIs, bounded connect/response/deadline limits and added a controlled journal outage check. No failed attempt counts toward acceptance.

Recovery preflight passed after gateway correction: matched across restart, quarantined malformed input, replayed all four events without projection drift, drained all outboxes, observed zero lag on six groups and verified 503 during a temporary transaction-processor outage and successful reads after restart.

## Acceptance

1. Updated public suite passed with 16/16 Compose containers healthy. Gradle reports: 27 tests, no skips or failures. Rebuilt Maven gateway: 2 tests, no skips or failures. Additional browser, recovery and persistence rounds pending.

Browser preflight: 390px mobile viewport showed a $100 cash hold and full release on cancel. Found a stale success notice, replacement of unchanged order rows on every poll, and a missing favicon. Corrected the desk, including limit display. Restart acceptance count on the final image.

## Final image checks (supersedes initial count)

1. Public suite passed on the rebuilt gateway and tested service jars. Maven reported two successful tests; the seven Gradle reports totalled 27, zero skips and zero failures. Authentication was retested after the logout fix.
2. Browser login at desktop size, then 390x844 order placement and cancellation. Same cancel button survived multiple polls; $100 released and $10,000 available, cancellation notice and logout confirmed. No console error on fresh load. Public suite repeated successfully.

3. Restarted Matching with a resting order. Verified quarantined malformed input, FOK fill, duplicate command, execution, settlement and ledger events. All six groups at zero lag, all three outboxes empty. Stopped the journal, confirmed the gateway's structured 503, restarted it, then ran the full public suite successfully.
4. Persistence and public suite passed. Before stopping all 16 isolated containers, 62 orders, 39 total filled shares across both legs, 190 units of each ticker, $190,000 USD, zero reserved and empty Orders outbox.
 All totals matched exactly on restart, before any new traffic. All 16 containers returned healthy. The fourth public suite passed. Benchmark smoke completed 6/6 writes and 8/8 reads at concurrency two; this small sample is not a performance claim. Five-second demo posted and withdrew quotes. After these additional trades there were 91 orders, 62 canceled, seven rejected, 22 filled, zero active, zero reserved, empty Orders outbox, 240 shares per symbol and $240,000 across 24 funded users. An additional fresh TSLA DAY test backdated its own Orders timestamp by one day in the isolated database. The scheduler expired it, removed the quote and released inventory.

## Historical local handoff

Local feature branch only. The verified stack used source-built JVM images, the final gateway image and the seven tested local bootJars via compose.local-jars.yml. Use LOCAL_JARS=1 bash scripts/start.sh for those files or bash scripts/start.sh for normal from-source deployment. Do not run demo and acceptance concurrently. The four rounds cover the local simulation, not a production deployment, remote CI run, v1 migration or proof of absence of every defect. See known-risks-and-non-goals.md. Historical performance captures and roadmap items are not acceptance evidence.
