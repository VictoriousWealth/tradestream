# TradeStream public demo

[Open the sandbox](https://tradestream.nick-efe-oni.dev/) and choose **View Demo** for a narrated recording. Pick a chapter, enable English captions or expand the command transcript. Type `demo` for separate interactive practice. Watching the video never submits commands or changes your account.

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

The [4:51 film](walkthrough.mp4) follows one real browser sandbox session.
It uses local AI narration (Kokoro-82M MLX, British bf_emma, speed 0.97),
without system speech, music, desktop capture or a paid API. The capture-only
zoom reads the live input. Editorial holds follow the measured voice takes.

To rebuild on the production Mac, set `S` to Video Director Pro's scripts
directory. Use its offline Kokoro environment with English data, Python 3.11,
FFmpeg, Chrome and Playwright on Node's module path. Preserve previous takes
outside the build directory before starting a new edit.

```bash
D=public-demo/takes/narrated
node public-demo/story.cjs
python3 "$S/takes.py" "$D/story.json" "$D/voice"
python3 "$S/timeline.py" "$D/story.json" "$D/voice" "$D/edit"
node public-demo/record.cjs --proof
node public-demo/record.cjs
```

Review the MP4, command frame log, spoken amounts, scroll positions and last
frame before releasing the take as `walkthrough.mp4` and its corresponding
`edit/film.vtt` as `walkthrough.vtt`. Do not deploy the raw takes.

From the repository root with Node 22+ and Cloudflare access:

```bash
node --test scripts/terminal.test.mjs scripts/sandbox.test.mjs scripts/video.test.mjs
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
