# TradeStream v2

**[Try the public terminal](https://tradestream.nick-efe-oni.dev/)** and select **View Demo** for the [narrated walkthrough](https://tradestream.nick-efe-oni.dev/walkthrough.mp4) (4:51). Buy and sell, reconcile positions and cash, cancel open orders and test retries. The site includes chapters, English captions and a command transcript. Type `demo` for interactive practice. No login or installation is needed. The [browser sandbox](public-demo/README.md) simulates responses in your tab. Run the full backend locally to test the Java services.

TradeStream is a local paper trading simulator with a browser API terminal. Place a limit order, see the cash or shares it reserves, match it from a second account and follow the fill into the journal, portfolio and price candles. No brokerage connection or real money.

[Run locally](#run-locally) | [Terminal guide](docs/terminal.md) | [API reference](docs/api-design.md) | [All documentation](docs/README.md) | [CI](https://github.com/VictoriousWealth/tradestream/actions/workflows/ci.yml)

## Run locally

Install Docker with Compose v2 and BuildKit, Bash, OpenSSL and curl. Use Node 22+ for tests and demo liquidity. The images build the Java 21 gateway and seven Java 17 services from source. A local JDK is not required for the normal startup path.

```bash
git clone https://github.com/VictoriousWealth/tradestream.git
cd tradestream
bash scripts/start.sh
curl -fsS http://127.0.0.1:18080/actuator/health
```

Open **[http://127.0.0.1:18080/](http://127.0.0.1:18080/)** after startup. The browser terminal is the only UI. It sends real HTTP requests to the local gateway, not shell commands to your computer. Type one line at a time:

```text
register demo_buyer
login demo_buyer
GET /api/orders/balances
expect 200
routes
```

Choose an unused name and use the masked prompts for a synthetic password. New accounts start with $10,000 and ten shares each of AAPL, AMZN, GOOG, MSFT, NVDA and TSLA at a $100 reference cost. The book starts empty. [Cross two orders](docs/terminal.md#match-two-orders) or run `node scripts/liquidity.mjs 180` in another system shell for three minutes of simulated quotes.

Stop with `bash scripts/stack.sh down` to retain named volumes. The helper creates local keys in ignored `secrets/`. Never share those files or raw Compose output.

**Upgrading from v1?** Use a new checkout and the default `tradestream-v2` project. Do not attach v1 databases, keys or broker volumes. There is no automatic conversion of old balances or orders. [Archived v1 documentation](https://github.com/VictoriousWealth/tradestream/tree/64c32d49e61975285631e64e214ec1d9f48794ac) remains available.

## Follow a trade

```mermaid
flowchart LR
    Terminal --> Gateway
    Gateway --> Identity[Registration and Auth]
    Gateway --> Orders
    Orders -->|order.commands.v2| Matching
    Matching -->|execution.result.v2| Orders
    Orders -->|trade.settled.v2| Journal[Transactions]
    Orders -->|trade.settled.v2| Market[Market Data]
    Orders -->|trade.settled.v2| Marks[Portfolio marks]
    Journal -->|transaction.recorded.v2| Positions[Portfolio positions]
```

**Acceptance is not execution.** A 202 response means Orders accepted the command. Matching selects eligible counterparties by price and time. Orders then settles both legs in one database transaction. Reports update asynchronously, so a candle can change before a position does. Check order state and balances first.

## Service map

| Service | Internal port | Responsibility |
| --- | ---: | --- |
| [API Gateway](api-gateway/README.md) | 8080 | Serves the terminal, validates sessions and routes requests. |
| [Registration](services/user-registration-service/README.md) | 8081 | Creates identities and owns the shared schema. |
| [Authentication](services/authentication-service/README.md) | 8082 | Signs tokens and maintains revocable sessions. |
| [Orders](services/orders-service/README.md) | 8085 | Reserves balances and settles both legs of each trade. |
| [Matching Engine](services/matching-engine/README.md) | 8086 | Matches by price and time and reports depth. |
| [Transaction Processor](services/transaction-processor/README.md) | 8084 | Journals settled fills for both participants. |
| [Portfolio](services/portfolio-service/README.md) | 8087 | Projects holdings, cost, market value and profit or loss. |
| [Market Data](services/market-data-consumer/README.md) | 8083 | Builds OHLCV candles from settled trades. |

The startup helper publishes only the gateway, on loopback port 18080. PostgreSQL stores application state. Registration and Auth share identity storage. Redpanda carries Kafka-compatible events; Redis throttles identity requests and caches recent candles.

## Verification

Run `node --test scripts/terminal.test.mjs` without a stack. The [test strategy](docs/test-strategy.md) explains service checks, an isolated API suite, restart and replay tests, and browser verification. Avoid running recovery tests against an active demo.

[Architecture decisions](docs/architecture-decisions.md) | [Security](docs/security-model.md) | [Known limits](docs/known-risks-and-non-goals.md) | [Case study](CVREADME.md)

## Original matching demo

[![Watch the 55-second TradeStream demo](docs/videos/desktop.jpg)](docs/videos/desktop.mp4)

[Watch / download MP4](docs/videos/desktop.mp4) · [Portfolio player](https://nick-efe-oni.dev/projects/tradestream.html#demo) · [Visual description and verification scope](docs/videos/README.md)

The 55-second demo follows a ten-unit buy through two price levels. A focused test exercised the original matching code with mocked storage and publishing. The downstream screens illustrate the event contracts; they are not a recording of the deployed stack.

This video predates the v2 terminal and settlement protocol.

## License

[Creative Commons BY-NC 4.0](LICENSE).
