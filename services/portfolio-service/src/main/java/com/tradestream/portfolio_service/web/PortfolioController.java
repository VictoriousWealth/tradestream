package com.tradestream.portfolio_service.web;

import java.math.BigDecimal;
import java.util.*;
import java.util.stream.Collectors;

import com.tradestream.portfolio_service.domain.Position;
import com.tradestream.portfolio_service.persistence.PositionRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequiredArgsConstructor
@RequestMapping("/portfolio")
public class PortfolioController {

  private final PositionRepository repo;

  private final com.tradestream.portfolio_service.consumer.Marks marks;

  @GetMapping("/{userId}/positions")
  public List<View> positions(@RequestHeader("X-User-Id") UUID actor, @PathVariable UUID userId) {
    if (!actor.equals(userId)) throw new org.springframework.web.server.ResponseStatusException(
            org.springframework.http.HttpStatus.FORBIDDEN);
    var prices = marks.latest();
    var rows = new TreeMap<String,Position>();
    for (var ticker : com.tradestream.shared.Instruments.SYMBOLS)
        rows.put(ticker, Position.builder().ticker(ticker).userId(userId)
            .quantity(com.tradestream.shared.Instruments.STARTING_QUANTITY)
            .avgCost(com.tradestream.shared.Instruments.STARTING_PRICE).realizedPnl(BigDecimal.ZERO).build());
    repo.findByUserId(userId).forEach(p -> rows.put(p.getTicker(), p));
    return rows.values().stream().map(p -> {
        var mark = prices.getOrDefault(p.getTicker(), com.tradestream.shared.Instruments.STARTING_PRICE);
        var value = mark.multiply(p.getQuantity());
        var cost = p.getQuantity().multiply(p.getAvgCost() == null ? BigDecimal.ZERO : p.getAvgCost());
        return new View(p.getTicker(), p.getQuantity(), p.getAvgCost(), p.getRealizedPnl(),
                mark, value, value.subtract(cost), p.getUpdatedAt());
    }).toList();
  }

  @GetMapping("/{userId}/positions/{ticker}")
  public ResponseEntity<View> position(@RequestHeader("X-User-Id") UUID actor,
                                       @PathVariable UUID userId, @PathVariable String ticker) {
    return ResponseEntity.of(positions(actor, userId).stream().filter(p -> p.ticker().equalsIgnoreCase(ticker)).findFirst());
  }

  @GetMapping("/{userId}/summary")
  public Map<String, BigDecimal> summary(@RequestHeader("X-User-Id") UUID actor, @PathVariable UUID userId) {
    var list = positions(actor, userId);
    var realized = list.stream().map(View::realizedPnl).reduce(BigDecimal.ZERO, BigDecimal::add);
    var unrealized = list.stream().map(View::unrealizedPnl).reduce(BigDecimal.ZERO, BigDecimal::add);
    var value = list.stream().map(View::marketValue).reduce(BigDecimal.ZERO, BigDecimal::add);
    return Map.of("realizedPnl", realized, "unrealizedPnl", unrealized, "marketValue", value,
            "totalPnl", realized.add(unrealized));
  }

  public record View(String ticker, BigDecimal quantity, BigDecimal avgCost, BigDecimal realizedPnl,
                     BigDecimal lastPrice, BigDecimal marketValue, BigDecimal unrealizedPnl,
                     java.time.OffsetDateTime updatedAt) {}
}
