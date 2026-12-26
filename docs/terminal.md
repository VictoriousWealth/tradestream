# Browser API terminal

For a narrated screen recording, choose **View Demo** on the [public sandbox](https://tradestream.nick-efe-oni.dev/).
Use the chapter selector to jump to buying (00:49), selling and portfolio
checks (01:36), reservations and cancellation (02:15), fill policies (02:41),
request testing (03:21) or practice and reset (04:12). Open Text walkthrough
to select the exact commands. Later requests depend on earlier account state.
Type `demo` there for the interactive step-by-step alternative.
It uses a temporary guest account and simulated responses, not the Java backend.
The authentication and two-account instructions below require the local stack.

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

Both identity commands prompt for a password.
GET and POST use your session; curl requires explicit Authorization. Use refresh
to rotate credentials. $ORDER_ID refers to the last accepted order, not a rejected
attempt. Only active orders can be cancelled. Inspect state after a timeout before
retrying a write. Use curl -H "Idempotency-Key: example-1" for deliberate retries.

Supported curl subset: -X GET/POST, -i (browser-visible headers, excluding sensitive
fields), -s/-S, -H (Authorization, Accept, Content-Type, Idempotency-Key) and one
inline body with -d, --data, --data-raw or --json. JSON is the default content type.
Quote curl JSON in single quotes. Shift+Enter inserts a newline. Tab completes;
Up/Down recall safe commands; Ctrl+L clears output; Escape stops waiting but cannot
undo writes. No pipes, shell variables beyond the documented placeholders, files,
external origins, redirects, internal endpoints or arbitrary shell commands.
