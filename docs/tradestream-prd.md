# TradeStream v2 requirements and acceptance

## Scope

Two simulated participants can interact with the backend through an in-browser HTTP terminal. The system must distinguish acceptance from execution, keep spendable cash and inventory nonnegative, and expose the resulting journal, positions and prices. No broker, custody, real funds, margin or short selling.

| Scenario | Expected outcome | Evidence or procedure |
| --- | --- | --- |
| Sign in and refresh | Prior session is invalidated; logout revokes all sessions | [Public checks](../scripts/verify.mjs) |
| Reserve an order | Hold cash or shares once even for concurrent retries with the same key | [Orders](../services/orders-service/README.md) |
| Match two users | No self-match; price and time determine execution at the resting price | [Walkthrough](terminal.md#match-two-orders) |
| Apply a policy | GTC rests, DAY expires at UTC midnight, IOC cancels the remainder and FOK fills completely or rejects | [API](api-design.md) |
| Cancel an open order | A terminal result releases unfilled holds exactly once | [Execution diagram](trade-execution-market-data-&-portfolio-updates-+-order-status-diagram.md) |
| Read reports | Both journal legs, holdings, marks and candle volume converge | [Contracts](event-contracts.md) |
| Recover | Resting orders survive restart and duplicate events do not double-count | [Recovery checks](../scripts/recovery.mjs) |

The [test strategy](test-strategy.md) separates automated coverage from manual observations. [Known limits](known-risks-and-non-goals.md) apply even after a successful run.
