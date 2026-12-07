/**
 * Zero-framework HTML5 Canvas 2D animation engine combining:
 * - Algorithms.live crisp light editorial bars & telemetry
 * - Playing-card 3D cosine flip & arcing animations (Alpro 14)
 * - VisuAlgo-style synchronized step beats & timeline scrubber
 */

export const COLORS = {
  bg: '#FFFFFF',
  surface: '#F8FAFC',
  grid: 'rgba(17, 24, 39, 0.04)',
  axis: '#CBD5E1',
  ink: '#111827',
  muted: '#6B7280',
  barNeutral: '#D4D4D8',
  emerald: '#10B981',
  emeraldDark: '#047857',
  amber: '#F59E0B',
  amberDark: '#B45309',
  blue: '#2563EB',
  rose: '#EF4444',
  lavender: '#7C3AED',
  cardIvory: '#FFFFFF',
  cardBorder: '#CBD5E1',
  cardBack: '#0F4C4C',
  cardBackStroke: 'rgba(204, 251, 241, 0.34)',
  suitBlack: '#111827',
  suitRed: '#DC2626'
};

export function clamp01(v) {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function easeInOutCubic(t) {
  const x = clamp01(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

export function easeOutExpo(t) {
  const x = clamp01(t);
  return x === 1 ? 1 : 1 - Math.pow(2, -10 * x);
}

export function easeOutBack(t) {
  const x = clamp01(t);
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}

export function seg(t, start, end) {
  if (end <= start) return t >= end ? 1 : 0;
  return clamp01((t - start) / (end - start));
}

export function prefersReducedMotion() {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

export function drawRoundedRect(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

export function drawStageBackground(ctx, w, h, watermark = '') {
  ctx.fillStyle = COLORS.bg;
  ctx.fillRect(0, 0, w, h);

  const step = Math.max(28, Math.round(w / 22));
  ctx.strokeStyle = COLORS.grid;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = step; x < w; x += step) {
    ctx.moveTo(x + 0.5, 0);
    ctx.lineTo(x + 0.5, h);
  }
  for (let y = step; y < h; y += step) {
    ctx.moveTo(0, y + 0.5);
    ctx.lineTo(w, y + 0.5);
  }
  ctx.stroke();

  if (watermark) {
    ctx.save();
    ctx.font = `600 ${Math.max(10, Math.round(w * 0.015))}px ui-monospace, SFMono-Regular, Menlo, monospace`;
    ctx.fillStyle = COLORS.muted;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'top';
    ctx.fillText(watermark, w - 10, 6);
    ctx.restore();
  }
}

export function drawMathText(ctx, text, x, y, opts = {}) {
  const {
    size = 16,
    color = COLORS.ink,
    italic = false,
    bold = false,
    serif = false,
    mono = false,
    align = 'center',
    baseline = 'middle',
    alpha = 1
  } = opts;

  if (alpha <= 0.01) return;
  ctx.save();
  ctx.globalAlpha = clamp01(alpha);
  const weight = bold ? '700 ' : '';
  const style = italic ? 'italic ' : '';
  const family = mono
    ? 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace'
    : serif
      ? 'Georgia, "Times New Roman", serif'
      : 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
  ctx.font = `${style}${weight}${size}px ${family}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = baseline;
  ctx.fillText(text, x, y);
  ctx.restore();
}

/**
 * Algorithms.live-style rounded-top vertical bar with optional top numeric label & [i] index.
 */
export function drawBar(ctx, cx, bottomY, bw, bh, opts = {}) {
  const {
    value = '',
    color = COLORS.barNeutral,
    alpha = 1,
    liftY = 0,
    indexLabel = null,
    sublabel = ''
  } = opts;
  if (alpha <= 0.01) return;

  const x = cx - bw / 2;
  const y = bottomY - bh + liftY;
  const rad = Math.min(7, bw * 0.25);

  ctx.save();
  ctx.globalAlpha = clamp01(alpha);

  ctx.beginPath();
  ctx.moveTo(x, bottomY + liftY);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.lineTo(x + bw - rad, y);
  ctx.quadraticCurveTo(x + bw, y, x + bw, y + rad);
  ctx.lineTo(x + bw, bottomY + liftY);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();

  if (value !== '' && value !== null && value !== undefined) {
    drawMathText(ctx, String(value), cx, y - 11, {
      size: Math.max(11, Math.min(14, Math.round(bw * 0.34))),
      color: COLORS.ink,
      bold: true,
      mono: true,
      alpha
    });
  }

  if (sublabel) {
    drawMathText(ctx, sublabel, cx, y - 24, {
      size: 10,
      color: COLORS.muted,
      mono: true,
      alpha
    });
  }

  if (indexLabel !== null && indexLabel !== undefined) {
    drawMathText(ctx, `[${indexLabel}]`, cx, bottomY + 13, {
      size: 11,
      color: COLORS.muted,
      mono: true,
      alpha
    });
  }

  ctx.restore();
}

/**
 * Draw a crisp light-surface playing card centered at (cx, cy) with 3D cosine flip.
 */
export function drawPlayingCard(ctx, cx, cy, cw, ch, opts = {}) {
  const {
    rank = '?',
    suit = '♠',
    sublabel = '',
    flipProgress = 1,
    alpha = 1,
    liftY = 0,
    scale = 1,
    accentColor = null,
    indexLabel = null
  } = opts;

  if (alpha <= 0.01) return;

  const fp = clamp01(flipProgress);
  const cosAngle = Math.cos(fp * Math.PI);
  const scaleX = Math.max(0.04, Math.abs(cosAngle)) * scale;
  const isFront = fp >= 0.5;
  const isRed = suit === '♥' || suit === '♦';
  const yCenter = cy + liftY;

  ctx.save();
  ctx.globalAlpha = clamp01(alpha);

  if (indexLabel !== null && indexLabel !== undefined) {
    drawMathText(ctx, `[${indexLabel}]`, cx, cy + ch / 2 + 13, {
      size: Math.max(10, Math.round(cw * 0.18)),
      color: COLORS.muted,
      mono: true,
      alpha
    });
  }

  ctx.translate(cx, yCenter);
  ctx.scale(scaleX, scale);

  const x = -cw / 2;
  const y = -ch / 2;
  const radius = Math.max(5, cw * 0.12);

  ctx.save();
  ctx.shadowColor = 'rgba(17, 24, 39, 0.14)';
  ctx.shadowBlur = liftY < -4 ? 14 : 7;
  ctx.shadowOffsetY = liftY < -4 ? 8 : 3;
  drawRoundedRect(ctx, x, y, cw, ch, radius);
  ctx.fillStyle = isFront ? COLORS.cardIvory : COLORS.cardBack;
  ctx.fill();
  ctx.restore();

  drawRoundedRect(ctx, x, y, cw, ch, radius);
  ctx.save();
  ctx.clip();

  if (!isFront) {
    ctx.fillStyle = COLORS.cardBack;
    ctx.fillRect(x, y, cw, ch);

    ctx.strokeStyle = COLORS.cardBackStroke;
    ctx.lineWidth = 1;
    const step = Math.max(8, cw * 0.2);
    ctx.beginPath();
    for (let d = -ch; d < cw + ch; d += step) {
      ctx.moveTo(x + d, y);
      ctx.lineTo(x + d + ch, y + ch);
      ctx.moveTo(x + d + ch, y);
      ctx.lineTo(x + d, y + ch);
    }
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, cw * 0.22, 0, Math.PI * 2);
    ctx.fillStyle = '#0B3535';
    ctx.fill();
    ctx.strokeStyle = '#CCFBF1';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    drawMathText(ctx, '?', 0, 1, {
      size: Math.max(11, Math.round(cw * 0.24)),
      color: '#CCFBF1',
      bold: true,
      serif: true
    });
  } else {
    ctx.fillStyle = COLORS.cardIvory;
    ctx.fillRect(x, y, cw, ch);

    const suitInk = isRed ? COLORS.suitRed : COLORS.suitBlack;
    const cornerSize = Math.max(10, Math.round(cw * 0.22));
    const padX = Math.max(4, cw * 0.1);
    const padY = Math.max(4, ch * 0.08);

    drawMathText(ctx, rank, x + padX, y + padY + cornerSize * 0.35, {
      size: cornerSize,
      color: suitInk,
      bold: true,
      align: 'left'
    });
    drawMathText(ctx, suit, x + padX, y + padY + cornerSize * 1.12, {
      size: Math.max(9, Math.round(cornerSize * 0.78)),
      color: suitInk,
      align: 'left'
    });

    ctx.save();
    ctx.rotate(Math.PI);
    drawMathText(ctx, rank, x + padX, y + padY + cornerSize * 0.35, {
      size: cornerSize,
      color: suitInk,
      bold: true,
      align: 'left'
    });
    ctx.restore();

    const suitSize = Math.max(15, Math.round(cw * (sublabel ? 0.35 : 0.42)));
    drawMathText(ctx, suit, 0, sublabel ? -ch * 0.06 : 2, {
      size: suitSize,
      color: suitInk
    });

    if (sublabel) {
      const pillW = cw * 0.78;
      const pillH = Math.max(12, ch * 0.16);
      drawRoundedRect(ctx, -pillW / 2, ch * 0.16, pillW, pillH, 4);
      ctx.fillStyle = '#F1F5F9';
      ctx.fill();
      drawMathText(ctx, sublabel, 0, ch * 0.16 + pillH / 2 + 0.5, {
        size: Math.max(8, Math.round(cw * 0.15)),
        color: '#111827',
        bold: true,
        mono: true
      });
    }
  }
  ctx.restore();

  drawRoundedRect(ctx, x, y, cw, ch, radius);
  ctx.lineWidth = accentColor ? 2.5 : 1.2;
  ctx.strokeStyle = accentColor || (isFront ? COLORS.cardBorder : '#0F4C4C');
  ctx.stroke();

  ctx.restore();
}

export function drawPointer(ctx, x, y, label, color, pointingUp = true, alpha = 1) {
  if (alpha <= 0.01 || !label) return;
  ctx.save();
  ctx.globalAlpha = clamp01(alpha);
  ctx.fillStyle = color;

  const dir = pointingUp ? 1 : -1;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x - 5.5, y + 7.5 * dir);
  ctx.lineTo(x + 5.5, y + 7.5 * dir);
  ctx.closePath();
  ctx.fill();

  drawMathText(ctx, label, x, y + 17 * dir, {
    size: 11,
    color,
    bold: true,
    mono: true,
    alpha
  });
  ctx.restore();
}

export function drawCurlyBrace(ctx, x1, x2, y, label = '', color = COLORS.blue, progress = 1) {
  const p = clamp01(progress);
  if (p <= 0.01 || x2 <= x1 + 4) return;
  const midX = (x1 + x2) / 2;
  const depth = 10;

  ctx.save();
  ctx.globalAlpha = p;
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.7;
  ctx.beginPath();
  ctx.moveTo(x1, y);
  ctx.quadraticCurveTo(x1, y + depth * 0.75, x1 + 8, y + depth * 0.75);
  ctx.lineTo(midX - 7, y + depth * 0.75);
  ctx.quadraticCurveTo(midX, y + depth * 0.75, midX, y + depth * 1.4);
  ctx.quadraticCurveTo(midX, y + depth * 0.75, midX + 7, y + depth * 0.75);
  ctx.lineTo(x2 - 8, y + depth * 0.75);
  ctx.quadraticCurveTo(x2, y + depth * 0.75, x2, y);
  ctx.stroke();

  if (label) {
    drawMathText(ctx, label, midX, y + depth + 15, {
      size: 12,
      color,
      mono: true,
      bold: true,
      alpha: p
    });
  }
  ctx.restore();
}

export function drawArrow(ctx, x1, y1, x2, y2, color = COLORS.amber, progress = 1, curveLift = -26) {
  const p = clamp01(progress);
  if (p <= 0.02) return;

  const cx = (x1 + x2) / 2;
  const cy = (y1 + y2) / 2 + curveLift;

  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 2.1;
  ctx.lineCap = 'round';

  const steps = Math.max(8, Math.round(24 * p));
  ctx.beginPath();
  for (let i = 0; i <= steps; i += 1) {
    const t = (i / steps) * p;
    const mt = 1 - t;
    const px = mt * mt * x1 + 2 * mt * t * cx + t * t * x2;
    const py = mt * mt * y1 + 2 * mt * t * cy + t * t * y2;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.stroke();

  const t = p;
  const mt = 1 - t;
  const tipX = mt * mt * x1 + 2 * mt * t * cx + t * t * x2;
  const tipY = mt * mt * y1 + 2 * mt * t * cy + t * t * y2;
  const dx = 2 * mt * (cx - x1) + 2 * t * (x2 - cx);
  const dy = 2 * mt * (cy - y1) + 2 * t * (y2 - cy);
  const ang = Math.atan2(dy, dx);

  ctx.translate(tipX, tipY);
  ctx.rotate(ang);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(-8.5, -4);
  ctx.lineTo(-8.5, 4);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function el(tag, attrs = {}, children = []) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'className') node.className = v;
    else if (k === 'textContent') node.textContent = v;
    else if (k.startsWith('on') && typeof v === 'function') {
      node.addEventListener(k.slice(2).toLowerCase(), v);
    } else if (v !== null && v !== undefined) {
      node.setAttribute(k, String(v));
    }
  }
  for (const child of Array.isArray(children) ? children : [children]) {
    if (child !== null && child !== undefined) {
      node.appendChild(typeof child === 'string' ? document.createTextNode(child) : child);
    }
  }
  return node;
}

/**
 * Unified CinemaPlayer supporting both full Studio mode (VisuAlgo transport + scrubber)
 * and compact Hero Live Widget mode (Algorithms.live right-card style).
 */
export class CinemaPlayer {
  constructor(hostEl, options = {}) {
    this.hostEl = hostEl;
    this.compact = Boolean(options.compact);
    this.loop = Boolean(options.loop);
    this.onBeatChange = options.onBeatChange || null;
    this.onCanvasReady = options.onCanvasReady || null;
    this.timeline = null;
    this.currentTime = 0;
    this.isPlaying = false;
    this.speed = 1;
    this.lastFrameTs = null;
    this.rafId = null;
    this.lastBeatIdx = -1;
    this.width = 640;
    this.height = 360;

    this._buildDom();
    this._bindEvents();
  }

  _buildDom() {
    this.stageEl = el('div', { className: this.compact ? '' : 'cinema-stage' });
    this.canvas = el('canvas', { className: 'cinema-canvas' });
    this.ctx = this.canvas.getContext('2d');

    if (this.compact) {
      this.stageEl.appendChild(this.canvas);
      this.hostEl.appendChild(this.stageEl);
      return;
    }

    this.captionEl = el('div', { className: 'cinema-caption', textContent: '' });

    this.scrubber = el('input', {
      type: 'range',
      className: 'cinema-scrubber',
      min: '0',
      max: '1',
      step: '0.02',
      value: '0',
      'aria-label': 'Timeline animasi'
    });
    this.scrubber.addEventListener('input', () => {
      this.pause();
      this.seek(Number(this.scrubber.value));
    });

    this.transportEl = el('div', { className: 'cinema-transport' });
    this.startBtn = el('button', {
      type: 'button',
      className: 'btn btn--sm',
      'aria-label': 'Ke awal',
      textContent: '|<',
      onClick: () => {
        this.pause();
        this.seek(0);
      }
    });
    this.prevBeatBtn = el('button', {
      type: 'button',
      className: 'btn btn--sm',
      'aria-label': 'Tahap sebelumnya',
      textContent: '◀',
      onClick: () => this.stepBeat(-1)
    });
    this.playBtn = el('button', {
      type: 'button',
      className: 'btn btn--primary btn--sm',
      textContent: 'Putar',
      onClick: () => this.togglePlay()
    });
    this.nextBeatBtn = el('button', {
      type: 'button',
      className: 'btn btn--sm',
      'aria-label': 'Tahap berikutnya',
      textContent: '▶',
      onClick: () => this.stepBeat(1)
    });
    this.endBtn = el('button', {
      type: 'button',
      className: 'btn btn--sm',
      'aria-label': 'Ke akhir',
      textContent: '>|',
      onClick: () => {
        if (!this.timeline) return;
        this.pause();
        this.seek(this.timeline.duration);
      }
    });

    this.speedSelect = el(
      'select',
      { className: 'studio-select', 'aria-label': 'Kecepatan' },
      [
        el('option', { value: '0.6', textContent: '0.6× Pelan' }),
        el('option', { value: '1', textContent: '1× Normal' }),
        el('option', { value: '1.6', textContent: '1.6× Cepat' })
      ]
    );
    this.speedSelect.value = '1';
    this.speedSelect.addEventListener('change', () => {
      this.speed = Number(this.speedSelect.value) || 1;
    });

    this.timeEl = el('span', { className: 'cinema-time', textContent: '0.0s / 0.0s' });

    this.transportEl.append(
      this.startBtn,
      this.prevBeatBtn,
      this.playBtn,
      this.nextBeatBtn,
      this.endBtn,
      this.speedSelect,
      this.timeEl
    );

    this.stageEl.append(this.canvas, this.scrubber, this.transportEl, this.captionEl);
    this.hostEl.appendChild(this.stageEl);
  }

  _bindEvents() {
    this._resizeObserver = new ResizeObserver(() => this._resizeCanvas());
    this._resizeObserver.observe(this.hostEl);
    this._resizeCanvas();

    this._onVisibility = () => {
      if (document.visibilityState === 'hidden') this.pause();
    };
    document.addEventListener('visibilitychange', this._onVisibility);
  }

  _resizeCanvas() {
    const rect = this.stageEl.getBoundingClientRect();
    const pad = this.compact ? 0 : 20;
    const cssW = Math.max(260, Math.floor(rect.width - pad));
    const isCompactViewport = cssW < 460;
    const cssH = this.compact
      ? (isCompactViewport ? Math.round(cssW * 0.62) : Math.round(cssW * 0.5))
      : (isCompactViewport ? Math.round(cssW * 0.78) : Math.round(cssW * 0.56));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.width = cssW;
    this.height = cssH;
    this.canvas.style.width = `${cssW}px`;
    this.canvas.style.height = `${cssH}px`;
    this.canvas.width = Math.round(cssW * dpr);
    this.canvas.height = Math.round(cssH * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.renderFrame();
  }

  setTimeline(timeline, autoPlay = true) {
    this.pause();
    this.timeline = timeline;
    if (this.scrubber) {
      this.scrubber.max = String(Math.max(0.1, timeline.duration));
    }
    this.lastBeatIdx = -1;

    if (prefersReducedMotion() || !autoPlay) {
      const initialStop =
        timeline.beats && timeline.beats.length > 1 ? timeline.beats[1].end - 0.05 : 0;
      this.seek(Math.min(timeline.duration, initialStop));
    } else {
      this.seek(0);
      this.play();
    }
  }

  seek(timeSec) {
    if (!this.timeline) return;
    this.currentTime = Math.max(0, Math.min(this.timeline.duration, timeSec));
    if (this.scrubber) this.scrubber.value = String(this.currentTime);
    this.renderFrame();
  }

  stepBeat(delta) {
    if (!this.timeline || !this.timeline.beats || this.timeline.beats.length === 0) return;
    this.pause();
    const beats = this.timeline.beats;
    let curIdx = 0;
    for (let i = 0; i < beats.length; i += 1) {
      if (this.currentTime >= beats[i].start - 0.05) curIdx = i;
    }
    const targetIdx = Math.max(0, Math.min(beats.length - 1, curIdx + delta));
    this.seek(Math.max(beats[targetIdx].start, beats[targetIdx].end - 0.05));
  }

  play() {
    if (!this.timeline || this.isPlaying) return;
    if (this.currentTime >= this.timeline.duration - 0.02) {
      this.currentTime = 0;
    }
    this.isPlaying = true;
    if (this.playBtn) this.playBtn.textContent = 'Jeda';
    this.lastFrameTs = null;
    this.rafId = requestAnimationFrame((ts) => this._tick(ts));
  }

  pause() {
    this.isPlaying = false;
    if (this.playBtn) this.playBtn.textContent = 'Putar';
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  togglePlay() {
    if (this.isPlaying) this.pause();
    else this.play();
  }

  destroy() {
    this.pause();
    if (this._resizeObserver) this._resizeObserver.disconnect();
    document.removeEventListener('visibilitychange', this._onVisibility);
  }

  _tick(ts) {
    if (!this.isPlaying || !document.body.contains(this.canvas)) {
      this.pause();
      return;
    }
    if (this.lastFrameTs === null) this.lastFrameTs = ts;
    const dt = Math.min(0.1, (ts - this.lastFrameTs) / 1000) * this.speed;
    this.lastFrameTs = ts;
    this.currentTime += dt;

    if (this.currentTime >= this.timeline.duration) {
      if (this.loop) {
        this.currentTime = 0;
      } else {
        this.currentTime = this.timeline.duration;
        if (this.scrubber) this.scrubber.value = String(this.currentTime);
        this.renderFrame();
        this.pause();
        return;
      }
    }

    if (this.scrubber) this.scrubber.value = String(this.currentTime);
    this.renderFrame();
    this.rafId = requestAnimationFrame((nextTs) => this._tick(nextTs));
  }

  renderFrame() {
    if (!this.timeline || !this.ctx) return;
    const t = this.currentTime;
    this.timeline.render(this.ctx, this.width, this.height, t);
    if (this.timeEl) {
      this.timeEl.textContent = `${t.toFixed(1)}s / ${this.timeline.duration.toFixed(1)}s`;
    }

    const beats = this.timeline.beats || [];
    let beatIdx = 0;
    for (let i = 0; i < beats.length; i += 1) {
      if (t >= beats[i].start) beatIdx = i;
    }
    const activeBeat = beats[beatIdx];
    if (activeBeat) {
      if (this.captionEl) this.captionEl.textContent = activeBeat.caption;
      if (beatIdx !== this.lastBeatIdx) {
        this.lastBeatIdx = beatIdx;
        if (this.onBeatChange) this.onBeatChange(activeBeat, beatIdx);
      }
    }
  }
}
