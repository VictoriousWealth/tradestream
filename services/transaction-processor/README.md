# Transaction Processor | TradeStream v2

Journals settled fills for both participants.

[Start the stack](../../README.md#run-locally) | [API](../../docs/api-design.md) | [Service source](src/main/java) | [Configuration](src/main/resources/application.yml)

## Request path

Try `GET /api/transactions/$USER_ID` through the [browser terminal](../../docs/terminal.md). The Compose service is `transaction-processor` on internal port 8084.

The `txproc-journal` group consumes `trade.settled.v2`, which already contains buyer and seller IDs. The service writes both ledger legs and queues `transaction.recorded.v2` records for Portfolio without calling Orders to resolve participants.

## State and implementation

Processed message IDs guard replay. Journal uniqueness covers trade ID, user ID and side. Each ledger event is keyed by user and ticker. Check this service's outbox when the journal is current but positions are stale.

[TradeExecutedConsumer.java](src/main/java/com/tradestream/transaction_processor/consumer/TradeExecutedConsumer.java) | [Schema migrations](src/main/resources/db/migration)

## How to verify

Compare the trade ID in a buyer and seller account. Expect opposite sides with the same quantity and execution price. Check pagination and consumer lag if one result appears missing.

From the repository root:

```bash
bash scripts/stack.sh ps transaction-processor
bash scripts/stack.sh logs --tail 50 transaction-processor
```

Review [API checks](../../scripts/verify.mjs) and [recovery scenarios](../../scripts/recovery.mjs) before running them on an isolated stack. They create trades and the recovery script restarts services. Never share raw logs or tokens.

[Event contracts](../../docs/event-contracts.md) | [Troubleshooting](../../docs/operational-runbook.md) | [Test strategy](../../docs/test-strategy.md)
