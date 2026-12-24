# Event contracts (simulation v2)

UTF-8 JSON, UUID strings, decimal numbers, UTC ISO timestamps. Do not mix v1 topics or change partition counts on a populated book.

| Topic | Key | Payload and replay identity |
|---|---|---|
| order.commands.v2 | ticker | command (PLACE, CANCEL or EXPIRE), orderId, userId, ticker, side, type, timeInForce, quantity, price, timestamp. Deduplicate on topic plus command and orderId. Price for a market buy is the protective cap. |
| execution.result.v2 | ticker | Fill: tradeId, buyOrderId, sellOrderId, ticker, quantity, price, timestamp. Terminal: orderId, ticker, status, timestamp. Orders locks both legs, records unique (orderId, tradeId) pairs and releases terminal holds once. |
| trade.settled.v2 | ticker | Fill plus buyerUserId and sellerUserId. Identity: tradeId. Consumed by Transactions, Marks and Market Data. |
| transaction.recorded.v2 | userId:ticker | eventId (ledger row ID), tradeId, orderId, userId, side, ticker, quantity, price, executedAt, version (payload revision 1). Portfolio deduplicates on topic and eventId. |

The database outbox commits with the business change. The relay sends in sequence and removes rows only on broker acknowledgement. A crash can duplicate the batch, so consumers commit business state and deduplication together before Kafka offset acknowledgement. This is not distributed exactly-once delivery.

Undecodable records go to <topic>.DLT with source topic:partition:offset, keyError and base64 data. If quarantine fails the record is retried. Business failures block the partition: repair the cause and restart, never advance the offset past a missing settlement. See the [runbook](operational-runbook.md).
