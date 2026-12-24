package com.tradestream.orders_service.service;

import com.tradestream.orders_service.domain.*;
import java.math.BigDecimal;
import org.junit.jupiter.api.Test;
import static org.assertj.core.api.Assertions.*;

class FillTest {
    @Test void cancellationRemainsPendingUntilLastFill() {
        var order = Order.builder().quantity(BigDecimal.TEN).status(OrderStatus.CANCEL_PENDING).build();
        order.applyFill(BigDecimal.ONE);
        assertThat(order.getStatus()).isEqualTo(OrderStatus.CANCEL_PENDING);
        order.applyFill(BigDecimal.valueOf(9));
        assertThat(order.getStatus()).isEqualTo(OrderStatus.FILLED);
    }

    @Test void invalidFillsCannotMutateBalances() {
        var order = Order.builder().quantity(BigDecimal.ONE).status(OrderStatus.NEW).build();
        for (var invalid : new BigDecimal[]{ BigDecimal.ZERO, BigDecimal.TEN, BigDecimal.ONE.negate() })
            assertThatIllegalArgumentException().isThrownBy(() -> order.applyFill(invalid));
        assertThat(order.remainingQuantity()).isEqualByComparingTo("1");
    }
}
