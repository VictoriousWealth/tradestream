# Gateway API (simulation v2)

This reference is for the **local Java gateway**. The [public terminal](terminal.md#buy-and-sell-in-the-sandbox) interprets a subset of these paths in the browser. Its domain is not an API base URL. Type `routes` there to see supported requests.

Base: `http://127.0.0.1:18080/api`. See the [browser walkthrough](terminal.md) for an end-to-end trade. Send JSON. POST /users/register and /auth/login take username and password. Login returns user_id, access_token and refresh_token. Send `Authorization: Bearer <access_token>` on protected requests. POST /auth/refresh with refreshToken returns a new pair and invalidates the previous session. POST /auth/logout revokes all sessions for the signed-in account.

## Orders

POST /orders with an optional Idempotency-Key (1-100 characters, unique per user). Retry an uncertain request with the same key and body. The userId must be the authenticated UUID.

```json
{"userId":"00000000-0000-0000-0000-000000000001","ticker":"AAPL","side":"BUY","type":"LIMIT","timeInForce":"GTC","quantity":1.25,"price":101}
```

- BUY/SELL; quantity 0.000001 to 999999.999999, at most six fractional digits.
- LIMIT price $0.01 to $1000.00, cents only. MARKET omits price. Market buys reserve $1000 per share. Market remainders never rest.
- GTC rests until cancelled. DAY expires at the next UTC midnight. IOC cancels any remainder. FOK rejects without execution if full quantity is unavailable.
- HTTP 202 means accepted, not filled. Poll GET /orders/{id}. NEW or PARTIALLY_FILLED orders accept POST /orders/{id}/cancel. CANCEL_PENDING can still fill. Final states: FILLED, CANCELED, REJECTED and EXPIRED. remainingQuantity is unfilled quantity, not necessarily active liquidity.
- GET /orders lists the latest 100. GET /orders/balances returns available and reserved assets. GET /orders/instruments lists symbols. GET /quotes/{ticker} shows other users' depth grouped by side and price.
- Invalid inputs: 400. Invalid session: 401. Owner mismatch: 403 or 404. Insufficient resources, conflicting key or invalid transition: 409. Throttled: 429. Downstream fallback: 503.

## Reports

- GET /transactions/{userId}, /transactions/{userId}/ticker/{ticker}, /transactions/{userId}/since?iso=<UTC instant>. Zero-based page, size up to 500, sort by executedAt, ticker, price, quantity or side with optional asc/desc.
- GET /portfolio/{userId}/positions, /positions/{ticker} under the same prefix, or /portfolio/{userId}/summary. Market value excludes cash. Mark is the latest trade or the $100 opening reference.
- GET /market-data/candles/{ticker}?interval=1m&limit=100 or /market-data/candles/{ticker}/latest?interval=1m. Intervals 1m, 5m, 1h and 1d. Limit 1-1000. Latest returns 404 before the first trade.

Reports converge asynchronously. Use the order and balances for settlement status.
