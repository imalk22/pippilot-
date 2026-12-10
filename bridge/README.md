# Connect PipPilot to MetaTrader 5

PipPilot talks to MT5 through a small helper program (the "bridge") that runs on your PC.
Your MT5 password never goes into PipPilot: you log in inside MT5 yourself.

## Setup (once)

1. **Install Python** from python.org (tick "Add Python to PATH"). MetaTrader's Python package works on Windows only.
2. **Open MetaTrader 5** and log in to a **demo account** first.
   - Click the **Algo Trading** button in the toolbar so it turns green.
   - Open *Tools → Options → Expert Advisors* and tick **Allow algorithmic trading**.
3. **Start the bridge**: double-click `start_bridge.bat`.
   - The first run installs the `MetaTrader5` package.
   - The window shows your account, whether it is a DEMO or REAL account, your limits, and a **token**.
4. **Connect from PipPilot**: go to *Auto Bot* → *Connect MetaTrader 5*, paste the token and press **Connect**.

Once you're connected, the forex charts switch from simulated prices to **your broker's real prices**. The top bar shows **LIVE · MT5**.

## Modes

| Mode | What happens |
|---|---|
| **Off** | The bot only trades the paper accounts (default). |
| **Confirm each** | Every trade shows an *Approve / Skip* card. Nothing is sent until you approve it. Cards expire after 90 seconds. |
| **Auto** | Bot trades are sent automatically. Your own manual trades still ask first. |

**STOP ALL** closes every PipPilot position on MT5 and blocks new orders until you press *Resume*.

## Safety limits (`config.json`)

The bridge creates `config.json` on its first run. The bridge enforces these limits itself, so nothing in the web app can get around them:

| Setting | Default | Meaning |
|---|---|---|
| `allow_real` | `false` | Orders on a **REAL** account are refused until you change this to `true` yourself |
| `max_lots` | `0.10` | Largest order size |
| `max_risk_pct` | `1.0` | Most of your balance risked per trade (the lot size is calculated from your MT5 balance) |
| `max_positions` | `3` | Most PipPilot trades open at once |
| `max_daily_loss_pct` | `3.0` | Trading stops for the day after this loss |
| `magic` | `770077` | Tags PipPilot orders. The bridge never touches trades you opened yourself |

Other rules the bridge enforces:
- every order needs a stop loss on the correct side of the price
- it only listens on `127.0.0.1`
- every request must include the token
- only the PipPilot page is allowed to call it

Restart the bridge after editing `config.json`.

## Symbols

Brokers often add a suffix to symbol names (`EURUSDm`, `EURUSD.r`, `GOLD`). The bridge finds the right name automatically. If a symbol isn't found at your broker, that market stays simulated and is never sent to MT5.

## Try it without MT5

Double-click `start_bridge_mock.bat`. It runs with fake prices and a fake $10,000 demo account, so you can practise the whole flow.

## Before using real money

1. Run Confirm mode on a **demo** account for at least a few weeks.
2. Compare the results on MT5 with PipPilot's paper accounts.
3. If and only if the results are good, set `allow_real` to `true`, keep `max_lots` tiny, and start with Confirm mode.

Nothing here is financial advice. Trading with leverage can lose money quickly.
