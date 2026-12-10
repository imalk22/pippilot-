/* ============================================================
   Paper-trading accounts + Auto-trading bot
   Two accounts trade side by side:
    - "Bot (ideal)": perfect fills, no costs  → shows the raw strategy
    - "Real-like":   spread + slippage + commission → what a broker gives you
   Nothing here touches real money.
   ============================================================ */

const Store = {
  key: 'pippilot.v1',
  data: null,
  load() {
    try { this.data = JSON.parse(localStorage.getItem(this.key)) || {}; } catch { this.data = {}; }
    const d = this.data;
    d.theme ??= 'dark'; d.mode ??= 'forex';
    d.progress ??= { xp: 0, done: {}, quiz: {}, game: { played: 0, correct: 0, streak: 0, best: 0 } };
    for (const m of ['forex', 'crypto']) {
      d[m] ??= {};
      const s = d[m];
      s.settings ??= { strategy: 'smart', riskPct: 1, rr: 2, maxOpen: 3, auto: false };
      s.ideal ??= newAccount('Bot (ideal)');
      s.real ??= newAccount('Real-like');
      s.log ??= [];
      s.journal ??= { notes: {}, manual: [] };
      s.settings.minConf ??= 75; // final-check certainty threshold (0 = off)
      // open positions can't survive a reload (prices are regenerated) → refund them
      for (const a of [s.ideal, s.real]) a.positions = [];
    }
    return d;
  },
  save() { clearTimeout(this._t); this._t = setTimeout(() => localStorage.setItem(this.key, JSON.stringify(this.data)), 300); },
  get mode() { return this.data.mode; },
  get m() { return this.data[this.data.mode]; },
};
function newAccount(name) { return { name, balance: 10000, start: 10000, positions: [], history: [], equity: [{ i: 0, v: 10000, t: Date.now() }] }; }

const Bot = {
  listeners: [],
  on(fn) { this.listeners.push(fn); },
  emit(e) { this.listeners.forEach(f => f(e)); },
  unsub: [],

  attach(mode) {
    this.unsub.forEach(u => u()); this.unsub = [];
    for (const mk of Feed.universe(mode)) this.unsub.push(mk.on((type, m) => { if (type === 'candle') this.onCandle(mode, m); }));
  },

  metaOf(sym) { return Feed.get(sym).meta; },

  equityOf(acc) {
    let u = 0;
    for (const p of acc.positions) u += pnlOf(this.metaOf(p.sym), p.side, p.entry, Feed.get(p.sym).price, p.size);
    return acc.balance + u;
  },

  /** Called every time a candle closes on any market */
  onCandle(mode, mk) {
    const S = Store.data[mode];
    const bar = mk.closed()[mk.closed().length - 1];
    // 1) manage open positions with the candle's high/low
    for (const acc of [S.ideal, S.real]) {
      for (const p of [...acc.positions]) {
        if (p.sym !== mk.meta.sym) continue;
        const hitSL = p.side === 'buy' ? bar.l <= p.sl : bar.h >= p.sl;
        const hitTP = p.side === 'buy' ? bar.h >= p.tp : bar.l <= p.tp;
        if (hitSL || hitTP) this.close(mode, acc, p, hitSL ? p.sl : p.tp, hitSL ? 'Stop loss hit' : 'Take profit hit');
      }
    }
    // 2) look for new setups
    if (S.settings.auto) this.scan(mode, mk);
    this.emit({ type: 'candle', mode, sym: mk.meta.sym });
  },

  scan(mode, mk) {
    const S = Store.data[mode], st = S.settings;
    if (S.ideal.positions.some(p => p.sym === mk.meta.sym)) return;
    if (S.ideal.positions.length >= st.maxOpen) return;
    const candles = mk.closed();
    const x = buildCtx(candles), i = candles.length - 1;
    x._levels = levelsAt(candles, x.atr, i);
    const strat = STRAT[st.strategy];
    const r = strat.evaluate(x, i);
    if (!r.side) return;
    // FINAL CHECK — 14 independent confirmations before risking money
    const deep = deepCheck(x, i, r.side, mk.meta, { rr: st.rr, positions: S.ideal.positions, mode });
    const sym = mk.meta.sym;
    if (st.minConf > 0 && (deep.rejected || deep.confidence < st.minConf)) {
      // don't repeat the same skip every candle for the same market & direction
      const key = mode + sym + r.side, t = candles[i].t, prev = (this.lastSkip ??= {})[key];
      this.lastSkip[key] = t;
      if (prev && t - prev <= TF_MIN * 60000 * 4) return;
      this.log(mode, { kind: 'reject', sym, side: r.side, strategy: strat.name, confidence: deep.confidence, grade: deep.grade,
        text: `Skipped ${r.side.toUpperCase()} ${sym} from ${strat.name}: final check ${deep.confidence}% (grade ${deep.grade}) ${deep.rejected ? '— a critical gate failed' : `< your ${st.minConf}%`}. Failed: ${deep.failed.join(', ') || 'none'}.`,
        checks: [...r.checks, ...deep.gates] });
      Store.save();
      this.emit({ type: 'reject', mode, sym });
      return;
    }
    this.open(mode, sym, r.side, x.atr[i], { checks: [...r.checks, ...deep.gates], strategy: strat.name, level: r.level, auto: true, confidence: deep.confidence, grade: deep.grade });
  },

  open(mode, sym, side, atr, info = {}) {
    const S = Store.data[mode], st = S.settings, mk = Feed.get(sym), meta = mk.meta;
    const price = mk.price;
    const ids = Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
    const results = [];
    let levels = null;
    for (const acc of [S.ideal, S.real]) {
      const real = acc === S.real;
      const entry = real ? realFill(meta, side, price) : price;
      const plan = tradePlan(meta, side, entry, atr, acc.balance, st.riskPct, st.rr, info.level);
      // stop & target come from the chart, so both accounts share the same levels —
      // the real-like account just gets a worse entry price
      if (!levels) levels = { sl: plan.sl, tp: plan.tp };
      else { plan.sl = levels.sl; plan.tp = levels.tp; }
      const pos = { id: ids, sym, ...plan, openT: Date.now(), candleT: mk.last.t, strategy: info.strategy || 'Manual', checks: info.checks || [], auto: !!info.auto, confidence: info.confidence, grade: info.grade, fee: real ? commissionOf(meta, entry, plan.size) : 0 };
      acc.positions.push(pos); results.push(pos);
    }
    const p = results[0];
    this.log(mode, { kind: 'open', sym, side, text: `${info.auto ? 'Bot opened' : 'You opened'} ${side.toUpperCase()} ${sym} @ ${fmtPrice(meta, p.entry)} · SL ${fmtPrice(meta, p.sl)} · TP ${fmtPrice(meta, p.tp)} · ${p.sizeLabel}${info.confidence != null ? ` · confidence ${info.confidence}% (${info.grade})` : ''}`, checks: p.checks, confidence: info.confidence, grade: info.grade, strategy: p.strategy, slip: results[1].entry - results[0].entry });
    toast(`${side === 'buy' ? 'Bought' : 'Sold'} ${sym}`, side === 'buy' ? 'arrowUp' : 'arrowDown', side === 'buy' ? 'green' : 'red');
    Store.save();
    this.emit({ type: 'open', mode, sym });
    return p;
  },

  close(mode, acc, p, exit, why = 'Closed manually') {
    const meta = this.metaOf(p.sym);
    const S = Store.data[mode];
    if (acc === S.real && why === 'Closed manually') exit = realFill(meta, p.side === 'buy' ? 'sell' : 'buy', exit);
    const gross = pnlOf(meta, p.side, p.entry, exit, p.size);
    const pnl = gross - (p.fee || 0);
    acc.balance += pnl;
    acc.positions = acc.positions.filter(x => x !== p);
    const rec = { ...p, exit, pnl, gross, closeT: Date.now(), why, r: pnl / p.riskUsd };
    acc.history.unshift(rec); if (acc.history.length > 300) acc.history.pop();
    acc.equity.push({ i: acc.equity.length, v: acc.balance, t: Date.now() }); if (acc.equity.length > 500) acc.equity.shift();
    if (acc === S.ideal) this.log(mode, { kind: 'close', sym: p.sym, side: p.side, text: `${why}: ${p.sym} ${p.side.toUpperCase()} closed @ ${fmtPrice(meta, exit)} → ${fmtMoney(pnl, true)} (${rec.r >= 0 ? '+' : ''}${rec.r.toFixed(2)}R)`, pnl });
    Store.save();
    this.emit({ type: 'close', mode, sym: p.sym });
  },

  closeById(mode, id) {
    const S = Store.data[mode];
    for (const acc of [S.ideal, S.real]) { const p = acc.positions.find(x => x.id === id); if (p) this.close(mode, acc, p, Feed.get(p.sym).price); }
  },

  log(mode, e) {
    const L = Store.data[mode].log;
    L.unshift({ t: Date.now(), ...e }); if (L.length > 120) L.pop();
    // keep skipped setups from crowding out real trades
    let rej = 0; for (let k = 0; k < L.length; k++) if (L[k].kind === 'reject' && ++rej > 25) { L.splice(k, 1); k--; }
  },

  reset(mode) {
    const S = Store.data[mode];
    S.ideal = newAccount('Bot (ideal)'); S.real = newAccount('Real-like'); S.log = [];
    Store.save(); this.emit({ type: 'reset', mode });
  },

  stats(acc) {
    const h = acc.history, w = h.filter(t => t.pnl > 0);
    const gw = w.reduce((a, t) => a + t.pnl, 0), gl = Math.abs(h.filter(t => t.pnl <= 0).reduce((a, t) => a + t.pnl, 0));
    let peak = acc.start, dd = 0; acc.equity.forEach(e => { peak = Math.max(peak, e.v); dd = Math.max(dd, (peak - e.v) / peak); });
    return { n: h.length, winRate: h.length ? (w.length / h.length) * 100 : 0, pf: gl ? gw / gl : gw ? Infinity : 0, net: acc.balance - acc.start, dd: dd * 100 };
  },
};
