# TradeStream v2 | Backend engineering case study

How do two participants trade the same asset without spending the same money twice? TradeStream separates the decision to match orders from the authority to move simulated cash and inventory.

[Try the sandbox](https://tradestream.nick-efe-oni.dev/) | [Run locally](README.md#run-locally) | [Try a two-account trade](docs/terminal.md#match-two-orders) | [Architecture](docs/architecture-decisions.md)

## Decisions and results

- **Reserve before matching.** Orders holds cash or shares in PostgreSQL so concurrent requests cannot both spend a balance that a delayed portfolio report still shows.
- **Serialize by ticker.** Redpanda carries placement, cancellation and expiry together. Matching filters out the caller's own liquidity and applies price and time priority.
- **Settle before reporting.** Orders applies both legs and queues a settlement event atomically. Journal, portfolio and market data consumers deduplicate replayed messages.
- **Share one terminal across two environments.** The local client sends authenticated HTTP requests to the gateway. The public site uses the same command parser with an isolated guest simulator, so visitors can try orders and error cases without access to the backend.

## Evidence

The [narrated walkthrough](docs/videos/README.md#walkthrough-chapters) demonstrates the browser simulator. For backend evidence, review [tests and recovery](docs/test-strategy.md#isolated-integration-run), [local verification](docs/simulation-delivery.md#final-image-checks-supersedes-initial-count) and [limitations](docs/known-risks-and-non-goals.md). The [v1 matching demonstration](docs/videos/README.md#original-matching-demo) used mocked storage and publishing. Historical benchmark figures do not establish production performance.
