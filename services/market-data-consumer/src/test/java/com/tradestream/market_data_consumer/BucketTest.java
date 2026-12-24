package com.tradestream.market_data_consumer;

import com.tradestream.market_data_consumer.agg.*;
import java.time.Instant;
import org.junit.jupiter.api.Test;
import static org.assertj.core.api.Assertions.*;

class BucketTest {
    @Test void utcBoundaries() {
        var t = Instant.parse("2026-01-01T23:59:59.999Z");
        var day = Instant.parse("2026-01-01T00:00:00Z");
        assertThat(Bucketizer.bucketStart(t, Interval.FIVE_MIN)).isEqualTo(day.plusSeconds(86100));
        assertThat(Bucketizer.bucketStart(t, Interval.ONE_DAY)).isEqualTo(day);
        for (var interval : Interval.values())
            assertThat(Bucketizer.bucketStart(t.plusMillis(1), interval)).isEqualTo(day.plusSeconds(86400));
        assertThatIllegalArgumentException().isThrownBy(() -> Interval.fromCode("0m"));
    }
}
