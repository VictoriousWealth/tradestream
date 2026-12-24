package com.tradestream.matching_engine.web;

import java.util.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.*;
import lombok.RequiredArgsConstructor;

@RestController
@RequiredArgsConstructor
public class QuoteController {
    private final JdbcTemplate jdbc;

    @GetMapping("/quotes/{ticker}")
    public List<Map<String,Object>> depth(@PathVariable String ticker, @RequestHeader("X-User-Id") UUID actor) {
        return jdbc.queryForList("""
            select side, price, sum(remaining_quantity) as quantity
            from resting_orders where ticker=? and user_id<>? and status in ('ACTIVE','PARTIALLY_FILLED')
            and (time_in_force<>'DAY' or created_at >= date_trunc('day', now(), 'UTC'))
            group by side, price order by side, case when side='BUY' then -price else price end
            """, ticker, actor);
    }
}
