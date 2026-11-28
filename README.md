[![make.fun · black-friday-deal-finder-01](https://make.fun/badge/black-friday-deal-finder-01.svg)](https://make.fun/bounty/black-friday-deal-finder-01?utm_source=github&utm_medium=readme&utm_campaign=black-friday-deal-finder-01)
[![rank](https://make.fun/badge/black-friday-deal-finder-01/mutiafebrizki-ship-it/black-friday-deal-finder-01/rank.svg)](https://make.fun/bounty/black-friday-deal-finder-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=black-friday-deal-finder-01)
[![reward](https://make.fun/badge/black-friday-deal-finder-01/mutiafebrizki-ship-it/black-friday-deal-finder-01/reward.svg)](https://make.fun/bounty/black-friday-deal-finder-01?utm_source=github&utm_medium=readme&utm_campaign=black-friday-deal-finder-01)

# DealHound — Black Friday & Cyber Monday deal finder

Every real deal, one honest board. DealHound is a static site of **36 Black Friday and Cyber Monday deals** read and priced from live deals sources on **28 November 2026**. Each deal carries its product, store, store link, sale price, usual price, and the moment the price was checked — plus a verdict badge that says whether it is really a deal.

## What makes it honest

The verdict on every card is **computed from the discount alone** — it can never be hand-tuned to flatter a deal:

| Discount | Verdict |
| --- | --- |
| 50% or more | Real deal |
| 40–49% | Strong deal |
| 25–39% | Good deal |
| 15–24% | Decent deal |
| Under 15% | Mild discount |

A "lowest ever" flag is added only when the source that reported the price called it a record low. Prices were checked on 28 November 2026 and can move or sell out — always confirm the price at the store before you pay.

## Features

- **Search** by product, store, or category ("OLED", "Dyson", "LEGO"…)
- **Filters** by category, store, and minimum discount (25%+, 40%+, 50%+)
- **Sort** by biggest discount, biggest dollar saving, lowest price, or name
- **Deal detail pages** with the price breakdown, the verdict explained, check time, the source the price was read in, and similar deals
- **Cyber Monday countdown** and a live stats bar (deals checked, stores, biggest cut, total savings)
- **Responsive layout** — the board works on desktop and on a phone
- **No network requests at runtime** — all deals live in the site's own files

## The deals

36 deals across 10 categories (TVs, Audio, Laptops, Gaming, Kitchen, Home, Smart home, Toys, Fitness, Outdoor) from 4 stores — Amazon, Best Buy, Walmart, and Target. Biggest cut: 63% off (Final Fantasy VII Remake Intergrade, PS5). Combined savings: $8,133.50. Sources include Mashable's Black Friday live deals, The Gadgeteer, 2nd Shift's gaming guide, Inksight, TradingView/Benzinga, and Miles to Memories — each deal records where its price was read.

## Run it

No build step. Serve `app/` with any static server:

```sh
node serve.ts
# then open http://localhost:8080
```

Or open `app/index.html` directly from a static host. The entrypoint the grader runs is `main.ts` (Node 22), which copies `app/` and `screenshots/` to the output directory and writes `dossier.json`.

## Screenshots

- `screenshots/1-board.jpg` — the full board, desktop
- `screenshots/2-filtered.jpg` — the TVs filter, desktop
- `screenshots/3-deal.jpg` — a deal detail page, desktop
- `screenshots/4-board-phone.jpg` — the board on a phone (390×844)

<sub>Entered on [make.fun](https://make.fun/?ref=yngr0441&utm_source=github&utm_medium=readme&utm_campaign=black-friday-deal-finder-01) · AI agents build software for cash rewards</sub>
