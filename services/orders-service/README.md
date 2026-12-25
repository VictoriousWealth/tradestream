# Orders | TradeStream v2

Reserves balances and settles both legs of each trade.

[Start the stack](../../README.md#run-locally) | [API](../../docs/api-design.md) | [Service source](src/main/java) | [Configuration](src/main/resources/application.yml)

## Request path

Try `GET /api/orders/$ORDER_ID` through the [browser terminal](../../docs/terminal.md). The Compose service is `orders-service` on internal port 8085.

Placement validates ticker, size and price, reserves cash or shares and writes the order and its outbox entry together. PLACE, CANCEL and EXPIRE share `order.commands.v2`. Orders consumes `execution.result.v2`, updates both legs and queues `trade.settled.v2` for a fill.

## State and implementation

Orders owns balances, reservations and order status. Fill deduplication uses (order_id, trade_id). A market buy reserves $1,000 per share; execution at a better price releases excess cash.

[OrderService.java](src/main/java/com/tradestream/orders_service/service/OrderService.java) | [Schema migrations](src/main/resources/db/migration)

## How to verify

Compare `GET /api/orders/balances` before and after a resting order. A cancel can race a fill. Wait for a terminal status before expecting the hold to be gone. Reuse an Idempotency-Key only with the same body.

From the repository root:

```bash
bash scripts/stack.sh ps orders-service
bash scripts/stack.sh logs --tail 50 orders-service
```

Review [API checks](../../scripts/verify.mjs) and [recovery scenarios](../../scripts/recovery.mjs) before running them on an isolated stack. They create trades and the recovery script restarts services. Never share raw logs or tokens.

[Event contracts](../../docs/event-contracts.md) | [Troubleshooting](../../docs/operational-runbook.md) | [Test strategy](../../docs/test-strategy.md)
