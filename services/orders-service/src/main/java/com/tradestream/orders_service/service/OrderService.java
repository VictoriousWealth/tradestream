package com.tradestream.orders_service.service;

import java.time.Instant;
import java.util.UUID;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.tradestream.orders_service.domain.Order;
import com.tradestream.orders_service.domain.OrderStatus;
import com.tradestream.orders_service.domain.OrderType;
import com.tradestream.orders_service.dto.OrderResponse;
import com.tradestream.orders_service.dto.PlaceOrderRequest;
import com.tradestream.orders_service.events.OrderPlaced;
import com.tradestream.orders_service.kafka.OrderProducer;
import com.tradestream.orders_service.repo.OrderRepository;

import jakarta.validation.ValidationException;
import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class OrderService {

    private final OrderRepository repo;
    private final OrderProducer producer;
    private final Wallet wallet;

    @Transactional
    public OrderResponse place(PlaceOrderRequest r) {
        return place(r, null);
    }

    @Transactional
    public OrderResponse place(PlaceOrderRequest r, String key) {
        if (!com.tradestream.shared.Instruments.SYMBOLS.contains(r.ticker()))
            throw new ValidationException("Unknown ticker");
        if (key != null) {
            UUID id = wallet.previous(r.userId(), key);
            if (id != null) {
                var old = get(id);
                if (!old.ticker().equals(r.ticker()) || old.side() != r.side() || old.type() != r.type()
                        || old.timeInForce() != r.timeInForce() || old.quantity().compareTo(r.quantity()) != 0
                        || java.util.Comparator.nullsFirst(java.math.BigDecimal::compareTo).compare(old.price(), r.price()) != 0)
                    throw new IllegalStateException("Idempotency-Key already used for another order");
                return old;
            }
        }
        if (r.type() == OrderType.LIMIT && r.price() == null) {
            throw new ValidationException("price is required for LIMIT orders");
        }
        if (r.type() == OrderType.MARKET && r.price() != null) {
            throw new ValidationException("price must be null for MARKET orders");
        }

        var order = Order.builder()
                .userId(r.userId())
                .ticker(r.ticker())
                .side(r.side())
                .type(r.type())
                .timeInForce(r.timeInForce())
                .quantity(r.quantity())
                .price(r.price())
                .status(OrderStatus.NEW)
                .build();

        wallet.reserve(order);
        order = repo.save(order);
        if (key != null) wallet.remember(order, key);

        publish(order, "PLACE");
        return toResponse(order);
    }

    private void publish(Order order, String command) {
        var evt = new OrderPlaced(
                command, order.getId(),
                order.getUserId(),
                order.getTicker(),
                order.getSide(),
                order.getType(),
                order.getTimeInForce(),
                order.getQuantity(),
                Wallet.cap(order),
                order.getCreatedAt()
        );
        producer.publish(evt);
    }

    @Transactional(readOnly = true)
    public OrderResponse get(java.util.UUID id) {
        var o = repo.findById(id).orElseThrow(() -> new org.springframework.web.server.ResponseStatusException(org.springframework.http.HttpStatus.NOT_FOUND));
        return toResponse(o);
    }

    private static OrderResponse toResponse(Order o) {
        return new OrderResponse(
            o.getId(),
            o.getUserId(),
            o.getTicker(),
            o.getSide(),
            o.getType(),
            o.getTimeInForce(),
            o.getQuantity(),
            o.getPrice(),
            o.getStatus(),
            o.getFilledQuantity(),
            o.remainingQuantity(),
            o.getLastFillPrice(),
            o.getCreatedAt(),
            o.getUpdatedAt()
        );
    }

    public java.util.List<OrderResponse> history(UUID user) {
        return repo.findTop100ByUserIdOrderByCreatedAtDesc(user).stream().map(OrderService::toResponse).toList();
    }

    public Object balances(UUID user) {
        return wallet.balances(user);
    }

    @org.springframework.scheduling.annotation.Scheduled(fixedDelay = 15000, initialDelayString = "${outbox.start:1000}")
    @Transactional
    public void expireDayOrders() {
        var midnight = Instant.now().truncatedTo(java.time.temporal.ChronoUnit.DAYS);
        for (var order : repo.expired(midnight)) {
            order.setStatus(OrderStatus.CANCEL_PENDING);
            publish(order, "EXPIRE");
        }
    }

    @Transactional
    public Order cancelOrder(UUID orderId, UUID actor) {
        Order order = repo.findByIdForUpdate(orderId).filter(o -> actor.equals(o.getUserId()))
                .orElseThrow(() -> new org.springframework.web.server.ResponseStatusException(
                        org.springframework.http.HttpStatus.NOT_FOUND));

        switch (order.getStatus()) {
            case CANCELED, CANCEL_PENDING -> { return order; }
            case NEW, PARTIALLY_FILLED -> order.setStatus(OrderStatus.CANCEL_PENDING);
            default -> throw new IllegalStateException("Order is already final");
        }
        order.setUpdatedAt(Instant.now());
        Order saved = repo.save(order);
        publish(saved, "CANCEL");
        return saved;
    }
}
