package com.tradestream.shared;

import java.math.BigDecimal;
import java.util.List;

public final class Instruments {
    private Instruments() {}
    public static final List<String> SYMBOLS = List.of("AAPL", "AMZN", "GOOG", "MSFT", "NVDA", "TSLA");
    public static final BigDecimal STARTING_PRICE = BigDecimal.valueOf(100);
    public static final BigDecimal STARTING_QUANTITY = BigDecimal.TEN;
}
