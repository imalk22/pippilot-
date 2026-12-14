/* ============================================================
   MetaTrader 5 connection (via the local Python bridge)
   - Real MT5 prices replace the simulated forex feed
   - Modes: Off · Confirm (you approve every order) · Auto
   - Lot size is computed by the bridge from YOUR MT5 balance
   - Bridge enforces the hard limits; this panel only asks
   ============================================================ */
const MT5 = {
  st: null, positions: [], pending: [], timer: null, connected: false, busy: false,
  history: [], histT: 0, histDays: 1, histErr: '',
  get cfg() { return (Store.data.mt5 ??= { url: 'http://127.0.0.1:47765', token: '', mode: 'off', map: {}, auto: false }); },

  async call(path, body) {
    const c = this.cfg;
    const r = await fetch(c.url.replace(/\/$/, '') + path, body ? { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Bridge-Token': c.token }, body: JSON.stringify(body) } : { headers: { 'X-Bridge-Token': c.token } });
    const j = await r.json().catch(() => ({ error: 'Bad response from bridge' }));
    if (!r.ok) throw new Error(j.error || 'HTTP ' + r.status);
    return j;
  },

  async connect(silent) {
    try {
      this.st = await this.call('/status');
      this.connected = true; this.cfg.auto = true; Store.save();
      await this.startPrices();
      clearInterval(this.timer); this.timer = setInterval(() => this.refresh(), 3000);
      await this.refresh();
      if (!silent) toast(`Connected to MT5 · ${this.st.account.server} (${this.st.account.is_demo ? 'DEMO' : 'REAL'})`, 'check', 'green');
      return true;
    } catch (e) {
      this.connected = false;
      // was connected before (e.g. page reloaded while the bridge was off): keep retrying every 3 s
      if (this.cfg.auto) { clearInterval(this.timer); this.timer = setInterval(() => this.refresh(), 3000); }
      if (!silent) toast(e.message.includes('fetch') ? 'Bridge not running — start bridge/start_bridge.bat first' : e.message, 'warn', 'red');
      return false;
    } finally { this.render(); App.updateBadges(); }
  },

  disconnect() {
    clearInterval(this.timer); this.connected = false; this.cfg.auto = false; this.cfg.mode = 'off'; Store.save();
    Feed.universe('forex').forEach(m => m.liveSrc === 'mt5' && m.stopLive());
    this.pending = []; this.render(); App.updateBadges();
    toast('Disconnected from MT5 — back to simulated forex prices', 'info', 'orange');
  },

  async refresh() {
    try {
      const [s, p] = await Promise.all([this.call('/status'), this.call('/positions')]);
      this.st = s; this.positions = p.positions;
      if (!this.connected && this.cfg.auto) { // the bridge came back (e.g. its window was restarted): resume by itself
        this.connected = true; toast('Reconnected to the MT5 bridge — bot is trading again', 'check', 'green');
        App.updateBadges(); this.startPrices().catch(() => {});
      }
      // tickets the broker already closed (SL/TP hit on the server, or closed in the MT5 app)
      const open = new Set(this.positions.map(x => x.ticket));
      const gone = Object.entries(this.cfg.map).filter(([, t]) => !open.has(t));
      if (gone.length || Date.now() - this.histT > 15000) await this.loadHistory();
      for (const [id, t] of gone) { delete this.cfg.map[id]; this.syncClosed(id, t); }
    } catch (e) {
      if (this.connected) { this.connected = false; toast('Lost connection to the MT5 bridge', 'warn', 'red'); App.updateBadges(); }
    }
    this.render();
    if (this.pending.length || $('#mt5ap-float')?.childElementCount) this.renderApprovals();
  },

  /** restart both practice accounts from the MT5 balance, so PipPilot and MT5 show the same money */
  matchBalance() {
    const S = Store.data.forex, b = Math.round(this.st.account.balance * 100) / 100;
    if (S.ideal.positions.length && !confirm('Practice trades are still open. Close them and restart the practice accounts at the MT5 balance?')) return;
    for (const k of ['ideal', 'real']) {
      const a = newAccount(S[k].name); a.balance = a.start = b; a.equity = [{ i: 0, v: b, t: Date.now() }]; S[k] = a;
    }
    this.cfg.map = {}; Store.save();
    toast(`Practice accounts now start at ${fmtMoney(b)} — same as MT5`, 'check', 'green');
    App.route();
  },

  /** MT5's own record of closed PipPilot trades — the real history */
  async loadHistory() {
    try { this.history = (await this.call(`/history?days=${this.histDays}`)).trades; this.histErr = ''; }
    catch (e) { this.histErr = /not found/i.test(e.message) ? 'Restart the bridge window (start_bridge.bat) to see your MT5 history here.' : e.message; }
    this.histT = Date.now();
  },
  /** a trade closed on MT5 → close the matching practice trade at the same price, so both histories agree */
  syncClosed(id, ticket) {
    const S = Store.data.forex, h = this.history.find(x => x.ticket === ticket);
    for (const acc of [S.ideal, S.real]) {
      const p = acc.positions.find(x => x.id === id);
      if (p) Bot.close('forex', acc, p, h?.close_price ?? Feed.get(p.sym).price, h ? `Closed on MT5 (${h.reason})` : 'Closed on MT5');
    }
    Store.save();
  },

  async startPrices() {
    const ms = Feed.universe('forex');
    const ok = await Promise.all(ms.map(m => m.goLiveMT5().catch(() => false)));
    const n = ok.filter(Boolean).length;
    if (n < ms.length) toast(`${ms.length - n} market(s) not found at your broker — they stay simulated and the bot won't send them to MT5`, 'warn', 'orange');
    if (App.view === 'bot' || App.view === 'home' || App.view === 'analyze') App.route();
  },

  /** called after the app opens a paper trade */
  onOpen(mode, pos, info) {
    if (mode !== 'forex' || !this.connected || this.cfg.mode === 'off') return;
    const mk = Feed.get(pos.sym);
    if (mk.liveSrc !== 'mt5') { toast(`${pos.sym}: not sent to MT5 (no real prices for it)`, 'warn', 'orange'); return; }
    const req = { id: pos.id, symbol: pos.sym, side: pos.side, sl: pos.sl, tp: pos.tp, risk_pct: Store.data.forex.settings.riskPct, comment: `PipPilot ${info.grade || (info.auto ? 'bot' : 'manual')}`, grade: info.grade, confidence: info.confidence, strategy: info.strategy || 'Manual', t: Date.now() };
    if (this.cfg.mode === 'auto' && info.auto) this.send(req);
    else { this.pending.unshift(req); this.pending = this.pending.slice(0, 5); this.renderApprovals(); }
  },

  async send(req) {
    const mk = Feed.get(req.symbol), px = mk.price;
    // re-check: price must still be between stop and target, else the setup is stale
    const valid = req.side === 'buy' ? px > req.sl && (!req.tp || px < req.tp) : px < req.sl && (!req.tp || px > req.tp);
    if (!valid) { toast(`${req.symbol}: price already moved past the stop/target — order cancelled`, 'warn', 'orange'); return; }
    try {
      const r = await this.call('/order', req);
      this.cfg.map[req.id] = r.ticket; Store.save();
      Bot.log('forex', { kind: 'open', sym: req.symbol, side: req.side, text: `MT5 order filled: ${req.side.toUpperCase()} ${r.volume} lot ${r.symbol} @ ${fmtPrice(mk.meta, r.price)} · risk ${fmtMoney(r.risk_money)} (${r.risk_pct}%) · ticket #${r.ticket}`, strategy: req.strategy });
      toast(`MT5: ${req.side === 'buy' ? 'Bought' : 'Sold'} ${r.volume} ${r.symbol} · #${r.ticket}`, 'check', 'green');
    } catch (e) {
      Bot.log('forex', { kind: 'reject', sym: req.symbol, side: req.side, text: `MT5 refused ${req.side.toUpperCase()} ${req.symbol}: ${e.message}` });
      toast('MT5: ' + e.message, 'warn', 'red');
    }
    this.refresh();
  },

  async closeTicket(t) { try { await this.call('/close', { ticket: t }); toast(`MT5 position #${t} closed`, 'check', 'accent'); } catch (e) { toast('MT5: ' + e.message, 'warn', 'red'); } this.refresh(); },

  async killSwitch() {
    if (!confirm('STOP ALL: close every PipPilot position on MT5, block new orders and set the bot connection to Off?')) return;
    this.cfg.mode = 'off'; this.pending = []; Store.save();
    try { await this.call('/halt', { on: true }); const r = await this.call('/closeall', {}); toast(`Stopped. ${r.closed} MT5 position(s) closed. New orders blocked.`, 'shield', 'red'); }
    catch (e) { toast('MT5: ' + e.message, 'warn', 'red'); }
    this.refresh();
  },

  // ---------------- UI ----------------
  panelHTML() {
    return `<div class="card mt16 mt5-card" id="mt5"></div>`;
  },
  render() {
    const el = $('#mt5'); if (!el) return;
    const c = this.cfg, s = this.st;
    if (!this.connected) {
      el.innerHTML = `<div class="card-h"><div class="ico">${ICONS('link')}</div><h3>Connect MetaTrader 5</h3><span class="right"><span class="tag">Not connected</span></span></div>
        <p class="muted" style="font-size:14px">Send the bot's trades to your MT5 account. <b>Start with a demo account.</b> Your MT5 password stays inside MT5 — PipPilot only talks to a small helper program on this PC.</p>
        <ol class="mt5-steps"><li>Open <b>MetaTrader 5</b>, log in (demo first) and switch on <b>Algo Trading</b>.</li><li>Double-click <code>bridge/start_bridge.bat</code> in the PipPilot folder.</li><li>The bridge copies its <b>token</b> for you — click the Token box below and press <b>Ctrl+V</b>.</li></ol>
        <div class="form-grid mt12"><label>Bridge address<input class="input" id="m-url" value="${c.url}"></label><label>Token<input class="input" id="m-tok" value="${c.token}" placeholder="press Ctrl+V — the bridge copies it for you" spellcheck="false" autocomplete="off"></label></div>
        <div class="row mt12"><button class="btn primary" id="m-con">${ICONS('link')} Connect</button><span class="tiny">No MT5 yet? Run <code>start_bridge_mock.bat</code> to try it with a fake account.</span></div>`;
      $('#m-con').onclick = async () => { c.url = $('#m-url').value.trim().replace(/:5173\b/, ':47765') || 'http://127.0.0.1:47765'; $('#m-url').value = c.url; c.token = $('#m-tok').value.trim(); Store.save(); $('#m-con').textContent = 'Connecting…'; await this.connect(); };
      return;
    }
    const a = s.account, L = s.limits, real = !a.is_demo;
    el.innerHTML = `<div class="card-h"><div class="ico green">${ICONS('link')}</div><h3>MetaTrader 5</h3><span class="right row"><span class="tag ${real ? 'red' : 'green'}">${real ? 'REAL MONEY' : 'DEMO'}${s.mock ? ' · mock' : ''}</span><button class="btn sm" id="m-dis">Disconnect</button></span></div>
      ${real ? `<div class="mt5-warn">${ICONS('warn')} <div><b>This is a real-money account.</b> ${L.allow_real ? 'The bridge is set to allow real orders.' : 'The bridge is blocking real orders (allow_real is off in bridge/config.json) — good. Prove the bot on a demo account first.'}</div></div>` : ''}
      ${s.halted ? `<div class="mt5-warn">${ICONS('shield')} <div><b>Trading stopped:</b> ${s.halt_reason} <button class="btn sm mt8" id="m-res">Resume</button></div></div>` : ''}
      <div class="calc-out mt12"><div><span class="tiny">Account</span><b style="font-size:15px">${a.login}</b><span class="tiny">${a.server}</span></div><div><span class="tiny">Balance</span><b>${fmtMoney(a.balance)}</b></div><div><span class="tiny">Equity</span><b>${fmtMoney(a.equity)}</b></div><div><span class="tiny">Today (PipPilot trades)</span><b class="${s.today_pnl >= 0 ? 'up' : 'down'}">${fmtMoney(s.today_pnl, true)}</b></div></div>
      <div class="row wrap between mt16"><div><b>Send trades to MT5</b><div class="tiny">${{ off: 'Off — the bot only paper-trades', confirm: 'You approve every order before it is sent', auto: 'Bot orders are sent automatically; your manual trades still ask' }[c.mode]}</div></div>
        <div class="seg" id="m-mode">${[['off', 'Off'], ['confirm', 'Confirm each'], ['auto', 'Auto']].map(([v, l]) => `<button data-v="${v}" class="${c.mode === v ? 'on' : ''}">${l}</button>`).join('')}</div></div>
      <div class="row wrap between mt12" style="gap:10px"><span class="tiny">Practice accounts: ${fmtMoney(Store.data.forex.ideal.balance)} · MT5: ${fmtMoney(a.balance)} — they are separate. Match them so the numbers compare.</span><button class="btn sm" id="m-match">${ICONS('reset')} Match practice balance to MT5</button></div>
      <div class="tiny mt8">Bridge limits: max ${L.max_lots} lot · ${L.max_risk_pct}% risk per trade · ${L.max_positions} open trades · stops for the day at −${L.max_daily_loss_pct}%. Lot size is calculated from your MT5 balance. Change limits in <code>bridge/config.json</code>.</div>
      <div class="scroll-x mt16">${this.positions.length ? `<table class="table"><tr><th>Ticket</th><th>Market</th><th>Side</th><th>Lots</th><th>Entry</th><th>SL</th><th>TP</th><th>P/L</th><th></th></tr>${this.positions.map(p => `<tr><td>#${p.ticket}</td><td>${p.symbol}</td><td><span class="tag ${p.side === 'buy' ? 'green' : 'red'}">${p.side.toUpperCase()}</span></td><td>${p.volume}</td><td>${(+p.price_open).toFixed(5).replace(/0+$/, "")}</td><td>${p.sl}</td><td>${p.tp}</td><td class="${p.profit >= 0 ? 'up' : 'down'}">${fmtMoney(p.profit, true)}</td><td><button class="icon-btn" data-ct="${p.ticket}" title="Close on MT5">${ICONS('x')}</button></td></tr>`).join('')}</table>` : '<div class="empty tiny">No PipPilot positions open on MT5.</div>'}</div>
      <div class="row mt16" style="justify-content:flex-end"><button class="btn red" id="m-kill">${ICONS('shield')} STOP ALL</button></div>
      ${this.historyHTML()}`;
    $('#m-dis').onclick = () => this.disconnect();
    $('#m-match').onclick = () => this.matchBalance();
    $('#m-kill').onclick = () => this.killSwitch();
    $('#m-res') && ($('#m-res').onclick = async () => { await this.call('/halt', { on: false }).catch(e => toast(e.message, 'warn', 'red')); this.refresh(); });
    $$('#m-mode button').forEach(b => (b.onclick = () => {
      const v = b.dataset.v;
      if (v === 'auto' && real && !confirm('AUTO on a REAL-money account: the bot will place real orders without asking. Losses are real. Continue?')) return;
      if (v === 'auto' && !Store.data.forex.settings.auto) toast('Tip: switch the bot itself on (top of this page) so it starts scanning', 'info', 'accent');
      c.mode = v; Store.save(); this.render();
    }));
    $$('[data-ct]').forEach(b => (b.onclick = () => confirm(`Close MT5 position #${b.dataset.ct} now?`) && this.closeTicket(+b.dataset.ct)));
    $$('#m-hd button').forEach(b => (b.onclick = async () => { this.histDays = +b.dataset.d; await this.loadHistory(); this.render(); }));
  },
  historyHTML() {
    const H = this.history, n = H.length, wins = H.filter(t => t.profit > 0).length, tot = H.reduce((a, t) => a + t.profit, 0);
    const gw = H.filter(t => t.profit > 0).reduce((a, t) => a + t.profit, 0), gl = -H.filter(t => t.profit < 0).reduce((a, t) => a + t.profit, 0);
    const tm = ms => new Date(ms).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'UTC' }); // MT5 deal times are server time
    const px = (sym, v) => v == null ? '' : Feed.get(sym)?.meta ? fmtPrice(Feed.get(sym).meta, v) : (+v).toFixed(2);
    return `<div class="row wrap between mt24"><div><b>MT5 trade history</b><div class="tiny">Straight from MetaTrader 5 — the real result of PipPilot's trades (times in MT5 server time)</div></div>
      <div class="seg" id="m-hd">${[[1, 'Today'], [7, '7 days'], [30, '30 days']].map(([d, l]) => `<button data-d="${d}" class="${this.histDays === d ? 'on' : ''}">${l}</button>`).join('')}</div></div>
      ${this.histErr ? `<div class="tiny mt8" style="color:var(--orange)">${this.histErr}</div>` : `
      <div class="calc-out mt12"><div><span class="tiny">Closed trades</span><b>${n}</b></div><div><span class="tiny">Win rate</span><b>${n ? Math.round(wins / n * 100) + '%' : '—'}</b><span class="tiny">${wins} won · ${n - wins} lost</span></div><div><span class="tiny">Profit factor</span><b>${gl ? (gw / gl).toFixed(2) : n ? '∞' : '—'}</b><span class="tiny">above 1 = making money</span></div><div><span class="tiny">Total P/L</span><b class="${tot >= 0 ? 'up' : 'down'}">${fmtMoney(tot, true)}</b></div></div>
      <div class="scroll-x mt12">${n ? `<table class="table"><tr><th>Closed</th><th>Market</th><th>Side</th><th>Lots</th><th>Entry</th><th>Exit</th><th>Closed by</th><th>P/L</th></tr>${H.slice(0, 30).map(t => `<tr><td>${tm(t.close_time)}</td><td>${t.symbol}</td><td><span class="tag ${t.side === 'buy' ? 'green' : 'red'}">${(t.side || '').toUpperCase()}</span></td><td>${t.volume}</td><td>${px(t.symbol, t.open_price)}</td><td>${px(t.symbol, t.close_price)}</td><td class="tiny">${t.reason}</td><td class="${t.profit >= 0 ? 'up' : 'down'}">${fmtMoney(t.profit, true)}</td></tr>`).join('')}</table>` : '<div class="empty tiny">No closed PipPilot trades in this period.</div>'}</div>`}`;
  },
  renderApprovals() {
    let el = $('#mt5ap-float');
    if (!el) { el = document.createElement('div'); el.id = 'mt5ap-float'; el.className = 'mt5-approvals'; document.body.appendChild(el); }
    this.pending = this.pending.filter(p => Date.now() - p.t < 90000); // stale after 90s
    el.innerHTML = this.pending.map((p, i) => `<div class="mt5-ap"><div class="row between"><b>Send to MT5?</b><span class="tag ${this.st?.account?.is_demo ? 'green' : 'red'}">${this.st?.account?.is_demo ? 'DEMO' : 'REAL'}</span></div>
      <div class="mt8"><span class="tag ${p.side === 'buy' ? 'green' : 'red'}">${p.side.toUpperCase()}</span> <b>${p.symbol}</b> ${p.grade ? `<span class="tag blue">${p.grade} · ${p.confidence}%</span>` : ''}</div>
      <div class="tiny mt8">${p.strategy} · SL ${fmtPrice(Feed.get(p.symbol).meta, p.sl)} · TP ${fmtPrice(Feed.get(p.symbol).meta, p.tp)} · risk ${p.risk_pct}% of MT5 balance</div>
      <div class="row mt12"><button class="btn sm" data-rj="${i}">Skip</button><button class="btn sm green" data-ok="${i}">${ICONS('check')} Approve</button></div></div>`).join('');
    el.querySelectorAll('[data-ok]').forEach(b => (b.onclick = () => { const p = this.pending.splice(+b.dataset.ok, 1)[0]; this.renderApprovals(); this.send(p); }));
    el.querySelectorAll('[data-rj]').forEach(b => (b.onclick = () => { this.pending.splice(+b.dataset.rj, 1); this.renderApprovals(); }));
  },
};

// ---------- MT5 price feed for forex markets ----------
// candle size asked from MT5: M15 normally, M1/M5 when Scalping mode is on
let mt5Tf = () => { const sc = Store.data.forex.scalp; return sc?.on ? sc.tf : 'M15'; };
const tfMinutes = tf => ({ M1: 1, M5: 5 })[tf] || 15;
Market.prototype.goLiveMT5 = async function () {
  if (this.meta.crypto) return false;
  this.tf = mt5Tf();
  const r = await MT5.call(`/rates?symbol=${this.meta.sym}&count=1000&tf=${this.tf}`);
  if (!r.candles?.length) return false;
  clearInterval(this.poll);
  this.candles = r.candles.map(c => ({ ...c }));
  this.last.forming = true;
  this.open24 = this.candles[Math.max(0, this.candles.length - Math.round(1440 / tfMinutes(this.tf)))].o;
  this.live = true; this.liveSrc = 'mt5'; this.brokerSym = r.symbol;
  this.emit('candle');
  this.poll = setInterval(() => this.pollMT5(), 2000);
  return true;
};
Market.prototype.pollMT5 = async function () {
  try {
    const r = await MT5.call(`/rates?symbol=${this.meta.sym}&count=2&tf=${this.tf || 'M15'}`);
    let closed = false;
    for (const c of r.candles) {
      const i = this.candles.findIndex(x => x.t === c.t);
      if (i >= 0) Object.assign(this.candles[i], c);
      else { this.candles.forEach(x => { if (x.forming) { delete x.forming; closed = true; } }); this.candles.push({ ...c }); if (this.candles.length > 1500) this.candles.shift(); }
    }
    this.last.forming = true;
    this.emit('tick');
    if (closed) this.emit('candle');
  } catch { /* bridge hiccup: MT5.refresh reports lost connection */ }
};
(() => {
  const stop = Market.prototype.stopLive;
  Market.prototype.stopLive = function () { this.liveSrc = null; return stop.call(this); };
})();

// ---------- hooks into the bot & app ----------
(() => {
  const open = Bot.open.bind(Bot);
  Bot.open = (mode, sym, side, atr, info = {}) => { const p = open(mode, sym, side, atr, info); try { MT5.onOpen(mode, p, info); } catch (e) { console.error(e); } return p; };
  const closeById = Bot.closeById.bind(Bot);
  Bot.closeById = (mode, id) => {
    const t = MT5.cfg.map[id];
    if (mode === 'forex' && t && MT5.connected && confirm(`This trade is also open on MT5 (#${t}). Close it on MT5 too?`)) MT5.closeTicket(t);
    return closeById(mode, id);
  };
  const upd = App.updateBadges.bind(App);
  App.updateBadges = () => { upd(); const mk = App.mk; if (mk.live && mk.liveSrc === 'mt5') $('#feedlbl').textContent = 'LIVE · MT5'; };
  const baseHome = Views.home;
  Views.home = (el, args) => {
    baseHome(el, args);
    if (App.mode !== 'forex' || !MT5.connected || !MT5.st) return;
    const a = MT5.st.account, grid = $('.grid.g4', el);
    grid?.insertAdjacentHTML('beforebegin', `<div class="card mt24 row wrap between" style="gap:14px"><div class="row" style="gap:12px"><div class="ico green">${ICONS('link')}</div><div><b>MT5 account · ${a.is_demo ? 'DEMO' : 'REAL'}</b><div class="tiny">${a.login} · ${a.server} — real broker numbers. The tiles below are PipPilot's practice account.</div></div></div>
      <div class="row" style="gap:26px"><div><span class="tiny">Balance</span><div style="font-weight:800;font-size:20px">${fmtMoney(a.balance)}</div></div><div><span class="tiny">Equity</span><div style="font-weight:800;font-size:20px">${fmtMoney(a.equity)}</div></div><div><span class="tiny">Today</span><div style="font-weight:800;font-size:20px" class="${MT5.st.today_pnl >= 0 ? 'up' : 'down'}">${fmtMoney(MT5.st.today_pnl, true)}</div></div><a class="btn sm" href="#bot">MT5 history</a></div></div>`);
    const lab = $('#s-bal', el)?.previousElementSibling; if (lab) lab.lastChild.textContent = 'Practice balance';
  };
  const baseBot = Views.bot;
  Views.bot = (el, args) => {
    baseBot(el, args);
    if (App.mode !== 'forex') return;
    const ctl = $('.card.mt24', el); (ctl || el.firstElementChild).insertAdjacentHTML('afterend', MT5.panelHTML());
    MT5.render();
  };
  // reconnect automatically after a reload if it was connected before
  window.addEventListener('DOMContentLoaded', () => setTimeout(() => { if (MT5.cfg.auto && MT5.cfg.token) MT5.connect(true); }, 800));
})();
