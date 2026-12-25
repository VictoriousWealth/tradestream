# Settlement and read models

```mermaid
flowchart TD
    Matching --> Result[execution.result.v2]
    Result --> Orders[Orders: lock affected legs]
    Orders -->|terminal outcome| Release[Close order and release hold]
    Orders -->|fill| Settle[Apply both legs and adjust reservations]
    Settle --> Trade[trade.settled.v2]
    Trade --> Market[Market Data: aggregate OHLCV]
    Trade --> Marks[Portfolio: update marks]
    Trade --> Journal[Transactions: BUY and SELL rows]
    Journal --> Ledger[transaction.recorded.v2]
    Ledger --> Positions[Portfolio: update quantity and cost]
    Market --> Cache[Invalidate latest candle]
```

When a position looks stale, compare the two order IDs with the trade, confirm each participant's journal row and check the portfolio consumer. A candle or mark can update before a position. Use Orders for available cash, reserved inventory and settlement status.

[Placement](order-placement-matching-trade-execution-diagram.md) | [Contracts](event-contracts.md) | [Diagnosis](operational-runbook.md)
