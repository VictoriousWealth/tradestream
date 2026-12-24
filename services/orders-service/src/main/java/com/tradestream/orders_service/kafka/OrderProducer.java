package com.tradestream.orders_service.kafka;

import org.springframework.beans.factory.annotation.Value;
import com.tradestream.shared.Outbox;
import org.springframework.stereotype.Component;

import com.tradestream.orders_service.events.OrderPlaced;

import lombok.RequiredArgsConstructor;

@Component
@RequiredArgsConstructor
public class OrderProducer {

    private final Outbox kafka;

    @Value("${KAFKA_TOPIC_ORDER_PLACED:order.commands.v2}")
    private String topic;

    public void publish(OrderPlaced evt) {
        // key by ticker to keep same symbol in the same partition
        kafka.send(topic, evt.ticker(), evt);
    }
}
