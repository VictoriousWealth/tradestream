# TradeStream | Backend engineering case study

A Java and Spring Boot simulation built around one question: how do you keep an order book, a journal and two different read models useful when they update at different times?

[Watch the 55-second demo](docs/videos/README.md) | [Run the backend](README.md#run-locally) | [Follow one trade](docs/api-design.md)

## Engineering decisions

- **Matching:** prioritize price, then arrival time. Keep active orders in memory and persist resting orders in PostgreSQL for restart recovery.
- **Integration:** publish executions through Redpanda so Orders, Market Data and Transactions can work independently. A second stream feeds per-account portfolio projections.
- **Read paths:** calculate OHLCV candles from executions and cache the latest candle in Redis. Project weighted cost and realized gains from journal events rather than recalculating the entire history on each read.
- **Verification:** exercise cancellation, partial fills, repeated events and restart scenarios in Docker Compose. [Test coverage and limitations](docs/test-strategy.md) distinguish scenarios from proven guarantees.

## What the evidence supports

The [matching example](docs/videos/matching-evidence.json) checks price and time priority with mocked persistence and publication. It is not a production throughput test. The v1 implementation has [known consistency and identity limitations](docs/known-risks-and-non-goals.md). The [v2 terminal preview](docs/terminal-preview.md) covers separate work on reservations, settlement, recovery and session checks.

[Architecture](docs/architecture-decisions.md) | [All service guides](README.md#service-map) | [License](LICENSE)
