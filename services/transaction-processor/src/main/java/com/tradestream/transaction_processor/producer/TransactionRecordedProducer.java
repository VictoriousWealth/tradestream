package com.tradestream.transaction_processor.producer;

import com.tradestream.shared.Outbox;
import org.springframework.stereotype.Component;

import lombok.RequiredArgsConstructor;

@Component
@RequiredArgsConstructor
public class TransactionRecordedProducer {

    private final Outbox kafkaTemplate;
    private final TopicProperties topicProperties;

    public void publish(TransactionRecordedEvent event) {
        String key = event.getUserId() + ":" + event.getTicker();
        kafkaTemplate.send(topicProperties.getTransactionRecorded(), key, event);
    }

    @Component
    @lombok.Getter
    @lombok.RequiredArgsConstructor
    public static class TopicProperties {
        private final org.springframework.core.env.Environment env;

        public String getTransactionRecorded() {
            return env.getProperty("tradestream.topics.transactionRecorded", "transaction.recorded.v2");
        }
    }
}
