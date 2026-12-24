package com.tradestream.portfolio_service;

import com.tradestream.portfolio_service.persistence.*;
import com.tradestream.portfolio_service.service.PortfolioProjector;
import com.tradestream.portfolio_service.dto.TransactionRecordedEvent;
import java.math.BigDecimal;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import static org.assertj.core.api.Assertions.*;
import static org.mockito.Mockito.*;

class PositionTest {
    @Test void sellsCannotSilentlyExceedInventory() {
        var positions = mock(PositionRepository.class);
        var messages = mock(ProcessedMessageRepository.class);
        var service = new PortfolioProjector(positions, messages);
        var event = TransactionRecordedEvent.builder().ticker("AAPL").price(BigDecimal.valueOf(105))
                .userId(UUID.randomUUID()).side("SELL").quantity(BigDecimal.valueOf(11)).build();
        var id = UUID.randomUUID();
        assertThatIllegalStateException().isThrownBy(() -> service.apply("tx", id, event));
        verify(messages, never()).save(any());
        event.setQuantity(BigDecimal.TEN);
        service.apply("tx", id, event);
        verify(positions).save(argThat(p -> p.getQuantity().signum() == 0 && p.getAvgCost() == null
                && p.getRealizedPnl().intValueExact() == 50));
    }
}
