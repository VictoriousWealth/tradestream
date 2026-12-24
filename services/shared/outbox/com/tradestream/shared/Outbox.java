package com.tradestream.shared;

import java.util.concurrent.TimeUnit;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.SerializationFeature;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

@EnableScheduling
@RequiredArgsConstructor
public class Outbox {
    private final JdbcTemplate jdbc;
    private final ObjectMapper mapper;
    private final KafkaTemplate<String, Object> kafka;

    @Transactional(propagation = Propagation.MANDATORY)
    public void send(String topic, String key, Object event) {
        try {
            var payload = mapper.writer().without(SerializationFeature.WRITE_DATES_AS_TIMESTAMPS)
                    .writeValueAsString(event);
            jdbc.update("insert into outbox(topic, partition_key, payload) values (?, ?, ?)", topic, key, payload);
        } catch (JsonProcessingException e) {
            throw new IllegalArgumentException("Cannot serialize event", e);
        }
    }

    // Hold the head of the queue until broker acknowledgement. A crash may replay a batch.
    @Scheduled(fixedDelayString = "${outbox.delay:100}", initialDelayString = "${outbox.start:1000}")
    @Transactional(rollbackFor = Exception.class)
    public void flush() throws Exception {
        var batch = jdbc.query("select * from outbox order by id limit 50 for update",
                (rs, n) -> new Entry(rs.getLong("id"), rs.getString("topic"),
                        rs.getString("partition_key"), rs.getString("payload")));
        for (var e : batch) {
            kafka.send(e.topic(), e.key(), mapper.reader()
                    .with(com.fasterxml.jackson.databind.DeserializationFeature.USE_BIG_DECIMAL_FOR_FLOATS)
                    .readTree(e.payload())).get(10, TimeUnit.SECONDS);
            jdbc.update("delete from outbox where id = ?", e.id());
        }
    }

    private record Entry(long id, String topic, String key, String payload) {}
}
