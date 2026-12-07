/**
 * Zero-framework 3Blue1Brown-style HTML5 Canvas 2D animation engine.
 * Supports HiDPI scaling, 3D cosine card flips, Manim braces/arrows,
 * smooth requestAnimationFrame playback, speed control, and timeline scrubbing.
 */

export const COLORS = {
  bg: '#0B0E14',
  surface: '#131822',
  grid: 'rgba(88, 196, 221, 0.055)',
  axis: 'rgba(88, 196, 221, 0.14)',
  cyan: '#58C4DD',
  gold: '#F5D042',
  green: '#83C167',
  coral: '#FC6255',
  lavender: '#B189D6',
  ink: '#F1F5F9',
  muted: '#94A3B8',
  cardIvory: '#FAF8F2',
  cardBorder: '#D4CFC2',
  cardBack: '#144542',
  cardBackStroke: 'rgba(204, 251, 241, 0.28)',
  suitBlack: '#18181B',
  suitRed: '#C82829'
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

/**
 * Normalize time `t` within `[start, end]` into `[0, 1]`.
 */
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

/**
 * Draw 3B1B dark obsidian blackboard background + subtle coordinate grid.
 */
export function drawBlackboard(ctx, w, h, watermark = '') {
  ctx.fillStyle = COLORS.bg;
  ctx.fillRect(0, 0, w, h);

  // Subtle math coordinate grid
  const step = Math.max(28, Math.round(w / 24));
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
    ctx.font = `600 ${Math.max(10, Math.round(w * 0.014))}px ui-monospace, SFMono-Regular, Menlo, monospace`;
    ctx.fillStyle = 'rgba(148, 163, 184, 0.55)';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'top';
    ctx.fillText(watermark, w - 12, 8);
    ctx.restore();
  }
}

/**
 * Draw Manim-style text (uses Georgia serif for formulas, sans for captions).
 */
export function drawMathText(ctx, text, x, y, opts = {}) {
  const {
    size = 18,
    color = COLORS.ink,
    italic = false,
    bold = false,
    serif = true,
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
 * Draw a crisp 3D-flippable playing card centered at (cx, cy).
 * flipProgress: 0 = face-down back, 1 = face-up ivory front.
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

  // Index label stays un-flipped underneath card base
  if (indexLabel !== null && indexLabel !== undefined) {
    drawMathText(ctx, `[${indexLabel}]`, cx, cy + ch / 2 + 14, {
      size: Math.max(10, Math.round(cw * 0.19)),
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

  // Soft elevation shadow
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
  ctx.shadowBlur = liftY < -4 ? 18 : 10;
  ctx.shadowOffsetY = liftY < -4 ? 10 : 4;
  drawRoundedRect(ctx, x, y, cw, ch, radius);
  ctx.fillStyle = isFront ? COLORS.cardIvory : COLORS.cardBack;
  ctx.fill();
  ctx.restore();

  // Face interior
  drawRoundedRect(ctx, x, y, cw, ch, radius);
  ctx.save();
  ctx.clip();

  if (!isFront) {
    // Card back: deep teal + fine geometric lattice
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

    // Inner medallion
    ctx.beginPath();
    ctx.arc(0, 0, cw * 0.22, 0, Math.PI * 2);
    ctx.fillStyle = '#0B2F2D';
    ctx.fill();
    ctx.strokeStyle = '#CCFBF1';
    ctx.lineWidth = 1.3;
    ctx.stroke();

    drawMathText(ctx, '?', 0, 1, {
      size: Math.max(11, Math.round(cw * 0.24)),
      color: '#CCFBF1',
      bold: true,
      serif: true
    });
  } else {
    // Card front: ivory cardstock + corner pips + center suit
    ctx.fillStyle = COLORS.cardIvory;
    ctx.fillRect(x, y, cw, ch);

    const suitInk = isRed ? COLORS.suitRed : COLORS.suitBlack;
    const cornerSize = Math.max(10, Math.round(cw * 0.22));
    const padX = Math.max(4, cw * 0.1);
    const padY = Math.max(4, ch * 0.08);

    // Top-left corner
    drawMathText(ctx, rank, x + padX, y + padY + cornerSize * 0.35, {
      size: cornerSize,
      color: suitInk,
      bold: true,
      serif: false,
      align: 'left'
    });
    drawMathText(ctx, suit, x + padX, y + padY + cornerSize * 1.15, {
      size: Math.max(9, Math.round(cornerSize * 0.8)),
      color: suitInk,
      serif: false,
      align: 'left'
    });

    // Bottom-right corner (rotated 180)
    ctx.save();
    ctx.rotate(Math.PI);
    drawMathText(ctx, rank, x + padX, y + padY + cornerSize * 0.35, {
      size: cornerSize,
      color: suitInk,
      bold: true,
      serif: false,
      align: 'left'
    });
    ctx.restore();

    // Center suit emblem
    const suitSize = Math.max(16, Math.round(cw * (sublabel ? 0.36 : 0.44)));
    drawMathText(ctx, suit, 0, sublabel ? -ch * 0.06 : 2, {
      size: suitSize,
      color: suitInk,
      serif: false
    });

    if (sublabel) {
      const pillW = cw * 0.78;
      const pillH = Math.max(13, ch * 0.16);
      drawRoundedRect(ctx, -pillW / 2, ch * 0.16, pillW, pillH, 4);
      ctx.fillStyle = '#E2E8F0';
      ctx.fill();
      drawMathText(ctx, sublabel, 0, ch * 0.16 + pillH / 2 + 0.5, {
        size: Math.max(8, Math.round(cw * 0.155)),
        color: '#1E293B',
        bold: true,
        mono: true
      });
    }
  }
  ctx.restore();

  // Outer border & optional Manim highlight stroke
  drawRoundedRect(ctx, x, y, cw, ch, radius);
  ctx.lineWidth = accentColor ? 2.6 : 1.3;
  ctx.strokeStyle = accentColor || (isFront ? COLORS.cardBorder : '#CCFBF1');
  ctx.stroke();

  ctx.restore();
}

/**
 * Draw a Manim-style pointer triangle + label tag.
 */
export function drawPointer(ctx, x, y, label, color, pointingUp = true, alpha = 1) {
  if (alpha <= 0.01 || !label) return;
  ctx.save();
  ctx.globalAlpha = clamp01(alpha);
  ctx.fillStyle = color;

  const dir = pointingUp ? 1 : -1;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x - 6, y + 8 * dir);
  ctx.lineTo(x + 6, y + 8 * dir);
  ctx.closePath();
  ctx.fill();

  drawMathText(ctx, label, x, y + 18 * dir, {
    size: 12,
    color,
    bold: true,
    mono: true,
    alpha
  });
  ctx.restore();
}

/**
 * Draw a smooth Manim curly brace below [x1, x2] at vertical baseline `y`.
 */
export function drawCurlyBrace(ctx, x1, x2, y, label = '', color = COLORS.cyan, progress = 1) {
  const p = clamp01(progress);
  if (p <= 0.01 || x2 <= x1 + 4) return;
  const midX = (x1 + x2) / 2;
  const depth = 11;

  ctx.save();
  ctx.globalAlpha = p;
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(x1, y);
  ctx.quadraticCurveTo(x1, y + depth * 0.75, x1 + 10, y + depth * 0.75);
  ctx.lineTo(midX - 8, y + depth * 0.75);
  ctx.quadraticCurveTo(midX, y + depth * 0.75, midX, y + depth * 1.45);
  ctx.quadraticCurveTo(midX, y + depth * 0.75, midX + 8, y + depth * 0.75);
  ctx.lineTo(x2 - 10, y + depth * 0.75);
  ctx.quadraticCurveTo(x2, y + depth * 0.75, x2, y);
  ctx.stroke();

  if (label) {
    drawMathText(ctx, label, midX, y + depth + 16, {
      size: 13,
      color,
      italic: true,
      serif: true,
      alpha: p
    });
  }
  ctx.restore();
}

/**
 * Draw an animated quadratic Bezier arrow (for swaps or DP parent transitions).
 */
export function drawArrow(ctx, x1, y1, x2, y2, color = COLORS.gold, progress = 1, curveLift = -28) {
  const p = clamp01(progress);
  if (p <= 0.02) return;

  const cx = (x1 + x2) / 2;
  const cy = (y1 + y2) / 2 + curveLift;

  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 2.2;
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

  // Arrowhead at current tip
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
  ctx.lineTo(-9, -4.5);
  ctx.lineTo(-9, 4.5);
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
 * Scrubbable 3B1B Cinema Player managing Canvas HiDPI sizing, rAF loop, and transport UI.
 */
export class CinemaPlayer {
  constructor(hostEl, options = {}) {
    this.hostEl = hostEl;
    this.onBeatChange = options.onBeatChange || null;
    this.timeline = null;
    this.currentTime = 0;
    this.isPlaying = false;
    this.speed = 1;
    this.lastFrameTs = null;
    this.rafId = null;
    this.lastBeatIdx = -1;
    this.width = 800;
    this.height = 440;

    this._buildDom();
    this._bindEvents();
  }

  _buildDom() {
    this.stageEl = el('div', { className: 'cinema-stage' });
    this.canvas = el('canvas', { className: 'cinema-canvas' });
    this.ctx = this.canvas.getContext('2d');

    this.captionEl = el('div', { className: 'cinema-caption', textContent: '' });

    this.transportEl = el('div', { className: 'cinema-transport' });
    this.playBtn = el('button', {
      type: 'button',
      className: 'btn btn--cyan btn--sm',
      textContent: 'Putar',
      onClick: () => this.togglePlay()
    });
    this.prevBeatBtn = el('button', {
      type: 'button',
      className: 'btn btn--dark btn--sm',
      textContent: '◀ Tahap',
      onClick: () => this.stepBeat(-1)
    });
    this.nextBeatBtn = el('button', {
      type: 'button',
      className: 'btn btn--dark btn--sm',
      textContent: 'Tahap ▶',
      onClick: () => this.stepBeat(1)
    });
    this.replayBtn = el('button', {
      type: 'button',
      className: 'btn btn--dark btn--sm',
      textContent: 'Ulang',
      onClick: () => {
        this.seek(0);
        if (!prefersReducedMotion()) this.play();
      }
    });

    this.speedSelect = el(
      'select',
      { className: 'cinema-select', 'aria-label': 'Kecepatan animasi' },
      [
        el('option', { value: '0.6', textContent: '0.6× Pelan' }),
        el('option', { value: '1', textContent: '1× Normal' }),
        el('option', { value: '1.5', textContent: '1.5× Cepat' })
      ]
    );
    this.speedSelect.value = '1';
    this.speedSelect.addEventListener('change', () => {
      this.speed = Number(this.speedSelect.value) || 1;
    });

    this.timeEl = el('span', { className: 'cinema-time', textContent: '0.0s / 0.0s' });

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

    this.transportEl.append(
      this.playBtn,
      this.prevBeatBtn,
      this.nextBeatBtn,
      this.replayBtn,
      this.speedSelect,
      this.timeEl
    );

    this.stageEl.append(this.canvas, this.scrubber, this.transportEl, this.captionEl);
    this.hostEl.appendChild(this.stageEl);
  }

  _bindEvents() {
    this._resizeObserver = new ResizeObserver(() => this._resizeCanvas());
    this._resizeObserver.observe(this.stageEl);
    this._resizeCanvas();

    this._onVisibility = () => {
      if (document.visibilityState === 'hidden') this.pause();
    };
    document.addEventListener('visibilitychange', this._onVisibility);
  }

  _resizeCanvas() {
    const rect = this.stageEl.getBoundingClientRect();
    const cssW = Math.max(280, Math.floor(rect.width - 24));
    const isCompact = cssW < 520;
    const cssH = isCompact ? Math.round(cssW * 0.82) : Math.round(cssW * 0.54);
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
    this.scrubber.max = String(Math.max(0.1, timeline.duration));
    this.lastBeatIdx = -1;

    if (prefersReducedMotion() || !autoPlay) {
      const initialStop =
        timeline.beats && timeline.beats.length > 1 ? timeline.beats[1].end : 0;
      this.seek(Math.min(timeline.duration, initialStop));
    } else {
      this.seek(0);
      this.play();
    }
  }

  seek(timeSec) {
    if (!this.timeline) return;
    this.currentTime = Math.max(0, Math.min(this.timeline.duration, timeSec));
    this.scrubber.value = String(this.currentTime);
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
    // Jump cleanly near end of beat so state is fully settled & legible
    this.seek(Math.max(beats[targetIdx].start, beats[targetIdx].end - 0.05));
  }

  play() {
    if (!this.timeline || this.isPlaying) return;
    if (this.currentTime >= this.timeline.duration - 0.02) {
      this.currentTime = 0;
    }
    this.isPlaying = true;
    this.playBtn.textContent = 'Jeda';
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
      this.currentTime = this.timeline.duration;
      this.scrubber.value = String(this.currentTime);
      this.renderFrame();
      this.pause();
      return;
    }

    this.scrubber.value = String(this.currentTime);
    this.renderFrame();
    this.rafId = requestAnimationFrame((nextTs) => this._tick(nextTs));
  }

  renderFrame() {
    if (!this.timeline || !this.ctx) return;
    const t = this.currentTime;
    this.timeline.render(this.ctx, this.width, this.height, t);
    this.timeEl.textContent = `${t.toFixed(1)}s / ${this.timeline.duration.toFixed(1)}s`;

    const beats = this.timeline.beats || [];
    let beatIdx = 0;
    for (let i = 0; i < beats.length; i += 1) {
      if (t >= beats[i].start) beatIdx = i;
    }
    const activeBeat = beats[beatIdx];
    if (activeBeat) {
      this.captionEl.textContent = activeBeat.caption;
      if (beatIdx !== this.lastBeatIdx) {
        this.lastBeatIdx = beatIdx;
        if (this.onBeatChange) this.onBeatChange(activeBeat, beatIdx);
      }
    }
  }
}
