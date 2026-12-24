package com.tradestream.transaction_processor;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.kafka.annotation.EnableKafka;

@org.springframework.context.annotation.Import({com.tradestream.shared.InternalFilter.class,
    com.tradestream.shared.StreamPolicy.class, com.tradestream.shared.Outbox.class})
@SpringBootApplication
@EnableKafka
public class TransactionProcessorApplication {

	public static void main(String[] args) {
		SpringApplication.run(TransactionProcessorApplication.class, args);
	}

}
