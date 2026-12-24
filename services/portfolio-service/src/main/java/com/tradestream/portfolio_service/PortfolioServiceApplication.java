package com.tradestream.portfolio_service;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.kafka.annotation.EnableKafka;

@org.springframework.context.annotation.Import({com.tradestream.shared.InternalFilter.class,
    com.tradestream.shared.StreamPolicy.class})
@SpringBootApplication
@EnableKafka
public class PortfolioServiceApplication {

	public static void main(String[] args) {
		SpringApplication.run(PortfolioServiceApplication.class, args);
	}

}
