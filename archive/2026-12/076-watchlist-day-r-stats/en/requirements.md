# 076 — Watchlist: Day R stats

> Status: **closed**
> Follows: [073 — Watchlist](../../073-watchlist/en/requirements.md) · [075 — Watchlist split view, list day and active entry](../../075-watchlist-split-day-active/en/requirements.md)

## Context
The watchlist (073, 075) shows each pair's Day R for one day, live or rebuilt for a past day. The trader wants to see how a chosen configuration (broker, From hour, Target) would have done over many days, as a bar chart of the Day R, without opening each day one by one. Rebuilding every day on the fly takes about 6 s per day, so the result of each day must be kept once the day closes.

## Affected layers
- db (the stored result of each closed day)
- backend (store each day at the day close, a one-time fill of past days, the stats endpoint)
- frontend (Stats tab in the watchlist section, chart, configuration, summary)

## User stories
- As a trader, I want a bar chart of the Day R over a date range for the configuration I choose, so that I can judge whether it makes money.
- As a trader, I want to save configurations with a name, so that I can compare them again without setting them up each time.
- As a trader, I want a short summary under the chart, so that I can read the result in numbers.

## Acceptance criteria
- AC 1. WHEN I open the watchlist section THEN a "Stats" tab sits next to the list.
- AC 2. WHEN I open Stats THEN I choose a configuration: date range (default the last 30 days), broker, From hour and Target, the same filters as the list.
- AC 3. WHEN a configuration is chosen THEN a bar chart shows one bar per day with that day's Total Day R (the sum over the pairs that pass the filters), green above zero and red below, with the date and the value on hover.
- AC 4. WHEN I switch the chart to "By pair" THEN it shows one bar per pair with its Day R summed over the range, sorted from best to worst.
- AC 5. WHEN the chart is shown THEN a summary shows: total R, average R per day, positive days, negative days, best day and worst day.
- AC 6. WHEN I save a configuration with a name THEN it is kept for my user and I can pick it, rename it or delete it later.
- AC 7. WHEN a day closes (23:00 Madrid) THEN the result of every signal of that day is stored, so the chart for any range loads in under a second.
- AC 8. WHEN the feature is deployed THEN the past days that have candles are filled once with the same rules as the list.
- AC 9. WHEN a day in the range has no stored data (weekend, no candles) THEN it shows no bar and does not count in the summary.
- AC 10. WHEN I am on mobile THEN the chart takes the screen width and the summary sits under it.

## Out of scope
- Today's live day in the chart (only closed days).
- Comparing two configurations in one chart.
- Exporting the data.
