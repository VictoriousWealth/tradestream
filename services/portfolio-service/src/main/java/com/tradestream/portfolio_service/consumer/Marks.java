package com.tradestream.portfolio_service.consumer;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.Map;
import java.util.TreeMap;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class Marks {
    private final JdbcTemplate jdbc;

    @com.fasterxml.jackson.annotation.JsonIgnoreProperties(ignoreUnknown = true)
    public record Trade(String ticker, BigDecimal price, Instant timestamp) {}

    @KafkaListener(topics = "${tradestream.topics.tradeExecuted}", groupId = "portfolio-marks",
            properties = "spring.json.value.default.type=com.tradestream.portfolio_service.consumer.Marks$Trade")
    public void mark(Trade trade) {
        jdbc.update("""
            insert into marks(ticker, price, executed_at) values (?,?,?)
            on conflict(ticker) do update set price=excluded.price, executed_at=excluded.executed_at
            where excluded.executed_at >= marks.executed_at
            """, trade.ticker(), trade.price(), java.sql.Timestamp.from(trade.timestamp()));
    }

    public Map<String,BigDecimal> latest() {
        var prices = new TreeMap<String,BigDecimal>();
        jdbc.query("select ticker, price from marks", rs -> {
            prices.put(rs.getString(1), rs.getBigDecimal(2));
        });
        return prices;
    }
}
