# Architecture decisions | v2

## Two terminals, one command language

The [public sandbox](../public-demo/README.md) and local gateway share the [terminal client and request parser](../api-gateway/src/main/resources/static). The public page selects an [in-memory simulator](../public-demo/sandbox.js) instead of sending API requests. Cloudflare serves the built assets and [video byte ranges](../public-demo/video.mjs), not a trading API. The interactive tour uses another simulator instance so practice does not spend the visitor's balance.

## One local API entry point

The [gateway](../api-gateway/README.md) serves the browser terminal and the API at one origin. Only the loopback port is published. Registration, login and refresh are rate-limited by IP. Protected requests depend on the signature, scope and a live session. This permits revocation at the cost of a synchronous Auth dependency. Downstream services require a shared credential, not direct client access.

## One owner of money and inventory

[Orders](../services/orders-service/README.md) reserves cash or shares before publishing a command. It settles both sides and queues the resulting event in one PostgreSQL transaction. Matching determines the fill, not the spendable balance. Portfolio is a read model; using it to authorize orders would introduce a race with pending projections.

## One ordered stream per ticker

PLACE, CANCEL and EXPIRE share a topic keyed by ticker. Kafka orders records within a partition, not across topics. Keep partitions stable on a populated book. A cancel request can still lose to a fill already in progress. A 202 is never proof that an order was filled or cancelled.

## Rebuild the book from durable state

[Matching](../services/matching-engine/README.md) reads committed opposing liquidity into a transaction-local book for each command. It excludes self-trades and expired DAY orders. This simplifies restart and rollback at the cost of more database work on deep books. FOK needs a preflight depth check before emitting any fills.

## Publish after commit

Orders, Matching and Transactions write an outbox row alongside their business changes. The [shared relay](../services/shared/outbox/com/tradestream/shared/Outbox.java) sends in ID order, waits for acknowledgement and deletes delivered rows. A crash can replay a batch. Consumers must deduplicate in the same transaction as applying the change. A transport failure can delay later messages.

## Separate query models

A settled trade includes both users, eliminating a journal lookup back into Orders. Transactions emits one ledger event per participant. Market Data and Portfolio marks consume the settlement directly; positions follow ledger events. This reduces coupling but readers can temporarily see different snapshots.

[Event contracts](event-contracts.md) | [Failure handling](operational-runbook.md) | [Known limitations](known-risks-and-non-goals.md)
