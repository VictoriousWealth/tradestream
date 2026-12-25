# TradeStream v2 | Backend engineering case study

How do two participants trade the same asset without spending the same money twice? TradeStream separates the decision to match orders from the authority to move simulated cash and inventory.

[Run locally](README.md#run-locally) | [Try a two-account trade](docs/terminal.md#match-two-orders) | [Architecture](docs/architecture-decisions.md)

## Decisions and results

- **Reserve before matching.** Orders holds cash or shares in PostgreSQL so concurrent requests cannot both spend a balance that a delayed portfolio report still shows.
- **Serialize by ticker.** Redpanda carries placement, cancellation and expiry together. Matching filters out the caller's own liquidity and applies price and time priority.
- **Settle before reporting.** Orders applies both legs and queues a settlement event atomically. Journal, portfolio and market data consumers deduplicate replayed messages.
- **Expose the backend directly.** A browser terminal sends authenticated HTTP requests and displays statuses and JSON. It supports explicit negative checks without exposing a host shell.

## Evidence

Review [tests and recovery](docs/test-strategy.md), [local delivery notes](docs/simulation-delivery.md) and [limitations](docs/known-risks-and-non-goals.md). The [earlier matching demonstration](docs/videos/README.md) used mocked storage and publishing; it is not a recording of v2. Historical benchmark figures do not establish production performance.
