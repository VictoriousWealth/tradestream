# Simulation limitations

## Public sandbox

The [hosted terminal](../public-demo/README.md#simulation-limits) has fixed quotes, synchronous results and one temporary guest per tab. It cannot demonstrate cross-user matching, session revocation, DAY expiry, candles, persistence or broker recovery. Its health response and timings describe the browser simulation, not the local services.

## Local Java stack

- Local paper trading only. No brokerage, deposits, margin, fees or short selling. Six symbols, fixed UTC candle intervals, continuous sessions, reference price $100. The market-buy cap can reserve substantially more than the execution price.
- A single broker and local databases are not redundant. Use new volumes for v2. No conversion of historical positions to reserved balances is provided.
- The order book rebuilds per command from PostgreSQL. Good for rollback isolation, not optimized for deep books. The local project assumes stable Kafka partitioning and one logical consumer per partition.
- Delivery is at least once; read models can disagree briefly. After a cache invalidation failure latest reads can be stale until the ten-second TTL. Market marks and portfolio legs are separate streams.
- Business errors deliberately block ordered consumption. Authentication introspection and Redis rate limits introduce availability dependencies. Logs, queue checks and local health probes are not a managed alerting system.
- Terminal requests return snapshots, not a live market feed. Order history shows the most recent 100 orders. Ledger queries are paginated. Longer-term retention, production TLS and identity, backups, schema registry and multi-node failover require separate work.
