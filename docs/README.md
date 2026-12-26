# TradeStream v2 documentation

## Start here

| Goal | Read |
| --- | --- |
| See a guided trade without Docker | [Public sandbox](https://tradestream.nick-efe-oni.dev/) and [deployment guide](../public-demo/README.md) |
| Build locally or move from v1 | [Quickstart](../README.md#run-locally) |
| Register, match orders and inspect results | [Browser terminal](terminal.md) |
| Send requests from another client | [HTTP API](api-design.md) |
| Find service owners and source files | [Service map](../README.md#service-map) |
| Run verification without disrupting a demo | [Test strategy](test-strategy.md) |
| Diagnose delayed fills, lag or failures | [Operational runbook](operational-runbook.md) |

## Understand the design

1. [Product scope](tradestream-prd.md) and [architecture decisions](architecture-decisions.md)
2. [Order placement and matching](order-placement-matching-trade-execution-diagram.md)
3. [Settlement and projections](trade-execution-market-data-&-portfolio-updates-+-order-status-diagram.md)
4. [Event contracts](event-contracts.md) and [security model](security-model.md)
5. [Known limits](known-risks-and-non-goals.md), [observability proposal](observability-stack-guide.md) and [roadmap](future-enhancements.md)

## Evidence and history

[Case study](../CVREADME.md) | [Local delivery record](simulation-delivery.md) | [GitHub Actions](https://github.com/VictoriousWealth/tradestream/actions)

The [earlier video](videos/README.md), [v1 review](../CODEBASE_REVIEW_7POINTS.md), [root benchmark](../bench_out/RESUME_SUMMARY.md) and [journal benchmark](../services/transaction-processor/bench_out/RESUME_SUMMARY.md) describe historical work, not current performance. See the [v1 source and documentation](https://github.com/VictoriousWealth/tradestream/tree/64c32d49e61975285631e64e214ec1d9f48794ac) to reproduce the old configuration.
