import {
  COLORS,
  clamp01,
  lerp,
  easeInOutCubic,
  easeOutExpo,
  easeOutBack,
  seg,
  drawBlackboard,
  drawRoundedRect,
  drawMathText,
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

function rankLabel(val, isRmMode) {
  if (isRmMode) return String(val);
  return val === 1 ? 'A' : String(val);
}

/**
 * Episode 1: Searching (Binary Search vs Linear Search on face-down cards or RM Fiktif).
 */
export function buildSearchingTimeline({ mode = 'cards', algo = 'binary', target = 7 } = {}) {
  const isRm = mode === 'rm';
  const arr = isRm ? [...SEARCH_RM_ARRAY] : [...SEARCH_CARD_ARRAY];
  const binTrace = binarySearchSteps(arr, target);
  const linTrace = linearSearchSteps(arr, target);
  const trace = algo === 'binary' ? binTrace : linTrace;

  const dealDur = 0.95;
  const stepDur = 2.4;
  const summaryDur = 2.2;
  const stepsCount = trace.steps.length;
  const totalDuration = dealDur + stepsCount * stepDur + summaryDur;

  const beats = [
    {
      start: 0,
      end: dealDur,
      caption: isRm
        ? `Siapkan 9 Nomor RM fiktif terurut (indeks 0–8). Target pencarian: ${target}.`
        : `Letakkan 9 kartu remi terurut dalam posisi tertutup (indeks 0–8). Target: kartu ${target}.`
    }
  ];

  trace.steps.forEach((s, i) => {
    const start = dealDur + i * stepDur;
    beats.push({
      start,
      end: start + stepDur,
      stepIndex: i,
      caption: `Langkah ${s.step}: ${s.explanation}`
    });
  });

  const sumStart = dealDur + stepsCount * stepDur;
  const foundText =
    trace.foundIndex >= 0
      ? `Target ${target} ditemukan pada indeks [${trace.foundIndex}].`
      : `Target ${target} tidak ada di daftar (berhenti saat low > high).`;
  beats.push({
    start: sumStart,
    end: totalDuration,
    caption: `${foundText} Perbandingan total: Binary Search ${binTrace.comparisons} langkah vs Linear Search ${linTrace.comparisons} langkah.`
  });

  function render(ctx, w, h, t) {
    drawBlackboard(
      ctx,
      w,
      h,
      isRm ? 'Data Fiktif • Nomor RM' : 'Kartu Remi 1–9 (Alpro 14)'
    );

    const compact = w < 480;
    const n = arr.length;
    const marginX = compact ? 18 : 42;
    const gap = compact ? 4 : 10;
    const cw = Math.min(68, (w - marginX * 2 - gap * (n - 1)) / n);
    const ch = cw * 1.44;
    const totalRowW = n * cw + (n - 1) * gap;
    const startX = (w - totalRowW) / 2 + cw / 2;
    const cardY = h * 0.48;

    // Header Title + Target Pill
    drawMathText(
      ctx,
      `${algo === 'binary' ? 'Binary Search' : 'Linear Search'}  •  Target = ${target}`,
      w / 2,
      compact ? 36 : 42,
      { size: compact ? 14 : 18, color: COLORS.ink, bold: true, serif: false }
    );

    // Determine active step index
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

    // Formula banner above cards during steps
    if (curStep && t < sumStart) {
      const formulaAlpha = easeOutExpo(seg(stepLocal, 0.08, 0.35));
      if (algo === 'binary') {
        const eqText = `low = ${curStep.low},  high = ${curStep.high}   →   mid = (${curStep.low} + ${curStep.high}) // 2 = ${curStep.mid}`;
        drawMathText(ctx, eqText, w / 2, cardY - ch / 2 - (compact ? 38 : 48), {
          size: compact ? 12 : 16,
          color: COLORS.cyan,
          italic: true,
          alpha: formulaAlpha
        });

        const cmpReveal = easeOutExpo(seg(stepLocal, 0.42, 0.7));
        const cmpSign = curStep.comparison === 'equal' ? '=' : curStep.comparison === 'less' ? '<' : '>';
        const cmpColor =
          curStep.comparison === 'equal'
            ? COLORS.green
            : COLORS.gold;
        const cmpLabel =
          curStep.comparison === 'equal'
            ? `kartu[${curStep.mid}] = ${curStep.midValue} == ${target} (Ketemu)`
            : `${curStep.midValue} ${cmpSign} ${target}`;
        drawMathText(ctx, cmpLabel, w / 2, cardY - ch / 2 - (compact ? 18 : 22), {
          size: compact ? 12 : 15,
          color: cmpColor,
          bold: true,
          serif: true,
          alpha: cmpReveal
        });
      } else {
        const eqText = `Cek indeks [${curStep.index}]: nilai ${curStep.value} ${curStep.match ? '==' : '≠'} ${target}`;
        drawMathText(ctx, eqText, w / 2, cardY - ch / 2 - (compact ? 26 : 32), {
          size: compact ? 13 : 17,
          color: curStep.match ? COLORS.green : COLORS.gold,
          italic: true,
          alpha: formulaAlpha
        });
      }
    }

    // Draw 9 playing cards
    arr.forEach((val, idx) => {
      const cx = startX + idx * (cw + gap);
      const dealProgress = easeOutBack(seg(t, idx * 0.09, idx * 0.09 + 0.45));
      const dropY = lerp(-36, 0, clamp01(dealProgress));

      // Calculate flip state across timeline
      let flipProgress = 0;
      if (activeStepIdx >= 0) {
        const checkedIdx = algo === 'binary' ? 'mid' : 'index';
        for (let k = 0; k <= activeStepIdx; k += 1) {
          if (trace.steps[k][checkedIdx] === idx) {
            if (k < activeStepIdx) {
              flipProgress = 1;
            } else {
              flipProgress = easeInOutCubic(seg(stepLocal, 0.16, 0.56));
            }
          }
        }
      }

      // Eliminated / active / found visuals
      let alpha = clamp01(dealProgress);
      let liftY = dropY;
      let accentColor = null;

      if (curStep) {
        if (algo === 'binary') {
          const isOut = idx < curStep.low || idx > curStep.high;
          const isMid = idx === curStep.mid;
          const isFound = isMid && curStep.comparison === 'equal' && stepLocal >= 0.45;
          const dimNow = isOut
            ? 0.22
            : stepLocal > 0.72 &&
                ((curStep.comparison === 'less' && idx <= curStep.mid) ||
                  (curStep.comparison === 'greater' && idx >= curStep.mid))
              ? lerp(1, 0.24, easeInOutCubic(seg(stepLocal, 0.72, 0.98)))
              : 1;
          alpha *= dimNow;
          if (isFound) {
            liftY -= 12 * easeOutBack(seg(stepLocal, 0.45, 0.8));
            accentColor = COLORS.green;
          } else if (isMid) {
            liftY -= 10 * easeOutExpo(seg(stepLocal, 0.1, 0.35));
            accentColor = COLORS.gold;
          } else if (isOut) {
            liftY += 6;
          }
        } else {
          const isPast = idx < curStep.index;
          const isCur = idx === curStep.index;
          const isFound = isCur && curStep.match && stepLocal >= 0.45;
          if (isPast) {
            alpha *= 0.28;
            liftY += 6;
          } else if (isFound) {
            liftY -= 12;
            accentColor = COLORS.green;
          } else if (isCur) {
            liftY -= 10 * easeOutExpo(seg(stepLocal, 0.1, 0.35));
            accentColor = COLORS.gold;
          }
        }
      }

      drawPlayingCard(ctx, cx, cardY, cw, ch, {
        rank: rankLabel(val, isRm),
        suit: SUITS[idx % SUITS.length],
        sublabel: !compact && isRm ? 'RM' : '',
        flipProgress,
        alpha,
        liftY,
        accentColor,
        indexLabel: idx
      });
    });

    // Smoothly interpolated pointers & curly brace
    if (curStep && t < sumStart) {
      const ptrY = cardY + ch / 2 + 28;
      if (algo === 'binary') {
        const moveT = easeInOutCubic(seg(stepLocal, 0, 0.28));
        const prevLow = prevStep ? prevStep.low : curStep.low;
        const prevHigh = prevStep ? prevStep.high : curStep.high;
        const lowPos = lerp(prevLow, curStep.low, moveT);
        const highPos = lerp(prevHigh, curStep.high, moveT);

        const x1 = startX + lowPos * (cw + gap) - cw / 2 + 2;
        const x2 = startX + highPos * (cw + gap) + cw / 2 - 2;
        drawCurlyBrace(ctx, x1, x2, ptrY + 4, `rentang [${curStep.low}..${curStep.high}]`, COLORS.cyan, 1);

        const midX = startX + curStep.mid * (cw + gap);
        const isFound = curStep.comparison === 'equal' && stepLocal >= 0.45;
        drawPointer(
          ctx,
          midX,
          cardY - ch / 2 - 14,
          isFound ? 'KETEMU' : 'MID',
          isFound ? COLORS.green : COLORS.gold,
          false,
          easeOutExpo(seg(stepLocal, 0.05, 0.25))
        );
      } else {
        const curX = startX + curStep.index * (cw + gap);
        drawPointer(
          ctx,
          curX,
          cardY - ch / 2 - 14,
          curStep.match ? 'KETEMU' : 'CEK',
          curStep.match ? COLORS.green : COLORS.gold,
          false,
          1
        );
      }
    }

    // Final animated comparison bar chart on the blackboard
    if (t >= sumStart) {
      const p = easeOutExpo(seg(t, sumStart, sumStart + 1.0));
      const boxY = cardY + ch / 2 + 30;
      const barMaxW = Math.min(340, w * 0.56);
      const barLeft = (w - barMaxW) / 2 + 40;
      const maxSteps = Math.max(binTrace.comparisons, linTrace.comparisons, 1);

      drawMathText(ctx, 'Perbandingan Jumlah Langkah:', w / 2, boxY, {
        size: compact ? 12 : 14,
        color: COLORS.ink,
        bold: true,
        serif: false,
        alpha: p
      });

      const rows = [
        { label: 'Binary', val: binTrace.comparisons, color: COLORS.cyan, y: boxY + 24 },
        { label: 'Linear', val: linTrace.comparisons, color: COLORS.gold, y: boxY + 48 }
      ];
      rows.forEach((r) => {
        drawMathText(ctx, r.label, barLeft - 10, r.y + 7, {
          size: 12,
          color: r.color,
          bold: true,
          align: 'right',
          serif: false,
          alpha: p
        });
        const bw = Math.max(12, (r.val / maxSteps) * (barMaxW - 60) * p);
        drawRoundedRect(ctx, barLeft, r.y, bw, 14, 4);
        ctx.fillStyle = r.color;
        ctx.fill();
        drawMathText(ctx, `${r.val} langkah`, barLeft + bw + 8, r.y + 7, {
          size: 12,
          color: COLORS.ink,
          align: 'left',
          mono: true,
          alpha: p
        });
      });
    }
  }

  return {
    duration: totalDuration,
    beats,
    render
  };
}

/**
 * Episode 2: Sorting (Selection, Insertion, Bubble, Merge) with curved arcs and pass-table sync.
 */
export function buildSortingTimeline({ values = [7, 3, 9, 2, 5], algo = 'selection' } = {}) {
  const initial = [...values];
  const cards = initial.map((v, idx) => ({
    uid: `sort-${idx}-${v}`,
    value: v,
    rank: rankLabel(v, false),
    suit: SUITS[idx % SUITS.length]
  }));

  function alignIndices(targetArr) {
    const used = new Set();
    const posByUid = {};
    targetArr.forEach((val, slotIdx) => {
      const card = cards.find((c, ci) => c.value === val && !used.has(c.uid));
      if (card) {
        used.add(card.uid);
        posByUid[card.uid] = slotIdx;
      }
    });
    return posByUid;
  }

  if (algo === 'merge') {
    const trace = mergeSortSteps(initial);
    const introDur = 1.0;
    const stepDur = 2.0;
    const totalDuration = introDur + trace.steps.length * stepDur;
    const beats = [
      {
        start: 0,
        end: introDur,
        passIndex: -1,
        caption: `Susunan awal 5 kartu: [${initial.join(', ')}]. Merge Sort bekerja dengan Divide (pecah) lalu Merge (gabung urut).`
      }
    ];
    trace.steps.forEach((s, i) => {
      const start = introDur + i * stepDur;
      beats.push({
        start,
        end: start + stepDur,
        passIndex: i,
        caption: s.explanation
      });
    });

    function renderMerge(ctx, w, h, t) {
      drawBlackboard(ctx, w, h, 'Data Fiktif • Merge Sort (Divide & Conquer)');
      const compact = w < 480;
      const cw = compact ? 48 : 68;
      const ch = cw * 1.44;
      const gap = compact ? 8 : 16;

      drawMathText(ctx, 'Merge Sort — Divide & Combine', w / 2, compact ? 36 : 40, {
        size: compact ? 14 : 19,
        color: COLORS.ink,
        bold: true,
        serif: false
      });

      if (t < introDur) {
        const p = easeOutBack(seg(t, 0, 0.7));
        const totalW = cards.length * cw + (cards.length - 1) * gap;
        const sx = (w - totalW) / 2 + cw / 2;
        cards.forEach((c, idx) => {
          drawPlayingCard(ctx, sx + idx * (cw + gap), h * 0.52, cw, ch, {
            rank: c.rank,
            suit: c.suit,
            sublabel: `${c.value} hr`,
            flipProgress: 1,
            alpha: clamp01(p),
            liftY: lerp(-24, 0, clamp01(p)),
            indexLabel: idx
          });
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
          `Divide: [${step.result.join(', ')}]  →  [${step.left.join(', ')}]  |  [${step.right.join(', ')}]`,
          w / 2,
          compact ? 56 : 66,
          { size: compact ? 12 : 16, color: COLORS.cyan, italic: true }
        );

        const leftCount = step.left.length;
        const rightCount = step.right.length;
        const splitGap = compact ? 24 : 56;
        const leftW = leftCount * cw + (leftCount - 1) * gap;
        const rightW = rightCount * cw + (rightCount - 1) * gap;
        const combinedW = leftW + rightW + splitGap;
        const baseLeftX = (w - combinedW) / 2 + cw / 2;
        const baseRightX = baseLeftX + leftW + splitGap;
        const topY = h * 0.42;
        const bottomY = h * 0.62;
        const curY = lerp(topY, bottomY, p);

        // Draw branch lines
        drawArrow(ctx, w / 2, topY + 8, baseLeftX + leftW / 2 - cw / 2, bottomY - ch / 2 - 8, COLORS.cyan, p, -10);
        drawArrow(ctx, w / 2, topY + 8, baseRightX + rightW / 2 - cw / 2, bottomY - ch / 2 - 8, COLORS.lavender, p, -10);

        step.left.forEach((val, i) => {
          drawPlayingCard(ctx, baseLeftX + i * (cw + gap), curY, cw, ch, {
            rank: rankLabel(val, false),
            suit: SUITS[i % SUITS.length],
            sublabel: `${val} hr`,
            flipProgress: 1,
            accentColor: COLORS.cyan
          });
        });
        step.right.forEach((val, i) => {
          drawPlayingCard(ctx, baseRightX + i * (cw + gap), curY, cw, ch, {
            rank: rankLabel(val, false),
            suit: SUITS[(i + 2) % SUITS.length],
            sublabel: `${val} hr`,
            flipProgress: 1,
            accentColor: COLORS.lavender
          });
        });
      } else {
        drawMathText(
          ctx,
          `Merge: [${step.left.join(', ')}] + [${step.right.join(', ')}]  →  [${step.result.join(', ')}]`,
          w / 2,
          compact ? 56 : 66,
          { size: compact ? 12 : 16, color: COLORS.green, italic: true }
        );

        const totalW = step.result.length * cw + (step.result.length - 1) * gap;
        const sx = (w - totalW) / 2 + cw / 2;
        const curY = lerp(h * 0.62, h * 0.5, p);

        step.result.forEach((val, i) => {
          drawPlayingCard(ctx, sx + i * (cw + gap), curY, cw, ch, {
            rank: rankLabel(val, false),
            suit: SUITS[i % SUITS.length],
            sublabel: `${val} hr`,
            flipProgress: 1,
            accentColor: COLORS.green,
            indexLabel: i
          });
        });
      }
    }

    return { duration: totalDuration, beats, render: renderMerge };
  }

  // Selection, Insertion, Bubble Sort with continuous position interpolation
  const trace =
    algo === 'selection'
      ? selectionSortSteps(initial)
      : algo === 'insertion'
        ? insertionSortSteps(initial)
        : bubbleSortSteps(initial);

  const states = [
    { array: trace.initial, pass: 0, explanation: `Kondisi awal: [${trace.initial.join(', ')}]` },
    ...trace.passes.map((p) => ({ ...p, array: p.arrayAfter }))
  ];
  const posMaps = states.map((s) => alignIndices(s.array));

  const introDur = 1.0;
  const passDur = 2.4;
  const totalDuration = introDur + trace.passes.length * passDur;

  const beats = [
    {
      start: 0,
      end: introDur,
      passIndex: -1,
      caption: `Kondisi awal 5 kartu lama rawat (Data Fiktif): [${trace.initial.join(', ')}].`
    }
  ];
  trace.passes.forEach((p, idx) => {
    const start = introDur + idx * passDur;
    beats.push({
      start,
      end: start + passDur,
      passIndex: idx,
      caption: p.explanation
    });
  });

  const algoLabel =
    algo === 'selection'
      ? 'Selection Sort (Cari Terkecil)'
      : algo === 'insertion'
        ? 'Insertion Sort (Sisipkan Kartu)'
        : 'Bubble Sort (Tukar Bersebelahan)';

  function render(ctx, w, h, t) {
    drawBlackboard(ctx, w, h, `Data Fiktif • ${algoLabel}`);
    const compact = w < 480;
    const n = cards.length;
    const cw = compact ? 50 : 72;
    const ch = cw * 1.44;
    const gap = compact ? 8 : 18;
    const totalW = n * cw + (n - 1) * gap;
    const startX = (w - totalW) / 2 + cw / 2;
    const baseY = h * 0.56;

    drawMathText(ctx, algoLabel, w / 2, compact ? 36 : 40, {
      size: compact ? 14 : 19,
      color: COLORS.ink,
      bold: true,
      serif: false
    });

    if (t < introDur) {
      const p = easeOutBack(seg(t, 0, 0.7));
      cards.forEach((c, idx) => {
        drawPlayingCard(ctx, startX + idx * (cw + gap), baseY, cw, ch, {
          rank: c.rank,
          suit: c.suit,
          sublabel: `${c.value} hr`,
          flipProgress: 1,
          alpha: clamp01(p),
          liftY: lerp(-24, 0, clamp01(p)),
          indexLabel: idx
        });
      });
      return;
    }

    const rel = t - introDur;
    const pIdx = Math.min(trace.passes.length - 1, Math.floor(rel / passDur));
    const local = (rel - pIdx * passDur) / passDur;
    const fromMap = posMaps[pIdx];
    const toMap = posMaps[pIdx + 1];
    const passInfo = trace.passes[pIdx];

    // Formula / pass badge
    drawMathText(ctx, `Pass ${passInfo.pass}:  [${passInfo.arrayAfter.join(', ')}]`, w / 2, compact ? 54 : 64, {
      size: compact ? 13 : 17,
      color: COLORS.cyan,
      italic: true
    });

    const moveT = easeInOutCubic(seg(local, 0.22, 0.78));

    // Draw swap arc in Selection Sort when two cards exchange slots
    if (algo === 'selection' && passInfo.swapped) {
      const xA = startX + passInfo.swappedWith * (cw + gap);
      const xB = startX + passInfo.minIndex * (cw + gap);
      const arcP = seg(local, 0.08, 0.55);
      drawArrow(ctx, xB, baseY - ch / 2 - 8, xA, baseY - ch / 2 - 8, COLORS.gold, arcP, -36);
    }

    cards.forEach((c) => {
      const i0 = fromMap[c.uid];
      const i1 = toMap[c.uid];
      const x0 = startX + i0 * (cw + gap);
      const x1 = startX + i1 * (cw + gap);
      const cx = lerp(x0, x1, moveT);

      // Arcing lift when a card actually moves horizontally
      let liftY = 0;
      const moved = Math.abs(i1 - i0) > 0;
      if (moved) {
        const arcShape = Math.sin(moveT * Math.PI);
        if (algo === 'insertion' && i1 < i0) {
          // Key card lifts cleanly OVER shifted cards
          liftY = -58 * arcShape;
        } else if (i1 < i0) {
          liftY = -36 * arcShape;
        } else {
          liftY = 26 * arcShape;
        }
      }

      // Color role
      let accentColor = null;
      if (algo === 'selection') {
        if (i1 < passInfo.swappedWith) accentColor = COLORS.green;
        else if (i1 === passInfo.swappedWith) accentColor = local >= 0.78 ? COLORS.green : COLORS.gold;
      } else if (algo === 'insertion') {
        if (i1 === passInfo.insertedAt && local < 0.85) accentColor = COLORS.gold;
        else if (i1 <= pIdx + 1) accentColor = COLORS.green;
      } else if (algo === 'bubble') {
        if (i1 >= n - 1 - pIdx) accentColor = COLORS.green;
        else if (moved) accentColor = COLORS.gold;
      }

      drawPlayingCard(ctx, cx, baseY, cw, ch, {
        rank: c.rank,
        suit: c.suit,
        sublabel: `${c.value} hr`,
        flipProgress: 1,
        liftY,
        accentColor,
        indexLabel: local > 0.78 ? i1 : null
      });
    });

    // Bottom slot indices remain anchored at base
    if (local <= 0.78) {
      for (let i = 0; i < n; i += 1) {
        drawMathText(ctx, `[${i}]`, startX + i * (cw + gap), baseY + ch / 2 + 14, {
          size: 11,
          color: COLORS.muted,
          mono: true
        });
      }
    }
  }

  return {
    duration: totalDuration,
    beats,
    render
  };
}

/**
 * Episode 3: 4 Strategi Algoritma (Kartu Minimum Alpro 14, Tabel DP Audit RME, & Job Sequencing).
 */
export function buildStrategyTimeline({ subMode = 'cards' } = {}) {
  if (subMode === 'cards') {
    const cards = [1, 3, 4, 6, 8, 9];
    const target = 14;
    const solved = solveMinimumCards(cards, target);
    const totalDuration = 7.4;
    const beats = [
      {
        start: 0,
        end: 1.8,
        caption: `Tantangan Kartu Minimum (Fase 3): bentuk tepat ${target} dari [${cards.join(', ')}] dengan kartu sesedikit mungkin.`
      },
      {
        start: 1.8,
        end: 4.5,
        caption: `Strategi Greedy selalu ambil kartu terbesar yang muat: ${solved.greedy.used.join(' + ')} = ${target} (butuh ${solved.greedy.count} kartu).`
      },
      {
        start: 4.5,
        end: totalDuration,
        caption: `Strategi DP mengecek kombinasi optimal: ${solved.dp.used.join(' + ')} = ${target} — cukup ${solved.dp.minCards} kartu!`
      }
    ];

    function renderCards(ctx, w, h, t) {
      drawBlackboard(ctx, w, h, 'Minimum Card Challenge (Alpro 14)');
      const compact = w < 480;
      const cw = compact ? 42 : 58;
      const ch = cw * 1.42;
      const gap = compact ? 6 : 12;
      const totalW = cards.length * cw + (cards.length - 1) * gap;
      const sx = (w - totalW) / 2 + cw / 2;

      drawMathText(ctx, `Target = ${target}  (Maksimal 1× per kartu)`, w / 2, compact ? 36 : 40, {
        size: compact ? 13 : 18,
        color: COLORS.ink,
        bold: true,
        serif: false
      });

      // Top deck row
      const dealP = easeOutExpo(seg(t, 0, 1.0));
      cards.forEach((v, i) => {
        drawPlayingCard(ctx, sx + i * (cw + gap), h * 0.28, cw, ch, {
          rank: rankLabel(v, false),
          suit: SUITS[i % SUITS.length],
          flipProgress: 1,
          alpha: dealP
        });
      });

      // Divider line
      ctx.save();
      ctx.strokeStyle = COLORS.axis;
      ctx.beginPath();
      ctx.moveTo(w / 2, h * 0.45);
      ctx.lineTo(w / 2, h * 0.9);
      ctx.stroke();
      ctx.restore();

      // Left column: Greedy
      const gAlpha = easeOutExpo(seg(t, 1.8, 2.5));
      drawMathText(ctx, 'Greedy (Ambil Terbesar)', w * 0.25, h * 0.5, {
        size: compact ? 12 : 16,
        color: COLORS.coral,
        bold: true,
        serif: false,
        alpha: gAlpha
      });
      if (t >= 1.8) {
        const gCards = solved.greedy.used;
        const gw = gCards.length * (cw * 0.85) + (gCards.length - 1) * 6;
        const gsx = w * 0.25 - gw / 2 + (cw * 0.85) / 2;
        gCards.forEach((v, i) => {
          const p = easeOutBack(seg(t, 2.1 + i * 0.45, 2.6 + i * 0.45));
          drawPlayingCard(ctx, gsx + i * (cw * 0.85 + 6), h * 0.68, cw * 0.85, ch * 0.85, {
            rank: rankLabel(v, false),
            suit: SUITS[i % SUITS.length],
            flipProgress: 1,
            alpha: clamp01(p),
            liftY: lerp(-24, 0, clamp01(p)),
            accentColor: COLORS.coral
          });
        });
        drawMathText(
          ctx,
          `${gCards.join(' + ')} = ${target}  (${solved.greedy.count} kartu)`,
          w * 0.25,
          h * 0.88,
          { size: compact ? 11 : 14, color: COLORS.coral, bold: true, alpha: easeOutExpo(seg(t, 3.6, 4.2)) }
        );
      }

      // Right column: DP Optimal
      const dpAlpha = easeOutExpo(seg(t, 4.5, 5.2));
      drawMathText(ctx, 'Dynamic Programming', w * 0.75, h * 0.5, {
        size: compact ? 12 : 16,
        color: COLORS.green,
        bold: true,
        serif: false,
        alpha: dpAlpha
      });
      if (t >= 4.5) {
        const dCards = solved.dp.used;
        const dw = dCards.length * (cw * 0.85) + (dCards.length - 1) * 8;
        const dsx = w * 0.75 - dw / 2 + (cw * 0.85) / 2;
        dCards.forEach((v, i) => {
          const p = easeOutBack(seg(t, 4.8 + i * 0.45, 5.3 + i * 0.45));
          drawPlayingCard(ctx, dsx + i * (cw * 0.85 + 8), h * 0.68, cw * 0.85, ch * 0.85, {
            rank: rankLabel(v, false),
            suit: SUITS[(i + 1) % SUITS.length],
            flipProgress: 1,
            alpha: clamp01(p),
            liftY: lerp(-24, 0, clamp01(p)),
            accentColor: COLORS.green
          });
        });
        drawMathText(
          ctx,
          `${dCards.join(' + ')} = ${target}  (${solved.dp.minCards} kartu — Optimal!)`,
          w * 0.75,
          h * 0.88,
          { size: compact ? 11 : 14, color: COLORS.green, bold: true, alpha: easeOutExpo(seg(t, 6.0, 6.6)) }
        );
      }
    }

    return { duration: totalDuration, beats, render: renderCards };
  }

  if (subMode === 'knapsack') {
    const items = [
      { id: 'C', label: 'Poli C', weight: 2, value: 3 },
      { id: 'B', label: 'Poli B', weight: 3, value: 4 },
      { id: 'A', label: 'Poli A', weight: 4, value: 5 }
    ];
    const cap = 6;
    const res = solveKnapsack01(items, cap);
    const totalDuration = 9.0;
    const beats = [
      {
        start: 0,
        end: 2.0,
        caption: 'Data Fiktif Audit RME (batas 6 jam): Poli C(2j, 3p), B(3j, 4p), A(4j, 5p). Greedy pilih C+B = 7 poin.'
      },
      {
        start: 2.0,
        end: 4.5,
        caption: 'Isi Tabel DP baris 1 (Poli C) & baris 2 (Poli B): kapasitas 6 jam baru mencapai 7 poin.'
      },
      {
        start: 4.5,
        end: 7.0,
        caption: 'Baris 3 (Poli A: 4 jam, 5 poin): DP[3][6] = max(DP[2][6]=7, DP[2][2]+5 = 3+5 = 8) → pilih 8!'
      },
      {
        start: 7.0,
        end: totalDuration,
        caption: 'Backtracking jalur hijau: Poli A + Poli C (4 + 2 = 6 jam) memberi poin optimal 8, mengalahkan Greedy (7).'
      }
    ];

    function renderDp(ctx, w, h, t) {
      drawBlackboard(ctx, w, h, 'Data Fiktif • Audit RME 0/1 Knapsack');
      const compact = w < 480;

      drawMathText(ctx, 'Tabel DP[i][w] — Audit Rekam Medis (Maks 6 Jam)', w / 2, compact ? 34 : 38, {
        size: compact ? 12 : 17,
        color: COLORS.ink,
        bold: true,
        serif: false
      });
      drawMathText(ctx, 'Greedy Rasio: C + B = 7 poin   vs   DP Optimal: A + C = 8 poin', w / 2, compact ? 52 : 58, {
        size: compact ? 11 : 13,
        color: COLORS.gold,
        italic: true
      });

      const cols = cap + 1;
      const rows = items.length + 1;
      const labelW = compact ? 74 : 112;
      const cellW = Math.min(54, (w - labelW - 36) / cols);
      const cellH = compact ? 30 : 38;
      const gridW = labelW + cols * cellW;
      const gx = (w - gridW) / 2;
      const gy = compact ? 70 : 80;

      // Column headers w = 0..6
      for (let c = 0; c < cols; c += 1) {
        const cx = gx + labelW + c * cellW + cellW / 2;
        drawMathText(ctx, `${c}j`, cx, gy + 12, { size: 12, color: COLORS.cyan, bold: true, mono: true });
      }

      const pathSet = new Set(res.dp.pathCells.map((p) => `${p.i}-${p.w}`));
      const showBacktrack = t >= 7.0;

      const cellCenter = (i, c) => ({
        x: gx + labelW + c * cellW + cellW / 2,
        y: gy + 26 + i * cellH + cellH / 2
      });

      for (let i = 0; i < rows; i += 1) {
        const rowReveal =
          i === 0
            ? seg(t, 0.2, 0.8)
            : i === 1
              ? seg(t, 2.0, 2.9)
              : i === 2
                ? seg(t, 3.1, 4.1)
                : seg(t, 4.5, 6.2);

        const rowLabel =
          i === 0
            ? '0 (Kosong)'
            : `${items[i - 1].id} (${items[i - 1].weight}j,${items[i - 1].value}p)`;
        drawMathText(ctx, rowLabel, gx + labelW - 8, gy + 26 + i * cellH + cellH / 2, {
          size: compact ? 10 : 12,
          color: COLORS.ink,
          align: 'right',
          mono: true,
          alpha: clamp01(rowReveal + 0.25)
        });

        for (let c = 0; c < cols; c += 1) {
          const x = gx + labelW + c * cellW;
          const y = gy + 26 + i * cellH;
          const isFinal = i === 3 && c === 6;
          const isRefSkip = t >= 4.7 && t < 7.2 && i === 2 && c === 6;
          const isRefTake = t >= 4.7 && t < 7.2 && i === 2 && c === 2;
          const onPath = showBacktrack && pathSet.has(`${i}-${c}`);

          drawRoundedRect(ctx, x + 2, y + 2, cellW - 4, cellH - 4, 5);
          ctx.fillStyle = onPath
            ? 'rgba(131, 193, 103, 0.25)'
            : isFinal && t >= 5.5
              ? 'rgba(88, 196, 221, 0.26)'
              : isRefTake
                ? 'rgba(245, 208, 66, 0.24)'
                : isRefSkip
                  ? 'rgba(148, 163, 184, 0.2)'
                  : 'rgba(255, 255, 255, 0.04)';
          ctx.fill();
          ctx.strokeStyle = onPath
            ? COLORS.green
            : isFinal && t >= 5.5
              ? COLORS.cyan
              : isRefTake
                ? COLORS.gold
                : 'rgba(148, 163, 184, 0.24)';
          ctx.lineWidth = onPath || (isFinal && t >= 5.5) ? 2 : 1;
          ctx.stroke();

          if (rowReveal > 0.05) {
            drawMathText(ctx, String(res.dp.table[i][c]), x + cellW / 2, y + cellH / 2, {
              size: compact ? 12 : 14,
              color: onPath ? COLORS.green : isFinal && t >= 5.5 ? COLORS.cyan : COLORS.ink,
              bold: onPath || isFinal,
              mono: true,
              alpha: easeOutExpo(rowReveal)
            });
          }
        }
      }

      // Draw animated parent arrows into DP[3][6]
      if (t >= 4.8 && t < 7.3) {
        const ap = seg(t, 4.9, 5.7);
        const pTake = cellCenter(2, 2);
        const pTarget = cellCenter(3, 6);
        drawArrow(ctx, pTake.x, pTake.y + 8, pTarget.x - 10, pTarget.y - 6, COLORS.gold, ap, 18);
      }

      const eqAlpha = easeOutExpo(seg(t, 5.1, 5.8));
      drawMathText(
        ctx,
        'DP[3][6] = max(DP[2][6],  DP[2][6 − 4] + 5) = max(7,  3 + 5) = 8',
        w / 2,
        gy + 26 + rows * cellH + 22,
        { size: compact ? 11 : 15, color: COLORS.cyan, italic: true, alpha: eqAlpha }
      );
    }

    return { duration: totalDuration, beats, render: renderDp };
  }

  // Job Sequencing (Data Fiktif)
  const jobs = [
    { id: 'J1', label: 'Rekap bulanan', profit: 110, deadline: 2 },
    { id: 'J2', label: 'Validasi harian', profit: 47, deadline: 1 },
    { id: 'J3', label: 'Audit mutu', profit: 25, deadline: 2 },
    { id: 'J4', label: 'Update ICD', profit: 20, deadline: 1 }
  ];
  const jRes = solveJobSequencing(jobs);
  const totalDuration = 7.6;
  const beats = [
    { start: 0, end: 1.6, caption: 'Data Fiktif: Urutkan 4 tugas MIK dari profit tertinggi (J1: 110, J2: 47, J3: 25, J4: 20).' },
    { start: 1.6, end: 3.6, caption: jRes.steps[0].note },
    { start: 3.6, end: 5.6, caption: jRes.steps[1].note },
    { start: 5.6, end: totalDuration, caption: `J3 & J4 dilewati karena semua slot penuh. Jadwal final: ${jRes.schedule.join(' → ')} = ${jRes.totalProfit} poin.` }
  ];

  function renderJobs(ctx, w, h, t) {
    drawBlackboard(ctx, w, h, 'Data Fiktif • Job Sequencing (Greedy)');
    const compact = w < 480;
    drawMathText(ctx, 'Penjadwalan Tugas MIK (Maksimal 2 Slot Hari)', w / 2, compact ? 36 : 40, {
      size: compact ? 13 : 18,
      color: COLORS.ink,
      bold: true,
      serif: false
    });

    const boxW = compact ? 70 : 126;
    const boxH = 54;
    const gap = compact ? 6 : 14;
    const sx = (w - (4 * boxW + 3 * gap)) / 2;
    const topY = 66;

    jobs.forEach((j, i) => {
      const x = sx + i * (boxW + gap);
      const skipped = (i === 2 || i === 3) && t >= 5.6;
      const active = (i === 0 && t >= 1.6 && t < 3.6) || (i === 1 && t >= 3.6 && t < 5.6);
      drawRoundedRect(ctx, x, topY, boxW, boxH, 8);
      ctx.fillStyle = active ? 'rgba(245, 208, 66, 0.18)' : 'rgba(255, 255, 255, 0.05)';
      ctx.fill();
      ctx.strokeStyle = skipped ? 'rgba(148,163,184,0.25)' : active ? COLORS.gold : COLORS.cyan;
      ctx.lineWidth = active ? 2 : 1;
      ctx.stroke();

      drawMathText(ctx, `${j.id} (${j.profit})`, x + boxW / 2, topY + 20, {
        size: compact ? 11 : 14,
        color: skipped ? COLORS.muted : COLORS.ink,
        bold: true,
        serif: false
      });
      drawMathText(ctx, `DL: Hari ${j.deadline}`, x + boxW / 2, topY + 38, {
        size: compact ? 10 : 12,
        color: COLORS.muted,
        mono: true
      });
    });

    // Two slots at bottom
    const slotW = compact ? 132 : 200;
    const slotH = 88;
    const slotGap = compact ? 14 : 36;
    const slotX1 = w / 2 - slotW - slotGap / 2;
    const slotX2 = w / 2 + slotGap / 2;
    const slotY = h * 0.56;

    const slots = [
      { x: slotX1, title: 'Slot Hari ke-1', job: t >= 3.9 ? jobs[1] : null, anim: seg(t, 3.8, 4.6) },
      { x: slotX2, title: 'Slot Hari ke-2', job: t >= 1.9 ? jobs[0] : null, anim: seg(t, 1.8, 2.6) }
    ];

    slots.forEach((s) => {
      drawRoundedRect(ctx, s.x, slotY, slotW, slotH, 10);
      ctx.fillStyle = s.job ? 'rgba(131, 193, 103, 0.16)' : 'rgba(255, 255, 255, 0.03)';
      ctx.fill();
      ctx.strokeStyle = s.job ? COLORS.green : COLORS.axis;
      ctx.lineWidth = s.job ? 2 : 1.5;
      ctx.stroke();

      drawMathText(ctx, s.title, s.x + slotW / 2, slotY + 18, {
        size: 12,
        color: COLORS.cyan,
        bold: true,
        serif: false
      });
      if (s.job) {
        const p = easeOutBack(s.anim);
        drawMathText(ctx, `${s.job.id}: ${s.job.label}`, s.x + slotW / 2, slotY + 46, {
          size: compact ? 12 : 14,
          color: COLORS.ink,
          bold: true,
          serif: false,
          alpha: clamp01(p)
        });
        drawMathText(ctx, `Profit ${s.job.profit}`, s.x + slotW / 2, slotY + 68, {
          size: 12,
          color: COLORS.green,
          mono: true,
          alpha: clamp01(p)
        });
      } else {
        drawMathText(ctx, '(Kosong)', s.x + slotW / 2, slotY + 52, {
          size: 13,
          color: COLORS.muted,
          serif: false
        });
      }
    });

    if (t >= 1.8 && t < 3.6) {
      drawArrow(ctx, sx + boxW / 2, topY + boxH + 6, slotX2 + slotW / 2, slotY - 8, COLORS.gold, seg(t, 1.8, 2.5), 10);
    }
    if (t >= 3.6 && t < 5.6) {
      drawArrow(ctx, sx + boxW + gap + boxW / 2, topY + boxH + 6, slotX1 + slotW / 2, slotY - 8, COLORS.gold, seg(t, 3.8, 4.5), 10);
    }
  }

  return { duration: totalDuration, beats, render: renderJobs };
}

/**
 * Episode 4: Mini-Kode, Tracing Logic Error & Boundary Value Test Case.
 */
export function buildCodingTimeline({ subMode = 'bug' } = {}) {
  if (subMode === 'bug') {
    const totalDuration = 8.4;
    const beats = [
      {
        start: 0,
        end: 2.0,
        caption: 'Data Fiktif: fungsi rata_kunjungan(20, 40) berniat menghitung rata-rata kunjungan 2 poli.'
      },
      {
        start: 2.0,
        end: 4.5,
        caption: 'Hati-hati prioritas operator! Pembagian (/) dihitung duluan: 40 / 2 = 20.0, lalu 20 + 20.0 = 40.0 (Logic Error).'
      },
      {
        start: 4.5,
        end: totalDuration,
        caption: 'Perbaikan: tambahkan tanda kurung (a + b) / 2 sehingga (20 + 40) / 2 = 30.0 sesuai harapan.'
      }
    ];

    function renderBug(ctx, w, h, t) {
      drawBlackboard(ctx, w, h, 'Data Fiktif • Tracing Logic Error');
      const compact = w < 480;
      const cx = w / 2;

      drawMathText(ctx, 'Tracing & Perbaikan Logic Error (Python)', cx, compact ? 36 : 40, {
        size: compact ? 13 : 18,
        color: COLORS.ink,
        bold: true,
        serif: false
      });

      const codeBoxW = Math.min(480, w - 32);
      const codeX = cx - codeBoxW / 2;
      const codeY = compact ? 54 : 62;
      drawRoundedRect(ctx, codeX, codeY, codeBoxW, 92, 10);
      ctx.fillStyle = '#131822';
      ctx.fill();
      ctx.strokeStyle = '#253044';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      const fixed = t >= 4.8;
      const line2 = fixed ? '    return (a + b) / 2' : '    return a + b / 2';
      drawMathText(ctx, 'def rata_kunjungan(a, b):', codeX + 18, codeY + 24, {
        size: compact ? 12 : 15,
        color: COLORS.cyan,
        align: 'left',
        mono: true
      });
      drawMathText(ctx, line2, codeX + 18, codeY + 48, {
        size: compact ? 12 : 15,
        color: fixed ? COLORS.green : COLORS.coral,
        bold: true,
        align: 'left',
        mono: true
      });
      drawMathText(ctx, 'print(rata_kunjungan(20, 40))', codeX + 18, codeY + 72, {
        size: compact ? 12 : 15,
        color: COLORS.ink,
        align: 'left',
        mono: true
      });

      // Evaluation trace area
      if (t >= 1.2 && t < 4.8) {
        const p1 = easeOutExpo(seg(t, 1.4, 2.2));
        const p2 = easeOutExpo(seg(t, 2.5, 3.4));
        drawMathText(ctx, '20  +  (40 / 2)', cx, h * 0.62, {
          size: compact ? 17 : 22,
          color: COLORS.gold,
          italic: true,
          alpha: p1
        });
        drawMathText(ctx, '=  20  +  20.0  =  40.0   (Logic Error!)', cx, h * 0.77, {
          size: compact ? 15 : 20,
          color: COLORS.coral,
          bold: true,
          alpha: p2
        });
      }

      if (t >= 4.8) {
        const p3 = easeOutExpo(seg(t, 5.0, 5.9));
        const p4 = easeOutBack(seg(t, 6.2, 7.0));
        drawMathText(ctx, '(20 + 40)  /  2', cx, h * 0.62, {
          size: compact ? 17 : 22,
          color: COLORS.cyan,
          italic: true,
          alpha: p3
        });
        drawMathText(ctx, '=  60 / 2  =  30.0   (Benar!)', cx, h * 0.77, {
          size: compact ? 16 : 21,
          color: COLORS.green,
          bold: true,
          alpha: clamp01(p4)
        });
      }
    }

    return { duration: totalDuration, beats, render: renderBug };
  }

  // Boundary Value Number Line (BOR 0..100, Ideal >= 60, Data Fiktif)
  const totalDuration = 7.4;
  const beats = [
    { start: 0, end: 2.0, caption: 'Data Fiktif: Validasi BOR menerima rentang 0–100, dan kategori Ideal mulai >= 60.' },
    { start: 2.0, end: 4.8, caption: 'Boundary Value menguji tepat di sekitar batas 60 yaitu 59, 60, dan 61 untuk mendeteksi bug > vs >=.' },
    { start: 4.8, end: totalDuration, caption: 'Normal Testing cek angka umum (80), sedangkan Invalid Input (-10 dan 120) harus ditolak.' }
  ];

  function renderBoundary(ctx, w, h, t) {
    drawBlackboard(ctx, w, h, 'Data Fiktif • Strategi Test Case');
    const compact = w < 480;
    drawMathText(ctx, 'Strategi Data Uji: Normal, Boundary & Invalid', w / 2, compact ? 36 : 40, {
      size: compact ? 13 : 18,
      color: COLORS.ink,
      bold: true,
      serif: false
    });

    const minV = -20;
    const maxV = 125;
    const leftX = compact ? 28 : 56;
    const rightX = w - leftX;
    const lineY = h * 0.52;
    const mapX = (val) => leftX + ((val - minV) / (maxV - minV)) * (rightX - leftX);

    // Shaded valid band [0, 100]
    const x0 = mapX(0);
    const x100 = mapX(100);
    ctx.fillStyle = 'rgba(88, 196, 221, 0.12)';
    ctx.fillRect(x0, lineY - 22, x100 - x0, 44);

    // Axis line
    ctx.strokeStyle = COLORS.ink;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(leftX, lineY);
    ctx.lineTo(rightX, lineY);
    ctx.stroke();

    [0, 60, 100].forEach((tick) => {
      const tx = mapX(tick);
      ctx.beginPath();
      ctx.moveTo(tx, lineY - 8);
      ctx.lineTo(tx, lineY + 8);
      ctx.strokeStyle = tick === 60 ? COLORS.gold : COLORS.cyan;
      ctx.stroke();
      drawMathText(ctx, String(tick), tx, lineY + 24, {
        size: 12,
        color: tick === 60 ? COLORS.gold : COLORS.cyan,
        bold: true,
        mono: true
      });
    });

    const markers = [
      { v: 59, label: '59', group: 'Boundary', color: COLORS.gold, start: 2.0, dy: -36 },
      { v: 60, label: '60', group: 'Boundary', color: COLORS.gold, start: 2.5, dy: -56 },
      { v: 61, label: '61', group: 'Boundary', color: COLORS.gold, start: 3.0, dy: -36 },
      { v: 80, label: '80 (Normal)', group: 'Normal', color: COLORS.green, start: 4.8, dy: -46 },
      { v: -10, label: '-10 (Invalid)', group: 'Invalid', color: COLORS.coral, start: 5.4, dy: -46 },
      { v: 120, label: '120 (Invalid)', group: 'Invalid', color: COLORS.coral, start: 5.8, dy: -46 }
    ];

    markers.forEach((m) => {
      const p = easeOutBack(seg(t, m.start, m.start + 0.55));
      if (p <= 0.02) return;
      const mx = mapX(m.v);
      ctx.save();
      ctx.globalAlpha = clamp01(p);
      ctx.beginPath();
      ctx.arc(mx, lineY, 5.5, 0, Math.PI * 2);
      ctx.fillStyle = m.color;
      ctx.fill();
      drawMathText(ctx, m.label, mx, lineY + m.dy, {
        size: compact ? 10 : 12,
        color: m.color,
        bold: true,
        mono: true,
        alpha: clamp01(p)
      });
      ctx.restore();
    });
  }

  return { duration: totalDuration, beats, render: renderBoundary };
}
