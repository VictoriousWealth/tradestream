# TradeStream requirements and acceptance criteria

**Scope:** the v1 Java backend. The [original design brief](https://github.com/VictoriousWealth/tradestream/blob/bf8a1bc9f8cc6e9d9ca17652a308c607f697e750/docs/tradestream-prd.md) records early targets. The [v2 terminal](terminal-preview.md) belongs to a separate development build.

## User outcome

Two simulated participants should be able to place crossing orders, observe matching at a price and inspect the resulting account and market views. No connected broker, real funds or custody is involved.

## Acceptance scenarios

| Scenario | Observable result | How to check |
| --- | --- | --- |
| Create an account | Registration succeeds and login returns a user ID and tokens | [Walkthrough](api-design.md) |
| Place a limit order | The gateway returns 202 and an order ID | [Orders](../services/orders-service/README.md) |
| Cross the spread | Eligible orders match at the best available price, then by time | [Matching](../services/matching-engine/README.md) |
| Cancel resting quantity | The cancel reaches Matching; verify lag before submitting another order | [Runbook](operational-runbook.md) |
| Read a trade | Both participants receive journal entries and the buyer's position updates | [Execution diagram](trade-execution-market-data-&-portfolio-updates-+-order-status-diagram.md) |
| Read a candle | A trade updates OHLCV independently of portfolio projection | [Market data](../services/market-data-consumer/README.md) |

These are expected outcomes, not a statement that every scenario passed on this commit. See [test coverage](test-strategy.md) and [known gaps](known-risks-and-non-goals.md).

## Boundaries

The gateway is the host entry point. Services exchange Kafka-compatible events, store state in PostgreSQL and may return different views briefly. Do not rely on real-world risk controls, complete authorization, exactly-once delivery, automatic failover or production latency guarantees.
