package com.tradestream.matching_engine;

import static org.mockito.Mockito.*;
import static org.assertj.core.api.Assertions.*;
import com.tradestream.matching_engine.domain.*;
import com.tradestream.matching_engine.dto.*;
import com.tradestream.matching_engine.matching.*;
import com.tradestream.matching_engine.persistence.RestingOrderRepository;
import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.*;
import org.junit.jupiter.api.Test;

class MatchingTest {
    final RestingOrderRepository repo = mock(RestingOrderRepository.class);
    final TradePublisher publisher = mock(TradePublisher.class);
    final MatchingService service = new MatchingService(repo, publisher);
    final OrderPlacedEvent bid = OrderPlacedEvent.builder().orderId(UUID.randomUUID()).userId(UUID.randomUUID())
            .ticker("AAPL").side(OrderSide.BUY).orderType(OrderType.LIMIT).price(BigDecimal.TEN)
            .quantity(BigDecimal.TEN).timeInForce(TimeInForce.FOK).build();

    RestingOrder ask(int price, int seconds) {
        return RestingOrder.builder().id(UUID.randomUUID()).userId(UUID.randomUUID()).ticker("AAPL")
                .price(BigDecimal.valueOf(price)).side(OrderSide.SELL).remainingQuantity(BigDecimal.valueOf(6))
                .createdAt(OffsetDateTime.parse("2025-01-01T12:00:00Z").plusSeconds(seconds)).build();
    }

    @Test void fokRejectsWithoutMutatingPartialLiquidity() {
        var cheap = ask(9, 0);
        when(repo.activeOpponents("AAPL", bid.getUserId())).thenReturn(List.of(cheap, ask(11, 0)));
        assertThat(service.handleIncoming(bid)).isFalse();
        verify(publisher).finish(bid, "REJECTED");
        verifyNoMoreInteractions(publisher);
        assertThat(cheap.getRemainingQuantity()).isEqualByComparingTo("6");
        verify(repo, never()).save(any());
    }

    @Test void priceThenTimeAndRestingPrice() {
        var first = ask(8, 1);
        var second = ask(8, 2);
        var higher = ask(9, 0);
        when(repo.activeOpponents("AAPL", bid.getUserId())).thenReturn(List.of(second, higher, first));
        assertThat(service.handleIncoming(bid)).isTrue();
        assertThat(first.getRemainingQuantity()).isEqualByComparingTo("0");
        assertThat(second.getRemainingQuantity()).isEqualByComparingTo("2");
        assertThat(higher.getRemainingQuantity()).isEqualByComparingTo("6");
        verify(publisher, times(2)).publish(argThat(t -> t.getPrice().intValueExact() == 8), eq("AAPL"));
    }

    @Test void staleDayCommandCannotRestOrFill() {
        bid.setTimeInForce(TimeInForce.DAY);
        bid.setTimestamp(java.time.Instant.EPOCH);
        assertThat(service.handleIncoming(bid)).isFalse();
        verify(publisher).finish(bid, "EXPIRED");
        verifyNoInteractions(repo);
    }

    @Test void marketNeverRests() {
        bid.setOrderType(OrderType.MARKET);
        bid.setTimeInForce(TimeInForce.GTC);
        service.handleIncoming(bid);
        verify(publisher).finish(bid, "CANCELED");
        verify(repo, never()).save(any());
    }
}
