# TradeStream microbenchmark capture

> Historical experiment, not a performance claim for the current checkout or the terminal preview. These runs have different workloads. Do not compare them as before-and-after results. HTTP acceptance is not settled trades per second. See the [test strategy](../../../docs/test-strategy.md).

- Orders API: **~504 req/s**, p50 **35 ms**, p95 **80 ms** (POST /orders, 500 req @ 20 conc, 500/500 2xx).
- Market Data Latest: **~1414 req/s**, p50 **16 ms**, p95 **61 ms** (GET /candles/AAPL/latest?interval=1m, 2000 req @ 40 conc, 2000/2000 2xx).
- Redis cache: hits=1960 | misses=40 | hit_rate=98.0%.
- Kafka/Redpanda snapshot: see `bench_out/kafka.txt`.
