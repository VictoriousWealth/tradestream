# After v2

These are proposals, not shipped behavior. See [current requirements](tradestream-prd.md) for what the simulator supports today.

| Priority | Work | How to evaluate it |
| --- | --- | --- |
| 1 | Add schema compatibility tests for all four [event contracts](event-contracts.md). | Reject incompatible producer changes before deployment; replay fixtures from previous releases. |
| 2 | Add automated two-tab browser coverage and deterministic time controls. | Verify session expiry, DAY rollover, partial fills and cancelling from the terminal without waiting for midnight. |
| 3 | Instrument publish delay, lag and settlement latency. | Detect a stopped relay and distinguish stalled settlement from slow read models. See the [observability plan](observability-stack-guide.md). |
| 4 | Evaluate deeper books and sustained hot tickers. | Report wall-clock throughput, p95 and p99, queue growth, recovery time and final balance conservation. |
| 5 | Replace the shared internal token, add backups and exercise multi-node failure. | Demonstrate service identity, restore drills and safe failover before discussing non-local deployments. |

The current liquidity helper is a small deterministic paper trader, not a model of market behavior. Keep simulation workloads isolated from acceptance tests.
