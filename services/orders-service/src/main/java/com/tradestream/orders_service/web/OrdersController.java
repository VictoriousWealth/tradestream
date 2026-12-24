package com.tradestream.orders_service.web;

import java.util.UUID;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.server.ResponseStatusException;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.tradestream.orders_service.domain.Order;
import com.tradestream.orders_service.dto.OrderResponse;
import com.tradestream.orders_service.dto.PlaceOrderRequest;
import com.tradestream.orders_service.service.OrderService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/orders")
@RequiredArgsConstructor
public class OrdersController {

    private final OrderService service;

    @PostMapping
    @ResponseStatus(HttpStatus.ACCEPTED)
    public OrderResponse place(@Valid @RequestBody PlaceOrderRequest req,
            @RequestHeader("X-User-Id") UUID actor,
            @RequestHeader(value="Idempotency-Key", required=false) String key) {
        if (!actor.equals(req.userId())) throw new ResponseStatusException(HttpStatus.FORBIDDEN);
        return service.place(req, key);
    }

    @GetMapping
    public Object history(@RequestHeader("X-User-Id") UUID actor) {
        return service.history(actor);
    }

    @GetMapping("/instruments")
    public Object instruments() {
        return com.tradestream.shared.Instruments.SYMBOLS;
    }

    @GetMapping("/balances")
    public Object balances(@RequestHeader("X-User-Id") UUID actor) {
        return service.balances(actor);
    }

    @GetMapping("/{id}")
    public OrderResponse get(@PathVariable UUID id, @RequestHeader("X-User-Id") UUID actor) {
        var response = service.get(id);
        if (!actor.equals(response.userId())) throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        return response;
    }

    @PostMapping("/{id}/cancel")
    public ResponseEntity<Order> cancelOrder(@PathVariable UUID id, @RequestHeader("X-User-Id") UUID actor) {
        Order cancelled = service.cancelOrder(id, actor);
        return ResponseEntity.accepted().body(cancelled);
    }
}
