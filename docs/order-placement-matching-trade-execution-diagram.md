# Order placement and matching

```mermaid
sequenceDiagram
    participant C as Terminal
    participant G as Gateway
    participant O as Orders
    participant B as Redpanda
    participant M as Matching
    C->>G: POST /api/orders
    G->>G: Verify access and live session
    G->>O: Forward authenticated identity
    O->>O: Reserve assets, save order and queue PLACE
    O-->>G: 202 with order ID
    G-->>C: Accepted
    O->>B: order.commands.v2
    B-->>M: PLACE keyed by ticker
    M->>M: Load eligible counterparties and check policy
    alt Available crossing liquidity
        M->>M: Update resting orders and queue fills
        M->>B: execution.result.v2
    else Eligible resting limit
        M->>M: Persist remaining quantity
    else Unfillable FOK or immediate remainder
        M->>B: REJECTED or CANCELED result
    end
```

This is a logical flow. The outbox relay runs independently of the HTTP response. A partial fill can also leave a resting limit or trigger a cancellation for the remainder. CANCEL and EXPIRE follow the same ticker stream. Only Orders releases the remaining hold after the outcome.

[Next: settlement](trade-execution-market-data-&-portfolio-updates-+-order-status-diagram.md) | [Try it](terminal.md)
