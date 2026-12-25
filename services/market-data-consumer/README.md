# Market Data | TradeStream v2

Builds OHLCV candles from settled trades.

[Start the stack](../../README.md#run-locally) | [API](../../docs/api-design.md) | [Service source](src/main/java) | [Configuration](src/main/resources/application.yml)

## Request path

Try `GET /api/market-data/candles/AAPL/latest?interval=1m` through the [browser terminal](../../docs/terminal.md). The Compose service is `market-data-consumer` on internal port 8083.

The `md-consumer` group reads `trade.settled.v2` independently of the journal. Event times determine UTC buckets for 1m, 5m, 1h and 1d candles. The latest read is cached in Redis and invalidated when trades update the series.

## State and implementation

PostgreSQL stores candles by ticker, interval and bucket start. Trade IDs protect volume against replay. If cache invalidation fails, a previous value can be returned until the ten-second TTL expires.

[TradeExecutedListener.java](src/main/java/com/tradestream/market_data_consumer/kafka/TradeExecutedListener.java) | [Schema migrations](src/main/resources/db/migration)

## How to verify

A resting order is not a price observation. The latest route returns 404 before the first trade. Check settled events and consumer lag before troubleshooting the cache.

From the repository root:

```bash
bash scripts/stack.sh ps market-data-consumer
bash scripts/stack.sh logs --tail 50 market-data-consumer
```

Review [API checks](../../scripts/verify.mjs) and [recovery scenarios](../../scripts/recovery.mjs) before running them on an isolated stack. They create trades and the recovery script restarts services. Never share raw logs or tokens.

[Event contracts](../../docs/event-contracts.md) | [Troubleshooting](../../docs/operational-runbook.md) | [Test strategy](../../docs/test-strategy.md)
