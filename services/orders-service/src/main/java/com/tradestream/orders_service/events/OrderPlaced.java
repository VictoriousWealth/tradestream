package com.tradestream.orders_service.events;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

import com.fasterxml.jackson.annotation.JsonFormat;
import com.tradestream.orders_service.domain.OrderType;
import com.tradestream.orders_service.domain.Side;
import com.tradestream.orders_service.domain.TimeInForce;

/** Payload sent to topic order.commands.v2 */
public record OrderPlaced(
        String command,
        UUID orderId,
        UUID userId,
        String ticker,
        Side side,
        OrderType type,
        TimeInForce timeInForce,
        BigDecimal quantity,
        BigDecimal price,       // protected price for market buys
        @JsonFormat(shape = JsonFormat.Shape.STRING) Instant timestamp       // event time (createdAt)
) { }
