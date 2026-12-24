package com.tradestream.orders_service.kafka;

import java.math.BigDecimal;
import java.util.UUID;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import com.tradestream.orders_service.domain.OrderStatus;
import com.tradestream.orders_service.dto.TradeExecuted;
import com.tradestream.orders_service.repo.IngestedFillRepository;
import com.tradestream.orders_service.repo.OrderRepository;

import lombok.RequiredArgsConstructor;

@Component
@RequiredArgsConstructor
public class TradeExecutedConsumer {

  private static final Logger log = LoggerFactory.getLogger(TradeExecutedConsumer.class);

  private final IngestedFillRepository ingestedRepo;
  private final OrderRepository orderRepo;

  private final com.tradestream.orders_service.service.Wallet wallet;
  private final com.tradestream.shared.Outbox outbox;

  @org.springframework.beans.factory.annotation.Value("${tradestream.topics.tradeExecuted:trade.settled.v2}")
  private String settledTopic;

  @KafkaListener(topics = "${EXECUTION_TOPIC:execution.result.v2}")
  @Transactional
  public void onExecuted(TradeExecuted t) {
    if (t.status() != null) {
      var order = orderRepo.findByIdForUpdate(t.orderId()).orElseThrow();
      var status = OrderStatus.valueOf(t.status());
      if (status != OrderStatus.CANCELED && status != OrderStatus.REJECTED && status != OrderStatus.EXPIRED)
        throw new IllegalArgumentException("Invalid terminal status");
      if (order.getStatus() == status || order.getStatus() == OrderStatus.FILLED) return;
      if (!order.getTicker().equals(t.ticker())) throw new IllegalArgumentException("Ticker mismatch");
      wallet.release(order);
      order.setStatus(status);
      return;
    }

    if (ingestedRepo.tryInsert(t.buyOrderId(), t.tradeId(), t.ticker(), t.timestamp()) == 0) return;
    if (ingestedRepo.tryInsert(t.sellOrderId(), t.tradeId(), t.ticker(), t.timestamp()) != 1)
      throw new IllegalStateException("Inconsistent fill");
    var buyer = apply(t, t.buyOrderId(), true);
    var seller = apply(t, t.sellOrderId(), false);
    if (buyer.equals(seller)) throw new IllegalStateException("Self trade");
    outbox.send(settledTopic, t.ticker(), java.util.Map.of(
        "tradeId", t.tradeId(), "buyOrderId", t.buyOrderId(), "sellOrderId", t.sellOrderId(),
        "buyerUserId", buyer, "sellerUserId", seller, "ticker", t.ticker(),
        "price", t.price(), "quantity", t.quantity(), "timestamp", t.timestamp()));
  }

  private UUID apply(TradeExecuted t, UUID id, boolean buy) {
    var o = orderRepo.findByIdForUpdate(id).orElseThrow();
    switch (o.getStatus()) {
      case NEW, PARTIALLY_FILLED, CANCEL_PENDING -> { }
      default -> throw new IllegalStateException("Fill after final state");
    }
    if (!o.getTicker().equals(t.ticker()) || buy != (o.getSide() == com.tradestream.orders_service.domain.Side.BUY)
        || t.price().signum() <= 0 || (!buy && o.getPrice() != null && o.getPrice().compareTo(t.price()) > 0))
      throw new IllegalArgumentException("Invalid execution");
    o.applyFill(t.quantity());
    o.setLastFillPrice(t.price());
    wallet.settle(o, t.quantity(), t.price());
    return o.getUserId();
  }
}
