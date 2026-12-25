# Orders

Stores orders, publishes placement and cancellation, and applies fills. This guide covers the **v1 backend** in this checkout.

[Start TradeStream](../../README.md#run-locally) | [API guide](../../docs/api-design.md) | [Service source](src/main/java) | [Configuration](src/main/resources/application.yml)

## Request path

Use `GET /api/orders/{id}` through the gateway on port 8080. Port 8085 is internal to the Compose network.

A successful placement returns 202 with an order ID. Orders publishes `order.placed.v1` keyed by ticker. The execution consumer applies `trade.executed.v1` and tracks fills to avoid counting the same trade twice. Cancellation uses `order.cancelled.v1`, a separate topic.

## State and implementation

Orders are keyed by UUID. The ingested_fills key pairs order_id with trade_id so a trade can affect both orders once. This protects fill application, not two separate HTTP submissions.

[OrderService.java](src/main/java/com/tradestream/orders_service/service/OrderService.java) | [Schema migrations](src/main/resources/db/migration)

## How to verify

Acceptance is not execution. A successful cancel response does not establish that Matching has processed the cancellation. Inspect both topic offsets. Do not assume v2 cash holds, ownership checks or idempotency keys exist here.

From the repository root, check service status and recent logs:

```bash
docker compose ps orders-service
docker compose logs --tail 50 orders-service
```

See [e2e_scenarios.sh](../../e2e_scenarios.sh) for a scenario and the [test strategy](../../docs/test-strategy.md) for its scope. Use an isolated development stack; scripts may write data or restart services. Keep logs private.

## Further reading

- [Event contracts](../../docs/event-contracts.md)
- [Troubleshooting](../../docs/operational-runbook.md)
- [Video demo and verification limits](../../docs/videos/README.md)
- [Terminal preview: differences from v1](../../docs/terminal-preview.md)
- [Earlier design and interview notes, archived](https://github.com/VictoriousWealth/tradestream/blob/bf8a1bc9f8cc6e9d9ca17652a308c607f697e750/services/orders-service/README.md)
