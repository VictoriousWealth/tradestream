// stream/OrderPlacedConsumer.java
package com.tradestream.matching_engine.stream;

import java.nio.charset.StandardCharsets;
import java.time.OffsetDateTime;
import java.util.UUID;

import org.apache.kafka.clients.consumer.ConsumerRecord;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import com.tradestream.matching_engine.domain.ProcessedMessage;
import com.tradestream.matching_engine.dto.OrderPlacedEvent;
import com.tradestream.matching_engine.matching.MatchingService;
import com.tradestream.matching_engine.persistence.ProcessedMessageRepository;

import lombok.RequiredArgsConstructor;

@Component
@RequiredArgsConstructor
public class OrderPlacedConsumer {
    
    private static final Logger log = LoggerFactory.getLogger(OrderPlacedConsumer.class);
    
    private final MatchingService matchingService;
    private final ProcessedMessageRepository msgRepo;

    @KafkaListener(
        topics = "#{engineProps.orderPlaced}",
        containerFactory = "kafkaListenerContainerFactory",
        properties = {
            "spring.json.value.default.type=com.tradestream.matching_engine.dto.OrderPlacedEvent",
            "spring.json.trusted.packages=com.tradestream.*",
            "spring.json.use.type.headers=false"
        }
    )
    @Transactional
    public void onMessage(ConsumerRecord<String, OrderPlacedEvent> rec) {
        OrderPlacedEvent evt = rec.value();
        
        if (!evt.getTicker().equals(rec.key())) throw new IllegalArgumentException("Invalid ticker key");
        UUID messageId = UUID.nameUUIDFromBytes((evt.getCommand() + ":" + evt.getOrderId())
                .getBytes(StandardCharsets.UTF_8));

        if (msgRepo.existsByTopicAndMessageId(rec.topic(), messageId)) {
            log.info("DUP topic={} messageId={} - skipping", rec.topic(), messageId);
            return;
        }

        switch (evt.getCommand()) {
            case "PLACE" -> matchingService.handleIncoming(evt);
            case "CANCEL", "EXPIRE" -> matchingService.cancel(evt);
            default -> throw new IllegalArgumentException("Unknown command");
        }
        msgRepo.save(ProcessedMessage.builder()
                .topic(rec.topic())
                .messageId(messageId)
                .receivedAt(OffsetDateTime.now())
                .build());
    }
}
