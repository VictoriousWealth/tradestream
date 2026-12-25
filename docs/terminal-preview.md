# TradeStream v2: browser terminal preview

**Development build only.** These instructions require the v2 source tree. The [published v1 backend](../README.md) does not include these scripts or this UI. If `scripts/start.sh` and `api-gateway/src/main/resources/static/terminal.js` are absent, use the [v1 API walkthrough](api-design.md) instead.

## Start the development build

Use Docker Compose v2 with BuildKit, Bash, OpenSSL and Node 22+. From the v2 checkout:

```bash
bash scripts/start.sh
curl -fsS http://127.0.0.1:18080/actuator/health
```

Open http://127.0.0.1:18080/ for the terminal. It is the only interface; there is no separate dashboard. Type `help`, `routes` or `examples`. Use `bash scripts/stack.sh down` to stop the development stack without erasing named volumes. Keep the v1 and v2 projects, volumes and broker data separate.



## Try it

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
POST /api/orders {"userId":"$USER_ID","ticker":"AAPL","side":"BUY","quantity":1,"type":"LIMIT","price":90,"timeInForce":"GTC"}
expect 202
GET /api/orders/$ORDER_ID
POST /api/orders/$ORDER_ID/cancel
logout
```

Use a unique name on registration. Both identity commands prompt for a password.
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

## What changed from v1?

| Area | Published backend | Development build |
| --- | --- | --- |
| Entry | HTTP on port 8080 | Browser terminal and JSON API on loopback port 18080 |
| Identity | Signed tokens and login rate limiting | Live sessions, owner checks, refresh rotation and logout |
| Order lifecycle | Separate placement and cancellation topics | Ordered PLACE, CANCEL and EXPIRE commands per ticker |
| Settlement | Consumers read executions directly | Orders reserves assets and settles both legs before publishing |
| Read models | Positions from ledger events | Ledger events plus independent trade marks |

A new simulated account starts with $10,000 and ten shares of each of six symbols. A resting limit order needs another account to cross it. A market buy reserves up to $1,000 per share. Neither the book nor the prices are live exchange data.

## Verification scope

Local checks covered the terminal parser, the gateway, authentication, queries, order placement and cancellation. Those checks are not a CI result for this branch. The [video](videos/README.md) documents the earlier matching implementation, not this interface.
