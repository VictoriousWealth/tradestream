package com.tradestream.orders_service;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@org.springframework.context.annotation.Import({com.tradestream.shared.InternalFilter.class,
    com.tradestream.shared.StreamPolicy.class, com.tradestream.shared.Outbox.class})
@SpringBootApplication
public class OrdersServiceApplication {

	public static void main(String[] args) {
		SpringApplication.run(OrdersServiceApplication.class, args);
	}

}
