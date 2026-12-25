# Gateway API: v1

## Walkthrough: one matched trade

Start the [v1 stack](../README.md#run-locally). Run these blocks in order in **one Bash session** with curl, OpenSSL and jq. Use an isolated empty book. The commands create two synthetic accounts and leave records in the development databases. Do not enable shell tracing or publish the responses containing credentials.

### 1. Register and sign in

```bash
base=http://127.0.0.1:8080/api
account() {
  local payload
  payload=$(jq -nc --arg u "demo$(openssl rand -hex 8)" --arg p "$(openssl rand -hex 20)" \
    '{username:$u, password:$p}')
  curl -fsS -H 'Content-Type: application/json' -d "$payload" "$base/users/register" >/dev/null || return 1
  curl -fsS -H 'Content-Type: application/json' -d "$payload" "$base/auth/login" |
    jq -ec 'select(.user_id and .access_token) | {user_id, access_token}'
}
seller=$(account)
buyer=$(account)
```

Both variables should be nonempty. If either call fails, stop and check the [runbook](operational-runbook.md). The example uses generated passwords and does not retain them for later sign-in.

### 2. Rest a sell, then cross it

```bash
call_api() {
  local account=$1 path=$2
  shift 2
  curl -fsS -H "Authorization: Bearer $(jq -er .access_token <<<"$account")" "$@" "$base/$path"
}
place() {
  local body
  body=$(jq -nc --arg uid "$(jq -er .user_id <<<"$1")" --arg side "$2" \
    '{userId:$uid, ticker:"AAPL", side:$side, type:"LIMIT", timeInForce:"GTC", quantity:1, price:100}')
  call_api "$1" orders -H 'Content-Type: application/json' -d "$body" | jq -er .id
}
ask=$(place "$seller" SELL)
bid=$(place "$buyer" BUY)
```

Each accepted request returns HTTP 202. Wait briefly and **repeat only the reads** below if consumers are still processing. Retrying a placement can create another order.

### 3. Verify each projection

```bash
uid=$(jq -er .user_id <<<"$buyer")
call_api "$seller" "orders/$ask" | jq '{status,filledQuantity,remainingQuantity}'
call_api "$buyer" "orders/$bid" | jq '{status,filledQuantity,remainingQuantity}'
call_api "$buyer" "transactions/$uid" | jq .
call_api "$buyer" "portfolio/$uid/positions/AAPL" | jq .
call_api "$buyer" 'market-data/candles/AAPL/latest?interval=1m' | jq .
```

On an otherwise empty book, expect both orders to reach `FILLED` with one unit filled and zero remaining. Look for a BUY ledger entry, one AAPL share in the buyer's position and a candle closing at 100. Transactions and candles process the fill independently. A missing position immediately after the HTTP response does not establish a failed trade.

When finished, run `unset seller buyer uid ask bid`. This clears your local variables, not the accounts or token validity.

## Request rules

- Use the login response's `user_id` in order bodies and account paths. Send `Authorization: Bearer <access_token>` on protected requests.
- Orders accept BUY or SELL, LIMIT or MARKET, and GTC, IOC or FOK. Supply a price for LIMIT and omit it for MARKET. DAY is not in the v1 enum.
- Only cancel an open order. A successful HTTP response does not guarantee Matching consumed the cancellation before a concurrent trade.
- The v1 API has no browser terminal, balance endpoint or quote endpoint. See the [v2 preview](terminal-preview.md) for the distinct development protocol.

## Gateway routes

| Area         | Gateway Route                                    | Auth | Rewrites to…                                 |
| ------------ | ------------------------------------------------ | :--: | -------------------------------------------- |
| Auth         | `POST /api/auth/login`                           |  No  | `/login` → authentication-service (8082)     |
| Auth         | `POST /api/auth/refresh`                         |  No  | `/refresh` → authentication-service (8082)   |
| Users        | `POST /api/users/register`                       |  No  | `/register` → user-registration (8081)       |
| Orders       | `POST /api/orders`                               |  Yes | `/orders` → orders-service (8085)            |
| Orders       | `GET /api/orders/{id}`                           |  Yes | `/orders/{id}`                               |
| Orders       | `POST /api/orders/{id}/cancel`                   |  Yes | `/orders/{id}/cancel`                        |
| Transactions | `GET /api/transactions/**`                       |  Yes | (no rewrite) → transaction-processor (8084)  |
| Portfolio    | `GET /api/portfolio/{userId}/positions[...]`     |  Yes | `/portfolio/...` → portfolio-service (8087)  |
| Portfolio    | `GET /api/portfolio/{userId}/summary`              |  Yes | `/portfolio/{userId}/summary`                |
| Market Data  | `GET /api/market-data/candles/{ticker}[/latest]` |  Yes | `/candles/...` → market-data-consumer (8083) |

Notes:
* **Login** is IP rate-limited via Redis (10 r/s, burst 20).
* **`/api/auth/refresh`** and **`/api/users/register`** are **internal-only** at the downstream services via `X-Internal-Caller: api-gateway`.
* Among actuator routes, only `GET /actuator/health` and `GET /actuator/info` are public.

---

## Service Endpoints (Internal)

### Authentication Service (8082)
* `POST /login` → issues access + refresh tokens (PS256).
* `POST /refresh` → requires `X-Internal-Caller: api-gateway`.

### User Registration Service (8081)
* `POST /register` → requires `X-Internal-Caller: api-gateway`.

### Orders Service (8085)
* `POST /orders` → place order (accepted).
* `GET /orders/{id}` → order status.
* `POST /orders/{id}/cancel` → cancel order.

### Transaction Processor (8084)
* `GET /api/transactions/{userId}`
* `GET /api/transactions/{userId}/ticker/{ticker}`
* `GET /api/transactions/{userId}/since?iso=...`

### Portfolio Service (8087)
* `GET /portfolio/{userId}/positions`
* `GET /portfolio/{userId}/positions/{ticker}`
* `GET /portfolio/{userId}/summary`

### Market Data Consumer (8083)
* `GET /candles/{ticker}?interval=1m&limit=100`
* `GET /candles/{ticker}/latest?interval=1m`

---

## Events (Kafka/Redpanda)

* `order.placed.v1` → emitted by Orders Service.
* `order.cancelled.v1` emitted by Orders Service.
* `trade.executed.v1` → emitted by Matching Engine.
* `transaction.recorded.v1` → emitted by Transaction Processor.

See [event contracts](event-contracts.md) for keys and payloads.
