import {
  COLORS,
  clamp01,
  lerp,
  easeInOutCubic,
  easeOutExpo,
  easeOutBack,
  seg,
  drawStageBackground,
  drawRoundedRect,
  drawMathText,
  drawBar,
  drawPlayingCard,
  drawPointer,
  drawCurlyBrace,
  drawArrow
} from './manim-engine.js';
import {
  linearSearchSteps,
  binarySearchSteps,
  selectionSortSteps,
  insertionSortSteps,
  bubbleSortSteps,
  mergeSortSteps,
  solveKnapsack01,
  solveMinimumCards,
  solveJobSequencing
} from './algorithms.js';

const SUITS = ['♠', '♥', '♦', '♣'];
export const SEARCH_RM_ARRAY = [104, 112, 119, 125, 138, 144, 151, 160, 175];
export const SEARCH_CARD_ARRAY = [1, 2, 3, 4, 5, 6, 7, 8, 9];

export const PSEUDOCODE = {
  binary: [
    'low = 0; high = len(data) - 1',
    'while low <= high:',
    '    mid = (low + high) // 2',
    '    if data[mid] == target: return mid',
    '    elif data[mid] < target: low = mid + 1',
    '    else: high = mid - 1',
    'return -1  # tidak ditemukan'
  ],
  linear: [
    'for i in range(len(data)):',
    '    if data[i] == target:',
    '        return i  # ditemukan',
    'return -1  # tidak ditemukan'
  ],
  selection: [
    'for i in range(n - 1):',
    '    min_idx = i',
    '    for j in range(i + 1, n):',
    '        if data[j] < data[min_idx]: min_idx = j',
    '    tukar(data[i], data[min_idx])'
  ],
  insertion: [
    'for i in range(1, n):',
    '    key = data[i]; j = i - 1',
    '    while j >= 0 and data[j] > key:',
    '        data[j + 1] = data[j]; j -= 1',
    '    data[j + 1] = key'
  ],
  bubble: [
    'for i in range(n - 1):',
    '    for j in range(n - 1 - i):',
    '        if data[j] > data[j + 1]:',
    '            tukar(data[j], data[j + 1])'
  ],
  merge: [
    'def merge_sort(data):',
    '    if len(data) <= 1: return data',
    '    kiri = merge_sort(data[:mid])',
    '    kanan = merge_sort(data[mid:])',
    '    return gabung_urut(kiri, kanan)'
  ],
  knapsack: [
    'for i in range(1, n + 1):',
    '    for w in range(kapasitas + 1):',
    '        if waktu[i] > w:',
    '            DP[i][w] = DP[i-1][w]',
    '        else:',
    '            DP[i][w] = max(DP[i-1][w], DP[i-1][w-waktu[i]] + poin[i])'
  ],
  jobs: [
    'urutkan tugas berdasar profit tertinggi',
    'for tugas in daftar_urut:',
    '    cari slot kosong paling akhir <= deadline',
    '    if ketemu: isi slot dengan tugas'
  ]
};

function rankLabel(val, isRmMode) {
  if (!isRmMode && val === 1) return 'A';
  return String(val);
}

/**
 * Episode 1: Searching (Dual mode: Playing Cards 3D Flip OR Vertical Bars, custom numbers).
 */
export function buildSearchingTimeline({
  values = SEARCH_CARD_ARRAY,
  algo = 'binary',
  target = 7,
  visualStyle = 'cards',
  isRm = false
} = {}) {
  const arr = [...values];
  const binTrace = algo === 'binary' ? binarySearchSteps(arr, target) : null;
  const linTrace = linearSearchSteps(arr, target);
  const trace = algo === 'binary' ? binTrace : linTrace;

  const dealDur = 0.8;
  const stepDur = 2.2;
  const summaryDur = 2.0;
  const stepsCount = trace.steps.length;
  const totalDuration = dealDur + stepsCount * stepDur + summaryDur;
  const maxVal = Math.max(...arr, 1);

  const beats = [
    {
      start: 0,
      end: dealDur,
      pseudoLine: 0,
      compares: 0,
      monoStatus: `target = ${target}  |  indeks 0..${arr.length - 1}`,
      caption: isRm
        ? `Data Fiktif: ${arr.length} Nomor RM terurut disiapkan. Target pencarian: ${target}.`
        : `Siapkan ${arr.length} kartu terurut (indeks 0–${arr.length - 1}). Target pencarian: ${target}.`
    }
  ];

  trace.steps.forEach((s, i) => {
    const start = dealDur + i * stepDur;
    let pseudoLine = 1;
    let monoStatus = '';
    if (algo === 'binary') {
      pseudoLine = s.comparison === 'equal' ? 3 : s.comparison === 'less' ? 4 : 5;
      monoStatus = `mid=(${s.low}+${s.high})//2=${s.mid} -> ${s.midValue} ${
        s.comparison === 'equal' ? '==' : s.comparison === 'less' ? '<' : '>'
      } ${target}`;
    } else {
      pseudoLine = s.match ? 2 : 1;
      monoStatus = `cek [${s.index}]=${s.value} ${s.match ? '==' : '!='} ${target}`;
    }
    beats.push({
      start,
      end: start + stepDur,
      stepIndex: i,
      pseudoLine,
      compares: s.step,
      monoStatus,
      caption: `Langkah ${s.step}: ${s.explanation}`
    });
  });

  const sumStart = dealDur + stepsCount * stepDur;
  const foundText =
    trace.foundIndex >= 0
      ? `Target ${target} ditemukan di indeks [${trace.foundIndex}].`
      : `Target ${target} tidak ada di daftar (low > high).`;
  const compareLine =
    algo === 'binary'
      ? `Binary ${binTrace.comparisons} langkah vs Linear ${linTrace.comparisons} langkah.`
      : `Linear Search memeriksa ${linTrace.comparisons} elemen.`;

  beats.push({
    start: sumStart,
    end: totalDuration,
    pseudoLine: trace.foundIndex >= 0 ? (algo === 'binary' ? 3 : 2) : (algo === 'binary' ? 6 : 3),
    compares: trace.comparisons,
    monoStatus: trace.foundIndex >= 0 ? `ketemu di [${trace.foundIndex}]` : 'return -1 (tidak ditemukan)',
    caption: `${foundText} ${compareLine}`
  });

  function render(ctx, w, h, t) {
    drawStageBackground(ctx, w, h, isRm ? 'Data Fiktif • Nomor RM' : 'Kartu & Data Terurut');
    const compact = w < 480;
    const n = arr.length;
    const marginX = compact ? 16 : 36;
    const gap = compact ? 4 : 10;
    const itemW = Math.min(64, (w - marginX * 2 - gap * (n - 1)) / n);
    const totalRowW = n * itemW + (n - 1) * gap;
    const startX = (w - totalRowW) / 2 + itemW / 2;

    drawMathText(
      ctx,
      `${algo === 'binary' ? 'Binary Search' : 'Linear Search'}  •  Target = ${target}`,
      w / 2,
      compact ? 30 : 34,
      { size: compact ? 14 : 18, color: COLORS.ink, bold: true }
    );

    let activeStepIdx = -1;
    let stepLocal = 0;
    if (t >= dealDur && t < sumStart) {
      const rel = t - dealDur;
      activeStepIdx = Math.min(stepsCount - 1, Math.floor(rel / stepDur));
      stepLocal = (rel - activeStepIdx * stepDur) / stepDur;
    } else if (t >= sumStart) {
      activeStepIdx = stepsCount - 1;
      stepLocal = 1;
    }

    const curStep = activeStepIdx >= 0 ? trace.steps[activeStepIdx] : null;
    const prevStep = activeStepIdx > 0 ? trace.steps[activeStepIdx - 1] : null;

    const cardH = itemW * 1.42;
    const cardY = h * 0.48;
    const barBottomY = h * 0.68;
    const barMaxH = h * 0.34;

    // Formula callout during steps
    if (curStep && t < sumStart) {
      const fAlpha = easeOutExpo(seg(stepLocal, 0.05, 0.3));
      const eqY = visualStyle === 'cards' ? cardY - cardH / 2 - (compact ? 34 : 44) : h * 0.2;
      if (algo === 'binary') {
        drawMathText(
          ctx,
          `low=${curStep.low}, high=${curStep.high}  →  mid=(${curStep.low}+${curStep.high})//2 = ${curStep.mid}`,
          w / 2,
          eqY,
          { size: compact ? 11 : 14, color: COLORS.blue, mono: true, bold: true, alpha: fAlpha }
        );
        const cmpAlpha = easeOutExpo(seg(stepLocal, 0.35, 0.65));
        const cmpSign = curStep.comparison === 'equal' ? '==' : curStep.comparison === 'less' ? '<' : '>';
        drawMathText(
          ctx,
          `${curStep.midValue} ${cmpSign} ${target}`,
          w / 2,
          eqY + 18,
          {
            size: compact ? 12 : 15,
            color: curStep.comparison === 'equal' ? COLORS.emeraldDark : COLORS.amberDark,
            bold: true,
            mono: true,
            alpha: cmpAlpha
          }
        );
      } else {
        drawMathText(
          ctx,
          `data[${curStep.index}] = ${curStep.value} ${curStep.match ? '==' : '≠'} ${target}`,
          w / 2,
          eqY + 8,
          {
            size: compact ? 12 : 15,
            color: curStep.match ? COLORS.emeraldDark : COLORS.amberDark,
            bold: true,
            mono: true,
            alpha: fAlpha
          }
        );
      }
    }

    arr.forEach((val, idx) => {
      const cx = startX + idx * (itemW + gap);
      const dealP = easeOutBack(seg(t, idx * 0.06, idx * 0.06 + 0.35));
      let alpha = clamp01(dealP);
      let liftY = lerp(-20, 0, clamp01(dealP));
      let accentColor = null;
      let barColor = COLORS.barNeutral;
      let flipProgress = visualStyle === 'bars' ? 1 : 0;

      if (activeStepIdx >= 0 && visualStyle === 'cards') {
        const keyField = algo === 'binary' ? 'mid' : 'index';
        for (let k = 0; k <= activeStepIdx; k += 1) {
          if (trace.steps[k][keyField] === idx) {
            flipProgress = k < activeStepIdx ? 1 : easeInOutCubic(seg(stepLocal, 0.14, 0.52));
          }
        }
      }

      if (curStep) {
        if (algo === 'binary') {
          const isOut = idx < curStep.low || idx > curStep.high;
          const isMid = idx === curStep.mid;
          const isFound = isMid && curStep.comparison === 'equal' && stepLocal >= 0.4;
          const dimLater =
            stepLocal > 0.72 &&
            ((curStep.comparison === 'less' && idx <= curStep.mid) ||
              (curStep.comparison === 'greater' && idx >= curStep.mid));
          alpha *= isOut ? 0.22 : dimLater ? lerp(1, 0.24, seg(stepLocal, 0.72, 0.98)) : 1;

          if (isFound) {
            liftY -= 10;
            accentColor = COLORS.emerald;
            barColor = COLORS.emerald;
          } else if (isMid) {
            liftY -= 8;
            accentColor = COLORS.amber;
            barColor = COLORS.amber;
          } else if (!isOut) {
            barColor = '#94A3B8';
          }
        } else {
          const isPast = idx < curStep.index;
          const isCur = idx === curStep.index;
          const isFound = isCur && curStep.match && stepLocal >= 0.4;
          if (isPast) alpha *= 0.28;
          else if (isFound) {
            liftY -= 10;
            accentColor = COLORS.emerald;
            barColor = COLORS.emerald;
          } else if (isCur) {
            liftY -= 8;
            accentColor = COLORS.amber;
            barColor = COLORS.amber;
          }
        }
      }

      if (visualStyle === 'bars') {
        const bh = Math.max(24, (val / maxVal) * barMaxH);
        drawBar(ctx, cx, barBottomY, itemW * 0.78, bh, {
          value: val,
          color: barColor,
          alpha,
          liftY,
          indexLabel: idx
        });
      } else {
        drawPlayingCard(ctx, cx, cardY, itemW, cardH, {
          rank: rankLabel(val, isRm),
          suit: SUITS[idx % SUITS.length],
          sublabel: !compact && isRm ? 'RM' : '',
          flipProgress,
          alpha,
          liftY,
          accentColor,
          indexLabel: idx
        });
      }
    });

    // Pointers & curly brace
    if (curStep && t < sumStart) {
      const basePtrY = visualStyle === 'cards' ? cardY + cardH / 2 + 26 : barBottomY + 26;
      const topPtrY = visualStyle === 'cards' ? cardY - cardH / 2 - 12 : barBottomY - (curStep.midValue || curStep.value) / maxVal * barMaxH - 26;
      if (algo === 'binary') {
        const moveT = easeInOutCubic(seg(stepLocal, 0, 0.25));
        const lowPos = lerp(prevStep ? prevStep.low : curStep.low, curStep.low, moveT);
        const highPos = lerp(prevStep ? prevStep.high : curStep.high, curStep.high, moveT);
        const x1 = startX + lowPos * (itemW + gap) - itemW / 2 + 2;
        const x2 = startX + highPos * (itemW + gap) + itemW / 2 - 2;
        drawCurlyBrace(ctx, x1, x2, basePtrY, `rentang [${curStep.low}..${curStep.high}]`, COLORS.blue, 1);

        const midX = startX + curStep.mid * (itemW + gap);
        const isFound = curStep.comparison === 'equal' && stepLocal >= 0.4;
        drawPointer(
          ctx,
          midX,
          topPtrY,
          isFound ? 'KETEMU' : 'MID',
          isFound ? COLORS.emeraldDark : COLORS.amberDark,
          false,
          1
        );
      } else {
        const curX = startX + curStep.index * (itemW + gap);
        drawPointer(
          ctx,
          curX,
          topPtrY,
          curStep.match ? 'KETEMU' : 'CEK',
          curStep.match ? COLORS.emeraldDark : COLORS.amberDark,
          false,
          1
        );
      }
    }

    // Final step comparison bars
    if (t >= sumStart && algo === 'binary') {
      const p = easeOutExpo(seg(t, sumStart, sumStart + 0.8));
      const boxY = (visualStyle === 'cards' ? cardY + cardH / 2 : barBottomY) + 28;
      const barMaxW = Math.min(300, w * 0.5);
      const barLeft = (w - barMaxW) / 2 + 30;
      const maxSteps = Math.max(binTrace.comparisons, linTrace.comparisons, 1);

      [
        { label: 'Binary', val: binTrace.comparisons, color: COLORS.emerald, y: boxY },
        { label: 'Linear', val: linTrace.comparisons, color: COLORS.amber, y: boxY + 22 }
      ].forEach((r) => {
        drawMathText(ctx, r.label, barLeft - 10, r.y + 6, {
          size: 12,
          color: COLORS.ink,
          bold: true,
          align: 'right',
          alpha: p
        });
        const bw = Math.max(12, (r.val / maxSteps) * (barMaxW - 50) * p);
        drawRoundedRect(ctx, barLeft, r.y, bw, 12, 4);
        ctx.fillStyle = r.color;
        ctx.fill();
        drawMathText(ctx, `${r.val} langkah`, barLeft + bw + 8, r.y + 6, {
          size: 11,
          color: COLORS.muted,
          align: 'left',
          mono: true,
          alpha: p
        });
      });
    }
  }

  return { duration: totalDuration, beats, render };
}

/**
 * Episode 2: Sorting (Dual mode: Algorithms.live Bars OR Alpro 14 Playing Cards).
 */
export function buildSortingTimeline({
  values = [7, 3, 9, 2, 5],
  algo = 'selection',
  visualStyle = 'bars',
  showSublabel = false
} = {}) {
  const initial = [...values];
  const maxVal = Math.max(...initial, 1);
  const items = initial.map((v, idx) => ({
    uid: `sort-${idx}-${v}`,
    value: v,
    rank: rankLabel(v, false),
    suit: SUITS[idx % SUITS.length]
  }));

  function alignIndices(targetArr) {
    const used = new Set();
    const posByUid = {};
    targetArr.forEach((val, slotIdx) => {
      const card = items.find((c) => c.value === val && !used.has(c.uid));
      if (card) {
        used.add(card.uid);
        posByUid[card.uid] = slotIdx;
      }
    });
    return posByUid;
  }

  if (algo === 'merge') {
    const trace = mergeSortSteps(initial);
    const introDur = 0.8;
    const stepDur = 1.9;
    const totalDuration = introDur + trace.steps.length * stepDur;
    let compares = 0;
    let swaps = 0;

    const beats = [
      {
        start: 0,
        end: introDur,
        passIndex: -1,
        pseudoLine: 0,
        compares: 0,
        swaps: 0,
        monoStatus: `awal = [${initial.join(', ')}]`,
        caption: `Susunan awal: [${initial.join(', ')}]. Merge Sort membagi tumpukan (Divide) lalu menggabungkan sambil mengurutkan (Merge).`
      }
    ];
    trace.steps.forEach((s, i) => {
      const start = introDur + i * stepDur;
      if (s.type === 'merge') {
        compares += Math.max(1, s.result.length - 1);
        swaps += s.result.length;
      }
      beats.push({
        start,
        end: start + stepDur,
        passIndex: i,
        pseudoLine: s.type === 'divide' ? 2 : 4,
        compares,
        swaps,
        monoStatus: s.type === 'divide' ? `divide [${s.left.join(',')}] | [${s.right.join(',')}]` : `merge -> [${s.result.join(',')}]`,
        caption: s.explanation
      });
    });

    function renderMerge(ctx, w, h, t) {
      drawStageBackground(ctx, w, h, 'Merge Sort • Divide & Conquer');
      const compact = w < 480;
      const n = items.length;
      const itemW = Math.min(62, (w - 48 - (n - 1) * 10) / n);
      const cardH = itemW * 1.42;
      const gap = compact ? 6 : 12;

      drawMathText(ctx, 'Merge Sort — Divide & Combine', w / 2, compact ? 28 : 32, {
        size: compact ? 14 : 18,
        color: COLORS.ink,
        bold: true
      });

      if (t < introDur) {
        const totalW = n * itemW + (n - 1) * gap;
        const sx = (w - totalW) / 2 + itemW / 2;
        items.forEach((c, idx) => {
          if (visualStyle === 'bars') {
            drawBar(ctx, sx + idx * (itemW + gap), h * 0.72, itemW * 0.72, Math.max(22, (c.value / maxVal) * h * 0.36), {
              value: c.value,
              color: COLORS.barNeutral,
              indexLabel: idx
            });
          } else {
            drawPlayingCard(ctx, sx + idx * (itemW + gap), h * 0.54, itemW, cardH, {
              rank: c.rank,
              suit: c.suit,
              sublabel: showSublabel ? `${c.value} hr` : '',
              flipProgress: 1,
              indexLabel: idx
            });
          }
        });
        return;
      }

      const rel = t - introDur;
      const sIdx = Math.min(trace.steps.length - 1, Math.floor(rel / stepDur));
      const local = (rel - sIdx * stepDur) / stepDur;
      const step = trace.steps[sIdx];
      const p = easeInOutCubic(seg(local, 0.08, 0.75));

      if (step.type === 'divide') {
        drawMathText(
          ctx,
          `Divide: [${step.result.join(', ')}] → [${step.left.join(', ')}] | [${step.right.join(', ')}]`,
          w / 2,
          compact ? 54 : 58,
          { size: compact ? 11 : 14, color: COLORS.blue, mono: true, bold: true }
        );

        const splitGap = compact ? 20 : 48;
        const leftW = step.left.length * itemW + (step.left.length - 1) * gap;
        const rightW = step.right.length * itemW + (step.right.length - 1) * gap;
        const combinedW = leftW + rightW + splitGap;
        const baseLeftX = (w - combinedW) / 2 + itemW / 2;
        const baseRightX = baseLeftX + leftW + splitGap;
        const curY = lerp(h * 0.44, h * 0.64, p);

        drawArrow(ctx, w / 2, h * 0.34, baseLeftX + leftW / 2 - itemW / 2, curY - cardH / 2 - 8, COLORS.blue, p, -8);
        drawArrow(ctx, w / 2, h * 0.34, baseRightX + rightW / 2 - itemW / 2, curY - cardH / 2 - 8, COLORS.lavender, p, -8);

        step.left.forEach((val, i) => {
          const cx = baseLeftX + i * (itemW + gap);
          if (visualStyle === 'bars') {
            drawBar(ctx, cx, h * 0.78, itemW * 0.72, Math.max(20, (val / maxVal) * h * 0.32), {
              value: val,
              color: COLORS.blue
            });
          } else {
            drawPlayingCard(ctx, cx, curY, itemW * 0.9, cardH * 0.9, {
              rank: rankLabel(val, false),
              suit: SUITS[i % SUITS.length],
              flipProgress: 1,
              accentColor: COLORS.blue
            });
          }
        });
        step.right.forEach((val, i) => {
          const cx = baseRightX + i * (itemW + gap);
          if (visualStyle === 'bars') {
            drawBar(ctx, cx, h * 0.78, itemW * 0.72, Math.max(20, (val / maxVal) * h * 0.32), {
              value: val,
              color: COLORS.lavender
            });
          } else {
            drawPlayingCard(ctx, cx, curY, itemW * 0.9, cardH * 0.9, {
              rank: rankLabel(val, false),
              suit: SUITS[(i + 2) % SUITS.length],
              flipProgress: 1,
              accentColor: COLORS.lavender
            });
          }
        });
      } else {
        drawMathText(
          ctx,
          `Merge: [${step.left.join(', ')}] + [${step.right.join(', ')}] → [${step.result.join(', ')}]`,
          w / 2,
          compact ? 54 : 58,
          { size: compact ? 11 : 14, color: COLORS.emeraldDark, mono: true, bold: true }
        );
        const totalW = step.result.length * itemW + (step.result.length - 1) * gap;
        const sx = (w - totalW) / 2 + itemW / 2;
        const curY = lerp(h * 0.62, h * 0.54, p);

        step.result.forEach((val, i) => {
          const cx = sx + i * (itemW + gap);
          if (visualStyle === 'bars') {
            drawBar(ctx, cx, h * 0.78, itemW * 0.72, Math.max(20, (val / maxVal) * h * 0.34), {
              value: val,
              color: COLORS.emerald,
              indexLabel: i
            });
          } else {
            drawPlayingCard(ctx, cx, curY, itemW * 0.92, cardH * 0.92, {
              rank: rankLabel(val, false),
              suit: SUITS[i % SUITS.length],
              flipProgress: 1,
              accentColor: COLORS.emerald,
              indexLabel: i
            });
          }
        });
      }
    }

    return { duration: totalDuration, beats, render: renderMerge };
  }

  const trace =
    algo === 'selection'
      ? selectionSortSteps(initial)
      : algo === 'insertion'
        ? insertionSortSteps(initial)
        : bubbleSortSteps(initial);

  const states = [
    { array: trace.initial, pass: 0, explanation: `Awal: [${trace.initial.join(', ')}]` },
    ...trace.passes.map((p) => ({ ...p, array: p.arrayAfter }))
  ];
  const posMaps = states.map((s) => alignIndices(s.array));

  const introDur = 0.75;
  const passDur = 2.0;
  const totalDuration = introDur + trace.passes.length * passDur;

  let compares = 0;
  let swaps = 0;

  const beats = [
    {
      start: 0,
      end: introDur,
      passIndex: -1,
      pseudoLine: 0,
      compares: 0,
      swaps: 0,
      monoStatus: `awal = [${trace.initial.join(', ')}]`,
      caption: `Kondisi awal: [${trace.initial.join(', ')}].`
    }
  ];

  trace.passes.forEach((p, idx) => {
    const start = introDur + idx * passDur;
    let pseudoLine = 1;
    let monoStatus = '';
    if (algo === 'selection') {
      compares += Math.max(1, initial.length - 1 - idx);
      if (p.swapped) swaps += 1;
      pseudoLine = p.swapped ? 4 : 3;
      monoStatus = p.swapped
        ? `min=${p.minValue} di [${p.minIndex}] -> tukar dengan [${p.swappedWith}]`
        : `[${p.swappedWith}] sudah min (${p.minValue})`;
    } else if (algo === 'insertion') {
      compares += p.shiftedCount + 1;
      swaps += p.shiftedCount;
      pseudoLine = p.shiftedCount > 0 ? 3 : 4;
      monoStatus = `key=${p.key} -> sisip di indeks [${p.insertedAt}]`;
    } else {
      compares += Math.max(1, initial.length - 1 - idx);
      swaps += p.swaps;
      pseudoLine = p.swaps > 0 ? 3 : 2;
      monoStatus = `pass ${p.pass}: ${p.swaps} tukar -> [${p.arrayAfter.join(', ')}]`;
    }
    beats.push({
      start,
      end: start + passDur,
      passIndex: idx,
      pseudoLine,
      compares,
      swaps,
      monoStatus,
      caption: p.explanation
    });
  });

  const algoLabel =
    algo === 'selection'
      ? 'Selection Sort'
      : algo === 'insertion'
        ? 'Insertion Sort'
        : 'Bubble Sort';

  function render(ctx, w, h, t) {
    drawStageBackground(ctx, w, h, showSublabel ? `Data Fiktif • ${algoLabel}` : algoLabel);
    const compact = w < 480;
    const n = items.length;
    const marginX = compact ? 18 : 38;
    const gap = compact ? 6 : 14;
    const itemW = Math.min(68, (w - marginX * 2 - gap * (n - 1)) / n);
    const cardH = itemW * 1.42;
    const totalW = n * itemW + (n - 1) * gap;
    const startX = (w - totalW) / 2 + itemW / 2;

    const cardY = h * 0.56;
    const barBottomY = h * 0.82;
    const barMaxH = h * 0.46;

    drawMathText(ctx, algoLabel, w / 2, compact ? 28 : 32, {
      size: compact ? 14 : 18,
      color: COLORS.ink,
      bold: true
    });

    if (t < introDur) {
      const p = easeOutBack(seg(t, 0, 0.55));
      items.forEach((c, idx) => {
        const cx = startX + idx * (itemW + gap);
        if (visualStyle === 'bars') {
          drawBar(ctx, cx, barBottomY, itemW * 0.72, Math.max(22, (c.value / maxVal) * barMaxH), {
            value: c.value,
            color: COLORS.barNeutral,
            alpha: clamp01(p),
            indexLabel: idx
          });
        } else {
          drawPlayingCard(ctx, cx, cardY, itemW, cardH, {
            rank: c.rank,
            suit: c.suit,
            sublabel: showSublabel ? `${c.value} hr` : '',
            flipProgress: 1,
            alpha: clamp01(p),
            liftY: lerp(-16, 0, clamp01(p)),
            indexLabel: idx
          });
        }
      });
      return;
    }

    const rel = t - introDur;
    const pIdx = Math.min(trace.passes.length - 1, Math.floor(rel / passDur));
    const local = (rel - pIdx * passDur) / passDur;
    const fromMap = posMaps[pIdx];
    const toMap = posMaps[pIdx + 1];
    const passInfo = trace.passes[pIdx];

    drawMathText(ctx, `Pass ${passInfo.pass}:  [${passInfo.arrayAfter.join(', ')}]`, w / 2, compact ? 50 : 56, {
      size: compact ? 12 : 15,
      color: COLORS.blue,
      mono: true,
      bold: true
    });

    const moveT = easeInOutCubic(seg(local, 0.2, 0.78));

    if (visualStyle === 'cards' && algo === 'selection' && passInfo.swapped) {
      const xA = startX + passInfo.swappedWith * (itemW + gap);
      const xB = startX + passInfo.minIndex * (itemW + gap);
      drawArrow(ctx, xB, cardY - cardH / 2 - 8, xA, cardY - cardH / 2 - 8, COLORS.amberDark, seg(local, 0.06, 0.52), -30);
    }

    items.forEach((c) => {
      const i0 = fromMap[c.uid];
      const i1 = toMap[c.uid];
      const cx = lerp(startX + i0 * (itemW + gap), startX + i1 * (itemW + gap), moveT);
      const moved = Math.abs(i1 - i0) > 0;
      let liftY = 0;
      if (moved) {
        const arcShape = Math.sin(moveT * Math.PI);
        if (visualStyle === 'cards') {
          liftY = algo === 'insertion' && i1 < i0 ? -50 * arcShape : i1 < i0 ? -30 * arcShape : 22 * arcShape;
        } else {
          liftY = i1 < i0 ? -12 * arcShape : 0;
        }
      }

      let accentColor = null;
      let barColor = COLORS.barNeutral;
      if (algo === 'selection') {
        if (i1 < passInfo.swappedWith) {
          accentColor = COLORS.emerald;
          barColor = COLORS.emerald;
        } else if (i1 === passInfo.swappedWith) {
          accentColor = local >= 0.78 ? COLORS.emerald : COLORS.amber;
          barColor = local >= 0.78 ? COLORS.emerald : COLORS.amber;
        }
      } else if (algo === 'insertion') {
        if (i1 === passInfo.insertedAt && local < 0.85) {
          accentColor = COLORS.amber;
          barColor = COLORS.amber;
        } else if (i1 <= pIdx + 1) {
          accentColor = COLORS.emerald;
          barColor = COLORS.emerald;
        }
      } else if (algo === 'bubble') {
        if (i1 >= n - 1 - pIdx) {
          accentColor = COLORS.emerald;
          barColor = COLORS.emerald;
        } else if (moved) {
          accentColor = COLORS.amber;
          barColor = COLORS.amber;
        }
      }

      if (visualStyle === 'bars') {
        drawBar(ctx, cx, barBottomY, itemW * 0.72, Math.max(22, (c.value / maxVal) * barMaxH), {
          value: c.value,
          color: barColor,
          liftY,
          indexLabel: local > 0.78 ? i1 : null
        });
      } else {
        drawPlayingCard(ctx, cx, cardY, itemW, cardH, {
          rank: c.rank,
          suit: c.suit,
          sublabel: showSublabel ? `${c.value} hr` : '',
          flipProgress: 1,
          liftY,
          accentColor,
          indexLabel: local > 0.78 ? i1 : null
        });
      }
    });

    if (local <= 0.78) {
      const idxY = visualStyle === 'bars' ? barBottomY + 13 : cardY + cardH / 2 + 13;
      for (let i = 0; i < n; i += 1) {
        drawMathText(ctx, `[${i}]`, startX + i * (itemW + gap), idxY, {
          size: 11,
          color: COLORS.muted,
          mono: true
        });
      }
    }
  }

  return { duration: totalDuration, beats, render };
}

/**
 * Episode 3: 4 Strategi Algoritma (Knapsack DP Matrix, Kartu Minimum + Recursion Tree, & Job Sequencing).
 */
export function buildStrategyTimeline({ subMode = 'knapsack' } = {}) {
  if (subMode === 'knapsack') {
    const items = [
      { id: 'C', label: 'Poli C', weight: 2, value: 3 },
      { id: 'B', label: 'Poli B', weight: 3, value: 4 },
      { id: 'A', label: 'Poli A', weight: 4, value: 5 }
    ];
    const cap = 6;
    const res = solveKnapsack01(items, cap);
    const totalDuration = 8.6;
    const beats = [
      {
        start: 0,
        end: 1.8,
        pseudoLine: 0,
        caption: 'Data Fiktif Audit RME (batas 6 jam): C(2j, 3p), B(3j, 4p), A(4j, 5p). Greedy rasio pilih C+B = 7 poin.'
      },
      {
        start: 1.8,
        end: 4.2,
        pseudoLine: 3,
        caption: 'Isi Tabel DP baris C & baris B: hingga baris 2, kapasitas 6 jam baru mencapai 7 poin.'
      },
      {
        start: 4.2,
        end: 6.6,
        pseudoLine: 5,
        caption: 'Baris A (4j, 5p): DP[3][6] = max(DP[2][6]=7, DP[2][2]+5 = 3+5 = 8) → pilih 8!'
      },
      {
        start: 6.6,
        end: totalDuration,
        pseudoLine: 5,
        caption: 'Jalur optimal (hijau): Poli A + Poli C (4 + 2 = 6 jam) = 8 poin, mengalahkan Greedy (7 poin).'
      }
    ];

    function renderDp(ctx, w, h, t) {
      drawStageBackground(ctx, w, h, 'Data Fiktif • Audit RME 0/1 Knapsack');
      const compact = w < 540;

      drawMathText(ctx, 'Tabel DP[i][w] — Audit RME (Maks 6 Jam)', w / 2, 30, {
        size: compact ? 13 : 16,
        color: COLORS.ink,
        bold: true
      });
      drawMathText(ctx, 'Greedy: C+B = 7 poin   vs   DP: A+C = 8 poin', w / 2, 50, {
        size: compact ? 11 : 13,
        color: COLORS.amberDark,
        mono: true,
        bold: true
      });

      const cols = cap + 1;
      const rows = items.length + 1;
      const labelW = compact ? 74 : 112;
      const cellW = Math.min(52, (w - labelW - 32) / cols);
      const cellH = compact ? 29 : 36;
      const gridW = labelW + cols * cellW;
      const gx = (w - gridW) / 2;
      const gy = 68;

      for (let c = 0; c < cols; c += 1) {
        const cx = gx + labelW + c * cellW + cellW / 2;
        drawMathText(ctx, `${c}j`, cx, gy + 12, { size: 12, color: COLORS.blue, bold: true, mono: true });
      }

      const pathSet = new Set(res.dp.pathCells.map((p) => `${p.i}-${p.w}`));
      const showBacktrack = t >= 6.6;
      const cellCenter = (i, c) => ({
        x: gx + labelW + c * cellW + cellW / 2,
        y: gy + 24 + i * cellH + cellH / 2
      });

      for (let i = 0; i < rows; i += 1) {
        const rowReveal =
          i === 0
            ? seg(t, 0.2, 0.7)
            : i === 1
              ? seg(t, 1.8, 2.7)
              : i === 2
                ? seg(t, 2.9, 3.8)
                : seg(t, 4.2, 5.8);

        const rowLabel =
          i === 0
            ? '0 (Kosong)'
            : `${items[i - 1].id} (${items[i - 1].weight}j,${items[i - 1].value}p)`;
        drawMathText(ctx, rowLabel, gx + labelW - 8, gy + 24 + i * cellH + cellH / 2, {
          size: compact ? 10 : 12,
          color: COLORS.ink,
          align: 'right',
          mono: true,
          alpha: clamp01(rowReveal + 0.3)
        });

        for (let c = 0; c < cols; c += 1) {
          const x = gx + labelW + c * cellW;
          const y = gy + 24 + i * cellH;
          const isFinal = i === 3 && c === 6;
          const isRefSkip = t >= 4.4 && t < 6.8 && i === 2 && c === 6;
          const isRefTake = t >= 4.4 && t < 6.8 && i === 2 && c === 2;
          const onPath = showBacktrack && pathSet.has(`${i}-${c}`);

          drawRoundedRect(ctx, x + 2, y + 2, cellW - 4, cellH - 4, 5);
          ctx.fillStyle = onPath
            ? '#DCFCE7'
            : isFinal && t >= 5.2
              ? '#DBEAFE'
              : isRefTake
                ? '#FEF3C7'
                : isRefSkip
                  ? '#E2E8F0'
                  : '#F8FAFC';
          ctx.fill();
          ctx.strokeStyle = onPath
            ? COLORS.emerald
            : isFinal && t >= 5.2
              ? COLORS.blue
              : isRefTake
                ? COLORS.amber
                : '#CBD5E1';
          ctx.lineWidth = onPath || (isFinal && t >= 5.2) ? 2 : 1;
          ctx.stroke();

          if (rowReveal > 0.05) {
            drawMathText(ctx, String(res.dp.table[i][c]), x + cellW / 2, y + cellH / 2, {
              size: compact ? 12 : 14,
              color: onPath ? COLORS.emeraldDark : isFinal && t >= 5.2 ? COLORS.blue : COLORS.ink,
              bold: onPath || isFinal,
              mono: true,
              alpha: easeOutExpo(rowReveal)
            });
          }
        }
      }

      if (t >= 4.5 && t < 6.8) {
        const pTake = cellCenter(2, 2);
        const pTarget = cellCenter(3, 6);
        drawArrow(ctx, pTake.x, pTake.y + 8, pTarget.x - 10, pTarget.y - 6, COLORS.amberDark, seg(t, 4.6, 5.4), 16);
      }

      drawMathText(
        ctx,
        'DP[3][6] = max(DP[2][6], DP[2][2] + 5) = max(7, 8) = 8',
        w / 2,
        gy + 24 + rows * cellH + 22,
        { size: compact ? 10 : 13, color: COLORS.blue, mono: true, bold: true, alpha: easeOutExpo(seg(t, 4.8, 5.6)) }
      );
    }

    return { duration: totalDuration, beats, render: renderDp };
  }

  if (subMode === 'cards') {
    const cards = [1, 3, 4, 6, 8, 9];
    const target = 14;
    const solved = solveMinimumCards(cards, target);
    const totalDuration = 7.2;
    const beats = [
      {
        start: 0,
        end: 1.6,
        pseudoLine: 0,
        caption: `Minimum Card (Fase 3): bentuk ${target} dari [${cards.join(', ')}] dengan kartu paling sedikit.`
      },
      {
        start: 1.6,
        end: 4.3,
        pseudoLine: 1,
        caption: `Greedy ambil terbesar dulu: ${solved.greedy.used.join(' + ')} = ${target} (${solved.greedy.count} kartu).`
      },
      {
        start: 4.3,
        end: totalDuration,
        pseudoLine: 5,
        caption: `DP cek semua kemungkinan tanpa ulang: ${solved.dp.used.join(' + ')} = ${target} (hanya ${solved.dp.minCards} kartu!).`
      }
    ];

    function renderCards(ctx, w, h, t) {
      drawStageBackground(ctx, w, h, 'Minimum Card Challenge (Alpro 14)');
      const compact = w < 480;
      const cw = compact ? 40 : 56;
      const ch = cw * 1.42;
      const gap = compact ? 5 : 10;
      const totalW = cards.length * cw + (cards.length - 1) * gap;
      const sx = (w - totalW) / 2 + cw / 2;

      drawMathText(ctx, `Kartu Minimum: Target = ${target} (1× per kartu)`, w / 2, 28, {
        size: compact ? 13 : 18,
        color: COLORS.ink,
        bold: true
      });

      const dealP = easeOutExpo(seg(t, 0, 0.9));
      cards.forEach((v, i) => {
        drawPlayingCard(ctx, sx + i * (cw + gap), h * 0.29, cw, ch, {
          rank: rankLabel(v, false),
          suit: SUITS[i % SUITS.length],
          flipProgress: 1,
          alpha: dealP
        });
      });

      ctx.strokeStyle = '#E2E8F0';
      ctx.beginPath();
      ctx.moveTo(w / 2, h * 0.45);
      ctx.lineTo(w / 2, h * 0.92);
      ctx.stroke();

      drawMathText(ctx, 'Greedy (Ambil Terbesar)', w * 0.25, h * 0.5, {
        size: compact ? 12 : 15,
        color: COLORS.rose,
        bold: true,
        alpha: easeOutExpo(seg(t, 1.6, 2.2))
      });
      if (t >= 1.6) {
        const gCards = solved.greedy.used;
        const gw = gCards.length * (cw * 0.84) + (gCards.length - 1) * 6;
        const gsx = w * 0.25 - gw / 2 + (cw * 0.84) / 2;
        gCards.forEach((v, i) => {
          const p = easeOutBack(seg(t, 1.9 + i * 0.4, 2.4 + i * 0.4));
          drawPlayingCard(ctx, gsx + i * (cw * 0.84 + 6), h * 0.68, cw * 0.84, ch * 0.84, {
            rank: rankLabel(v, false),
            suit: SUITS[i % SUITS.length],
            flipProgress: 1,
            alpha: clamp01(p),
            liftY: lerp(-20, 0, clamp01(p)),
            accentColor: COLORS.rose
          });
        });
        drawMathText(
          ctx,
          `${gCards.join(' + ')} = ${target} (${solved.greedy.count} kartu)`,
          w * 0.25,
          h * 0.88,
          { size: compact ? 11 : 13, color: COLORS.rose, bold: true, mono: true, alpha: easeOutExpo(seg(t, 3.3, 3.9)) }
        );
      }

      drawMathText(ctx, 'Dynamic Programming', w * 0.75, h * 0.5, {
        size: compact ? 12 : 15,
        color: COLORS.emeraldDark,
        bold: true,
        alpha: easeOutExpo(seg(t, 4.3, 4.9))
      });
      if (t >= 4.3) {
        const dCards = solved.dp.used;
        const dw = dCards.length * (cw * 0.84) + (dCards.length - 1) * 8;
        const dsx = w * 0.75 - dw / 2 + (cw * 0.84) / 2;
        dCards.forEach((v, i) => {
          const p = easeOutBack(seg(t, 4.6 + i * 0.4, 5.1 + i * 0.4));
          drawPlayingCard(ctx, dsx + i * (cw * 0.84 + 8), h * 0.68, cw * 0.84, ch * 0.84, {
            rank: rankLabel(v, false),
            suit: SUITS[(i + 1) % SUITS.length],
            flipProgress: 1,
            alpha: clamp01(p),
            liftY: lerp(-20, 0, clamp01(p)),
            accentColor: COLORS.emerald
          });
        });
        drawMathText(
          ctx,
          `${dCards.join(' + ')} = ${target} (${solved.dp.minCards} kartu — Optimal)`,
          w * 0.75,
          h * 0.88,
          { size: compact ? 11 : 13, color: COLORS.emeraldDark, bold: true, mono: true, alpha: easeOutExpo(seg(t, 5.8, 6.4)) }
        );
      }
    }

    return { duration: totalDuration, beats, render: renderCards };
  }

  // Job Sequencing (Data Fiktif)
  const jobs = [
    { id: 'J1', label: 'Rekap bulanan', profit: 110, deadline: 2 },
    { id: 'J2', label: 'Validasi harian', profit: 47, deadline: 1 },
    { id: 'J3', label: 'Audit mutu', profit: 25, deadline: 2 },
    { id: 'J4', label: 'Update ICD', profit: 20, deadline: 1 }
  ];
  const jRes = solveJobSequencing(jobs);
  const totalDuration = 7.4;
  const beats = [
    { start: 0, end: 1.5, pseudoLine: 0, caption: 'Data Fiktif: Urutkan 4 tugas dari profit terbesar (J1: 110, J2: 47, J3: 25, J4: 20).' },
    { start: 1.5, end: 3.5, pseudoLine: 3, caption: jRes.steps[0].note },
    { start: 3.5, end: 5.5, pseudoLine: 3, caption: jRes.steps[1].note },
    { start: 5.5, end: totalDuration, pseudoLine: 2, caption: `J3 & J4 dilewati karena slot penuh. Jadwal final: ${jRes.schedule.join(' → ')} = ${jRes.totalProfit} poin.` }
  ];

  function renderJobs(ctx, w, h, t) {
    drawStageBackground(ctx, w, h, 'Data Fiktif • Job Sequencing');
    const compact = w < 480;
    drawMathText(ctx, 'Penjadwalan Tugas MIK (Maksimal 2 Slot Hari)', w / 2, 28, {
      size: compact ? 13 : 18,
      color: COLORS.ink,
      bold: true
    });

    const boxW = compact ? 70 : 124;
    const boxH = 52;
    const gap = compact ? 6 : 12;
    const sx = (w - (4 * boxW + 3 * gap)) / 2;
    const topY = 58;

    jobs.forEach((j, i) => {
      const x = sx + i * (boxW + gap);
      const skipped = (i === 2 || i === 3) && t >= 5.5;
      const active = (i === 0 && t >= 1.5 && t < 3.5) || (i === 1 && t >= 3.5 && t < 5.5);
      drawRoundedRect(ctx, x, topY, boxW, boxH, 8);
      ctx.fillStyle = active ? '#FFFBEB' : '#F8FAFC';
      ctx.fill();
      ctx.strokeStyle = skipped ? '#E2E8F0' : active ? COLORS.amber : '#CBD5E1';
      ctx.lineWidth = active ? 2 : 1;
      ctx.stroke();

      drawMathText(ctx, `${j.id} (${j.profit})`, x + boxW / 2, topY + 19, {
        size: compact ? 11 : 13,
        color: skipped ? COLORS.muted : COLORS.ink,
        bold: true
      });
      drawMathText(ctx, `DL: Hari ${j.deadline}`, x + boxW / 2, topY + 37, {
        size: compact ? 10 : 11,
        color: COLORS.muted,
        mono: true
      });
    });

    const slotW = compact ? 130 : 196;
    const slotH = 86;
    const slotGap = compact ? 14 : 32;
    const slotX1 = w / 2 - slotW - slotGap / 2;
    const slotX2 = w / 2 + slotGap / 2;
    const slotY = h * 0.56;

    const slots = [
      { x: slotX1, title: 'Slot Hari ke-1', job: t >= 3.8 ? jobs[1] : null, anim: seg(t, 3.7, 4.4) },
      { x: slotX2, title: 'Slot Hari ke-2', job: t >= 1.8 ? jobs[0] : null, anim: seg(t, 1.7, 2.4) }
    ];

    slots.forEach((s) => {
      drawRoundedRect(ctx, s.x, slotY, slotW, slotH, 10);
      ctx.fillStyle = s.job ? '#ECFDF5' : '#F8FAFC';
      ctx.fill();
      ctx.strokeStyle = s.job ? COLORS.emerald : '#CBD5E1';
      ctx.lineWidth = s.job ? 2 : 1.5;
      ctx.stroke();

      drawMathText(ctx, s.title, s.x + slotW / 2, slotY + 18, {
        size: 12,
        color: COLORS.blue,
        bold: true
      });
      if (s.job) {
        const p = easeOutBack(s.anim);
        drawMathText(ctx, `${s.job.id}: ${s.job.label}`, s.x + slotW / 2, slotY + 45, {
          size: compact ? 11 : 13,
          color: COLORS.ink,
          bold: true,
          alpha: clamp01(p)
        });
        drawMathText(ctx, `Profit ${s.job.profit}`, s.x + slotW / 2, slotY + 67, {
          size: 11,
          color: COLORS.emeraldDark,
          mono: true,
          bold: true,
          alpha: clamp01(p)
        });
      } else {
        drawMathText(ctx, '(Kosong)', s.x + slotW / 2, slotY + 52, {
          size: 12,
          color: COLORS.muted
        });
      }
    });

    if (t >= 1.6 && t < 3.5) {
      drawArrow(ctx, sx + boxW / 2, topY + boxH + 4, slotX2 + slotW / 2, slotY - 8, COLORS.amberDark, seg(t, 1.7, 2.3), 10);
    }
    if (t >= 3.6 && t < 5.5) {
      drawArrow(ctx, sx + boxW + gap + boxW / 2, topY + boxH + 4, slotX1 + slotW / 2, slotY - 8, COLORS.amberDark, seg(t, 3.7, 4.3), 10);
    }
  }

  return { duration: totalDuration, beats, render: renderJobs };
}
