package com.tradestream.shared;

import java.util.Map;
import java.util.concurrent.TimeUnit;
import org.springframework.context.annotation.Bean;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.kafka.listener.DefaultErrorHandler;
import org.springframework.kafka.support.serializer.DeserializationException;
import org.springframework.util.backoff.FixedBackOff;

public class StreamPolicy {
    // Valid fills must never be overtaken. Only undecodable records go to quarantine.
    @Bean
    DefaultErrorHandler orderedRetry(KafkaTemplate<Object, Object> kafka) {
        var handler = new DefaultErrorHandler((record, failure) -> {
            Throwable cause = failure;
            while (cause != null && !(cause instanceof DeserializationException)) cause = cause.getCause();
            if (!(cause instanceof DeserializationException invalid))
                throw new IllegalStateException("Cannot skip a business event", failure);
            var id = record.topic() + ":" + record.partition() + ":" + record.offset();
            try {
                kafka.send(record.topic() + ".DLT", id, Map.of("source", id,
                        "keyError", invalid.isKey(), "data", invalid.getData())).get(10, TimeUnit.SECONDS);
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
                throw new IllegalStateException(e);
            } catch (Exception e) {
                throw new IllegalStateException("Quarantine failed", e);
            }
        }, new FixedBackOff(2000, FixedBackOff.UNLIMITED_ATTEMPTS));
        handler.setClassifications(Map.of(DeserializationException.class, false), true);
        return handler;
    }
}
