"""
PipPilot <-> MetaTrader 5 bridge
=================================
A tiny local server that lets the PipPilot web app talk to the MetaTrader 5
terminal running on THIS computer, using MetaQuotes' official Python package.

Safety design
- Listens on 127.0.0.1 only (not reachable from other computers).
- Every request needs a secret token printed when the bridge starts.
- Your MT5 password never touches PipPilot: you log in inside MT5 yourself.
- Hard limits in config.json are enforced HERE, so the web app cannot bypass
  them: max lot size, max risk per trade, max open trades, max daily loss.
- REAL accounts are refused unless you set "allow_real": true yourself.
- Every order is sent with a stop loss. No stop loss -> no order.
- Kill switch: POST /halt stops all new orders until you resume.

Run:   python mt5_bridge.py          (needs MT5 terminal open + logged in)
Test:  python mt5_bridge.py --mock   (fake prices & fake account, no MT5 needed)
"""
import json, math, os, random, secrets, sys, threading, time
from datetime import datetime, timezone
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlparse, parse_qs

HERE = os.path.dirname(os.path.abspath(__file__))
CONFIG_PATH = os.path.join(HERE, "config.json")
DEFAULT_CONFIG = {
    "port": 47765,
    "allow_real": False,          # must be changed by hand to trade a real account
    "max_lots": 0.10,             # hard cap per order
    "max_risk_pct": 1.0,          # max % of balance risked per trade
    "max_positions": 3,           # max open bridge trades at once
    "max_daily_loss_pct": 3.0,    # stop trading for the day after this loss
    "magic": 770077,              # tags orders placed by PipPilot
    "deviation_points": 20,       # max slippage accepted
    "allowed_origins": ["http://localhost:5173", "http://127.0.0.1:5173", "null"],
    "symbol_aliases": {"XAUUSD": ["XAUUSD", "GOLD"]},
}

def load_config():
    cfg = dict(DEFAULT_CONFIG)
    if os.path.exists(CONFIG_PATH):
        with open(CONFIG_PATH, encoding="utf-8") as f:
            cfg.update(json.load(f))
    else:
        with open(CONFIG_PATH, "w", encoding="utf-8") as f:
            json.dump(DEFAULT_CONFIG, f, indent=2)
    return cfg

CFG = load_config()
MOCK = "--mock" in sys.argv
TOKEN_PATH = os.path.join(HERE, "token.txt")


def load_token():
    """One token that survives restarts (kept in bridge/token.txt), made only of easy-to-read
    characters (no l/I/1, o/O/0), so you paste it into PipPilot once."""
    if os.environ.get("PIPPILOT_TOKEN"):
        return os.environ["PIPPILOT_TOKEN"]
    if os.path.exists(TOKEN_PATH):
        with open(TOKEN_PATH, encoding="utf-8") as f:
            t = f.read().strip()
        if len(t) >= 16:
            return t
    abc = "abcdefghjkmnpqrstuvwxyz23456789"
    t = "".join(secrets.choice(abc) for _ in range(24))
    with open(TOKEN_PATH, "w", encoding="utf-8") as f:
        f.write(t)
    return t


def copy_to_clipboard(text):
    try:
        import subprocess
        subprocess.run("clip", input=text.encode("utf-8"), check=True, shell=True)
        return True
    except Exception:
        return False


TOKEN = load_token()
STATE = {"halted": False, "halt_reason": ""}
LOCK = threading.Lock()


# ---------------------------------------------------------------- broker layer
class Real:
    """Wraps the MetaTrader5 package."""

    def __init__(self):
        import MetaTrader5 as mt5  # pip install MetaTrader5
        self.mt5 = mt5
        if not mt5.initialize():
            raise SystemExit(f"Could not connect to MetaTrader 5: {mt5.last_error()}\n"
                             "Open the MT5 terminal, log in to your account, and enable Tools > Options > Expert Advisors > 'Allow algorithmic trading'.")
        self.cache = {}

    def account(self):
        a = self.mt5.account_info()
        if a is None:
            raise RuntimeError("MT5 is not logged in to an account")
        t = self.mt5.terminal_info()
        return {"login": a.login, "server": a.server, "name": a.name, "currency": a.currency,
                "balance": a.balance, "equity": a.equity, "margin_free": a.margin_free, "leverage": a.leverage,
                "is_demo": a.trade_mode == self.mt5.ACCOUNT_TRADE_MODE_DEMO,
                "trade_allowed": bool(t and t.trade_allowed and a.trade_allowed)}

    def resolve(self, name):
        if name in self.cache:
            return self.cache[name]
        cands = CFG["symbol_aliases"].get(name, [name])
        found = None
        for c in cands:
            if self.mt5.symbol_info(c) is not None:
                found = c; break
        if not found:  # broker suffixes: EURUSDm, EURUSD.r, EURUSD-ECN ...
            allsyms = self.mt5.symbols_get() or []
            for c in cands:
                hits = sorted([s.name for s in allsyms if s.name.upper().startswith(c.upper())], key=len)
                if hits:
                    found = hits[0]; break
        if not found:
            raise RuntimeError(f"Symbol {name} not found at this broker")
        self.mt5.symbol_select(found, True)
        self.cache[name] = found
        return found

    def rates(self, name, count, tf="M15"):
        sym = self.resolve(name)
        tfc = {"M1": self.mt5.TIMEFRAME_M1, "M5": self.mt5.TIMEFRAME_M5, "M15": self.mt5.TIMEFRAME_M15, "H1": self.mt5.TIMEFRAME_H1}.get(tf, self.mt5.TIMEFRAME_M15)
        rows = self.mt5.copy_rates_from_pos(sym, tfc, 0, count)
        if rows is None:
            raise RuntimeError(f"No price history for {sym}: {self.mt5.last_error()}")
        tick = self.mt5.symbol_info_tick(sym)
        return sym, [{"t": int(r["time"]) * 1000, "o": float(r["open"]), "h": float(r["high"]), "l": float(r["low"]),
                      "c": float(r["close"]), "v": int(r["tick_volume"]), "s": int(r["spread"])} for r in rows], \
            {"bid": tick.bid, "ask": tick.ask} if tick else None

    def symbol(self, name):
        sym = self.resolve(name)
        i = self.mt5.symbol_info(sym)
        t = self.mt5.symbol_info_tick(sym)
        return sym, {"tick_value": i.trade_tick_value, "tick_size": i.trade_tick_size, "vol_min": i.volume_min,
                     "vol_max": i.volume_max, "vol_step": i.volume_step, "digits": i.digits, "point": i.point,
                     "stops_level": i.trade_stops_level, "filling": i.filling_mode, "bid": t.bid, "ask": t.ask}

    def positions(self):
        out = []
        for p in self.mt5.positions_get() or []:
            if p.magic != CFG["magic"]:
                continue
            tick = self.mt5.symbol_info_tick(p.symbol)  # tick time is server time too, so the difference is the real age
            age = max(0.0, ((tick.time if tick else time.time()) - p.time) / 60)
            out.append({"ticket": p.ticket, "symbol": p.symbol, "side": "buy" if p.type == 0 else "sell", "volume": p.volume,
                        "price_open": p.price_open, "sl": p.sl, "tp": p.tp, "price": p.price_current,
                        "profit": p.profit, "comment": p.comment, "time": p.time * 1000, "age_min": round(age, 2)})
        return out

    def history(self, days):
        """Closed PipPilot trades from MT5's own deal history (the source of truth)."""
        mt5 = self.mt5
        now = datetime.now(timezone.utc)
        start = datetime.fromtimestamp(now.timestamp() - days * 86400, timezone.utc)
        # look a bit further ahead too: MT5 deal times are in broker time, which can be ahead of UTC
        deals = mt5.history_deals_get(start, datetime.fromtimestamp(now.timestamp() + 86400, timezone.utc)) or []
        ours = {d.position_id for d in deals if d.magic == CFG["magic"] and d.entry == mt5.DEAL_ENTRY_IN}
        why = {mt5.DEAL_REASON_SL: "Stop loss", mt5.DEAL_REASON_TP: "Take profit", mt5.DEAL_REASON_EXPERT: "PipPilot",
               mt5.DEAL_REASON_CLIENT: "You (PC)", mt5.DEAL_REASON_MOBILE: "You (phone)", mt5.DEAL_REASON_WEB: "You (web)",
               getattr(mt5, "DEAL_REASON_SO", -9): "Stop out"}
        trades = {}
        for d in deals:
            if d.position_id not in ours:
                continue
            t = trades.setdefault(d.position_id, {"ticket": d.position_id, "symbol": d.symbol, "side": None, "volume": 0, "open_time": None,
                                                  "open_price": None, "close_time": None, "close_price": None, "profit": 0.0, "reason": ""})
            t["profit"] += d.profit + d.commission + d.swap
            if d.entry == mt5.DEAL_ENTRY_IN:
                t.update(side="buy" if d.type == mt5.DEAL_TYPE_BUY else "sell", volume=d.volume, open_time=d.time * 1000, open_price=d.price)
            else:
                t.update(close_time=d.time * 1000, close_price=d.price, reason=why.get(d.reason, "Other"))
        out = [dict(t, profit=round(t["profit"], 2)) for t in trades.values() if t["close_time"]]
        return sorted(out, key=lambda t: t["close_time"], reverse=True)

    def today_closed_pnl(self):
        now = datetime.now(timezone.utc)
        start = now.replace(hour=0, minute=0, second=0, microsecond=0)
        deals = self.mt5.history_deals_get(start, now) or []
        return sum(d.profit + d.commission + d.swap for d in deals if d.magic == CFG["magic"])

    def send(self, sym, side, volume, sl, tp, comment, info):
        mt5 = self.mt5
        fill = mt5.ORDER_FILLING_FOK if info["filling"] & 1 else mt5.ORDER_FILLING_IOC if info["filling"] & 2 else mt5.ORDER_FILLING_RETURN
        req = {"action": mt5.TRADE_ACTION_DEAL, "symbol": sym, "volume": volume,
               "type": mt5.ORDER_TYPE_BUY if side == "buy" else mt5.ORDER_TYPE_SELL,
               "price": info["ask"] if side == "buy" else info["bid"], "sl": sl, "tp": tp,
               "deviation": CFG["deviation_points"], "magic": CFG["magic"], "comment": comment[:28],
               "type_time": mt5.ORDER_TIME_GTC, "type_filling": fill}
        r = mt5.order_send(req)
        if r is None:
            raise RuntimeError(f"order_send failed: {mt5.last_error()}")
        if r.retcode != mt5.TRADE_RETCODE_DONE:
            raise RuntimeError(f"Broker rejected the order: {r.comment} (code {r.retcode})")
        return {"ticket": r.order, "price": r.price, "volume": r.volume}

    def close(self, ticket):
        mt5 = self.mt5
        ps = mt5.positions_get(ticket=ticket)
        if not ps:
            raise RuntimeError("Position not found (already closed?)")
        p = ps[0]
        if p.magic != CFG["magic"]:
            raise RuntimeError("Refusing to close a position PipPilot did not open")
        t = mt5.symbol_info_tick(p.symbol)
        info = mt5.symbol_info(p.symbol)
        fill = mt5.ORDER_FILLING_FOK if info.filling_mode & 1 else mt5.ORDER_FILLING_IOC if info.filling_mode & 2 else mt5.ORDER_FILLING_RETURN
        req = {"action": mt5.TRADE_ACTION_DEAL, "symbol": p.symbol, "volume": p.volume, "position": p.ticket,
               "type": mt5.ORDER_TYPE_SELL if p.type == 0 else mt5.ORDER_TYPE_BUY,
               "price": t.bid if p.type == 0 else t.ask, "deviation": CFG["deviation_points"],
               "magic": CFG["magic"], "comment": "PipPilot close", "type_time": mt5.ORDER_TIME_GTC, "type_filling": fill}
        r = mt5.order_send(req)
        if r is None or r.retcode != mt5.TRADE_RETCODE_DONE:
            raise RuntimeError(f"Close failed: {getattr(r, 'comment', mt5.last_error())}")
        return {"ticket": ticket, "price": r.price}


class Mock:
    """Fake broker for testing the connection without MT5 (random-walk prices)."""
    BASE = {"EURUSD": 1.0850, "GBPUSD": 1.2700, "USDJPY": 151.20, "AUDUSD": 0.6550, "USDCAD": 1.3600, "XAUUSD": 2350.0}

    def __init__(self):
        self.balance, self.pos, self.next_ticket, self.closed_today = 10000.0, {}, 1000, 0.0
        self.closed = []
        self.series = {}               # (symbol, seconds) -> candles
        self.px = dict(self.BASE)      # one live price per symbol, shared by every timeframe
        for s in self.BASE: self._gen(s, 900)

    def _gen(self, s, sec):
        now, rnd, p, rows = int(time.time() // sec * sec), random.Random(s + str(sec)), self.px[s], []
        vol = 0.0012 * (sec / 900) ** .5
        for k in range(1, 1001):       # walk backwards from the live price
            c = p; p /= 1 + rnd.gauss(0, vol)
            rows.append({"t": (now - k * sec) * 1000, "o": p, "h": max(p, c) * (1 + abs(rnd.gauss(0, vol / 3))), "l": min(p, c) * (1 - abs(rnd.gauss(0, vol / 3))), "c": c, "v": rnd.randint(200, 900)})
        rows.reverse(); self.series[(s, sec)] = rows

    def _step(self, s):
        p = self.px[s] = self.px[s] * (1 + random.gauss(0, 0.00015))
        for (sym, sec), rows in self.series.items():
            if sym != s: continue
            now, last = int(time.time() // sec * sec) * 1000, rows[-1]
            if last["t"] < now:
                rows.append({"t": now, "o": last["c"], "h": last["c"], "l": last["c"], "c": last["c"], "v": 0}); last = rows[-1]
                if len(rows) > 3000: rows.pop(0)
            last.update(c=p, h=max(last["h"], p), l=min(last["l"], p), v=last["v"] + random.randint(1, 9))
        return p

    def _pip(self, s): return 0.01 if "JPY" in s else 0.1 if s == "XAUUSD" else 0.0001
    def _spread(self, s): return self._pip(s) * (3 if s == "XAUUSD" else 1.2)

    def account(self):
        eq = self.balance + sum(self._pnl(p) for p in self.pos.values())
        return {"login": 51234567, "server": "MockBroker-Demo", "name": "Mock account", "currency": "USD", "balance": round(self.balance, 2),
                "equity": round(eq, 2), "margin_free": round(eq * .95, 2), "leverage": 30, "is_demo": True, "trade_allowed": True}

    def resolve(self, name):
        if name not in self.BASE: raise RuntimeError(f"Symbol {name} not found at this broker")
        return name

    def rates(self, name, count, tf="M15"):
        s = self.resolve(name); sec = {"M1": 60, "M5": 300, "H1": 3600}.get(tf, 900)
        if (s, sec) not in self.series: self._gen(s, sec)
        p = self._step(s); self._check_stops()
        return s, self.series[(s, sec)][-count:], {"bid": p, "ask": p + self._spread(s)}

    def _val(self, s, price):  # USD value of one pip move for 1 lot
        return 1000 / price if s == "USDJPY" else 10.0

    def symbol(self, name):
        s = self.resolve(name); p = self._step(s); pip = self._pip(s)
        return s, {"tick_value": self._val(s, p), "tick_size": pip, "vol_min": 0.01, "vol_max": 100, "vol_step": 0.01,
                   "digits": 3 if s == "USDJPY" else 2 if s == "XAUUSD" else 5, "point": pip / 10, "stops_level": 0,
                   "filling": 1, "bid": p, "ask": p + self._spread(s)}

    def _pnl(self, p):
        s, last = p["symbol"], self.px[p["symbol"]]
        exitp = last if p["side"] == "buy" else last + self._spread(s)
        pips = (exitp - p["price_open"]) * (1 if p["side"] == "buy" else -1) / self._pip(s)
        return pips * self._val(s, last) * p["volume"]

    def _check_stops(self):
        for t, p in list(self.pos.items()):
            c = self.px[p["symbol"]]
            hit = (c <= p["sl"] or c >= p["tp"]) if p["side"] == "buy" else (c >= p["sl"] or c <= p["tp"])
            if hit: self.close(t, reason="Stop loss" if ((c <= p["sl"]) if p["side"] == "buy" else (c >= p["sl"])) else "Take profit")

    def positions(self):
        return [{**p, "price": self.px[p["symbol"]], "profit": round(self._pnl(p), 2), "age_min": round((time.time() * 1000 - p["time"]) / 60000, 2)} for p in self.pos.values()]

    def today_closed_pnl(self): return self.closed_today

    def send(self, sym, side, volume, sl, tp, comment, info):
        t = self.next_ticket; self.next_ticket += 1
        price = info["ask"] if side == "buy" else info["bid"]
        self.pos[t] = {"ticket": t, "symbol": sym, "side": side, "volume": volume, "price_open": price, "sl": sl, "tp": tp, "comment": comment, "time": int(time.time() * 1000)}
        return {"ticket": t, "price": price, "volume": volume}

    def close(self, ticket, reason="PipPilot"):
        p = self.pos.pop(int(ticket), None)
        if not p: raise RuntimeError("Position not found (already closed?)")
        pnl = self._pnl(p); self.balance += pnl; self.closed_today += pnl
        self.closed.insert(0, {"ticket": p["ticket"], "symbol": p["symbol"], "side": p["side"], "volume": p["volume"], "open_time": p["time"],
                               "open_price": p["price_open"], "close_time": int(time.time() * 1000), "close_price": self.px[p["symbol"]],
                               "profit": round(pnl, 2), "reason": reason})
        return {"ticket": ticket, "price": self.px[p["symbol"]]}

    def history(self, days):
        cut = (time.time() - days * 86400) * 1000
        return [t for t in self.closed if t["close_time"] >= cut]


BROKER = Mock() if MOCK else Real()


# ---------------------------------------------------------------- risk rules
def daily_loss_check(acc):
    floating = sum(p["profit"] for p in BROKER.positions())
    day = BROKER.today_closed_pnl() + floating
    limit = -CFG["max_daily_loss_pct"] / 100 * acc["balance"]
    if day <= limit and not STATE["halted"]:
        STATE.update(halted=True, halt_reason=f"Daily loss limit hit ({day:.2f} {acc['currency']}) — trading stopped until tomorrow or until you resume")
    return day


def place_order(body):
    side, name = body.get("side"), body.get("symbol")
    sl, tp = float(body.get("sl") or 0), float(body.get("tp") or 0)
    if side not in ("buy", "sell"): raise ValueError("side must be buy or sell")
    if STATE["halted"]: raise PermissionError(STATE["halt_reason"] or "Bridge is halted (kill switch)")
    acc = BROKER.account()
    if not acc["is_demo"] and not CFG["allow_real"]:
        raise PermissionError("This is a REAL account. The bridge refuses real-money orders until you set \"allow_real\": true in bridge/config.json")
    if not acc.get("trade_allowed", True):
        raise PermissionError("Algorithmic trading is disabled in MT5 (enable the 'Algo Trading' button)")
    if len(BROKER.positions()) >= CFG["max_positions"]:
        raise PermissionError(f"Max open trades reached ({CFG['max_positions']})")
    daily_loss_check(acc)
    if STATE["halted"]: raise PermissionError(STATE["halt_reason"])
    sym, info = BROKER.symbol(name)
    price = info["ask"] if side == "buy" else info["bid"]
    if sl <= 0: raise ValueError("Every order needs a stop loss")
    if (side == "buy" and not (sl < price)) or (side == "sell" and not (sl > price)):
        raise ValueError(f"Stop loss {sl} is on the wrong side of the price {price}")
    if tp and ((side == "buy" and tp <= price) or (side == "sell" and tp >= price)):
        raise ValueError(f"Take profit {tp} is on the wrong side of the price {price}")
    min_gap = (info["stops_level"] or 0) * info["point"]
    if abs(price - sl) < min_gap: raise ValueError("Stop loss is too close to price for this broker")
    risk_pct = min(float(body.get("risk_pct") or 1.0), CFG["max_risk_pct"])
    risk_money = acc["balance"] * risk_pct / 100
    loss_per_lot = abs(price - sl) / info["tick_size"] * info["tick_value"]
    lots = risk_money / loss_per_lot if loss_per_lot > 0 else 0
    step = info["vol_step"] or 0.01
    lots = math.floor(lots / step + 1e-9) * step
    lots = min(lots, CFG["max_lots"], info["vol_max"])
    lots = round(lots, 2)
    if lots < info["vol_min"]:
        raise ValueError(f"Risk {risk_pct}% = {risk_money:.2f} {acc['currency']} is too small for the minimum {info['vol_min']} lot with this stop distance — trade skipped")
    digits = info["digits"]
    res = BROKER.send(sym, side, lots, round(sl, digits), round(tp, digits) if tp else 0.0, str(body.get("comment") or "PipPilot"), info)
    res.update(symbol=sym, risk_money=round(lots * loss_per_lot, 2), risk_pct=risk_pct)
    log(f"ORDER {side.upper()} {lots} {sym} @ {res['price']} SL {sl} TP {tp} -> ticket {res['ticket']}")
    return res


def log(msg):
    print(f"[{datetime.now().strftime('%H:%M:%S')}] {msg}", flush=True)


# ---------------------------------------------------------------- HTTP server
class Handler(BaseHTTPRequestHandler):
    def log_message(self, *a): pass

    def _cors(self):
        origin = self.headers.get("Origin")
        if origin and origin in CFG["allowed_origins"]:
            self.send_header("Access-Control-Allow-Origin", origin)
            self.send_header("Vary", "Origin")
            self.send_header("Access-Control-Allow-Headers", "Content-Type, X-Bridge-Token")
            self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
            self.send_header("Access-Control-Allow-Private-Network", "true")

    def _send(self, code, obj):
        data = json.dumps(obj).encode()
        self.send_response(code); self._cors()
        self.send_header("Content-Type", "application/json"); self.send_header("Content-Length", str(len(data)))
        self.end_headers(); self.wfile.write(data)

    def do_OPTIONS(self):
        self.send_response(204); self._cors(); self.end_headers()

    def _auth(self):
        origin = self.headers.get("Origin")
        if origin and origin not in CFG["allowed_origins"]:
            self._send(403, {"error": f"Origin {origin} not allowed"}); return False
        if not secrets.compare_digest(self.headers.get("X-Bridge-Token", ""), TOKEN):
            self._send(401, {"error": "Wrong or missing bridge token — copy it from the bridge window"}); return False
        return True

    def _run(self, fn):
        try:
            with LOCK:
                self._send(200, fn())
        except PermissionError as e: self._send(403, {"error": str(e)})
        except ValueError as e: self._send(400, {"error": str(e)})
        except Exception as e: self._send(500, {"error": str(e)})

    def do_GET(self):
        u = urlparse(self.path); q = parse_qs(u.query)
        if u.path == "/health": return self._send(200, {"ok": True, "mock": MOCK, "app": "pippilot-mt5-bridge"})
        if not self._auth(): return
        if u.path == "/status":
            def st():
                acc = BROKER.account(); day = daily_loss_check(acc)
                limits = {k: CFG[k] for k in ("allow_real", "max_lots", "max_risk_pct", "max_positions", "max_daily_loss_pct")}
                return {"account": acc, "limits": limits, "today_pnl": round(day, 2), "halted": STATE["halted"], "halt_reason": STATE["halt_reason"], "mock": MOCK}
            return self._run(st)
        if u.path == "/rates":
            def rt():
                sym, rows, tick = BROKER.rates(q.get("symbol", ["EURUSD"])[0], max(2, min(2000, int(q.get("count", ["500"])[0]))), q.get("tf", ["M15"])[0])
                return {"symbol": sym, "candles": rows, "tick": tick}
            return self._run(rt)
        if u.path == "/positions": return self._run(lambda: {"positions": BROKER.positions()})
        if u.path == "/history":
            return self._run(lambda: {"trades": BROKER.history(max(1, min(90, int(q.get("days", ["7"])[0]))))})
        self._send(404, {"error": "not found"})

    def do_POST(self):
        if not self._auth(): return
        n = int(self.headers.get("Content-Length") or 0)
        try: body = json.loads(self.rfile.read(n) or b"{}")
        except Exception: return self._send(400, {"error": "bad json"})
        p = urlparse(self.path).path
        if p == "/order": return self._run(lambda: place_order(body))
        if p == "/close":
            def cl():
                r = BROKER.close(int(body["ticket"])); log(f"CLOSE ticket {body['ticket']}"); return r
            return self._run(cl)
        if p == "/closeall":
            def ca():
                out = [BROKER.close(x["ticket"]) for x in BROKER.positions()]; log(f"CLOSE ALL ({len(out)})"); return {"closed": len(out)}
            return self._run(ca)
        if p == "/halt":
            def h():
                on = bool(body.get("on", True))
                STATE.update(halted=on, halt_reason="Kill switch pressed in PipPilot" if on else "")
                log("HALTED by kill switch" if on else "RESUMED"); return {"halted": on}
            return self._run(h)
        self._send(404, {"error": "not found"})


def main():
    port = int(os.environ.get("PIPPILOT_PORT", CFG["port"]))
    CFG["port"] = port
    # never share the port: on Windows "reuse address" would let a second copy take over silently
    ThreadingHTTPServer.allow_reuse_address = False
    try:
        srv = ThreadingHTTPServer(("127.0.0.1", port), Handler)
    except OSError:
        print(f" Port {port} is already in use - is another PipPilot bridge window already open?")
        print(" Close the other bridge window first, then start this one again.")
        sys.exit(1)
    acc = BROKER.account()
    print("=" * 62)
    print(" PipPilot MT5 bridge" + ("  [MOCK MODE - fake prices, fake account]" if MOCK else ""))
    print("=" * 62)
    print(f" Account : {acc['login']} @ {acc['server']}  ({'DEMO' if acc['is_demo'] else 'REAL'})")
    print(f" Balance : {acc['balance']} {acc['currency']}")
    if not acc["is_demo"]:
        print(" !! REAL ACCOUNT. Orders are " + ("ALLOWED (allow_real=true)" if CFG["allow_real"] else "BLOCKED until you set allow_real=true in config.json"))
    print(f" Limits  : max {CFG['max_lots']} lots | {CFG['max_risk_pct']}% risk | {CFG['max_positions']} trades | {CFG['max_daily_loss_pct']}% daily loss")
    print(f" Address : http://127.0.0.1:{CFG['port']}")
    print(f" Token   : {TOKEN}")
    if copy_to_clipboard(TOKEN):
        print("   -> the token is COPIED. In PipPilot > Auto Bot > MetaTrader 5, click the Token box and press Ctrl+V")
    else:
        print("   -> paste the address and token into PipPilot > Auto Bot > MetaTrader 5")
    print("   (the token stays the same every time you start the bridge)")
    print(" Close this window (or Ctrl+C) to disconnect.")
    print("=" * 62, flush=True)
    try: srv.serve_forever()
    except KeyboardInterrupt: pass
    finally:
        if not MOCK: BROKER.mt5.shutdown()


if __name__ == "__main__":
    main()
