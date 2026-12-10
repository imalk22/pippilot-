/* Demos for the Advanced Analysis module */
(() => {
  const D = Demos, chartDemo = D._chart, title = D._title;
  const css = n => getComputedStyle(document.body).getPropertyValue(n).trim();

  D.mtf = el => {
    el.innerHTML = `${title('Same market, three timeframes', 'layers')}<div class="grid g3">${['M15', 'H1', 'H4'].map(t => `<div><div class="row between"><b>${t}</b><span class="tag" id="t-${t}"></span></div><div class="chart-wrap mt8" style="height:220px" id="c-${t}"></div></div>`).join('')}</div><p class="tiny mt12">Each H1 candle = 4 M15 candles, each H4 = 16. Lines: EMA fast (yellow) & slow (orange). A pro looks right-to-left: H4 for direction, H1 for structure, M15 for the entry.</p>`;
    const meta = MARKETS.forex[0], { candles } = generateCandles(meta, 1600, 57), tr = mtfTrend(candles), chs = [];
    const sets = { M15: candles.slice(-260), H1: aggregate(candles, 4).slice(-200), H4: aggregate(candles, 16) };
    Object.entries(sets).forEach(([k, c]) => {
      const ch = new CandleChart(el.querySelector('#c-' + k), { overlays: ['ema21', 'ema50'], count: Math.min(90, c.length), legend: false, static: true, interactive: false });
      ch.setData(c, meta); chs.push(ch);
      const x = buildCtx(c), i = c.length - 1, v = k === 'M15' ? (x.ema21[i] > x.ema50[i] ? 1 : -1) : tr[k][candles.length - 1];
      const t = el.querySelector('#t-' + k); t.textContent = v > 0 ? '▲ Uptrend' : v < 0 ? '▼ Downtrend' : '■ Flat'; t.className = 'tag ' + (v > 0 ? 'green' : v < 0 ? 'red' : '');
    });
    return () => chs.forEach(c => c.destroy());
  };
  D.structure = el => chartDemo(el, { seed: 61, n: 320, count: 160, overlays: ['struct', 'ema50'], note: 'BOS = break of structure (trend continues). CHoCH = change of character (first break against the old trend → possible reversal). Dashed lines start at the swing that got broken.' }).cleanup;
  D.fib = el => chartDemo(el, { seed: 72, n: 320, count: 150, overlays: ['fib', 'ema50'], note: 'Levels are drawn from the start of the current impulse to its extreme. Yellow band = 38.2%–61.8% "golden zone" where pullbacks often stall.' }).cleanup;
  D.ichimoku = el => chartDemo(el, { seed: 84, n: 320, count: 150, overlays: ['ichi'], note: 'Teal = Tenkan (9), orange = Kijun (26). Green cloud = bullish, red cloud = bearish. Price above the cloud = uptrend; inside = no-trade zone.' }).cleanup;
  D.supertrend = el => chartDemo(el, { seed: 95, n: 320, count: 150, overlays: ['st'], note: 'Green line under price = uptrend, red line above = downtrend. The line also works as a trailing stop.' }).cleanup;
  D.divergence = el => {
    const r = chartDemo(el, { seed: 12, n: 360, count: 180, sub: 'rsi', overlays: ['ema50'], height: 380, note: 'Markers show where a divergence was confirmed: price made a new extreme but RSI did not follow.' });
    const x = buildCtx(r.candles);
    r.ch.markers = x.div.map((d, i) => (d && x.div[i - 1] !== d ? { t: r.candles[i].t, side: d === 'bull' ? 'buy' : 'sell', label: 'DIV' } : null)).filter(Boolean);
    r.ch.draw();
    return r.cleanup;
  };
  D.calibration = el => {
    el.innerHTML = `${title('Experiment: do high-confidence trades really win more?', 'flask')}<p class="tiny">Runs the Smart bot over 4 data sets × 2 pairs (≈24,000 candles) with the filter OFF, then groups every trade by the confidence the final check gave it.</p><button class="btn primary sm mt12" id="go">${ICONS('play')} Run experiment</button><div id="out" class="mt16"></div>`;
    el.querySelector('#go').onclick = () => {
      el.querySelector('#out').innerHTML = '<div class="empty">Crunching…</div>';
      setTimeout(() => {
        const B = {}; let off = { n: 0, net: 0 }, on = { n: 0, net: 0 };
        for (const seed of [11, 22, 33, 44]) for (const meta of [MARKETS.forex[0], MARKETS.forex[1]]) {
          const { candles } = generateCandles(meta, 3000, seed);
          const a = backtest(candles, meta, 'smart', { calib: true }), b = backtest(candles, meta, 'smart', { minConf: 75 });
          off.n += a.n; off.net += a.netPct; on.n += b.n; on.net += b.netPct;
          a.calib.forEach(c => { B[c.label] ??= { n: 0, w: 0, r: 0 }; B[c.label].n += c.n; B[c.label].w += c.n ? (c.wr / 100) * c.n : 0; B[c.label].r += c.n ? c.avgR * c.n : 0; });
        }
        el.querySelector('#out').innerHTML = Object.entries(B).map(([k, v]) => `<div class="bar-vote" style="grid-template-columns:130px 1fr 140px"><span>${k}</span><div class="track" style="overflow:hidden"><div class="fill" style="left:0;width:0;background:var(--accent)" data-w="${v.n ? (v.w / v.n) * 100 : 0}"></div><div style="position:absolute;top:0;bottom:0;left:33.3%;width:2px;background:var(--orange)"></div></div><span class="tiny mono">${v.n ? `${((v.w / v.n) * 100).toFixed(0)}% win · ${v.n} trades` : '—'}</span></div>`).join('')
          + `<div class="readout"><div><small>Filter OFF</small><b>${off.n} trades · ${(off.net / 8).toFixed(1)}%/set</b></div><div><small>Filter 75%</small><b>${on.n} trades · ${(on.net / 8).toFixed(1)}%/set</b></div></div>
          <p class="tiny mt12">Orange line = break-even win rate at 1:2. Read it honestly: the filter mostly <b>removes trades</b> (less risk, smaller drawdowns). If the high-confidence rows aren't clearly better, confidence is a <b>quality score, not a guarantee</b>. Try the same test on real Binance data in the Backtest lab.</p>`;
        requestAnimationFrame(() => el.querySelectorAll('.fill').forEach(f => (f.style.width = f.dataset.w + '%')));
      }, 50);
    };
  };
})();
