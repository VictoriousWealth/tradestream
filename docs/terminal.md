# Browser API terminal

## Buy and sell in the sandbox

Open the [public terminal](https://tradestream.nick-efe-oni.dev/) in a fresh tab. No login is required.
**View Demo** plays the [narrated walkthrough](videos/README.md#walkthrough-chapters) without changing your account.
Type `demo` for a separate guided session. Its final **Try in terminal** button puts a buy order in your prompt for review. Press Enter to submit it or Escape to discard it.

To reproduce the first round trip yourself, run each line once, in order. If you submitted the guided buy already, reload before starting. The terminal fills in `$USER_ID` and `$ORDER_ID` for you.

```text
GET /api/orders/balances
GET /api/quotes/AAPL
POST /api/orders {"userId":"$USER_ID","ticker":"AAPL","side":"BUY","quantity":1,"type":"LIMIT","price":101,"timeInForce":"GTC"}
expect 202
GET /api/orders/$ORDER_ID
GET /api/portfolio/$USER_ID/positions/AAPL
POST /api/orders {"userId":"$USER_ID","ticker":"AAPL","side":"SELL","quantity":1,"type":"MARKET","timeInForce":"IOC"}
GET /api/transactions/$USER_ID
GET /api/orders/balances
GET /api/portfolio/$USER_ID/positions
GET /api/portfolio/$USER_ID/summary
```

| Checkpoint | Available cash | AAPL shares |
| --- | ---: | ---: |
| Fresh tab | $10,000 | 10 |
| Limit buy fills at the $101 ask | $9,899 | 11 |
| Market sale fills at the $99 bid | $9,998 | 10 |

`expect 202` checks acceptance. Look for `FILLED` on the order and compare the two execution prices in the journal. The $2 difference explains why the share count returns to ten but cash falls. The portfolio summary excludes cash.

For cancellation, fill policies and retries, see **Text walkthrough** in the player. Seeking moves the video, not your account. Use the earlier commands to recreate the required state. `clear` only clears the display; reloading resets the guest account.

## Local gateway

The rest of this guide uses the Java stack. Unlike the sandbox, the local book starts empty and orders need another participant to fill.

[Start TradeStream](../README.md#run-locally) and open http://127.0.0.1:18080/. Use `help` for syntax, `routes` for endpoints grouped by service and `examples` for editable requests. The first health request runs automatically.

## Check authentication

At the gateway root, enter one command at a time. The initial health check is real.
The terminal uses Fetch, not a shell or installed curl. Use only synthetic credentials.

```text
curl -i /actuator/health
expect 200
register demo_user
login demo_user
curl /api/orders
expect 401
curl -H "Authorization: Bearer $TOKEN" "$BASE/api/orders"
expect 200
GET /api/portfolio/$USER_ID/summary
GET /api/orders/instruments
```

The 401 above is intentional. The curl subset sends only explicit authentication. GET and POST attach your current access token on protected routes. Use `whoami` for the user ID and `refresh` to rotate the session. `logout` revokes all sessions for this account.

## Match two orders

Use a fresh, empty simulation without the liquidity helper. Keep your first tab signed in. Open the same URL in a second tab and sign in as a different account. Each tab keeps its own session. Choose unused names on registration. Each line below is a separate command.

**Seller, second tab:**

```text
register demo_seller
login demo_seller
POST /api/orders {"userId":"$USER_ID","ticker":"AAPL","side":"SELL","quantity":1,"type":"LIMIT","price":101,"timeInForce":"GTC"}
expect 202
GET /api/orders/$ORDER_ID
```

**Buyer, first tab:** wait until the quote shows the seller's ask. Do not repeat the POST if a read is slow.

```text
GET /api/quotes/AAPL
POST /api/orders {"userId":"$USER_ID","ticker":"AAPL","side":"BUY","quantity":1,"type":"LIMIT","price":101,"timeInForce":"GTC"}
expect 202
GET /api/orders/$ORDER_ID
GET /api/orders/balances
GET /api/transactions/$USER_ID
GET /api/portfolio/$USER_ID/positions/AAPL
GET /api/market-data/candles/AAPL/latest?interval=1m
```

Repeat the reads until both orders show FILLED. For two fresh accounts with no other trading, the buyer now has $9,899 and 11 AAPL; the seller has $10,101 and 9 AAPL. Their journal rows share a trade ID. Reports can lag settlement.

## Cancel a resting order

Only use `POST /api/orders/$ORDER_ID/cancel` on an open order. Poll `GET /api/orders/$ORDER_ID` to verify the result. The placeholder names the last accepted order in this session, not the last attempted order. Use the actual UUID if unsure.

## Input and safety

`register` and `login` prompt for a password. A placement that returns 202 sets
`$ORDER_ID` even if matching later rejects the order. A 400 or 409 does not
replace it. Inspect state after a timeout before retrying a write. For a
retryable curl order include both `-H "Authorization: Bearer $TOKEN"` and
`-H "Idempotency-Key: example-1"` on the first request. Reuse the exact body
and key only for retries of that order.

Supported curl subset: -X GET/POST, -i (browser-visible headers, excluding sensitive
fields), -s/-S, -H (Authorization, Accept, Content-Type, Idempotency-Key) and one
inline body with -d, --data, --data-raw or --json. JSON is the default content type.
Quote curl JSON in single quotes. Shift+Enter inserts a newline. Tab completes;
Up/Down recall safe commands; Ctrl+L clears output; Escape stops waiting but cannot
undo writes. No pipes, shell variables beyond the documented placeholders, files,
external origins, redirects, internal endpoints or arbitrary shell commands.
