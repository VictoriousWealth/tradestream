# TradeStream

A Java and Spring Boot trading simulator. Submit a limit order through the gateway, match it against a second account, then follow the fill into a transaction journal, portfolio and price candle. All orders are fictional. There is no brokerage connection or real money.

[Run locally](#run-locally) | [API walkthrough](docs/api-design.md) | [Documentation](docs/README.md) | [CI](https://github.com/VictoriousWealth/tradestream/actions/workflows/ci.yml)

**Which version am I looking at?** This checkout contains the **v1 HTTP backend** on port `8080`. The [v2 terminal preview](docs/terminal-preview.md) documents a separate development build. Port `18080`, browser commands and the v2 settlement protocol are not part of this checkout.

## Video demo

[![Watch the 55-second TradeStream demo](docs/videos/desktop.jpg)](docs/videos/desktop.mp4)

[Watch / download MP4](docs/videos/desktop.mp4) · [Portfolio player](https://nick-efe-oni.dev/projects/tradestream.html#demo) · [Visual description and verification scope](docs/videos/README.md)

The 55-second demo follows a ten-unit buy through two price levels. A focused test exercised the original matching code with mocked storage and publishing. The downstream screens illustrate the event contracts; they are not a recording of the deployed stack.

## Run locally

Use a trusted development machine with Docker Compose v2, JDK 21, Maven, OpenSSL and curl. The walkthrough also uses jq. Run from the repository root. Compose publishes port 8080 on the host, so keep it off untrusted networks.

On a **fresh checkout**, create the local signing keys once. If either file already exists, check the pair before proceeding. Do not overwrite keys or commit them.

```bash
mkdir -p secrets
if [ ! -e secrets/jwt_private.pem ] && [ ! -e secrets/jwt_public.pem ]; then
  (umask 077
   openssl genpkey -algorithm RSA -pkeyopt rsa_keygen_bits:4096 -out secrets/jwt_private.pem &&
   openssl pkey -in secrets/jwt_private.pem -pubout -out secrets/jwt_public.pem)
fi
```

If only one key is present, stop and recover the matching key before building. The gateway Dockerfile copies a JAR, so build it **before** Compose. The other service images build with Gradle.

```bash
mvn -B package -f api-gateway/pom.xml
docker compose up -d --build
docker compose ps -a
curl -fsS http://127.0.0.1:8080/actuator/health
```

Wait for healthy services. The gateway should report `UP`. That does not prove the event pipeline is caught up. [Register two accounts and cross a pair of orders](docs/api-design.md) to check the flow. For startup failures, see the [runbook](docs/operational-runbook.md). Stop with `docker compose down` to retain named volumes.

## Case study

**Why not one database transaction?** An order can be accepted before a counterparty exists. Matching has to respect price and time, while a portfolio query needs a per-account view and a candle query needs a per-symbol view. TradeStream gives each part its own job and connects them through Redpanda's Kafka API.

```mermaid
flowchart LR
    Client --> Gateway
    Gateway --> Identity[Registration and Auth]
    Gateway --> Orders
    Orders -->|placement or cancellation| Matching
    Matching -->|execution| Orders
    Matching -->|execution| Journal[Transactions]
    Matching -->|execution| Candles[Market Data]
    Journal -->|ledger rows| Portfolio
```

**What to observe:** a `202` means Orders accepted the request, not that Matching filled it. Candles and transactions consume the same execution independently. A new candle can appear before a portfolio updates. The [event contracts](docs/event-contracts.md) describe keys and consumers; the [risk register](docs/known-risks-and-non-goals.md) explains the remaining failure windows.

## Service map

| Service | Compose port | Responsibility |
| --- | ---: | --- |
| [API Gateway](api-gateway/README.md) | 8080 | Routes HTTP, checks JWTs and throttles login. |
| [Registration](services/user-registration-service/README.md) | 8081 | Creates accounts in the shared identity database. |
| [Authentication](services/authentication-service/README.md) | 8082 | Verifies credentials and signs access and refresh tokens. |
| [Orders](services/orders-service/README.md) | 8085 | Stores orders, publishes placement and cancellation, and applies fills. |
| [Matching Engine](services/matching-engine/README.md) | 8086 | Matches crossing orders by price and arrival time. |
| [Transaction Processor](services/transaction-processor/README.md) | 8084 | Journals both sides of a trade and publishes ledger events. |
| [Portfolio](services/portfolio-service/README.md) | 8087 | Projects positions, average cost and realized profit or loss. |
| [Market Data](services/market-data-consumer/README.md) | 8083 | Aggregates trades into OHLCV candles and caches the latest read. |

Only the gateway port is published. PostgreSQL stores application state, Redis supports login throttling and candle reads, and Redpanda carries events. Authentication and registration share the identity database.

## Verification

[GitHub Actions](.github/workflows/ci.yml) builds the stack and runs portfolio, pipeline, cancellation and scenario scripts. Read the [test strategy](docs/test-strategy.md) before running them: some tests inject events or restart services. Historical benchmark captures are not current throughput guarantees.

[Project summary](CVREADME.md) | [Architecture decisions](docs/architecture-decisions.md) | [Security model](docs/security-model.md) | [All guides](docs/README.md)

## License

[Creative Commons BY-NC 4.0](LICENSE).
