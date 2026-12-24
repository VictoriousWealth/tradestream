package com.tradestream.orders_service;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.jdbc.Sql;
import com.tradestream.orders_service.domain.*;
import com.tradestream.orders_service.dto.*;
import com.tradestream.orders_service.kafka.TradeExecutedConsumer;
import com.tradestream.orders_service.service.OrderService;
import static org.assertj.core.api.Assertions.*;

@SpringBootTest
@Sql(statements = "CREATE DOMAIN IF NOT EXISTS TIMESTAMPTZ AS TIMESTAMP WITH TIME ZONE")
@Sql({"/db/migration/V7__outbox.sql", "/db/migration/V8__balances.sql"})
class SettlementTest {
    @Autowired OrderService orders;
    @Autowired TradeExecutedConsumer consumer;
    @Autowired JdbcTemplate jdbc;

    private OrderResponse place(Side side, int price) {
        return orders.place(new PlaceOrderRequest(UUID.randomUUID(), "AAPL", side, OrderType.LIMIT,
                TimeInForce.GTC, BigDecimal.ONE, BigDecimal.valueOf(price)));
    }

    @Test void secondLegFailureRollsBackBothOrdersHoldsAndReplayMarkers() {
        var buyer = place(Side.BUY, 120);
        var seller = place(Side.SELL, 110);
        var trade = UUID.randomUUID();
        var invalid = new TradeExecuted(trade, buyer.id(), seller.id(), "AAPL",
                BigDecimal.TEN, BigDecimal.ONE, Instant.now(), null, null);
        assertThatIllegalArgumentException().isThrownBy(() -> consumer.onExecuted(invalid));
        assertThat(orders.get(buyer.id()).status()).isEqualTo(OrderStatus.NEW);
        assertThat(orders.get(seller.id()).status()).isEqualTo(OrderStatus.NEW);
        assertThat(jdbc.queryForObject("select reserved from balances where user_id=? and asset='USD'",
                BigDecimal.class, buyer.userId())).isEqualByComparingTo("120");
        assertThat(jdbc.queryForObject("select count(*) from ingested_fills", Integer.class)).isZero();
        assertThat(jdbc.queryForObject("select count(*) from outbox", Integer.class)).isEqualTo(2);

        var corrected = new TradeExecuted(trade, buyer.id(), seller.id(), "AAPL",
                BigDecimal.valueOf(110), BigDecimal.ONE, Instant.now(), null, null);
        consumer.onExecuted(corrected);
        consumer.onExecuted(corrected);
        assertThat(orders.get(buyer.id()).status()).isEqualTo(OrderStatus.FILLED);
        assertThat(orders.get(seller.id()).status()).isEqualTo(OrderStatus.FILLED);
        assertThat(jdbc.queryForObject("select count(*) from ingested_fills", Integer.class)).isEqualTo(2);
        assertThat(jdbc.queryForObject("select count(*) from outbox", Integer.class)).isEqualTo(3);
        assertThat(jdbc.queryForObject("select sum(available) from balances where asset='USD'",
                BigDecimal.class)).isEqualByComparingTo("20000");
    }
}
