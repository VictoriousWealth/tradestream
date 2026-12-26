# TradeStream public demo

[Open the sandbox](https://tradestream.nick-efe-oni.dev/) and choose **View Demo** to play a screen recording with on-screen instructions and a text alternative. Type `demo` for the separate interactive walkthrough. Watching the video never submits commands or changes your account.

The site runs on Cloudflare Workers Static Assets. It reuses the [v2 terminal](../api-gateway/src/main/resources/static) and parser, not the local backend. The site cannot access the owner's machine, Java services, database or keys. Commands stay in memory in one tab. Refresh to start over. No registration or real credentials are needed.

## Simulation limits

- Synthetic quotes replenish on every request: five shares at $99 bid and $101 ask. No live prices, cross-user trades, DAY expiry, candles or background matching.
- The sandbox models LIMIT and MARKET orders, GTC/IOC/FOK, simple reservations, cancellations and a per-tab journal and portfolio. Resting orders do not encounter future counterparties. Execution is synchronous; latency and status output are simulated.
- Use [local Compose](../README.md#run-locally) to exercise real authentication, durable services, event delivery and recovery.

## Maintain the deployment

Only `/walkthrough.mp4` needs Worker routing ahead of static files. The
video handler serves single byte ranges from the bundled MP4. Keep the
recording small because range requests buffer it in memory. Check that
`curl -sS -D - -o /dev/null -r 0-1 https://tradestream.nick-efe-oni.dev/walkthrough.mp4`
returns HTTP 206 and two bytes. Tests: `node --test scripts/video.test.mjs`.

The [43.6-second recording](walkthrough.mp4) is a real public sandbox session,
not the v1 architecture video. To make another take, use Chrome, FFmpeg,
ffprobe and Playwright on Node's module path. Run `node public-demo/record.cjs --proof`
for a shortened rehearsal, then `node public-demo/record.cjs`. Each creates a new
ignored takes directory with the tab recording, measured cues and MP4.
Only the capture tab receives the pointer and instruction overlays. Verify
opening and closing frames, response text and pacing before replacing the
release MP4. Keep the text walkthrough in index.html synchronized with it.

From the repository root with Node 22+ and Cloudflare access:

```bash
node --test scripts/terminal.test.mjs scripts/sandbox.test.mjs
node public-demo/build.mjs
npx wrangler dev --config public-demo/wrangler.jsonc --local
```

Test the tour on desktop and mobile. Confirm the first order yields 11 AAPL and $9,899 cash, and reload resets the balance. Check that no fetch or XHR calls occur. The generated dist directory is ignored. The build only accepts the listed files. Never point the asset directory at the repository root.

Publishing is manual. Check the target account and custom domain before running:

```bash
npx wrangler whoami
npx wrangler deploy --config public-demo/wrangler.jsonc
```

Verify the HTTPS site again after deployment. The headers file disables outbound API connections. Keep all simulation files on this origin.
