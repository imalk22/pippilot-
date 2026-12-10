/* ============================================================
   Interactive animated demos used inside lessons
   Each demo: (el) => cleanup()
   ============================================================ */
const Demos = (() => {
  const css = n => getComputedStyle(document.body).getPropertyValue(n).trim();
  const H = (s) => { const t = document.createElement('template'); t.innerHTML = s.trim(); return t.content; };
  const title = (t, ic = 'play') => `<div class="demo-title">${ICONS(ic)} ${t}</div>`;

  function chartDemo(el, { sym = 'EURUSD', overlays = [], sub = null, n = 260, seed = 11, count = 120, height = 320, note = '', toggles = null }) {
    el.innerHTML = `${title('Live chart example', 'candles')}<div class="chart-wrap" style="height:${height}px"></div>${toggles ? `<div class="controls">${toggles}</div>` : ''}${note ? `<p class="tiny mt12">${note}</p>` : ''}`;
    const meta = [...MARKETS.forex, ...MARKETS.crypto].find(m => m.sym === sym);
    const { candles } = generateCandles(meta, n, seed);
    const ch = new CandleChart(el.querySelector('.chart-wrap'), { overlays, sub, count, static: true });
    ch.setData(candles, meta);
    return { ch, candles, meta, cleanup: () => ch.destroy() };
  }

  const D = {};

  D.pairs = el => {
    el.innerHTML = `${title('Play with it: EUR vs USD strength')}
      <svg class="full" viewBox="0 0 600 220" id="scale">
        <line x1="300" y1="190" x2="300" y2="110" stroke="var(--text3)" stroke-width="4" stroke-linecap="round"/>
        <path d="M270 200 L330 200 L300 180 Z" fill="var(--text3)"/>
        <g id="beam" style="transition:transform .6s var(--ease);transform-origin:300px 110px">
          <line x1="120" y1="110" x2="480" y2="110" stroke="var(--text2)" stroke-width="5" stroke-linecap="round"/>
          <g><circle cx="140" cy="70" r="34" fill="var(--accent)"/><text x="140" y="77" text-anchor="middle" fill="#fff" font-size="20" font-weight="700">EUR</text></g>
          <g><circle cx="460" cy="70" r="34" fill="var(--green)"/><text x="460" y="77" text-anchor="middle" fill="#fff" font-size="20" font-weight="700">USD</text></g>
        </g>
      </svg>
      <div class="controls"><span class="tiny">USD stronger</span><input type="range" min="-100" max="100" value="0" id="s"><span class="tiny">EUR stronger</span></div>
      <div class="readout"><div><small>EUR/USD price</small><b id="px">1.0850</b></div><div><small>Meaning</small><b id="mean" style="font-size:14px">1 EUR buys 1.0850 USD</b></div><div><small>A buyer of EURUSD…</small><b id="pl" style="font-size:14px">is flat</b></div></div>`;
    const s = el.querySelector('#s'), beam = el.querySelector('#beam');
    const upd = () => {
      const v = +s.value, px = 1.085 + v * 0.0006;
      beam.style.transform = `rotate(${v * 0.12}deg)`;
      el.querySelector('#px').textContent = px.toFixed(4);
      el.querySelector('#mean').textContent = `1 EUR buys ${px.toFixed(4)} USD`;
      const pl = el.querySelector('#pl');
      pl.textContent = v > 0 ? `profits (+${(v * 6).toFixed(0)} pips)` : v < 0 ? `loses (${(v * 6).toFixed(0)} pips)` : 'is flat';
      pl.className = v > 0 ? 'up' : v < 0 ? 'down' : '';
      pl.style.fontSize = '14px';
    };
    s.oninput = upd; upd();
  };

  D.pips = el => {
    el.innerHTML = `${title('Pip & lot calculator')}
      <div class="grid g3">
        <div class="field"><label>Pair</label><select class="input" id="p">${MARKETS.forex.map(m => `<option>${m.sym}</option>`).join('')}</select></div>
        <div class="field"><label>Lot size</label><select class="input" id="l"><option value="1">1.00 (standard = 100,000 units)</option><option value="0.1">0.10 (mini = 10,000)</option><option value="0.01" selected>0.01 (micro = 1,000)</option></select></div>
        <div class="field"><label>Pips moved: <b id="pv">20</b></label><input type="range" min="-100" max="100" value="20" id="m"></div>
      </div>
      <svg class="full mt16" viewBox="0 0 600 70"><rect x="20" y="30" width="560" height="10" rx="5" fill="var(--card-hi)"/><line x1="300" x2="300" y1="18" y2="52" stroke="var(--text3)" stroke-width="2"/><rect id="bar" x="300" y="30" width="0" height="10" rx="5" fill="var(--green)" style="transition:all .4s var(--ease)"/><circle id="knob" cx="300" cy="35" r="10" fill="#fff" style="transition:all .4s var(--ease)"/><text x="300" y="66" text-anchor="middle" fill="var(--text3)" font-size="11">entry</text></svg>
      <div class="readout"><div><small>1 pip on this pair</small><b id="ps"></b></div><div><small>Value per pip</small><b id="ppv"></b></div><div><small>Profit / loss</small><b id="res"></b></div></div>`;
    const q = s => el.querySelector(s);
    const upd = () => {
      const meta = MARKETS.forex.find(m => m.sym === q('#p').value), lots = +q('#l').value, pips = +q('#m').value;
      q('#pv').textContent = pips;
      q('#ps').textContent = meta.pip;
      q('#ppv').textContent = fmtMoney(meta.pipValue * lots);
      const pl = meta.pipValue * lots * pips; q('#res').textContent = fmtMoney(pl, true); q('#res').className = pl >= 0 ? 'up' : 'down';
      const w = Math.abs(pips) * 2.8; q('#bar').setAttribute('x', pips >= 0 ? 300 : 300 - w); q('#bar').setAttribute('width', w); q('#bar').setAttribute('fill', pips >= 0 ? 'var(--green)' : 'var(--red)'); q('#knob').setAttribute('cx', 300 + pips * 2.8);
    };
    el.querySelectorAll('select,input').forEach(i => (i.oninput = upd)); upd();
  };

  D.leverage = el => {
    el.innerHTML = `${title('Leverage simulator')}
      <div class="grid g2"><div class="field"><label>Your deposit</label><input class="input" id="d" type="number" value="1000"></div><div class="field"><label>Leverage 1:<b id="lv">30</b></label><input type="range" id="l" min="1" max="500" value="30"></div></div>
      <svg class="full mt16" viewBox="0 0 600 90"><rect x="0" y="10" width="600" height="28" rx="14" fill="var(--card-hi)"/><rect id="dep" x="0" y="10" width="40" height="28" rx="14" fill="var(--green)" style="transition:width .5s var(--ease)"/><rect id="pow" x="0" y="52" width="200" height="28" rx="14" fill="var(--accent)" style="transition:width .5s var(--ease)"/><text x="10" y="29" fill="#fff" font-size="12" font-weight="600">your money</text><text x="10" y="71" fill="#fff" font-size="12" font-weight="600">position you control</text></svg>
      <div class="readout"><div><small>Max position size</small><b id="ps"></b></div><div><small>Price move that wipes you out</small><b id="wipe"></b></div><div><small>1% market move =</small><b id="one"></b></div></div>
      <div class="key-box warn mt16">${ICONS('warn')}<p>Leverage multiplies <b>both</b> profits and losses. Regulators in the EU/UK cap retail forex leverage at 1:30 for a reason.</p></div>`;
    const q = s => el.querySelector(s);
    const upd = () => {
      const d = +q('#d').value || 0, l = +q('#l').value; q('#lv').textContent = l;
      const size = d * l; q('#ps').textContent = fmtMoney(size);
      q('#wipe').textContent = (100 / l).toFixed(2) + '%'; q('#wipe').className = l > 50 ? 'down' : '';
      q('#one').textContent = fmtMoney(size * 0.01, true) + ` (${l}% of deposit)`;
      q('#pow').setAttribute('width', Math.max(30, Math.min(600, 40 + Math.log10(l) * 200)));
    };
    el.querySelectorAll('input').forEach(i => (i.oninput = upd)); upd();
  };

  D.spread = el => {
    el.innerHTML = `${title('Bid / Ask live')}
      <div class="grid g3"><div class="card" style="text-align:center"><div class="tiny">SELL at BID</div><div class="price-big down" id="bid"></div></div><div class="card" style="text-align:center"><div class="tiny">SPREAD</div><div class="price-big" id="sp" style="font-size:26px"></div></div><div class="card" style="text-align:center"><div class="tiny">BUY at ASK</div><div class="price-big up" id="ask"></div></div></div>
      <p class="tiny mt12">Every trade starts slightly negative by the size of the spread — that's the broker's fee. Watch it widen at random moments (news / low liquidity).</p>`;
    let mid = 1.08500;
    const t = setInterval(() => {
      mid += (Math.random() - 0.5) * 0.00008;
      const sp = Math.random() < 0.12 ? 2.5 + Math.random() * 3 : 0.8 + Math.random() * 0.6;
      el.querySelector('#bid').textContent = (mid - sp * 0.00005).toFixed(5);
      el.querySelector('#ask').textContent = (mid + sp * 0.00005).toFixed(5);
      el.querySelector('#sp').textContent = sp.toFixed(1) + ' pips';
      el.querySelector('#sp').style.color = sp > 2 ? 'var(--orange)' : '';
    }, 700);
    return () => clearInterval(t);
  };

  D.sessions = el => {
    const S = [{ n: 'Sydney', a: 21, b: 6, c: 'var(--teal)' }, { n: 'Tokyo', a: 0, b: 9, c: 'var(--purple)' }, { n: 'London', a: 7, b: 16, c: 'var(--accent)' }, { n: 'New York', a: 12, b: 21, c: 'var(--green)' }];
    const x = h => 90 + (h / 24) * 490;
    const bars = S.map((s, k) => {
      const y = 20 + k * 38;
      const seg = s.a < s.b ? `<rect x="${x(s.a)}" y="${y}" width="${x(s.b) - x(s.a)}" height="24" rx="12" fill="${s.c}" opacity=".85"/>` : `<rect x="${x(s.a)}" y="${y}" width="${x(24) - x(s.a)}" height="24" rx="12" fill="${s.c}" opacity=".85"/><rect x="${x(0)}" y="${y}" width="${x(s.b) - x(0)}" height="24" rx="12" fill="${s.c}" opacity=".85"/>`;
      return `<text x="0" y="${y + 16}" fill="var(--text2)" font-size="13" font-weight="600">${s.n}</text>${seg}`;
    }).join('');
    const ticks = [0, 3, 6, 9, 12, 15, 18, 21, 24].map(h => `<text x="${x(h)}" y="190" text-anchor="middle" fill="var(--text3)" font-size="11">${h}:00</text>`).join('');
    el.innerHTML = `${title('Market sessions (UTC) — live', 'clock')}<svg class="full" viewBox="0 0 600 200"><rect x="${x(12)}" y="10" width="${x(16) - x(12)}" height="160" fill="var(--yellow)" opacity=".08"/>${bars}${ticks}<line id="now" x1="0" x2="0" y1="10" y2="172" stroke="var(--red)" stroke-width="2"/><circle id="nowc" r="5" cy="10" fill="var(--red)"/></svg><div class="readout"><div><small>UTC time now</small><b id="t"></b></div><div><small>Open sessions</small><b id="o" style="font-size:15px"></b></div><div><small>Best liquidity</small><b style="font-size:15px">London + NY overlap (12–16 UTC)</b></div></div>`;
    const upd = () => {
      const d = new Date(), h = d.getUTCHours() + d.getUTCMinutes() / 60;
      el.querySelector('#now').setAttribute('x1', x(h)); el.querySelector('#now').setAttribute('x2', x(h)); el.querySelector('#nowc').setAttribute('cx', x(h));
      el.querySelector('#t').textContent = d.toISOString().slice(11, 16);
      const open = S.filter(s => (s.a < s.b ? h >= s.a && h < s.b : h >= s.a || h < s.b)).map(s => s.n);
      el.querySelector('#o').textContent = open.join(' + ') || 'Quiet hours';
    };
    upd(); const t = setInterval(upd, 30000); return () => clearInterval(t);
  };

  D.candle = el => {
    el.innerHTML = `${title('Watch a candle being born')}<canvas height="260" style="height:260px"></canvas><div class="controls"><button class="btn sm primary" id="go">${ICONS('reset')} Replay</button><span class="tiny">Each dot is a price tick during the 15 minutes. The candle records only 4 numbers: Open, High, Low, Close.</span></div>`;
    const cv = el.querySelector('canvas'), g = cv.getContext('2d');
    let raf, ticks = [];
    const run = () => {
      cancelAnimationFrame(raf);
      ticks = []; let p = 50; const target = Math.random() > 0.5 ? 1 : -1;
      for (let k = 0; k < 90; k++) { p += (Math.random() - 0.5) * 6 + target * 0.35; ticks.push(p); }
      let n = 0;
      const frame = () => {
        const W = cv.clientWidth, Hh = 260, dpr = devicePixelRatio || 1;
        cv.width = W * dpr; cv.height = Hh * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0);
        const sl = ticks.slice(0, Math.floor(n));
        const lo = Math.min(...ticks) - 5, hi = Math.max(...ticks) + 5;
        const y = v => 20 + (1 - (v - lo) / (hi - lo)) * (Hh - 40);
        const tx = k => 30 + (k / 90) * (W * 0.55);
        g.strokeStyle = css('--text3'); g.lineWidth = 1.5; g.beginPath();
        sl.forEach((v, k) => (k ? g.lineTo(tx(k), y(v)) : g.moveTo(tx(k), y(v)))); g.stroke();
        sl.forEach((v, k) => { g.fillStyle = css('--text3'); g.beginPath(); g.arc(tx(k), y(v), 1.6, 0, 7); g.fill(); });
        if (sl.length) {
          const o = sl[0], c = sl[sl.length - 1], h = Math.max(...sl), l = Math.min(...sl), up = c >= o;
          const cx = W * 0.78, col = up ? css('--green') : css('--red');
          g.strokeStyle = col; g.lineWidth = 2; g.beginPath(); g.moveTo(cx, y(h)); g.lineTo(cx, y(l)); g.stroke();
          g.fillStyle = col; g.fillRect(cx - 22, y(Math.max(o, c)), 44, Math.max(2, Math.abs(y(o) - y(c))));
          g.font = '600 12px ' + css('--font'); g.fillStyle = css('--text2'); g.textAlign = 'left';
          [['High', h], ['Low', l], ['Open', o], ['Close', c]].forEach(([nm, v]) => { g.fillText(nm, cx + 34, y(v) + 4); g.setLineDash([2, 3]); g.strokeStyle = css('--text3'); g.lineWidth = 1; g.beginPath(); g.moveTo(cx + 24, y(v)); g.lineTo(cx + 32, y(v)); g.stroke(); g.setLineDash([]); });
          g.fillStyle = col; g.fillText(up ? 'BULLISH (close > open)' : 'BEARISH (close < open)', cx - 60, 14);
        }
        if (n < 90) { n += 0.6; raf = requestAnimationFrame(frame); }
      };
      frame();
    };
    el.querySelector('#go').onclick = run; run();
    return () => cancelAnimationFrame(raf);
  };

  D.trend = el => {
    const r = chartDemo(el, { seed: 3, n: 240, count: 160, overlays: ['ema50'], note: 'Labels: HH = higher high, HL = higher low, LH = lower high, LL = lower low. Uptrend = HH + HL. Downtrend = LH + LL.' });
    const pv = Ind.pivots(r.candles, 5);
    const marks = [];
    const label = (arr, isHigh) => arr.forEach((p, k) => { if (!k) return; const prev = arr[k - 1].p; marks.push({ t: r.candles[p.i].t, side: isHigh ? 'sell' : 'buy', label: isHigh ? (p.p > prev ? 'HH' : 'LH') : p.p > prev ? 'HL' : 'LL', color: isHigh ? (p.p > prev ? css('--green') : css('--red')) : p.p > prev ? css('--green') : css('--red') }); });
    label(pv.highs, true); label(pv.lows, false);
    let k = 0; const t = setInterval(() => { k++; r.ch.markers = marks.slice(0, k); r.ch.draw(); if (k >= marks.length) clearInterval(t); }, 180);
    return () => { clearInterval(t); r.cleanup(); };
  };
  D.sr = el => chartDemo(el, { seed: 21, overlays: ['levels'], note: 'Green bands = support (price bounced up there ≥2 times). Red bands = resistance. Levels are zones, not exact lines.' }).cleanup;
  D.ma = el => {
    const r = chartDemo(el, { seed: 5, overlays: ['ema9', 'ema21', 'ema200'], toggles: `<div class="seg" id="tg"><button class="on" data-o="ema9">EMA 9</button><button class="on" data-o="ema21">EMA 21</button><button data-o="ema50">EMA 50</button><button class="on" data-o="ema200">EMA 200</button></div>`, note: 'Tap the buttons to toggle each average. Fast averages hug price; slow ones show the big trend.' });
    el.querySelectorAll('#tg button').forEach(b => (b.onclick = () => { b.classList.toggle('on'); r.ch.opts.overlays = [...el.querySelectorAll('#tg button.on')].map(x => x.dataset.o); r.ch.draw(); }));
    return r.cleanup;
  };
  D.rsi = el => chartDemo(el, { seed: 9, sub: 'rsi', overlays: [], height: 380, note: 'Purple zone 30–70 is "normal". Above 70 = overbought, below 30 = oversold.' }).cleanup;
  D.macd = el => chartDemo(el, { seed: 14, sub: 'macd', overlays: ['ema50'], height: 380, note: 'Blue = MACD line, orange = signal line, bars = histogram (difference). Crosses mark momentum shifts.' }).cleanup;
  D.bb = el => chartDemo(el, { seed: 33, overlays: ['bb'], note: 'Bands widen when volatility rises and squeeze when the market is quiet — a squeeze often precedes a big move.' }).cleanup;
  D.breakout = el => chartDemo(el, { seed: 41, overlays: ['don'], note: 'Dashed lines = highest high / lowest low of the previous 20 candles. A close outside = breakout.' }).cleanup;

  D.atr = el => {
    const r = chartDemo(el, { seed: 8, overlays: [], height: 260 });
    const I = buildCtx(r.candles), a = I.atr[I.atr.length - 1];
    el.insertAdjacentHTML('beforeend', `<div class="readout"><div><small>ATR (14)</small><b>${(a / 0.0001).toFixed(1)} pips</b></div><div><small>Suggested stop (1.5 × ATR)</small><b>${((a * 1.5) / 0.0001).toFixed(1)} pips</b></div><div><small>Target at 1:2</small><b>${((a * 3) / 0.0001).toFixed(1)} pips</b></div></div>`);
    return r.cleanup;
  };

  D.patterns = el => {
    const P = [
      { n: 'Bullish Engulfing', d: 'A big green candle swallows the previous red one. Buyers took over completely.', c: [[60, 40, 75, 35, 0], [38, 70, 74, 34, 1]] },
      { n: 'Bearish Engulfing', d: 'A big red candle swallows the previous green one. Sellers took control.', c: [[40, 60, 65, 36, 1], [66, 32, 70, 28, 0]] },
      { n: 'Hammer', d: 'Long lower wick: sellers pushed down, buyers slammed it back up. Bullish at support.', c: [[62, 66, 68, 20, 1]] },
      { n: 'Shooting Star', d: 'Long upper wick: buyers tried, sellers rejected. Bearish at resistance.', c: [[38, 34, 80, 32, 0]] },
      { n: 'Doji', d: 'Open ≈ close. Indecision — the battle is balanced. Wait for the next candle.', c: [[50, 51, 75, 25, 1]] },
      { n: 'Morning Star', d: 'Red → small indecision → strong green. A 3-candle bottom reversal.', c: [[75, 45, 78, 42, 0], [42, 40, 46, 34, 1], [44, 72, 75, 42, 1]] },
    ];
    el.innerHTML = `${title('Candle pattern gallery', 'candles')}<div class="grid g3" id="pg"></div>`;
    el.querySelector('#pg').innerHTML = P.map((p, k) => {
      const y = v => 100 - v;
      const cs = p.c.map(([o, c, h, l, up], j) => { const x = 60 + j * 34 - (p.c.length - 1) * 17; const col = up ? 'var(--green)' : 'var(--red)'; return `<g style="animation:viewIn .6s var(--ease) ${0.2 + j * 0.25 + k * 0.08}s both"><line x1="${x}" x2="${x}" y1="${y(h)}" y2="${y(l)}" stroke="${col}" stroke-width="2"/><rect x="${x - 10}" y="${y(Math.max(o, c))}" width="20" height="${Math.max(2, Math.abs(o - c))}" rx="2" fill="${col}"/></g>`; }).join('');
      return `<div class="card" style="padding:14px"><svg viewBox="0 0 120 100" style="width:100%;height:110px">${cs}</svg><b style="font-size:14px">${p.n}</b><p class="tiny" style="margin-top:4px">${p.d}</p></div>`;
    }).join('');
  };

  D.sizing = el => {
    el.innerHTML = `${title('Position size calculator — use this before EVERY trade', 'shield')}
      <div class="grid g4"><div class="field"><label>Balance ($)</label><input class="input" id="b" type="number" value="10000"></div><div class="field"><label>Risk per trade (%)</label><input class="input" id="r" type="number" value="1" step="0.25"></div><div class="field"><label>Stop loss (pips)</label><input class="input" id="s" type="number" value="25"></div><div class="field"><label>Pair</label><select class="input" id="p">${MARKETS.forex.map(m => `<option>${m.sym}</option>`).join('')}</select></div></div>
      <div class="readout"><div><small>Money at risk</small><b id="o1"></b></div><div><small>Position size</small><b id="o2"></b></div><div><small>Profit at 1:2</small><b id="o3" class="up"></b></div></div>
      <p class="tiny mt12">Formula: lots = (balance × risk%) ÷ (stop pips × pip value per lot)</p>`;
    const q = s => el.querySelector(s);
    const upd = () => {
      const b = +q('#b').value, r = +q('#r').value, s = +q('#s').value, m = MARKETS.forex.find(x => x.sym === q('#p').value);
      const risk = (b * r) / 100, lots = s ? risk / (s * m.pipValue) : 0;
      q('#o1').textContent = fmtMoney(risk); q('#o2').textContent = lots.toFixed(2) + ' lots'; q('#o3').textContent = fmtMoney(risk * 2, true);
    };
    el.querySelectorAll('input,select').forEach(i => (i.oninput = upd)); upd();
  };

  D.expectancy = el => {
    el.innerHTML = `${title('Monte-Carlo: 30 traders, 100 trades each', 'spark')}
      <div class="grid g3"><div class="field"><label>Win rate: <b id="wv">45</b>%</label><input type="range" id="w" min="20" max="80" value="45"></div><div class="field"><label>Reward : Risk = <b id="rv">2</b> : 1</label><input type="range" id="r" min="0.5" max="4" step="0.25" value="2"></div><div class="field"><label>Risk per trade: <b id="kv">1</b>%</label><input type="range" id="k" min="0.5" max="10" step="0.5" value="1"></div></div>
      <canvas height="240" style="height:240px;margin-top:14px"></canvas>
      <div class="readout"><div><small>Expectancy per trade</small><b id="ex"></b></div><div><small>Median final balance</small><b id="md"></b></div><div><small>Traders who lost money</small><b id="ls"></b></div><div><small>Worst drawdown seen</small><b id="dd"></b></div></div>
      <p class="tiny mt12">Key insight: you can win less than half your trades and still be profitable if winners are bigger than losers. Push risk to 10% and watch accounts explode.</p>`;
    const cv = el.querySelector('canvas'), g = cv.getContext('2d'), q = s => el.querySelector(s);
    let raf;
    const run = () => {
      cancelAnimationFrame(raf);
      const w = +q('#w').value / 100, rr = +q('#r').value, k = +q('#k').value / 100;
      q('#wv').textContent = Math.round(w * 100); q('#rv').textContent = rr; q('#kv').textContent = k * 100;
      const paths = []; let worst = 0;
      for (let p = 0; p < 30; p++) { let b = 10000, peak = b; const s = [b]; for (let t = 0; t < 100; t++) { b += Math.random() < w ? b * k * rr : -b * k; peak = Math.max(peak, b); worst = Math.max(worst, (peak - b) / peak); s.push(b); } paths.push(s); }
      const ex = w * rr - (1 - w);
      q('#ex').textContent = (ex >= 0 ? '+' : '') + ex.toFixed(2) + 'R'; q('#ex').className = ex >= 0 ? 'up' : 'down';
      const finals = paths.map(p => p[100]).sort((a, b) => a - b);
      q('#md').textContent = fmtMoney(finals[15]); q('#ls').textContent = finals.filter(f => f < 10000).length + ' / 30'; q('#dd').textContent = (worst * 100).toFixed(0) + '%';
      const all = paths.flat(), lo = Math.min(...all), hi = Math.max(...all);
      let n = 0;
      const frame = () => {
        const W = cv.clientWidth, Hh = 240, dpr = devicePixelRatio || 1; cv.width = W * dpr; cv.height = Hh * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0);
        const y = v => 10 + (1 - (v - lo) / (hi - lo || 1)) * (Hh - 20);
        g.strokeStyle = css('--text3'); g.setLineDash([4, 4]); g.beginPath(); g.moveTo(0, y(10000)); g.lineTo(W, y(10000)); g.stroke(); g.setLineDash([]);
        paths.forEach(p => { g.strokeStyle = p[100] >= 10000 ? css('--green') : css('--red'); g.globalAlpha = 0.55; g.lineWidth = 1.3; g.beginPath(); for (let t = 0; t <= Math.min(100, n); t++) { const xx = (t / 100) * W; t ? g.lineTo(xx, y(p[t])) : g.moveTo(xx, y(p[t])); } g.stroke(); });
        g.globalAlpha = 1;
        if (n < 100) { n += 2; raf = requestAnimationFrame(frame); }
      };
      frame();
    };
    el.querySelectorAll('input').forEach(i => (i.oninput = run)); run();
    return () => cancelAnimationFrame(raf);
  };

  D.drawdown = el => {
    el.innerHTML = `${title('The math of losing')}<div class="field"><label>Account loses <b id="lv">20</b>%</label><input type="range" id="l" min="5" max="90" value="20"></div>
      <svg class="full mt16" viewBox="0 0 600 120"><rect x="0" y="10" width="600" height="36" rx="12" fill="var(--card-hi)"/><rect id="lb" x="0" y="10" width="120" height="36" rx="12" fill="var(--red)" style="transition:width .5s var(--ease)"/><rect x="0" y="66" width="600" height="36" rx="12" fill="var(--card-hi)"/><rect id="gb" x="0" y="66" width="150" height="36" rx="12" fill="var(--green)" style="transition:width .5s var(--ease)"/><text x="12" y="33" fill="#fff" font-size="13" font-weight="600" id="lt"></text><text x="12" y="89" fill="#fff" font-size="13" font-weight="600" id="gt"></text></svg>
      <p class="tiny mt12">Lose 50% and you need +100% just to get back to break-even. That's why protecting capital matters more than chasing profit.</p>`;
    const q = s => el.querySelector(s);
    const upd = () => { const l = +q('#l').value, need = (1 / (1 - l / 100) - 1) * 100; q('#lv').textContent = l; q('#lb').setAttribute('width', l * 6); q('#gb').setAttribute('width', Math.min(600, need * 3)); q('#lt').textContent = `Loss: -${l}%`; q('#gt').textContent = `Gain needed to recover: +${need.toFixed(0)}%`; };
    q('#l').oninput = upd; upd();
  };

  D.botVsReal = el => {
    el.innerHTML = `${title('Same strategy, two accounts', 'swap')}<div class="row wrap"><select class="input" style="width:auto" id="s">${STRATEGIES.map(s => `<option value="${s.id}" ${s.id === 'smart' ? 'selected' : ''}>${s.name}</option>`).join('')}</select><button class="btn sm primary" id="go">${ICONS('play')} Run 2,000 candles</button></div><div id="out" class="mt16"></div>`;
    const go = () => {
      const meta = MARKETS.forex[0], { candles } = generateCandles(meta, 2000, 99);
      const id = el.querySelector('#s').value;
      const a = backtest(candles, meta, id, { real: false }), b = backtest(candles, meta, id, { real: true });
      el.querySelector('#out').innerHTML = `${equitySVG([a.equity, b.equity])}<div class="row mt8"><span class="tag blue">● Bot (ideal) ${fmtPct(a.netPct)}</span><span class="tag orange">● Real-like ${fmtPct(b.netPct)}</span><span class="tiny">Costs ate ${fmtMoney(a.net - b.net)} over ${b.n} trades</span></div>`;
    };
    el.querySelector('#go').onclick = go; go();
  };

  // ---------- Crypto demos ----------
  D.volCompare = el => {
    el.innerHTML = `${title('Volatility: EURUSD vs BTC (same 100 candles)', 'wave')}<div class="grid g2"><div><div class="tiny">EURUSD</div><div class="chart-wrap" style="height:200px" id="a"></div></div><div><div class="tiny">BTCUSDT</div><div class="chart-wrap" style="height:200px" id="b"></div></div></div><div class="readout" id="r"></div>`;
    const ms = [MARKETS.forex[0], MARKETS.crypto[0]], chs = [];
    const rng = [];
    ms.forEach((m, k) => { const { candles } = generateCandles(m, 150, 77); const ch = new CandleChart(el.querySelector(k ? '#b' : '#a'), { count: 100, legend: false, static: true, interactive: false }); ch.setData(candles, m); chs.push(ch); const a = buildCtx(candles).atr; rng.push((a[a.length - 1] / candles[candles.length - 1].c) * 100); });
    el.querySelector('#r').innerHTML = `<div><small>EURUSD avg candle range</small><b>${rng[0].toFixed(3)}%</b></div><div><small>BTC avg candle range</small><b>${rng[1].toFixed(3)}%</b></div><div><small>BTC is roughly</small><b class="orange" style="color:var(--orange)">${(rng[1] / rng[0]).toFixed(1)}× wilder</b></div>`;
    return () => chs.forEach(c => c.destroy());
  };
  D.liquidation = el => {
    el.innerHTML = `${title('Liquidation price calculator', 'warn')}<div class="grid g3"><div class="field"><label>BTC entry price</label><input class="input" id="e" type="number" value="97000"></div><div class="field"><label>Leverage <b id="lv">10</b>×</label><input type="range" id="l" min="1" max="125" value="10"></div><div class="field"><label>Side</label><select class="input" id="s"><option>Long</option><option>Short</option></select></div></div>
      <svg class="full mt16" viewBox="0 0 600 70"><rect x="20" y="28" width="560" height="12" rx="6" fill="var(--card-hi)"/><rect id="zone" y="28" height="12" rx="6" fill="var(--red)" opacity=".5"/><circle cx="300" cy="34" r="9" fill="var(--accent)"/><text x="300" y="62" fill="var(--text3)" font-size="11" text-anchor="middle">entry</text><line id="liq" y1="16" y2="52" stroke="var(--red)" stroke-width="3"/></svg>
      <div class="readout"><div><small>Liquidated at</small><b id="lp" class="down"></b></div><div><small>Move needed</small><b id="mv"></b></div><div><small>BTC moves this much in</small><b id="tm" style="font-size:14px"></b></div></div>`;
    const q = s => el.querySelector(s);
    const upd = () => {
      const e = +q('#e').value, l = +q('#l').value, long = q('#s').value === 'Long'; q('#lv').textContent = l;
      const mv = (1 / l) * 0.9; const lp = long ? e * (1 - mv) : e * (1 + mv);
      q('#lp').textContent = '$' + lp.toLocaleString('en-US', { maximumFractionDigits: 0 }); q('#mv').textContent = (mv * 100).toFixed(2) + '%';
      q('#tm').textContent = mv > 0.15 ? 'a bad week' : mv > 0.05 ? 'a normal day' : mv > 0.01 ? 'a few hours' : 'minutes';
      const px = 300 + (long ? -1 : 1) * Math.min(280, mv * 100 * 12);
      q('#liq').setAttribute('x1', px); q('#liq').setAttribute('x2', px);
      q('#zone').setAttribute('x', long ? 20 : px); q('#zone').setAttribute('width', long ? px - 20 : 580 - px);
    };
    el.querySelectorAll('input,select').forEach(i => (i.oninput = upd)); upd();
  };
  D.halving = el => {
    const H = [{ y: 2012, r: 25 }, { y: 2016, r: 12.5 }, { y: 2020, r: 6.25 }, { y: 2024, r: 3.125 }, { y: 2028, r: 1.5625 }];
    el.innerHTML = `${title('Bitcoin halving timeline', 'bitcoin')}<svg class="full" viewBox="0 0 600 170">${H.map((h, k) => { const x = 60 + k * 120, bh = (h.r / 25) * 110; return `<g style="animation:viewIn .7s var(--ease) ${k * 0.15}s both"><rect x="${x - 24}" y="${130 - bh}" width="48" height="${bh}" rx="8" fill="var(--orange)" opacity="${1 - k * 0.15}"/><text x="${x}" y="${122 - bh}" text-anchor="middle" fill="var(--text)" font-size="12" font-weight="700">${h.r} BTC</text><text x="${x}" y="152" text-anchor="middle" fill="var(--text3)" font-size="12">${h.y}${h.y > 2026 ? ' (est.)' : ''}</text></g>`; }).join('')}</svg><p class="tiny">Block reward paid to miners halves roughly every 4 years → new supply shrinks. Max supply: 21 million BTC.</p>`;
  };
  D.custody = el => {
    el.innerHTML = `${title('Exchange vs self-custody wallet', 'lock')}<div class="grid g2"><div class="card"><div class="row"><div class="ico orange">${ICONS('globe')}</div><b>Exchange account</b></div><ul class="mt8" style="margin-left:18px;color:var(--text2);font-size:13.5px"><li>Easy, can trade instantly</li><li>Exchange holds your keys</li><li>Risk: hacks, freezes, bankruptcy (e.g. FTX 2022)</li></ul></div><div class="card"><div class="row"><div class="ico green">${ICONS('lock')}</div><b>Self-custody wallet</b></div><ul class="mt8" style="margin-left:18px;color:var(--text2);font-size:13.5px"><li>You hold the private keys / seed phrase</li><li>Nobody can freeze it</li><li>Risk: lose the seed phrase = lose everything</li></ul></div></div><div class="key-box warn">${ICONS('warn')}<p>Never type your seed phrase into any website or app, and never share it. No real support agent will ever ask for it.</p></div>`;
  };

  D._chart = chartDemo; D._title = title;
  return D;
})();
