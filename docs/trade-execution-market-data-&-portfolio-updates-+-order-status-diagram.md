# V1 execution and projections

```mermaid
flowchart TD
    Matching --> Trade[trade.executed.v1]
    Trade --> Orders[Orders: apply fill]
    Trade --> Market[Market Data: update OHLCV]
    Trade --> Journal[Transactions: resolve participants]
    Journal -->|HTTP order lookup| Orders
    Journal --> Rows[BUY and SELL journal entries]
    Rows --> Ledger[transaction.recorded.v1]
    Ledger --> Positions[Portfolio: update quantity and cost]
    Market --> Cache[Invalidate latest candle]
```

The three consumers of a trade progress independently. When a position appears stale, compare the two order IDs with the trade, look for each participant's journal row and then check the portfolio consumer. A candle can update even if journaling is delayed.

[Previous: order placement](order-placement-matching-trade-execution-diagram.md) | [Event payloads](event-contracts.md) | [Diagnosis](operational-runbook.md)
