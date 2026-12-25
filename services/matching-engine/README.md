# Matching Engine

Matches crossing orders by price and arrival time. This guide covers the **v1 backend** in this checkout.

[Start TradeStream](../../README.md#run-locally) | [API guide](../../docs/api-design.md) | [Service source](src/main/java) | [Configuration](src/main/resources/application.yml)

## Request path

Use `POST /api/orders` through the gateway on port 8080. Port 8086 is internal to the Compose network.

Consumes `order.placed.v1` and `order.cancelled.v1`. The in-memory book prioritizes the best bid or ask, then the earlier creation time. Resting orders are persisted in PostgreSQL for restart recovery. A match emits `trade.executed.v1` for each fill.

## State and implementation

The resting_orders table is the restart source. The processed_messages uniqueness constraint covers topic and message ID. A repeated placement should not create a second resting order.

[MatchingService.java](src/main/java/com/tradestream/matching_engine/matching/MatchingService.java) | [Schema migrations](src/main/resources/db/migration)

## How to verify

There is no public matching endpoint in v1. Place opposing orders from separate test accounts via Orders. If they do not cross, check prices, available size, time in force and matching consumer lag before retrying.

From the repository root, check service status and recent logs:

```bash
docker compose ps matching-engine
docker compose logs --tail 50 matching-engine
```

See [e2e_scenarios.sh](../../e2e_scenarios.sh) for a scenario and the [test strategy](../../docs/test-strategy.md) for its scope. Use an isolated development stack; scripts may write data or restart services. Keep logs private.

## Further reading

- [Event contracts](../../docs/event-contracts.md)
- [Troubleshooting](../../docs/operational-runbook.md)
- [Video demo and verification limits](../../docs/videos/README.md)
- [Terminal preview: differences from v1](../../docs/terminal-preview.md)
- [Earlier design and interview notes, archived](https://github.com/VictoriousWealth/tradestream/blob/bf8a1bc9f8cc6e9d9ca17652a308c607f697e750/services/matching-engine/README.md)
