/* ============================================================
   MetaTrader 5 connection (via the local Python bridge)
   - Real MT5 prices replace the simulated forex feed
   - Modes: Off · Confirm (you approve every order) · Auto
   - Lot size is computed by the bridge from YOUR MT5 balance
   - Bridge enforces the hard limits; this panel only asks
   ============================================================ */
const MT5 = {
  st: null, positions: [], pending: [], timer: null, connected: false, busy: false,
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
      // forget tickets the broker already closed (SL/TP hit on the server)
      const open = new Set(this.positions.map(x => x.ticket));
      for (const [id, t] of Object.entries(this.cfg.map)) if (!open.has(t)) delete this.cfg.map[id];
    } catch (e) {
      if (this.connected) { this.connected = false; toast('Lost connection to the MT5 bridge', 'warn', 'red'); App.updateBadges(); }
    }
    this.render();
    if (this.pending.length || $('#mt5ap-float')?.childElementCount) this.renderApprovals();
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
      <div class="tiny mt8">Bridge limits: max ${L.max_lots} lot · ${L.max_risk_pct}% risk per trade · ${L.max_positions} open trades · stops for the day at −${L.max_daily_loss_pct}%. Lot size is calculated from your MT5 balance. Change limits in <code>bridge/config.json</code>.</div>
      <div class="scroll-x mt16">${this.positions.length ? `<table class="table"><tr><th>Ticket</th><th>Market</th><th>Side</th><th>Lots</th><th>Entry</th><th>SL</th><th>TP</th><th>P/L</th><th></th></tr>${this.positions.map(p => `<tr><td>#${p.ticket}</td><td>${p.symbol}</td><td><span class="tag ${p.side === 'buy' ? 'green' : 'red'}">${p.side.toUpperCase()}</span></td><td>${p.volume}</td><td>${(+p.price_open).toFixed(5).replace(/0+$/, "")}</td><td>${p.sl}</td><td>${p.tp}</td><td class="${p.profit >= 0 ? 'up' : 'down'}">${fmtMoney(p.profit, true)}</td><td><button class="icon-btn" data-ct="${p.ticket}" title="Close on MT5">${ICONS('x')}</button></td></tr>`).join('')}</table>` : '<div class="empty tiny">No PipPilot positions open on MT5.</div>'}</div>
      <div class="row mt16" style="justify-content:flex-end"><button class="btn red" id="m-kill">${ICONS('shield')} STOP ALL</button></div>`;
    $('#m-dis').onclick = () => this.disconnect();
    $('#m-kill').onclick = () => this.killSwitch();
    $('#m-res') && ($('#m-res').onclick = async () => { await this.call('/halt', { on: false }).catch(e => toast(e.message, 'warn', 'red')); this.refresh(); });
    $$('#m-mode button').forEach(b => (b.onclick = () => {
      const v = b.dataset.v;
      if (v === 'auto' && real && !confirm('AUTO on a REAL-money account: the bot will place real orders without asking. Losses are real. Continue?')) return;
      if (v === 'auto' && !Store.data.forex.settings.auto) toast('Tip: switch the bot itself on (top of this page) so it starts scanning', 'info', 'accent');
      c.mode = v; Store.save(); this.render();
    }));
    $$('[data-ct]').forEach(b => (b.onclick = () => confirm(`Close MT5 position #${b.dataset.ct} now?`) && this.closeTicket(+b.dataset.ct)));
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
const mt5Tf = () => { const sc = Store.data.forex.scalp; return sc?.on ? sc.tf : 'M15'; };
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
