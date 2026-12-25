# Transaction Processor

Journals both sides of a trade and publishes ledger events. This guide covers the **v1 backend** in this checkout.

[Start TradeStream](../../README.md#run-locally) | [API guide](../../docs/api-design.md) | [Service source](src/main/java) | [Configuration](src/main/resources/application.yml)

## Request path

Use `GET /api/transactions/{userId}` through the gateway on port 8080. Port 8084 is internal to the Compose network.

Consumes `trade.executed.v1` and looks up the orders over HTTP to resolve participants. A trade yields a BUY and a SELL entry. The journal enforces uniqueness on trade ID, user ID and side. Portfolio receives `transaction.recorded.v1` for each participant.

## State and implementation

The processed_messages primary key is (topic, message_id). Journal rows have a separate participant constraint. When reconciling a trade, compare both sides rather than counting a single row as settlement.

[TradeExecutedConsumer.java](src/main/java/com/tradestream/transaction_processor/consumer/TradeExecutedConsumer.java) | [Schema migrations](src/main/resources/db/migration)

## How to verify

A fill can appear before the journal. If a row is missing, inspect `txproc-journal` lag, the Orders lookup and the trade dead-letter topic. Check page and ticker filters before assuming data loss.

From the repository root, check service status and recent logs:

```bash
docker compose ps transaction-processor
docker compose logs --tail 50 transaction-processor
```

See [e2e_scenarios.sh](../../e2e_scenarios.sh) for a scenario and the [test strategy](../../docs/test-strategy.md) for its scope. Use an isolated development stack; scripts may write data or restart services. Keep logs private.

## Further reading

- [Event contracts](../../docs/event-contracts.md)
- [Troubleshooting](../../docs/operational-runbook.md)
- [Video demo and verification limits](../../docs/videos/README.md)
- [Terminal preview: differences from v1](../../docs/terminal-preview.md)
- [Earlier design and interview notes, archived](https://github.com/VictoriousWealth/tradestream/blob/bf8a1bc9f8cc6e9d9ca17652a308c607f697e750/services/transaction-processor/README.md)
