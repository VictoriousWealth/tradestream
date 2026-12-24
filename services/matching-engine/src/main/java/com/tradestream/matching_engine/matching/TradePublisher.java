// matching/TradePublisher.java
package com.tradestream.matching_engine.matching;

import com.tradestream.shared.Outbox;
import org.springframework.stereotype.Component;

import com.tradestream.matching_engine.config.EngineProps;
import com.tradestream.matching_engine.dto.TradeExecutedEvent;

import lombok.RequiredArgsConstructor;

@Component
@RequiredArgsConstructor
public class TradePublisher {
    private final Outbox kafkaTemplate;
    private final EngineProps props;

    public void finish(com.tradestream.matching_engine.dto.OrderPlacedEvent evt, String status) {
        publish(TradeExecutedEvent.builder().orderId(evt.getOrderId()).ticker(evt.getTicker())
                .timestamp(java.time.OffsetDateTime.now()).status(status).build(), evt.getTicker());
    }

    public void publish(TradeExecutedEvent event, String key) {
        kafkaTemplate.send(props.getTradeExecuted(), key, event);
    }
}
