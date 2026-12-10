/* ============================================================
   Tools page — the everyday kit real traders use, explained
   for beginners: position size, pip value, compounding/ruin,
   currency strength, correlation heatmap, sessions clock and
   a "what moves the market" event guide.
   ============================================================ */
Views.tools = el => {
  const mode = App.mode, mkts = MARKETS[mode], S = App.S;
  const tip = t => `<p class="tiny mt8" style="line-height:1.5">${ICONS('info', 'style="width:13px;vertical-align:-2px"')} ${t}</p>`;
  el.innerHTML = `<section class="stagger"><span class="chip">${ICONS('gauge', 'style="width:14px;height:14px"')} Trader's toolkit</span>
    <h1 class="hero-title mt16">Tools pros use <span class="grad">every day.</span></h1>
    <p class="lead">Each tool explains itself. Play with the numbers — this is how you build intuition for risk.</p></section>
    <div class="grid g2 mt24">
      <div class="card"><div class="row" style="gap:12px"><div class="ico">${ICONS('shield')}</div><div><h3>Position size calculator</h3><div class="tiny">The #1 tool. How big should my trade be?</div></div></div>
        <div class="form-grid mt16">
          <label>Account ($)<input class="input" id="ps-bal" type="number" value="${Math.round(S.ideal.balance)}"></label>
          <label>Risk per trade (%)<input class="input" id="ps-risk" type="number" step="0.25" value="${S.settings.riskPct || 1}"></label>
          <label>Market<select class="input" id="ps-sym">${mkts.map(m => `<option>${m.sym}</option>`).join('')}</select></label>
          <label>Stop loss distance (${mode === 'crypto' ? '%' : 'pips'})<input class="input" id="ps-sl" type="number" value="${mode === 'crypto' ? 2 : 20}"></label>
        </div>
        <div class="calc-out mt16" id="ps-out"></div>
        ${tip('Formula: lot size = money at risk ÷ (stop distance × value per pip). The stop decides the distance; this tool decides the size so a loss always costs the same %.')}</div>

      <div class="card"><div class="row" style="gap:12px"><div class="ico green">${ICONS('trophy')}</div><div><h3>Risk of ruin & compounding</h3><div class="tiny">What happens after 100 trades?</div></div></div>
        <div class="form-grid mt16">
          <label>Win rate (%)<input class="input" id="rr-wr" type="range" min="20" max="70" value="45"><b id="rr-wrv"></b></label>
          <label>Reward : risk<input class="input" id="rr-rr" type="range" min="0.5" max="3" step="0.25" value="2"><b id="rr-rrv"></b></label>
          <label>Risk per trade (%)<input class="input" id="rr-rk" type="range" min="0.5" max="10" step="0.5" value="1"><b id="rr-rkv"></b></label>
        </div>
        <div id="rr-out" class="mt12"></div>
        ${tip('Lines are 30 random futures with the same rules. Same strategy, different luck. Try risk 10% to see why pros risk 1%.')}</div>

      <div class="card"><div class="row" style="gap:12px"><div class="ico purple">${ICONS('bolt')}</div><div><h3>${mode === 'crypto' ? 'Coin strength (24h)' : 'Currency strength meter'}</h3><div class="tiny">Which ${mode === 'crypto' ? 'coin' : 'currency'} is strongest right now?</div></div></div>
        <div id="cs" class="mt16"></div>
        ${tip(mode === 'crypto' ? 'Strongest vs weakest of the last 24 hours. Strength can continue — or snap back. It\'s context, not a signal.' : 'Built from every pair we track. Classic idea: buy the strongest against the weakest (e.g. strong EUR + weak JPY → look at EUR/JPY-type setups). It\'s context, not a signal.')}</div>

      <div class="card"><div class="row" style="gap:12px"><div class="ico orange">${ICONS('layers')}</div><div><h3>Correlation heatmap</h3><div class="tiny">Which markets move together?</div></div></div>
        <div id="corr" class="mt16"></div>
        ${tip('+1 = move together, −1 = opposite. Buying two strongly correlated markets is really one bigger bet — the bot\'s Exposure gate blocks that.')}</div>

      <div class="card"><div class="row" style="gap:12px"><div class="ico teal">${ICONS('clock')}</div><div><h3>Market hours</h3><div class="tiny">${mode === 'crypto' ? 'Crypto is 24/7 — but volume follows these' : 'When is the market busy?'}</div></div></div>
        <div id="ses" class="mt16"></div>
        ${tip('Most movement happens when London and New York are both open (about 12:00–16:00 UTC). Quiet hours = small moves and wider spreads.')}</div>

      <div class="card"><div class="row" style="gap:12px"><div class="ico red">${ICONS('calendar')}</div><div><h3>What moves the market</h3><div class="tiny">Big scheduled news — learn the names</div></div></div>
        <div class="ev-list mt16">${[
          ['Interest rate decision', 'Central banks (Fed, ECB, BoE, BoJ) set rates ~8×/year. Higher rates usually strengthen a currency.', 3],
          ['Non-Farm Payrolls (NFP)', 'US jobs report, usually the first Friday of the month at 13:30 UTC. Famous for huge USD spikes.', 3],
          ['CPI (inflation)', 'How fast prices rise. High inflation → rates may rise → currency often strengthens.', 3],
          ['GDP', 'How fast an economy grows. Released quarterly.', 2],
          ['PMI surveys', 'Business mood surveys early each month. Above 50 = growing.', 2],
          ['Retail sales', 'How much people spend. A key consumer-health number.', 2],
          ['Central bank speeches', 'Hints about future rates can move markets as much as decisions.', 2],
        ].map(([n, d, imp]) => `<div class="ev"><div class="imp">${[1, 2, 3].map(i => `<i class="${i <= imp ? 'on' : ''}"></i>`).join('')}</div><div><b>${n}</b><div class="tiny">${d}</div></div></div>`).join('')}</div>
        ${tip('Beginner rule: don\'t open new trades 15 minutes before or after high-impact (3-bar) news. Check a real calendar like Forex Factory or Investing.com before trading live.')}</div>
    </div>`;

  // --- position size
  const ps = () => {
    const bal = +$('#ps-bal').value || 0, rk = +$('#ps-risk').value || 0, sl = +$('#ps-sl').value || 0, m = Feed.get($('#ps-sym').value);
    const risk = bal * rk / 100;
    if (mode === 'crypto') {
      const notional = sl > 0 ? risk / (sl / 100) : 0, coins = notional / m.price;
      $('#ps-out').innerHTML = `<div><span class="tiny">Money at risk</span><b class="down">${fmtMoney(risk)}</b></div><div><span class="tiny">Position value</span><b>${fmtMoney(notional)}</b></div><div><span class="tiny">Amount</span><b class="grad">${coins.toFixed(coins < 1 ? 4 : 2)} ${m.meta.sym.replace('USDT', '')}</b></div>`;
    } else {
      const lots = sl > 0 ? Math.floor((risk / (sl * m.meta.pipValue)) * 100) / 100 : 0;
      $('#ps-out').innerHTML = `<div><span class="tiny">Money at risk</span><b class="down">${fmtMoney(risk)}</b></div><div><span class="tiny">Value per pip</span><b>${fmtMoney(lots * m.meta.pipValue)}</b></div><div><span class="tiny">Lot size</span><b class="grad">${lots.toFixed(2)} lots</b></div>${lots < 0.01 ? '<div class="tiny warn-t">Below the minimum 0.01 lot — widen nothing, just skip or use a bigger account.</div>' : ''}`;
    }
  };
  ['#ps-bal', '#ps-risk', '#ps-sl', '#ps-sym'].forEach(s => ($(s).oninput = ps)); ps();

  // --- risk of ruin / compounding (Monte Carlo)
  const rrSim = () => {
    const wr = +$('#rr-wr').value / 100, R = +$('#rr-rr').value, rk = +$('#rr-rk').value / 100;
    $('#rr-wrv').textContent = Math.round(wr * 100) + '%'; $('#rr-rrv').textContent = '1 : ' + R; $('#rr-rkv').textContent = (rk * 100).toFixed(1) + '%';
    const N = 100, runs = 30, rng = mulberry32(42), paths = []; let ruined = 0, finals = [];
    for (let r = 0; r < runs; r++) { let b = 1, p = [1], dead = false; for (let i = 0; i < N; i++) { b *= rng() < wr ? 1 + rk * R : 1 - rk; p.push(b); if (b < 0.5) dead = true; } if (dead) ruined++; paths.push(p); finals.push(b); }
    finals.sort((a, b) => a - b);
    const exp = wr * R - (1 - wr), W = 420, H = 150, mx = Math.max(2, ...paths.flat()), mn = Math.min(0.3, ...paths.flat());
    const y = v => H - ((Math.log(v) - Math.log(mn)) / (Math.log(mx) - Math.log(mn))) * H;
    $('#rr-out').innerHTML = `<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:150px"><line x1="0" x2="${W}" y1="${y(1)}" y2="${y(1)}" stroke="var(--text3)" stroke-dasharray="4 4"/>${paths.map(p => `<polyline fill="none" stroke="${p[N] >= 1 ? 'var(--green)' : 'var(--red)'}" stroke-opacity=".45" stroke-width="1.4" points="${p.map((v, i) => `${(i / N) * W},${y(v)}`).join(' ')}"/>`).join('')}</svg>
      <div class="calc-out"><div><span class="tiny">Edge per trade</span><b class="${exp > 0 ? 'up' : 'down'}">${exp >= 0 ? '+' : ''}${exp.toFixed(2)} R</b></div><div><span class="tiny">Typical result</span><b>${fmtPct((finals[15] - 1) * 100)}</b></div><div><span class="tiny">Lost half the account</span><b class="${ruined ? 'down' : 'up'}">${Math.round((ruined / runs) * 100)}% of futures</b></div></div>`;
  };
  ['#rr-wr', '#rr-rr', '#rr-rk'].forEach(s => ($(s).oninput = rrSim)); rrSim();

  // --- strength + correlation (live from feed)
  const strength = () => {
    const sc = {};
    if (mode === 'crypto') mkts.forEach(m => (sc[m.sym.replace('USDT', '')] = Feed.get(m.sym).change));
    else {
      const add = (c, v) => ((sc[c] ??= []).push(v));
      mkts.forEach(m => { const ch = Feed.get(m.sym).change, b = m.sym.slice(0, 3), q = m.sym.slice(3); add(b, ch); add(q, -ch); });
      for (const k in sc) sc[k] = sc[k].reduce((a, b) => a + b, 0) / sc[k].length;
    }
    const arr = Object.entries(sc).sort((a, b) => b[1] - a[1]), mx = Math.max(0.05, ...arr.map(a => Math.abs(a[1])));
    $('#cs').innerHTML = arr.map(([c, v], i) => `<div class="str-row"><b>${c}</b><div class="str-bar"><i style="left:${v < 0 ? 50 - (Math.abs(v) / mx) * 50 : 50}%;width:${(Math.abs(v) / mx) * 50}%;background:var(--${v >= 0 ? 'green' : 'red'})"></i></div><span class="${v >= 0 ? 'up' : 'down'}">${v >= 0 ? '+' : ''}${v.toFixed(2)}%</span>${i === 0 ? '<span class="tag green">strongest</span>' : i === arr.length - 1 ? '<span class="tag red">weakest</span>' : '<span></span>'}</div>`).join('');
  };
  const corr = () => {
    const rets = mkts.map(m => { const c = Feed.get(m.sym).candles.slice(-201); return c.slice(1).map((x, i) => Math.log(x.c / c[i].c)); });
    const cor = (a, b) => { const n = Math.min(a.length, b.length), ma = a.reduce((s, v) => s + v, 0) / n, mb = b.reduce((s, v) => s + v, 0) / n; let s = 0, sa = 0, sb = 0; for (let i = 0; i < n; i++) { s += (a[i] - ma) * (b[i] - mb); sa += (a[i] - ma) ** 2; sb += (b[i] - mb) ** 2; } return s / Math.sqrt(sa * sb || 1); };
    const lbl = mkts.map(m => m.sym.replace('USDT', ''));
    $('#corr').innerHTML = `<div class="heat" style="grid-template-columns:56px repeat(${lbl.length},1fr)"><span></span>${lbl.map(l => `<span class="tiny hl">${l}</span>`).join('')}${rets.map((a, i) => `<span class="tiny hl">${lbl[i]}</span>${rets.map((b, j) => { const v = i === j ? 1 : cor(a, b); return `<span class="hc" title="${lbl[i]} vs ${lbl[j]}: ${v.toFixed(2)}" style="background:${v >= 0 ? `rgba(48,209,88,${Math.abs(v) * 0.85})` : `rgba(255,69,58,${Math.abs(v) * 0.85})`}">${v.toFixed(1)}</span>`; }).join('')}`).join('')}</div>${mode === 'forex' ? '<p class="tiny mt8">Simulated prices move independently, so numbers sit near 0. In real markets EUR/USD and GBP/USD are often +0.8, and EUR/USD vs USD/CAD around −0.8.</p>' : ''}`;
  };
  // --- sessions
  const sessions = () => {
    const h = new Date().getUTCHours() + new Date().getUTCMinutes() / 60;
    const S2 = [['Sydney', 21, 6, 'var(--teal)'], ['Tokyo', 0, 9, 'var(--purple)'], ['London', 7, 16, 'var(--accent)'], ['New York', 12, 21, 'var(--orange)']];
    const isOpen = (a, b) => (a < b ? h >= a && h < b : h >= a || h < b);
    $('#ses').innerHTML = `<div class="ses-grid">${S2.map(([n, a, b, c]) => `<div class="ses-row"><b>${n}</b><div class="ses-track">${a < b ? `<i style="left:${(a / 24) * 100}%;width:${((b - a) / 24) * 100}%;background:${c}"></i>` : `<i style="left:${(a / 24) * 100}%;width:${((24 - a) / 24) * 100}%;background:${c}"></i><i style="left:0;width:${(b / 24) * 100}%;background:${c}"></i>`}</div><span class="tag ${isOpen(a, b) ? 'green' : ''}">${isOpen(a, b) ? 'open' : 'closed'}</span></div>`).join('')}
      <div class="ses-row"><span></span><div class="ses-track axis"><em class="now" style="left:${(h / 24) * 100}%"></em>${[0, 6, 12, 18].map(x => `<small style="left:${(x / 24) * 100}%">${x}:00</small>`).join('')}</div><span class="tiny">UTC</span></div></div>`;
  };
  strength(); corr(); sessions();
  App.onTicks(mkts.map(m => Feed.get(m.sym)), strength);
  const iv = setInterval(() => { sessions(); corr(); }, 30000); App.cleanups.push(() => clearInterval(iv));
};
