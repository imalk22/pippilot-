/* ============================================================
   ML Scalp 9–17 — DEMO TEST.
   A gradient-boosted tree model (250 trees, trained on ~20,000
   one-minute XAUUSD candles, 09:00–17:00 Sri Lanka time) scores
   every closed 1-minute candle: "would a BUY / SELL here reach
   1.5R before the stop?". It trades only the top ~7% of setups.

   Trade: stop 1.5 × ATR(14, M1) · target 1.5R · max 30 minutes ·
   one trade at a time · entries 09:00–16:30 · all closed at 17:00.
   Safety: 0.25% risk · stops for the day at −2% or 4 losses in a row.

   Walk-forward test (6 unseen weeks): ~17 trades/day, 41% wins,
   3 weeks up, 3 down, about break-even overall. NOT proven —
   that is why this mode is demo only.
   ============================================================ */
const MLLib = {
  ema(a, n) { const k = 2 / (n + 1), o = new Array(a.length); let e = a[0]; for (let i = 0; i < a.length; i++) { e = i ? a[i] * k + e * (1 - k) : a[0]; o[i] = e; } return o; },
  rsi(a, n) {
    const o = new Array(a.length).fill(50); let g = 0, l = 0;
    for (let i = 1; i < a.length; i++) {
      const d = a[i] - a[i - 1], up = Math.max(d, 0), dn = Math.max(-d, 0);
      if (i <= n) { g += up / n; l += dn / n; } else { g = (g * (n - 1) + up) / n; l = (l * (n - 1) + dn) / n; }
      if (i >= n) o[i] = l === 0 ? 100 : 100 - 100 / (1 + g / l);
    }
    return o;
  },
  atr(cs, n = 14) {
    const o = [cs[0].h - cs[0].l];
    for (let i = 1; i < cs.length; i++) {
      const tr = Math.max(cs[i].h - cs[i].l, Math.abs(cs[i].h - cs[i - 1].c), Math.abs(cs[i].l - cs[i - 1].c));
      o.push(o[i - 1] + (tr - o[i - 1]) / n);
    }
    return o;
  },
  /** higher-timeframe trend at each bar, using only CLOSED higher bars: +1 / −1 / 0 */
  htf(cs, H, f, s, durMs) {
    const hc = H.map(b => b.c), F = this.ema(hc, f), S = this.ema(hc, s), out = new Array(cs.length);
    let j = -1;
    for (let i = 0; i < cs.length; i++) {
      while (j + 1 < H.length && H[j + 1].t + durMs <= cs[i].t) j++;
      out[i] = j < s ? 0 : F[j] > S[j] && hc[j] > F[j] ? 1 : F[j] < S[j] && hc[j] < F[j] ? -1 : 0;
    }
    return out;
  },
  /** EU summer time: MT5 server is UTC+3 then, UTC+2 otherwise */
  lastSun(y, m) { const d = new Date(Date.UTC(y, m + 1, 0)); d.setUTCDate(d.getUTCDate() - d.getUTCDay()); d.setUTCHours(1); return d.getTime(); },
  isDst(utcMs) { const y = new Date(utcMs).getUTCFullYear(); return utcMs >= this.lastSun(y, 2) && utcMs < this.lastSun(y, 9); },
  /** minutes since midnight in Sri Lanka (UTC+5:30) for an MT5 server-time timestamp in ms */
  localMin(serverMs) {
    const s = Math.floor(serverMs / 1000), probe = (s - 3 * 3600) * 1000;
    const utc = s - (this.isDst(probe) ? 3 : 2) * 3600;
    return (Math.floor((utc + 5 * 3600 + 1800) / 60) % 1440 + 1440) % 1440;
  },
  slNowMin() { return Math.floor(Date.now() / 60000 + 330) % 1440; },
  slDay(ms = Date.now()) { return Math.floor((ms / 60000 + 330) / 1440); },

  /** the 27 features, in the model's order, for bar i, seen from side d (+1 buy / −1 sell) */
  features(cs, H1, M15) {
    const n = cs.length, c = cs.map(b => b.c), A = this.atr(cs), A100 = this.ema(A, 100);
    const e = { 9: this.ema(c, 9), 21: this.ema(c, 21), 50: this.ema(c, 50), 200: this.ema(c, 200) };
    const r2 = this.rsi(c, 2), r7 = this.rsi(c, 7), r14 = this.rsi(c, 14);
    const t1 = this.htf(cs, H1, 50, 200, 3600000), t15 = this.htf(cs, M15, 20, 50, 900000);
    return (i, d) => {
      const b = cs[i], a = A[i], ret = k => (i >= k ? c[i] - c[i - k] : 0) / a;
      let hh = -Infinity, ll = Infinity;
      for (let k = Math.max(0, i - 20); k <= i; k++) { hh = Math.max(hh, cs[k].h); ll = Math.min(ll, cs[k].l); }
      const upw = (b.h - Math.max(b.c, b.o)) / a, low = (Math.min(b.c, b.o) - b.l) / a;
      const sp = Math.max(b.s ?? 25, 5) * 0.01, m = this.localMin(b.t) / 60;
      const signed = [ret(1), ret(3), ret(6), ret(12), ret(24), ret(48),
        (c[i] - e[9][i]) / a, (c[i] - e[21][i]) / a, (c[i] - e[50][i]) / a, (c[i] - e[200][i]) / a,
        (i >= 5 ? e[21][i] - e[21][i - 5] : 0) / a, (i >= 10 ? e[50][i] - e[50][i - 10] : 0) / a,
        r2[i] - 50, r7[i] - 50, r14[i] - 50, (b.c - b.o) / a].map(v => v * d);
      const wicks = d === 1 ? [upw, low] : [low, upw];
      const rpos = ((c[i] - ll) / Math.max(hh - ll, 1e-9) - 0.5) * d;
      return [...signed, ...wicks, rpos, t1[i] * d, t15[i] * d,
        a / Math.max(A100[i], 1e-9), sp / a, Math.sin(m / 24 * 2 * Math.PI), Math.cos(m / 24 * 2 * Math.PI), m, (hh - ll) / a];
    };
  },
  predict(model, x) {
    let s = model.base;
    for (const t of model.trees) {
      let k = 0;
      while (!t[k][4]) { const [f, th, l, r, , , mgl] = t[k], v = x[f]; k = Number.isNaN(v) ? (mgl ? l : r) : v <= th ? l : r; }
      s += t[k][5];
    }
    return 1 / (1 + Math.exp(-s));
  },
};
if (typeof module !== 'undefined') module.exports = MLLib;

if (typeof window !== 'undefined') {
  const MLScalp = {
    model: null, lastBar: null, last: null, busy: false,
    get cfg() { const c = (Store.data.forex.mlscalp ??= { on: false, risk: 0.25 }); c.freq ??= '0.93'; return c; },
    /** score needed to trade: lower = more trades per hour (and, in testing, worse results) */
    thr(model) { return model.levels?.[this.cfg.freq] ?? model.thr; },

    async load() {
      if (this.model) return this.model;
      const r = await fetch('js/mlscalp-model.json?v=20261214a');
      this.model = await r.json(); return this.model;
    },
    mine() { return Store.data.forex.ideal.positions.filter(p => p.ml); },
    /** today's closed ML trades (Sri Lanka day), newest first */
    today() { const d = MLLib.slDay(); return Store.data.forex.ideal.history.filter(t => t.ml && MLLib.slDay(t.closeT) === d); },
    guard() {
      const T = this.today(), acc = Store.data.forex.ideal;
      const pnl = T.reduce((a, t) => a + t.pnl, 0), startBal = acc.balance - pnl;
      let streak = 0; for (const t of T) { if (t.pnl < 0) streak++; else break; }
      if (pnl <= -0.02 * startBal) return `Stopped for today: down ${fmtMoney(Math.abs(pnl))} (−2% limit)`;
      if (streak >= 4) return 'Stopped for today: 4 losses in a row';
      return null;
    },
    session() { const m = MLLib.slNowMin(); return m >= 540 && m < 990 ? 'open' : m >= 990 && m < 1020 ? 'closing' : 'closed'; },

    async scan(mk) {
      if (mk.meta.sym !== 'XAUUSD' || !MT5.connected || this.busy) return;
      const cl = mk.closed(), bar = cl[cl.length - 1];
      if (!bar || this.lastBar === bar.t) return;
      this.lastBar = bar.t; this.busy = true;
      try {
        const model = await this.load();
        const [m1, h1, m15] = await Promise.all([
          MT5.call('/rates?symbol=XAUUSD&count=1500&tf=M1'), MT5.call('/rates?symbol=XAUUSD&count=1000&tf=H1'), MT5.call('/rates?symbol=XAUUSD&count=300&tf=M15')]);
        const cs = m1.candles.filter(c => c.t <= bar.t);
        if (cs.length < 400 || cs[cs.length - 1].t !== bar.t) return;
        const i = cs.length - 1, f = MLLib.features(cs, h1.candles, m15.candles);
        const pBuy = MLLib.predict(model, f(i, 1)), pSell = MLLib.predict(model, f(i, -1));
        const lm = MLLib.localMin(bar.t), inSess = lm >= 540 && lm < 990;
        this.last = { t: bar.t, pBuy, pSell, thr: this.thr(model), inSess };
        const el = $('#ml-last'); if (el) el.innerHTML = this.lastHTML();
        if (!inSess || this.mine().length || this.guard()) return;
        const best = Math.max(pBuy, pSell);
        if (best < this.thr(model)) return;
        this.open(pBuy >= pSell ? 'buy' : 'sell', MLLib.atr(cs)[i], best, model);
      } catch (e) { console.error('MLScalp', e); }
      finally { this.busy = false; }
    },
    open(side, atr, p, model) {
      const st = Store.data.forex.settings, keep = { rr: st.rr, risk: st.riskPct };
      st.rr = model.rr; st.riskPct = this.cfg.risk;
      try {
        // tradePlan puts the stop at 1.5 × the value passed → passing ATR gives a 1.5 × ATR stop, as in training
        const pos = Bot.open('forex', 'XAUUSD', side, atr * model.slm / 1.5, { auto: true, strategy: 'ML Scalp 9–17', confidence: Math.round(p * 100), grade: 'ML',
          checks: [{ label: 'Model score', pass: true, value: `${(p * 100).toFixed(1)}% (needs ${(this.thr(model) * 100).toFixed(1)}%)` }, { label: 'Exit', pass: true, value: `stop 1.5×ATR / ${model.rr}R / ${model.max_min} min / 17:00` }] });
        for (const acc of [Store.data.forex.ideal, Store.data.forex.real]) { const q = acc.positions.find(x => x.id === pos.id); if (q) q.ml = true; }
        Store.save();
      } finally { st.rr = keep.rr; st.riskPct = keep.risk; }
    },
    /** 30-minute limit and 17:00 close, on MT5 and in the practice accounts */
    async checkTime() {
      if (!this.cfg.on) return;
      const late = MLLib.slNowMin() >= 1020 || MLLib.slNowMin() < 540, max = this.model?.max_min ?? 30;
      for (const q of this.mine()) {
        const ticket = MT5.cfg.map[q.id], mp = ticket && MT5.positions.find(p => p.ticket === ticket);
        const age = mp?.age_min ?? (Date.now() - q.openT) / 60000;
        if (!late && age < max) continue;
        const why = late ? '17:00 session close' : `${max}-min limit`;
        try {
          if (mp) { await MT5.call('/close', { ticket }); delete MT5.cfg.map[q.id]; MT5.histT = 0; }
          Bot.closeById('forex', q.id); Store.save();
          toast(`ML Scalp: closed ${q.side.toUpperCase()} — ${why}`, 'clock', 'accent');
        } catch (e) { toast('MT5 close failed: ' + e.message, 'warn', 'red'); }
      }
    },
    async apply() {
      const c = this.cfg;
      if (c.on) {
        Store.data.forex.settings.auto = true; Scalp.cfg.on = false; Scalp.cfg.exits.on = false;
        if (window.GoldPro) GoldPro.cfg.on = false;
        if (MT5.connected && MT5.st?.account && !MT5.st.account.is_demo) { c.on = false; toast('ML Scalp is a demo test — it will not run on a REAL account.', 'shield', 'red'); }
      }
      Store.save();
      if (MT5.connected) { await MT5.startPrices(); if (c.on) { this.load(); toast('ML Scalp on — checking gold every 1-minute candle, 09:00–16:30', 'check', 'green'); } }
      else if (c.on) toast('ML Scalp needs MT5 connected (demo account).', 'info', 'orange');
      App.route();
    },
    lastHTML() {
      const L = this.last; if (!L) return 'Waiting for the next 1-minute candle…';
      const pc = v => (v * 100).toFixed(1) + '%', go = v => v >= L.thr;
      const t = new Date(L.t).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', timeZone: 'UTC' });
      return `Last candle ${t} (MT5 time): BUY score <b class="${go(L.pBuy) ? 'up' : ''}">${pc(L.pBuy)}</b> · SELL score <b class="${go(L.pSell) ? 'down' : ''}">${pc(L.pSell)}</b> · needs ${pc(L.thr)}${L.inSess ? '' : ' · outside 09:00–16:30'}`;
    },
    panel() {
      const c = this.cfg, T = this.today(), w = T.filter(t => t.pnl > 0).length, pnl = T.reduce((a, t) => a + t.pnl, 0), R = T.reduce((a, t) => a + (t.r || 0), 0);
      const g = this.guard(), s = this.session();
      const seg = (id, opts, cur) => `<div class="seg" id="${id}">${opts.map(([v, l]) => `<button data-v="${v}" class="${String(cur) === String(v) ? 'on' : ''}">${l}</button>`).join('')}</div>`;
      const state = !c.on ? 'Off' : g ? g : s === 'open' ? `Trading — ${this.mine().length ? '1 trade open' : 'watching every 1-minute candle'}` : s === 'closing' ? 'No new trades after 16:30 — closing by 17:00' : 'Outside 09:00–17:00 — waiting';
      return `<div class="card mt24" id="ml-card"><div class="card-h"><div class="ico purple">${ICONS('spark')}</div><h3>ML Scalp 9–17 <span class="tag orange" style="margin-left:6px">demo test</span></h3><span class="right tag ${c.on ? 'green' : ''}">${c.on ? 'ON' : 'OFF'}</span></div>
        <p class="muted" style="font-size:13.5px">A machine-learning model scores every 1-minute gold candle from <b>09:00 to 16:30 Sri Lanka time</b> and trades only its best ~7% of setups — about <b>10–17 scalps a day</b>. Stop 1.5×ATR, target 1.5R, max 30 minutes, everything closed at 17:00.</p>
        <div class="grid g4 mt16">
          <div class="card stat"><div class="label">Today</div><div class="value">${T.length}</div><div class="sub muted">trades · ${w} won</div></div>
          <div class="card stat"><div class="label">Win rate</div><div class="value">${T.length ? Math.round(w / T.length * 100) : 0}%</div><div class="sub muted">needs ~40%+ (wins are 1.5× losses)</div></div>
          <div class="card stat"><div class="label">Today P/L</div><div class="value ${pnl >= 0 ? 'up' : 'down'}">${fmtMoney(pnl, true)}</div><div class="sub muted">${R >= 0 ? '+' : ''}${R.toFixed(1)}R · practice account</div></div>
          <div class="card stat"><div class="label">Status</div><div style="font-weight:700;margin-top:6px">${state}</div></div>
        </div>
        <div class="tiny mt12" id="ml-last">${this.lastHTML()}</div>
        <div class="grid g4 mt16">
          <div class="field"><label>ML Scalp</label>${seg('ml-on', [[1, 'On'], [0, 'Off']], c.on ? 1 : 0)}</div>
          <div class="field"><label>Trades per hour</label>${seg('ml-freq', [['0.93', '~2 (best)'], ['0.9', '~3'], ['0.85', '~4']], c.freq)}</div>
          <div class="field"><label>Risk per trade</label>${seg('ml-risk', [[0.25, '0.25%'], [0.5, '0.5%']], c.risk)}</div>
          <div class="field"><label>Account</label><div class="tag ${MT5.st?.account?.is_demo === false ? 'red' : ''}" style="margin-top:6px">${MT5.connected ? (MT5.st?.account?.is_demo ? 'Demo ✓' : 'REAL — blocked') : 'connect MT5'}</div></div>
        </div>
        <div class="scroll-x mt12"><table class="table"><tr><th>Trades per hour</th><th>Win rate</th><th>Result on 6 unseen weeks</th><th>Weeks in profit</th></tr>
          <tr class="${c.freq === '0.93' ? 'on' : ''}"><td><b>~2</b> (best)</td><td>41%</td><td class="up">+5.2R · about break-even</td><td>3 of 6</td></tr>
          <tr class="${c.freq === '0.9' ? 'on' : ''}"><td><b>~3</b></td><td>40%</td><td class="down">−8.2R</td><td>3 of 6</td></tr>
          <tr class="${c.freq === '0.85' ? 'on' : ''}"><td><b>~4</b></td><td>40%</td><td class="down">−18.5R</td><td>3 of 6</td></tr></table></div>
        <div class="tiny mt8">More trades per hour = the model takes weaker setups, and the spread eats more. R = one trade's risk. Daily stop: −2% or 4 losses in a row.</div>
        <div class="tiny mt12"><b>Honest test result:</b> on 6 weeks the model had never seen it made ~17 trades/day with 41% wins — 3 weeks up, 3 weeks down, about break-even overall. Plain scalping without the model lost far more. Run it on demo for 2–3 weeks; keep it only if your MT5 history shows a profit. Turning it on switches Gold Pro, Scalping and Quick exits off.</div></div>`;
    },
    wire(el) {
      const on = (id, fn) => $$(`#${id} button`, el).forEach(b => (b.onclick = () => { fn(b.dataset.v); this.apply(); }));
      on('ml-on', v => { this.cfg.on = v === '1'; });
      on('ml-risk', v => { this.cfg.risk = +v; });
      on('ml-freq', v => { this.cfg.freq = v; });
    },
  };
  window.MLScalp = MLScalp;

  // (closed trades keep p.ml: Bot.close copies the position into history)
  // ML Scalp runs on 1-minute gold candles
  const tf0 = mt5Tf;
  mt5Tf = () => (Store.data.forex.mlscalp?.on ? 'M1' : tf0());
  const scan = Bot.scan;
  Bot.scan = (mode, mk) => (mode === 'forex' && MLScalp.cfg.on ? MLScalp.scan(mk) : scan(mode, mk));
  const refresh = MT5.refresh;
  MT5.refresh = async () => { await refresh(); try { await MLScalp.checkTime(); } catch (e) { console.error(e); } };
  // Gold Pro and ML Scalp never run together
  if (window.GoldPro) { const gpApply = GoldPro.apply.bind(GoldPro); GoldPro.apply = () => { if (GoldPro.cfg.on) MLScalp.cfg.on = false; return gpApply(); }; }
  const base = Views.bot;
  Views.bot = (el, args) => {
    base(el, args);
    if (App.mode !== 'forex') return;
    const at = $('#gp-card', el) || $('#scalp-card', el) || $('#mt5', el);
    at?.insertAdjacentHTML(at.id === 'mt5' ? 'afterend' : 'beforebegin', MLScalp.panel());
    MLScalp.wire(el);
  };
}
