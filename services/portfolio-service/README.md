# Portfolio | TradeStream v2

Projects holdings, cost, market value and profit or loss.

[Start the stack](../../README.md#run-locally) | [API](../../docs/api-design.md) | [Service source](src/main/java) | [Configuration](src/main/resources/application.yml)

## Request path

Try `GET /api/portfolio/$USER_ID/positions` through the [browser terminal](../../docs/terminal.md). The Compose service is `portfolio-service` on internal port 8087.

The `portfolio-svc` group processes `transaction.recorded.v2` by user and ticker. The independent `portfolio-marks` group takes prices from `trade.settled.v2`. A mark can arrive before the corresponding position update.

## State and implementation

Positions are long-only and keyed by user and ticker. Processed event IDs prevent repeated cost-basis updates. The separate marks table tracks traded prices.

[PortfolioProjector.java](src/main/java/com/tradestream/portfolio_service/service/PortfolioProjector.java) | [Schema migrations](src/main/resources/db/migration)

## How to verify

Read the summary and a ticker position after an execution. The opening reference is $100. Current marks can differ even for a new user. Market value excludes cash; use Orders for spendable balances.

From the repository root:

```bash
bash scripts/stack.sh ps portfolio-service
bash scripts/stack.sh logs --tail 50 portfolio-service
```

Review [API checks](../../scripts/verify.mjs) and [recovery scenarios](../../scripts/recovery.mjs) before running them on an isolated stack. They create trades and the recovery script restarts services. Never share raw logs or tokens.

[Event contracts](../../docs/event-contracts.md) | [Troubleshooting](../../docs/operational-runbook.md) | [Test strategy](../../docs/test-strategy.md)
