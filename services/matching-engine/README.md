# Matching Engine | TradeStream v2

Matches by price and time and reports depth.

[Start the stack](../../README.md#run-locally) | [API](../../docs/api-design.md) | [Service source](src/main/java) | [Configuration](src/main/resources/application.yml)

## Request path

Try `GET /api/quotes/AAPL` through the [browser terminal](../../docs/terminal.md). The Compose service is `matching-engine` on internal port 8086.

Commands arrive on `order.commands.v2` keyed by ticker. Matching builds a transaction-local book from persisted opposing orders, excluding the caller and expired DAY orders. Trades execute at the resting price. FOK checks full size first; market and IOC remainders do not rest.

## State and implementation

Resting orders survive restart in PostgreSQL. A command identity includes topic, command and order ID. Book changes and `execution.result.v2` outbox entries commit together. Orders owns cash and shares.

[MatchingService.java](src/main/java/com/tradestream/matching_engine/matching/MatchingService.java) | [Schema migrations](src/main/resources/db/migration)

## How to verify

Check depth from another account: your own orders are excluded. Compare it with order state rather than treating quotes as proof of settlement.

From the repository root:

```bash
bash scripts/stack.sh ps matching-engine
bash scripts/stack.sh logs --tail 50 matching-engine
```

Review [API checks](../../scripts/verify.mjs) and [recovery scenarios](../../scripts/recovery.mjs) before running them on an isolated stack. They create trades and the recovery script restarts services. Never share raw logs or tokens.

[Event contracts](../../docs/event-contracts.md) | [Troubleshooting](../../docs/operational-runbook.md) | [Test strategy](../../docs/test-strategy.md)
