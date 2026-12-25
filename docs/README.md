# TradeStream documentation

The default checkout runs the **v1 backend**. Use the [terminal preview](terminal-preview.md) only if your source tree includes the v2 development scripts.

## Run and inspect

| Goal | Guide |
| --- | --- |
| Build the stack, check health and find service ports | [Quickstart](../README.md#run-locally) and [service map](../README.md#service-map) |
| Match two orders using curl | [Gateway API](api-design.md) |
| Understand the demo's verification limits | [Video evidence](videos/README.md) |
| Diagnose missing trades and stalled consumers | [Operations](operational-runbook.md) |
| Review CI coverage before running scripts | [Test strategy](test-strategy.md) |

## Understand the design

1. [Product requirements](tradestream-prd.md) and [architecture decisions](architecture-decisions.md)
2. [Placement and matching](order-placement-matching-trade-execution-diagram.md)
3. [Execution, journal and portfolio](trade-execution-market-data-&-portfolio-updates-+-order-status-diagram.md)
4. [Kafka event contracts](event-contracts.md)
5. [Security model](security-model.md) and [known risks](known-risks-and-non-goals.md)

## Background and plans

[Case study](../CVREADME.md) | [Historical review](../CODEBASE_REVIEW_7POINTS.md) | [Observability proposal](observability-stack-guide.md) | [Roadmap](future-enhancements.md)

Historical benchmarks: [root capture](../bench_out/RESUME_SUMMARY.md) and [transaction processor capture](../services/transaction-processor/bench_out/RESUME_SUMMARY.md). Neither establishes current throughput.

## Documentation record

The December 2026 documentation pass checked the v1 routes, Compose topology, service ownership and CI scripts against [the published source](https://github.com/VictoriousWealth/tradestream/tree/bf8a1bc9f8cc6e9d9ca17652a308c607f697e750). Earlier long-form service notes remain linked from their replacements. This documentation update does not deploy a new runtime.
