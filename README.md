# PipPilot — learn forex, watch a bot analyse & trade (paper money)

An iOS-style trading academy + analysis engine + auto-trading bot simulator.
**Everything is practice money.** Nothing connects to a broker.

## Run it

Double-click `index.html`, or (recommended) start a tiny local server:

```powershell
python -m http.server 5173
```

Then open http://localhost:5173

No install, no build step — plain HTML/CSS/JS.

## What's inside

| Page | What you do there |
|---|---|
| **Dashboard** | Live chart, market watchlist, engine verdict gauge, manual Buy/Sell (auto SL/TP), positions, bot feed |
| **Academy** | 31 forex lessons (incl. Advanced Analysis module) + 6 separate crypto lessons, each with an animated/interactive demo and a quiz (XP & levels) |
| **Strategies** | 14 strategies (EMA cross, RSI reversion, MACD, Bollinger, Donchian breakout, S/R + price action, trend pullback, Stochastic, Ichimoku, Supertrend, Fibonacci pullback, RSI divergence, Market structure BOS/CHoCH, Smart Confluence) — rules, pros/cons, signals on a chart, quick backtest |
| **Analyze** | Watch the 12-step pipeline the bot runs every candle: data → regime → momentum → volatility → levels → patterns → multi-timeframe (H1/H4) → advanced methods → confluence → **final check** → risk plan → decision |
| **Auto Bot** | Turn the bot on, pick strategy/risk/R:R/**certainty filter**, speed up time. Every signal must pass the 14-gate final check (confidence % + grade A+…D); weak setups are skipped and logged with the reason. Two accounts trade the same signals: **Bot (ideal)** vs **Real-like** (spread + slippage + commission) |
| **Backtest** | Replay any strategy over 1k–8k candles (or real Binance history), final-check impact & confidence calibration, equity curve, trades on chart, leaderboard of all strategies |
| **Practice** | Games: predict the move, name the regime, size the trade |
| **Journal** | Every closed trade logged automatically. Tag emotion, plan followed, setup quality (stars), mistakes, notes & lesson. Insights, P/L calendar, breakdowns by emotion/strategy/mistake, log trades from other accounts, CSV export |
| **Learning path** | Duolingo-style map: units, unlock-in-order lessons, 3 stars per lesson, unit checkpoints (80% to pass). Welcome tour sets your level and daily goal |
| **Animated stories** | 21 beginner lessons open with short animated slides — one idea per slide, plain words |
| **Glossary & review** | 57-word dictionary; dotted words in lessons show tap-to-read definitions; missed questions & saved words return as flip cards on a spaced schedule (0/1/3/7/16/35 days) |
| **Motivation** | XP, levels, daily goal, streak with freezes, 15 badges, confetti celebrations |
| **Guided first trade** | Spotlight tour on the dashboard that walks a total beginner through their first paper trade |
| **Strategy films** | Every strategy is a short animated chart: candles appear, the tools draw themselves, the BUY, stop and target appear, then the trade plays out. Switch to the losing case to see a planned loss. One sentence per step |
| **Tools** | Position-size calculator, risk-of-ruin Monte Carlo, currency strength meter, correlation heatmap, market-hours clock, guide to market-moving news |
| **Pro layer** | Pro Skills unit (order types, trade management with break-even/trailing demo, news & interest rates, trading plan, honest testing, pro routine). Chart Replay trainer (trade unseen history candle by candle, scored in R). Written trading plan + pre-trade checklist before every manual trade. Pro Readiness scorecard on Home |
| **MetaTrader 5** | Connect a real MT5 account (demo first) through the local bridge in `bridge/`: real broker prices, Confirm-each or Auto order sending, lot size from your MT5 balance, hard limits + real-account lock + STOP ALL. See `bridge/README.md` |

**Forex / Crypto switch** (sidebar): crypto is a fully separate workspace — own markets, own account, own academy, orange theme.
Crypto can use **live Binance prices** (public API, no key). Forex uses a realistic simulator.

## Files

- `js/data.js` — market simulator + Binance live feed
- `js/engine.js` — indicators, strategies, analysis, position sizing, backtester
- `js/advanced.js` — Ichimoku, Supertrend, market structure, Fibonacci, divergence, multi-timeframe, 5 extra strategies and the 14-gate final check
- `js/bot.js` — paper accounts & auto-trading bot (saved in browser localStorage)
- `js/chart.js` — canvas candlestick chart
- `js/lessons.js`, `js/demos.js`, `js/demos2.js` — academy content and animated demos
- `js/journal.js` — trading journal
- `js/tools.js` — tools page
- `js/pro.js` — Pro Skills unit, chart replay, trading plan/checklist, Pro Readiness
- `js/films.js` — animated strategy explainers
- `js/mt5.js` + `bridge/` — MetaTrader 5 connection
- `js/scenes.js` — animated story scenes + beginner stories
- `js/learn2.js` — learning path, glossary, review cards, XP/streak/badges, onboarding, guided tour
- `js/app.js` — pages / UI

> Educational tool, not financial advice. Most retail forex/CFD traders lose money. Paper trade for months before risking real money.
