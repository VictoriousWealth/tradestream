package com.tradestream.orders_service.service;

import java.math.BigDecimal;
import com.tradestream.shared.Instruments;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import com.tradestream.orders_service.domain.Order;
import com.tradestream.orders_service.domain.Side;
import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
@Transactional
public class Wallet {
    private final JdbcTemplate jdbc;

    public void open(UUID user) {
        if (jdbc.update("""
                insert into balances(user_id, asset, available) values (?, 'USD', 10000)
                on conflict do nothing
                """, user) == 1) {
            for (var symbol : Instruments.SYMBOLS)
                jdbc.update("insert into balances(user_id,asset,available) values (?,?,?)",
                        user, symbol, Instruments.STARTING_QUANTITY);
        }
    }

    public List<Map<String,Object>> balances(UUID user) {
        open(user);
        return jdbc.queryForList("select asset,available,reserved from balances where user_id=? order by asset", user);
    }

    public UUID previous(UUID user, String key) {
        if (key.isBlank() || key.length() > 100) throw new IllegalArgumentException("invalid Idempotency-Key");
        jdbc.queryForList("select pg_advisory_xact_lock(hashtext(?))", user + ":" + key);
        return jdbc.queryForList("select order_id from requests where user_id=? and request_key=?",
                UUID.class, user, key).stream().findFirst().orElse(null);
    }

    public void remember(Order order, String key) {
        jdbc.update("insert into requests values (?,?,?)", order.getUserId(), key, order.getId());
    }

    // Market buys are protected at the maximum permitted simulation price.
    static BigDecimal cap(Order o) {
        return o.getSide() == Side.BUY && o.getPrice() == null ? BigDecimal.valueOf(1000) : o.getPrice();
    }

    private BigDecimal amount(Order o, BigDecimal qty) {
        return o.getSide() == Side.BUY ? qty.multiply(cap(o)) : qty;
    }

    private String asset(Order o) {
        return o.getSide() == Side.BUY ? "USD" : o.getTicker();
    }

    public void reserve(Order o) {
        open(o.getUserId());
        var hold = amount(o, o.getQuantity());
        int rows = jdbc.update("""
                update balances set available=available-?, reserved=reserved+?
                where user_id=? and asset=? and available>=?
                """, hold, hold, o.getUserId(), asset(o), hold);
        if (rows != 1) throw new IllegalStateException("Insufficient available " + asset(o));
    }

    public void release(Order o) {
        debit(o, o.remainingQuantity(), BigDecimal.ZERO);
    }

    private void debit(Order o, BigDecimal qty, BigDecimal spent) {
        var hold = amount(o, qty);
        if (spent.compareTo(hold) > 0 || jdbc.update("""
                update balances set reserved=reserved-?, available=available+?
                where user_id=? and asset=? and reserved>=?
                """, hold, hold.subtract(spent), o.getUserId(), asset(o), hold) != 1) {
            throw new IllegalStateException("Invalid settlement");
        }
    }

    public void settle(Order o, BigDecimal qty, BigDecimal price) {
        boolean buy = o.getSide() == Side.BUY;
        var value = qty.multiply(price);
        debit(o, qty, buy ? value : qty);
        // reserve() opens all catalogue assets before settlement.
        int rows = jdbc.update("update balances set available=available+? where user_id=? and asset=?",
                buy ? qty : value, o.getUserId(), buy ? o.getTicker() : "USD");
        if (rows != 1) throw new IllegalStateException("Missing balance");
    }
}
