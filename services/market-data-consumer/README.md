# Market Data

Aggregates trades into OHLCV candles and caches the latest read. This guide covers the **v1 backend** in this checkout.

[Start TradeStream](../../README.md#run-locally) | [API guide](../../docs/api-design.md) | [Service source](src/main/java) | [Configuration](src/main/resources/application.yml)

## Request path

Use `GET /api/market-data/candles/AAPL/latest?interval=1m` through the gateway on port 8080. Port 8083 is internal to the Compose network.

Consumes `trade.executed.v1` independently of the journal. Trades update open, high, low, close and volume for a ticker and interval in PostgreSQL. Redis caches the latest candle; updates invalidate relevant cache entries.

## State and implementation

Candles are unique by ticker, interval and bucket start. The ingested_trades primary key is trade_id. Replaying a fill must not double its contribution to volume.

[TradeExecutedListener.java](src/main/java/com/tradestream/market_data_consumer/kafka/TradeExecutedListener.java) | [Schema migrations](src/main/resources/db/migration)

## How to verify

A resting order is not a price observation. If the latest candle is missing, check for an execution first, then inspect `md-consumer` lag and the interval. A candle does not prove that the portfolio has caught up.

From the repository root, check service status and recent logs:

```bash
docker compose ps market-data-consumer
docker compose logs --tail 50 market-data-consumer
```

See [e2e_trade_pipeline_test.sh](../../e2e_trade_pipeline_test.sh) for a scenario and the [test strategy](../../docs/test-strategy.md) for its scope. Use an isolated development stack; scripts may write data or restart services. Keep logs private.

## Further reading

- [Event contracts](../../docs/event-contracts.md)
- [Troubleshooting](../../docs/operational-runbook.md)
- [Video demo and verification limits](../../docs/videos/README.md)
- [Terminal preview: differences from v1](../../docs/terminal-preview.md)
- [Earlier design and interview notes, archived](https://github.com/VictoriousWealth/tradestream/blob/bf8a1bc9f8cc6e9d9ca17652a308c607f697e750/services/market-data-consumer/README.md)
