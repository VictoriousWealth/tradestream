# Portfolio

Projects positions, average cost and realized profit or loss. This guide covers the **v1 backend** in this checkout.

[Start TradeStream](../../README.md#run-locally) | [API guide](../../docs/api-design.md) | [Service source](src/main/java) | [Configuration](src/main/resources/application.yml)

## Request path

Use `GET /api/portfolio/{userId}/positions` through the gateway on port 8080. Port 8087 is internal to the Compose network.

Consumes `transaction.recorded.v1`, not raw executions. The projector tracks processed event IDs and updates the position for each user and ticker. Buys update weighted average cost; sells realize gains or losses on the held quantity. Positions are long-only.

## State and implementation

Positions are keyed by (user_id, ticker). A unique (topic, message_id) pair guards repeated events. For example, two units bought at 100 and one at 103 give an average cost of 101 before any sale.

[PortfolioProjector.java](src/main/java/com/tradestream/portfolio_service/service/PortfolioProjector.java) | [Schema migrations](src/main/resources/db/migration)

## How to verify

Check the transaction journal before diagnosing a missing position. A raw trade alone is not a price-mark input to this projector. The portfolio script is exploratory; see its limitations in the test strategy.

From the repository root, check service status and recent logs:

```bash
docker compose ps portfolio-service
docker compose logs --tail 50 portfolio-service
```

See [e2e_portfolio_service.sh](../../e2e_portfolio_service.sh) for a scenario and the [test strategy](../../docs/test-strategy.md) for its scope. Use an isolated development stack; scripts may write data or restart services. Keep logs private.

## Further reading

- [Event contracts](../../docs/event-contracts.md)
- [Troubleshooting](../../docs/operational-runbook.md)
- [Video demo and verification limits](../../docs/videos/README.md)
- [Terminal preview: differences from v1](../../docs/terminal-preview.md)
- [Earlier design and interview notes, archived](https://github.com/VictoriousWealth/tradestream/blob/bf8a1bc9f8cc6e9d9ca17652a308c607f697e750/services/portfolio-service/README.md)
