# TradeStream — Distributed Trading Platform

> Event-driven trading system with Spring/Java microservices, Kafka/Redpanda, PostgreSQL, Redis, and Docker. This root README is the entry for recruiters and engineers: what’s here **today**, how to run it, and where to look next.

<p align="center">
  <a href="https://github.com/VictoriousWealth/tradestream">
    <img src="https://img.shields.io/github/repo-size/VictoriousWealth/tradestream" alt="Repo Size">
  </a>
  <a href="https://github.com/VictoriousWealth/tradestream/actions/workflows/ci.yml">
    <img src="https://img.shields.io/github/actions/workflow/status/VictoriousWealth/tradestream/ci.yml?branch=main" alt="CI Status">
  </a>
  <a href="https://github.com/VictoriousWealth/tradestream/issues">
    <img src="https://img.shields.io/github/issues/VictoriousWealth/tradestream" alt="Open Issues">
  </a>
  <a href="https://github.com/VictoriousWealth/tradestream/pulls">
    <img src="https://img.shields.io/github/issues-pr/VictoriousWealth/tradestream" alt="Pull Requests">
  </a>
  <a href="LICENSE">
    <img src="https://img.shields.io/badge/LICENSE-CC%20BY--NC%204.0-blue.svg" alt="License">
  </a>
  <a href="https://github.com/VictoriousWealth/tradestream/commits/main">
    <img src="https://img.shields.io/github/last-commit/VictoriousWealth/tradestream" alt="Last Commit">
  </a>
</p>

---

## Local paper trading

TradeStream simulates a long-only USD market. No broker connection or real funds.
The gateway serves the API terminal and API on localhost. Users start with $10,000 and ten shares each of AAPL, AMZN, GOOG, MSFT, NVDA and TSLA at a $100 cost basis.

### Start

Use Bash, Docker Compose v2 with BuildKit, OpenSSL and Node 20+. The images build the Java 21 gateway and seven Java 17 services from source. Run from this directory:

```bash
bash scripts/start.sh
curl -fsS http://127.0.0.1:18080/actuator/health
```

Open http://127.0.0.1:18080/ for the [API terminal](docs/api-design.md#browser-terminal). Type `examples` for a workflow, `routes` for service endpoints or `help` for syntax. Register or sign in at the prompt.

The book starts empty. Open a second session in a private window or run `node scripts/liquidity.mjs 180` to post five shares per side at $99/$101 per symbol for three minutes. Try an AAPL buy at $101. Check the result with `GET /api/orders/$ORDER_ID`.

The helper generates local keys in ignored secrets/ and selects an isolated tradestream-v2 project. Do not reuse v1 databases or Kafka volumes. For a second stack, set both COMPOSE_PROJECT_NAME and GATEWAY_PORT. Stop with `bash scripts/stack.sh down` (volumes retained).

### How a trade completes

1. Gateway validates a live PS256 access session. Orders reserves cash or shares, stores an order and queues its command in one transaction.
2. Matching consumes commands by ticker and loads committed liquidity, excluding the aggressor. It matches at resting prices and queues fills or final outcomes.
3. Orders applies both legs atomically, refunds price improvement and publishes the settled trade.
4. Transactions records both ledger entries. Portfolio consumes ledger entries and trade marks. Market Data updates OHLCV and invalidates the latest candle cache.

Each service owns a PostgreSQL database except registration and authentication, which share identity storage. Redpanda carries at-least-once events. Redis handles edge throttling and latest candle reads. See [contracts](docs/event-contracts.md) and [security](docs/security-model.md).

### Verify

```bash
bash scripts/unit.sh                  # JDK 17 on host
node scripts/verify.mjs              # isolated, empty books; no demo trader
node scripts/recovery.mjs            # restarts matching and replays test records
```

See [testing](docs/test-strategy.md), [operations](docs/operational-runbook.md), [API](docs/api-design.md), [limitations](docs/known-risks-and-non-goals.md) and [delivery record](docs/simulation-delivery.md). Prior reviews and benchmark captures are historical, not evidence of v2 performance.

## License

This project is licensed under **CC BY-NC 4.0**. See [`LICENSE`](LICENSE).

---
