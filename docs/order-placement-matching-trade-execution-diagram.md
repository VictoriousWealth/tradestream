# V1 order placement and matching

```mermaid
sequenceDiagram
    participant C as Client
    participant G as Gateway
    participant O as Orders
    participant B as Redpanda
    participant M as Matching
    C->>G: POST /api/orders
    G->>O: POST /orders
    O->>O: Save order
    O->>B: order.placed.v1 keyed by ticker
    O-->>G: 202 and order ID
    G-->>C: Accepted, not a fill
    B-->>M: Placement
    M->>M: Compare opposite prices and arrival times
    alt Crossing liquidity
        M->>B: trade.executed.v1 for each fill
    else Eligible resting limit
        M->>M: Persist unfilled quantity
    end
```

This is a logical flow, not a guarantee of broker acknowledgement before the HTTP response. Cancellation uses a separate topic, `order.cancelled.v1`. A cancel and a crossing order can race.

[Next: follow an execution](trade-execution-market-data-&-portfolio-updates-+-order-status-diagram.md) | [Try the API](api-design.md)
