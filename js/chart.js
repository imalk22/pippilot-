/* ============================================================
   Canvas candlestick chart — overlays, markers, levels,
   sub-pane (RSI / MACD / Stoch), zoom (wheel) & pan (drag)
   ============================================================ */
class CandleChart {
  constructor(el, opts = {}) {
    this.el = el;
    this.opts = Object.assign({ overlays: [], sub: null, count: 110, legend: true, interactive: true }, opts);
    this.canvas = document.createElement('canvas');
    el.appendChild(this.canvas);
    if (this.opts.legend) { this.legend = document.createElement('div'); this.legend.className = 'chart-legend'; el.appendChild(this.legend); }
    this.ctx2 = this.canvas.getContext('2d');
    this.candles = []; this.markers = []; this.hlines = []; this.zones = [];
    this.offset = 0; this.count = this.opts.count; this.hover = null; this.limit = null;
    this.ro = new ResizeObserver(() => this.resize()); this.ro.observe(el);
    if (this.opts.interactive) this.bind();
    this.resize();
  }
  destroy() { this.ro.disconnect(); this.dead = true; }
  bind() {
    const c = this.canvas;
    c.addEventListener('wheel', e => { e.preventDefault(); this.count = Math.max(30, Math.min(400, Math.round(this.count * (e.deltaY > 0 ? 1.12 : 0.89)))); this.draw(); }, { passive: false });
    let drag = null;
    c.addEventListener('pointerdown', e => { drag = { x: e.clientX, off: this.offset }; c.setPointerCapture(e.pointerId); });
    c.addEventListener('pointermove', e => {
      const r = c.getBoundingClientRect();
      this.hover = { x: e.clientX - r.left, y: e.clientY - r.top };
      if (drag) { const per = (this.w - 64) / this.count; this.offset = Math.max(0, Math.min(this.data().length - 30, drag.off + Math.round((e.clientX - drag.x) / per))); }
      this.draw();
    });
    c.addEventListener('pointerup', () => (drag = null));
    c.addEventListener('pointerleave', () => { this.hover = null; drag = null; this.draw(); });
    c.addEventListener('dblclick', () => { this.offset = 0; this.count = this.opts.count; this.draw(); });
  }
  resize() {
    const r = this.el.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
    this.w = r.width; this.h = r.height;
    this.canvas.width = r.width * dpr; this.canvas.height = r.height * dpr;
    this.ctx2.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.draw();
  }
  setData(candles, meta) {
    this.candles = candles; this.meta = meta;
    this.ind = candles.length > 30 ? buildCtx(candles) : null;
    this._lv = null;
    this.draw();
  }
  data() { return this.limit != null ? this.candles.slice(0, this.limit) : this.candles; }
  set(k, v) { this[k] = v; this._lv = null; this.draw(); }
  colors() {
    const s = getComputedStyle(document.body);
    const g = n => s.getPropertyValue(n).trim();
    return { up: g('--green'), down: g('--red'), text: g('--text3'), text2: g('--text2'), grid: document.body.classList.contains('light') ? 'rgba(0,0,0,0.05)' : 'rgba(255,255,255,0.045)', accent: g('--accent'), purple: g('--purple'), orange: g('--orange'), teal: g('--teal'), yellow: g('--yellow'), bg: g('--card-solid') };
  }
  draw() {
    if (this.dead || this.raf) return;
    this.raf = requestAnimationFrame(() => { this.raf = null; this._draw(); });
  }
  _draw() {
    const g = this.ctx2, W = this.w, H = this.h; if (!W) return;
    g.clearRect(0, 0, W, H);
    const all = this.data(); if (!all.length) return;
    const col = this.colors();
    const axisW = 64, axisH = 22;
    const subH = this.opts.sub ? Math.round((H - axisH) * 0.24) : 0;
    const mainH = H - axisH - subH - (subH ? 8 : 0);
    const end = all.length - this.offset, start = Math.max(0, end - this.count);
    const vis = all.slice(start, end);
    const per = (W - axisW) / this.count, bw = Math.max(1, per * 0.68);
    const xOf = k => (k - start) * per + per / 2 + (this.count - vis.length) * per;
    // y range
    let hi = -Infinity, lo = Infinity;
    vis.forEach(b => { hi = Math.max(hi, b.h); lo = Math.min(lo, b.l); });
    const ov = this.opts.overlays, I = this.ind;
    const ovLines = [];
    if (I) {
      const add = (arr, color, w = 1.4, dash = null) => ovLines.push({ arr, color, w, dash });
      if (ov.includes('ema9')) add(I.ema9, col.teal);
      if (ov.includes('ema21')) add(I.ema21, col.yellow);
      if (ov.includes('ema50')) add(I.ema50, col.orange);
      if (ov.includes('ema200')) add(I.ema200, col.purple, 1.8);
      if (ov.includes('bb')) { add(I.bb.up, col.accent, 1, [4, 4]); add(I.bb.mid, col.accent, 1); add(I.bb.lo, col.accent, 1, [4, 4]); }
      if (ov.includes('don')) { add(I.don.hi, col.up, 1.2, [6, 4]); add(I.don.lo, col.down, 1.2, [6, 4]); }
      if (ov.includes('ichi') && I.ichi) { add(I.ichi.tenkan, col.teal, 1.1); add(I.ichi.kijun, col.orange, 1.3); add(I.ichi.a, col.up + 'aa', 1); add(I.ichi.b, col.down + 'aa', 1); }
      if (ov.includes('st') && I.st) for (let k = start; k < end; k++) if (I.st.line[k] != null) { hi = Math.max(hi, I.st.line[k]); lo = Math.min(lo, I.st.line[k]); }
      ovLines.forEach(o => { for (let k = start; k < end; k++) if (o.arr[k] != null) { hi = Math.max(hi, o.arr[k]); lo = Math.min(lo, o.arr[k]); } });
    }
    this.hlines.forEach(l => { if (l.fit) { hi = Math.max(hi, l.price); lo = Math.min(lo, l.price); } });
    const pad = (hi - lo) * 0.08 || hi * 0.001; hi += pad; lo -= pad;
    const yOf = p => 8 + (1 - (p - lo) / (hi - lo)) * (mainH - 16);
    const pOfY = y => lo + (1 - (y - 8) / (mainH - 16)) * (hi - lo);
    const digits = this.meta?.digits ?? 2;
    const fp = p => p.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits });

    // grid + price axis
    g.font = '11px ' + getComputedStyle(document.body).getPropertyValue('--mono');
    g.textBaseline = 'middle';
    for (let k = 0; k <= 5; k++) {
      const y = 8 + (k / 5) * (mainH - 16);
      g.strokeStyle = col.grid; g.lineWidth = 1; g.beginPath(); g.moveTo(0, y); g.lineTo(W - axisW, y); g.stroke();
      g.fillStyle = col.text; g.textAlign = 'left'; g.fillText(fp(pOfY(y)), W - axisW + 8, y);
    }
    // time axis
    g.textAlign = 'center';
    const stepT = Math.max(1, Math.round(90 / per));
    for (let k = start; k < end; k += stepT) {
      const x = xOf(k); const d = new Date(all[k].t);
      g.strokeStyle = col.grid; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, mainH); g.stroke();
      g.fillStyle = col.text; g.fillText(d.getHours().toString().padStart(2, '0') + ':' + d.getMinutes().toString().padStart(2, '0'), x, H - axisH / 2);
    }
    // zones (support/resistance bands)
    if (ov.includes('levels') && !this._lv && all.length > 50 && I) this._lv = levelsAt(all, I.atr, all.length - 1);
    const lv = ov.includes('levels') ? this._lv : null;
    if (lv) {
      const a = I.atr[all.length - 1] * 0.3;
      [...lv.supports.map(l => ({ ...l, c: col.up })), ...lv.resistances.map(l => ({ ...l, c: col.down }))].forEach(l => {
        const y1 = yOf(l.p + a), y2 = yOf(l.p - a);
        g.fillStyle = l.c + '22'; g.fillRect(0, y1, W - axisW, y2 - y1);
        g.strokeStyle = l.c + '88'; g.setLineDash([5, 5]); g.beginPath(); g.moveTo(0, yOf(l.p)); g.lineTo(W - axisW, yOf(l.p)); g.stroke(); g.setLineDash([]);
      });
    }
    // Ichimoku cloud fill
    if (ov.includes('ichi') && I?.ichi) {
      for (let k = start; k < end - 1; k++) {
        const a1 = I.ichi.a[k], b1 = I.ichi.b[k], a2 = I.ichi.a[k + 1], b2 = I.ichi.b[k + 1]; if (a1 == null || b1 == null || a2 == null || b2 == null) continue;
        g.fillStyle = (a1 >= b1 ? col.up : col.down) + '26'; g.beginPath(); g.moveTo(xOf(k), yOf(a1)); g.lineTo(xOf(k + 1), yOf(a2)); g.lineTo(xOf(k + 1), yOf(b2)); g.lineTo(xOf(k), yOf(b1)); g.closePath(); g.fill();
      }
    }
    // Fibonacci retracement of the current impulse
    if (ov.includes('fib') && I?.struct) {
      const L = all.length - 1, d = I.struct.fibDir[L], flo = I.struct.fibLo[L], fhi = I.struct.fibHi[L];
      if (d && flo != null && fhi != null) {
        const r = fhi - flo;
        const zy1 = yOf(d === 'bull' ? fhi - 0.382 * r : flo + 0.382 * r), zy2 = yOf(d === 'bull' ? fhi - 0.618 * r : flo + 0.618 * r);
        g.fillStyle = col.yellow + '1f'; g.fillRect(0, Math.min(zy1, zy2), W - axisW, Math.abs(zy2 - zy1));
        [0, 0.236, 0.382, 0.5, 0.618, 0.786, 1].forEach(f => {
          const p = d === 'bull' ? fhi - f * r : flo + f * r, y = yOf(p);
          g.strokeStyle = f === 0.5 || f === 0.618 ? col.yellow : col.text; g.globalAlpha = 0.7; g.setLineDash([4, 4]); g.beginPath(); g.moveTo(0, y); g.lineTo(W - axisW, y); g.stroke(); g.setLineDash([]); g.globalAlpha = 1;
          g.fillStyle = f === 0.5 || f === 0.618 ? col.yellow : col.text2; g.textAlign = 'left'; g.font = '600 10px ' + getComputedStyle(document.body).getPropertyValue('--font'); g.fillText(`${(f * 100).toFixed(1)}%`, 6, y - 7);
        });
        hi = hi; // levels already inside range in most cases
      }
    }
    this.zones.forEach(z => { const y1 = yOf(z.hi), y2 = yOf(z.lo); g.fillStyle = z.color; g.fillRect(z.fromX ?? 0, y1, W - axisW - (z.fromX ?? 0), y2 - y1); });

    // candles
    for (let k = start; k < end; k++) {
      const b = all[k], x = xOf(k), upC = b.c >= b.o;
      const c = upC ? col.up : col.down;
      g.strokeStyle = c; g.fillStyle = c; g.lineWidth = 1;
      g.beginPath(); g.moveTo(Math.round(x) + 0.5, yOf(b.h)); g.lineTo(Math.round(x) + 0.5, yOf(b.l)); g.stroke();
      const y1 = yOf(Math.max(b.o, b.c)), y2 = yOf(Math.min(b.o, b.c));
      g.globalAlpha = b.forming ? 0.75 : 1;
      g.beginPath(); g.roundRect ? g.roundRect(x - bw / 2, y1, bw, Math.max(1, y2 - y1), Math.min(2, bw / 4)) : g.rect(x - bw / 2, y1, bw, Math.max(1, y2 - y1)); g.fill();
      g.globalAlpha = 1;
    }
    // overlays
    ovLines.forEach(o => {
      g.strokeStyle = o.color; g.lineWidth = o.w; g.setLineDash(o.dash || []); g.beginPath(); let started = false;
      for (let k = start; k < end; k++) { const v = o.arr[k]; if (v == null) continue; const x = xOf(k), y = yOf(v); started ? g.lineTo(x, y) : g.moveTo(x, y); started = true; }
      g.stroke(); g.setLineDash([]);
    });
    // Supertrend line (green below price in uptrend, red above in downtrend)
    if (ov.includes('st') && I?.st) {
      g.lineWidth = 2;
      for (let k = Math.max(start, 1); k < end; k++) {
        const v0 = I.st.line[k - 1], v1 = I.st.line[k]; if (v0 == null || v1 == null || I.st.dir[k] !== I.st.dir[k - 1]) continue;
        g.strokeStyle = I.st.dir[k] === 1 ? col.up : col.down; g.beginPath(); g.moveTo(xOf(k - 1), yOf(v0)); g.lineTo(xOf(k), yOf(v1)); g.stroke();
      }
    }
    // Market structure breaks (BOS / CHoCH)
    if (ov.includes('struct') && I?.struct) {
      for (let k = start; k < end; k++) {
        const e = I.struct.event[k]; if (!e) continue;
        const src = e.dir === 'bull' ? I.struct.lastPH[k] : I.struct.lastPL[k];
        const x0 = src ? xOf(Math.max(start, src.i)) : xOf(k) - 40, y = yOf(e.level), c = e.dir === 'bull' ? col.up : col.down;
        g.strokeStyle = c; g.lineWidth = 1.2; g.setLineDash([3, 3]); g.beginPath(); g.moveTo(x0, y); g.lineTo(xOf(k), y); g.stroke(); g.setLineDash([]);
        g.fillStyle = c; g.font = '700 10px ' + getComputedStyle(document.body).getPropertyValue('--font'); g.textAlign = 'center';
        g.fillText(e.type, (x0 + xOf(k)) / 2, e.dir === 'bull' ? y - 5 : y + 12);
      }
    }
    // horizontal lines (entry / SL / TP)
    this.hlines.forEach(l => {
      const y = yOf(l.price); if (y < 0 || y > mainH) return;
      g.strokeStyle = l.color; g.lineWidth = 1.2; g.setLineDash(l.dash || [6, 4]);
      g.beginPath(); g.moveTo(l.fromX ?? 0, y); g.lineTo(W - axisW, y); g.stroke(); g.setLineDash([]);
      const label = l.label + ' ' + fp(l.price);
      g.font = '600 11px ' + getComputedStyle(document.body).getPropertyValue('--font');
      const tw = g.measureText(label).width + 12;
      g.fillStyle = l.color; g.beginPath(); g.roundRect ? g.roundRect(W - axisW - tw - 6, y - 9, tw, 18, 9) : g.rect(W - axisW - tw - 6, y - 9, tw, 18); g.fill();
      g.fillStyle = '#fff'; g.textAlign = 'left'; g.fillText(label, W - axisW - tw, y);
    });
    // markers
    const tIndex = new Map(); for (let k = start; k < end; k++) tIndex.set(all[k].t, k);
    this.markers.forEach(m => {
      const k = tIndex.get(m.t); if (k == null) return;
      const x = xOf(k), b = all[k], buy = m.side === 'buy';
      const y = buy ? yOf(b.l) + 14 : yOf(b.h) - 14;
      g.fillStyle = m.color || (buy ? col.up : col.down);
      g.beginPath();
      if (buy) { g.moveTo(x, y - 7); g.lineTo(x - 6, y + 4); g.lineTo(x + 6, y + 4); }
      else { g.moveTo(x, y + 7); g.lineTo(x - 6, y - 4); g.lineTo(x + 6, y - 4); }
      g.closePath(); g.fill();
      if (m.label) { g.font = '600 10px ' + getComputedStyle(document.body).getPropertyValue('--font'); g.textAlign = 'center'; g.fillText(m.label, x, buy ? y + 14 : y - 14); }
    });
    // last price tag
    const last = all[all.length - 1];
    if (this.offset === 0) {
      const y = yOf(last.c), c = last.c >= last.o ? col.up : col.down;
      g.strokeStyle = c; g.globalAlpha = 0.6; g.setLineDash([2, 3]); g.beginPath(); g.moveTo(0, y); g.lineTo(W - axisW, y); g.stroke(); g.setLineDash([]); g.globalAlpha = 1;
      g.fillStyle = c; g.beginPath(); g.roundRect ? g.roundRect(W - axisW + 2, y - 10, axisW - 4, 20, 6) : g.rect(W - axisW + 2, y - 10, axisW - 4, 20); g.fill();
      g.fillStyle = '#fff'; g.textAlign = 'left'; g.font = '600 11px ' + getComputedStyle(document.body).getPropertyValue('--mono');
      g.fillText(fp(last.c), W - axisW + 6, y);
      const lx = xOf(all.length - 1), t = (performance.now() / 600) % 1;
      g.fillStyle = c; g.globalAlpha = 1 - t; g.beginPath(); g.arc(lx, y, 3 + t * 9, 0, Math.PI * 2); g.fill(); g.globalAlpha = 1;
    }
    // sub pane
    if (subH && I) this.drawSub(g, start, end, xOf, W - axisW, mainH + 8, subH, col);
    // crosshair
    if (this.hover && this.hover.x < W - axisW) {
      const k = Math.min(end - 1, Math.max(start, Math.round(start + (this.hover.x - per / 2 - (this.count - vis.length) * per) / per)));
      const x = xOf(k);
      g.strokeStyle = col.text2; g.globalAlpha = 0.4; g.setLineDash([3, 3]); g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H - axisH); g.moveTo(0, this.hover.y); g.lineTo(W - axisW, this.hover.y); g.stroke(); g.setLineDash([]); g.globalAlpha = 1;
      if (this.hover.y < mainH) { g.fillStyle = col.text2; g.fillRect(W - axisW, this.hover.y - 9, axisW, 18); g.fillStyle = col.bg; g.textAlign = 'left'; g.fillText(fp(pOfY(this.hover.y)), W - axisW + 6, this.hover.y); }
      this.legendFor(all[k], k);
    } else this.legendFor(last, all.length - 1);
    if (this.offset === 0 && !this.opts.static) this.draw(); // keep pulse animating
  }
  drawSub(g, start, end, xOf, w, top, h, col) {
    const I = this.ind, type = this.opts.sub;
    g.strokeStyle = col.grid; g.strokeRect(0, top, w, h);
    let series = [], lo, hi, levels = [];
    if (type === 'rsi') { series = [{ arr: I.rsi, color: col.purple }]; lo = 0; hi = 100; levels = [30, 50, 70]; }
    if (type === 'stoch') { series = [{ arr: I.stoch.k, color: col.teal }, { arr: I.stoch.d, color: col.orange }]; lo = 0; hi = 100; levels = [20, 80]; }
    if (type === 'macd') {
      lo = Infinity; hi = -Infinity;
      for (let k = start; k < end; k++) [I.macd.macd[k], I.macd.signal[k], I.macd.hist[k]].forEach(v => { if (v != null) { lo = Math.min(lo, v); hi = Math.max(hi, v); } });
      const m = Math.max(Math.abs(lo), Math.abs(hi)) || 1; lo = -m; hi = m; levels = [0];
      series = [{ arr: I.macd.macd, color: col.accent }, { arr: I.macd.signal, color: col.orange }];
    }
    const y = v => top + 4 + (1 - (v - lo) / (hi - lo)) * (h - 8);
    if (type === 'rsi' || type === 'stoch') { const a = type === 'rsi' ? 70 : 80, b = type === 'rsi' ? 30 : 20; g.fillStyle = col.purple + '14'; g.fillRect(0, y(a), w, y(b) - y(a)); }
    levels.forEach(l => { g.strokeStyle = col.text + '66'; g.setLineDash([3, 3]); g.beginPath(); g.moveTo(0, y(l)); g.lineTo(w, y(l)); g.stroke(); g.setLineDash([]); g.fillStyle = col.text; g.textAlign = 'left'; g.fillText(String(l), w + 8, y(l)); });
    if (type === 'macd') {
      const per = w / this.count;
      for (let k = start; k < end; k++) { const v = I.macd.hist[k]; if (v == null) continue; g.fillStyle = (v >= 0 ? col.up : col.down) + '99'; g.fillRect(xOf(k) - per * 0.3, Math.min(y(0), y(v)), per * 0.6, Math.abs(y(v) - y(0))); }
    }
    series.forEach(s => { g.strokeStyle = s.color; g.lineWidth = 1.4; g.beginPath(); let st = false; for (let k = start; k < end; k++) { const v = s.arr[k]; if (v == null) continue; st ? g.lineTo(xOf(k), y(v)) : g.moveTo(xOf(k), y(v)); st = true; } g.stroke(); });
    g.fillStyle = col.text; g.textAlign = 'left'; g.fillText(type.toUpperCase(), 8, top + 12);
  }
  legendFor(b, k) {
    if (!this.legend || !b) return;
    const d = this.meta?.digits ?? 2, f = v => v.toFixed(d), I = this.ind;
    let extra = '';
    if (I) {
      const ov = this.opts.overlays;
      if (ov.includes('ema9') && I.ema9[k]) extra += ` <span style="color:var(--teal)">EMA9 ${f(I.ema9[k])}</span>`;
      if (ov.includes('ema21') && I.ema21[k]) extra += ` <span style="color:var(--yellow)">EMA21 ${f(I.ema21[k])}</span>`;
      if (ov.includes('ema50') && I.ema50[k]) extra += ` <span style="color:var(--orange)">EMA50 ${f(I.ema50[k])}</span>`;
      if (ov.includes('ema200') && I.ema200[k]) extra += ` <span style="color:var(--purple)">EMA200 ${f(I.ema200[k])}</span>`;
    }
    const html = `<span>O <b>${f(b.o)}</b></span><span>H <b>${f(b.h)}</b></span><span>L <b>${f(b.l)}</b></span><span>C <b class="${b.c >= b.o ? 'up' : 'down'}">${f(b.c)}</b></span>${extra}`;
    if (html !== this._lg) { this.legend.innerHTML = html; this._lg = html; }
  }
}

/** Tiny sparkline SVG */
function sparkline(values, w = 70, h = 26) {
  if (!values.length) return '';
  const lo = Math.min(...values), hi = Math.max(...values), up = values[values.length - 1] >= values[0];
  const pts = values.map((v, i) => `${(i / (values.length - 1)) * w},${h - 2 - ((v - lo) / (hi - lo || 1)) * (h - 4)}`).join(' ');
  return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><polyline fill="none" stroke="var(--${up ? 'green' : 'red'})" stroke-width="1.6" stroke-linejoin="round" points="${pts}"/></svg>`;
}

/** Equity curve SVG */
function equitySVG(series, w = 600, h = 180, colors = ['var(--accent)', 'var(--orange)']) {
  const all = series.flatMap(s => s.map(p => p.v));
  if (all.length < 2) return `<div class="empty">No trades yet — the curve appears after the first closed trade.</div>`;
  const lo = Math.min(...all), hi = Math.max(...all);
  const maxI = Math.max(...series.flatMap(s => s.map(p => p.i)), 1);
  const paths = series.map((s, si) => {
    if (s.length < 2) return '';
    const pts = s.map(p => `${(p.i / maxI) * w},${h - 10 - ((p.v - lo) / (hi - lo || 1)) * (h - 20)}`);
    const id = 'eg' + si + Math.random().toString(36).slice(2, 6);
    return `<defs><linearGradient id="${id}" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="${colors[si]}" stop-opacity=".28"/><stop offset="1" stop-color="${colors[si]}" stop-opacity="0"/></linearGradient></defs>
      <path d="M${pts[0].split(',')[0]},${h} L${pts.join(' L')} L${pts[pts.length - 1].split(',')[0]},${h} Z" fill="url(#${id})"/>
      <polyline points="${pts.join(' ')}" fill="none" stroke="${colors[si]}" stroke-width="2" stroke-linejoin="round" style="stroke-dasharray:3000;stroke-dashoffset:3000;animation:drawLine 1.6s var(--ease) forwards"/>`;
  }).join('');
  return `<svg class="full" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" style="width:100%;height:${h}px">${paths}</svg>`;
}
