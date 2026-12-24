package com.tradestream.gateway.filters;

import org.springframework.cloud.gateway.filter.GlobalFilter;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.server.reactive.ServerHttpRequest;
import org.springframework.web.server.ServerWebExchange;

import java.util.UUID;

@Configuration
public class RequestIdFilter {
  public static final String HEADER = "X-Request-Id";
  @Bean
  public GlobalFilter addRequestIdHeaderFilter(
      @org.springframework.beans.factory.annotation.Value("${INTERNAL_TOKEN}") String token) {
    if (token.isBlank()) throw new IllegalStateException("Missing INTERNAL_TOKEN");
    return (exchange, chain) -> exchange.getPrincipal().map(java.security.Principal::getName)
        .defaultIfEmpty("").flatMap(actor -> {
          String id = UUID.randomUUID().toString();
          var request = exchange.getRequest().mutate().headers(headers -> {
            headers.remove("X-User-Id");
            headers.remove("X-Internal-Caller");
            headers.remove("Authorization");
            headers.set("X-Internal-Token", token);
            headers.set(HEADER, id);
            if (!actor.isBlank()) headers.set("X-User-Id", actor);
          }).build();
          exchange.getResponse().getHeaders().set(HEADER, id);
          return chain.filter(exchange.mutate().request(request).build());
        });
  }
}
