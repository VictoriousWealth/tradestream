package com.tradestream.market_data_consumer;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@org.springframework.context.annotation.Import({com.tradestream.shared.InternalFilter.class,
    com.tradestream.shared.StreamPolicy.class})
@SpringBootApplication
public class MarketDataConsumerApplication {

	public static void main(String[] args) {
		SpringApplication.run(MarketDataConsumerApplication.class, args);
	}

}
