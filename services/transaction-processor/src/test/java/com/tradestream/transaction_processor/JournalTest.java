package com.tradestream.transaction_processor;

import com.tradestream.transaction_processor.repo.*;
import com.tradestream.transaction_processor.service.TransactionService;
import com.tradestream.transaction_processor.consumer.TradeExecutedEvent;
import com.tradestream.transaction_processor.producer.TransactionRecordedProducer;
import com.tradestream.transaction_processor.domain.Transaction;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import static org.mockito.Mockito.*;

class JournalTest {
    @Test void replayDoesNotDuplicateLegs() {
        var repo = mock(TransactionRepository.class);
        var messages = mock(ProcessedMessageRepository.class);
        var producer = mock(TransactionRecordedProducer.class);
        var service = new TransactionService(repo, messages, producer);
        var event = new TradeExecutedEvent();
        event.setTradeId(UUID.randomUUID());
        event.setBuyerUserId(UUID.randomUUID());
        event.setSellerUserId(UUID.randomUUID());
        when(messages.existsById(any())).thenReturn(false, true);
        when(repo.save(any(Transaction.class))).thenAnswer(call -> {
            Transaction tx = call.getArgument(0);
            tx.setId(UUID.randomUUID());
            return tx;
        });
        service.processTrade("settled","AAPL",event);
        service.processTrade("settled","AAPL",event);
        verify(repo, times(2)).save(any());
        verify(producer).publish(argThat(e -> e.getUserId().equals(event.getBuyerUserId()) && e.getSide().equals("BUY")));
        verify(producer).publish(argThat(e -> e.getUserId().equals(event.getSellerUserId()) && e.getSide().equals("SELL")));
        verifyNoMoreInteractions(producer);
    }
}
