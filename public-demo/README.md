# TradeStream public demo

[Open the sandbox](https://tradestream.nick-efe-oni.dev/) and choose **View Demo**. The five steps show a quote, a limit buy, execution, balances and an editable request. The walkthrough uses a separate instance and does not submit anything to your prompt automatically.

The site runs on Cloudflare Workers Static Assets. It reuses the [v2 terminal](../api-gateway/src/main/resources/static) and parser, not the local backend. The site cannot access the owner's machine, Java services, database or keys. Commands stay in memory in one tab. Refresh to start over. No registration or real credentials are needed.

## Simulation limits

- Synthetic quotes replenish on every request: five shares at $99 bid and $101 ask. No live prices, cross-user trades, DAY expiry, candles or background matching.
- The sandbox models LIMIT and MARKET orders, GTC/IOC/FOK, simple reservations, cancellations and a per-tab journal and portfolio. Resting orders do not encounter future counterparties. Execution is synchronous; latency and status output are simulated.
- Use [local Compose](../README.md#run-locally) to exercise real authentication, durable services, event delivery and recovery.

## Maintain the deployment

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
