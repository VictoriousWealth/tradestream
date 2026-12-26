# TradeStream operations

## Public site

For problems on [the hosted terminal](https://tradestream.nick-efe-oni.dev/), do not restart Compose. The public site does not depend on it.

| Symptom | Check |
| --- | --- |
| No chapter options or text walkthrough | Rebuild from the repository root and serve `public-demo/dist/`, not the source HTML. The [build](../public-demo/build.mjs) checks captions against the story. |
| Playback or seeking fails | Check the [MP4 range response](../public-demo/README.md#maintain-the-deployment) and test the [standalone video](https://tradestream.nick-efe-oni.dev/walkthrough.mp4). For missing captions, check `/walkthrough.vtt` separately. |
| Balances differ from the film | Watching or seeking does not run commands. Reload only if you want to discard the current guest session, then repeat the [first round trip](terminal.md#buy-and-sell-in-the-sandbox). |

## Local operations

Run from repository root. Use the [startup procedure](../README.md) and the same COMPOSE_PROJECT_NAME and GATEWAY_PORT throughout. Never point v2 at an existing v1 database: historical orders have no cash holds or starter balances. Back up any previous stack and keep it separate. Registration owns auth migrations. Do not remove secrets/ or reset volumes for a routine upgrade.

## Diagnosis

```bash
bash scripts/stack.sh ps -a
bash scripts/stack.sh logs --tail 80 matching-engine orders-service
bash scripts/stack.sh exec -T redpanda rpk group list
bash scripts/stack.sh exec -T redpanda rpk group describe matching-engine
bash scripts/stack.sh exec -T orders_postgres psql -U ordersuser -d ordersdb -c 'select count(*),min(created_at) from outbox'
```

Check orders-exec-consumer, txproc-journal, md-consumer, portfolio-svc and portfolio-marks as well. Repeat the outbox check on matching_postgres (matchinguser/matchingdb) and transaction_postgres (transactionuser/transactiondb). Growing outbox age indicates transport failure. Sustained lag on one partition can indicate a failed business invariant. Inspect the listener error, restore the missing dependency, then restart only that service. Do not replay into unrelated topics, truncate tables or erase volumes. Validate the final ledger against balances.

For undecodable input, inspect the corresponding .DLT and original broker offset, fix the producer and reconcile before reissuing. Never replay a cancellation ahead of its original command. Keep logs and event data private. For HTTP 401 log in again, 409 check balances and order state, 429 back off, and 503 check the target service. A timed out placement may have committed; reuse its Idempotency-Key.

For a local comparison, run bash bench.sh on a separate empty simulation. It creates accounts and crosses one trade before measuring HTTP order acceptance and latest reads. Report measured elapsed seconds, completed requests, concurrency and percentiles. This is not matching throughput.
