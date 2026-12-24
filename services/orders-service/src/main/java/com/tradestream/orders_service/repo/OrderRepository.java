package com.tradestream.orders_service.repo;

import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

import com.tradestream.orders_service.domain.Order;

import jakarta.persistence.LockModeType;

public interface OrderRepository extends JpaRepository<Order, UUID> {

    java.util.List<Order> findTop100ByUserIdOrderByCreatedAtDesc(UUID userId);

    @Query(value = """
            select * from orders where time_in_force='DAY' and created_at < :cutoff
            and status in ('NEW','PARTIALLY_FILLED') order by created_at limit 100 for update skip locked
            """, nativeQuery = true)
    java.util.List<Order> expired(java.time.Instant cutoff);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select o from Order o where o.id = :id")
    Optional<Order> findByIdForUpdate(UUID id);
}
