# TradeStream video demo

For **v2 website instructions**, [watch the narrated recording](https://tradestream.nick-efe-oni.dev/walkthrough.mp4)
or select **View Demo** in the [public terminal](https://tradestream.nick-efe-oni.dev/)
for chapters, a transcript and [captions](../../public-demo/walkthrough.vtt).
The 4:51 walkthrough uses local Kokoro AI speech and no music.
The film below covers the original matching design instead.

[![One order. A whole system.](desktop.jpg)](desktop.mp4)

[Watch / download MP4](desktop.mp4) · [Watch on the portfolio](https://nick-efe-oni.dev/projects/tradestream.html#demo)

55 seconds · 1920×1080 · 30 fps. One widescreen edition scales to the available screen; the panels are explanatory backend visualizations, not a shipped frontend UI.

## Visual description

Typed text introduces one order entering the API Gateway. A fictional buy for ten DEMO units at a limit of 150.50 meets three sell orders. The order book highlights price priority and then arrival-time priority: four units fill at 149.75, then six at 150.00. The later three-unit order stays in the book. The weighted execution price is 149.90.

Trade events branch to order updates, market-data aggregation and transaction journaling. Four illustrated BUY/SELL journal rows lead to a buyer position of ten units at weighted average cost 149.90, assuming a starting position of zero. The film shows the original comparator code, the isolated test outcome and current engineering boundaries.

## What was verified

Source: TradeStream commit `fc8e150`. This example predates the [v2 terminal](../terminal.md). The original `MatchingService` and `OrderBook` were copied unchanged to an isolated workspace and compiled using the project's Gradle wrapper. A focused test invoked the real engine with fictional orders, a mocked `RestingOrderRepository` and a mocked `TradePublisher`. One test passed with zero failures/errors, verifying best-price priority, the earlier order winning a price tie, the two expected fills and the untouched later order. [Sanitized matching evidence](matching-evidence.json).

The distributed stack was not run to create this video. Downstream journal and portfolio scenes are illustrations based on the [v1 event contracts](https://github.com/VictoriousWealth/tradestream/blob/64c32d49e61975285631e64e214ec1d9f48794acdocs/event-contracts.md) and [portfolio projector](https://github.com/VictoriousWealth/tradestream/blob/64c32d49e61975285631e64e214ec1d9f48794acservices/portfolio-service/README.md). This is an educational trading simulation; no production, real-money or exactly-once claim is implied.

## Audio

Original instrumental, no narration. No music attribution required. [Media provenance](credits.txt).
