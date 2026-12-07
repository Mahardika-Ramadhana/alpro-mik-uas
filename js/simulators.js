import {
  linearSearchSteps,
  binarySearchSteps,
  selectionSortSteps,
  insertionSortSteps,
  bubbleSortSteps,
  mergeSortSteps,
  solveKnapsack01,
  solveCoinChange,
  solveMinimumCards,
  solveJobSequencing
} from './algorithms.js';

const SUITS = ['♠', '♥', '♦', '♣'];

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

function prefersReducedMotion() {
  return typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function formatCardRank(value) {
  if (value === 1) return 'A';
  if (value <= 10) return String(value);
  return String(value);
}

function isRedSuit(suit) {
  return suit === '♥' || suit === '♦';
}

/**
 * Create an authentic 2-sided playing card DOM element with 3D flip support.
 */
function createPlayingCard({
  id,
  rank,
  suit,
  index = null,
  sublabel = '',
  faceUp = true,
  state = 'default',
  pointer = '',
  pointerVariant = 'visible',
  clickable = false,
  ariaLabel = '',
  onClick = null
}) {
  const redClass = isRedSuit(suit) ? ' playing-card--red' : '';
  const flipClass = faceUp ? ' playing-card--flipped' : '';
  const clickClass = clickable ? ' playing-card--clickable' : '';
  const stateClass = state !== 'default' ? ` playing-card--${state}` : '';

  const tagName = clickable ? 'button' : 'div';
  const cardAttrs = {
    className: `playing-card${redClass}${flipClass}${clickClass}${stateClass}`,
    'data-card-id': id
  };
  if (clickable) {
    cardAttrs.type = 'button';
    cardAttrs['aria-label'] = ariaLabel || `Kartu ${rank} ${suit}`;
    if (onClick) cardAttrs.onClick = onClick;
  }

  const cardBtn = el(tagName, cardAttrs, [
    el('div', { className: 'playing-card__inner' }, [
      el('div', { className: 'playing-card__face playing-card__back', 'aria-hidden': 'true' }, [
        el('div', { className: 'playing-card__back-crest', textContent: '?' })
      ]),
      el('div', { className: 'playing-card__face playing-card__front' }, [
        el('div', { className: 'card-corner' }, [
          el('span', { className: 'card-corner__rank', textContent: rank }),
          el('span', { className: 'card-corner__suit', textContent: suit })
        ]),
        el('div', { className: 'card-center' }, [
          el('span', { className: 'card-center__suit', textContent: suit }),
          sublabel ? el('span', { className: 'card-center__sub', textContent: sublabel }) : null
        ]),
        el('div', { className: 'card-corner card-corner--bottom', 'aria-hidden': 'true' }, [
          el('span', { className: 'card-corner__rank', textContent: rank }),
          el('span', { className: 'card-corner__suit', textContent: suit })
        ])
      ])
    ])
  ]);

  const slot = el('div', { className: 'card-slot' }, [cardBtn]);
  if (index !== null && index !== undefined) {
    slot.appendChild(el('span', { className: 'card-slot__idx', textContent: `[${index}]` }));
  }
  if (pointer !== null) {
    const ptrCls = pointer
      ? `card-slot__pointer card-slot__pointer--${pointerVariant}`
      : 'card-slot__pointer';
    slot.appendChild(el('span', { className: ptrCls, textContent: pointer || '\u00A0' }));
  }
  return slot;
}

/**
 * FLIP animation helper: smoothly glides cards from their old positions to new positions.
 */
function animateFlipMove(stageEl, mutateDomFn, duration = 450) {
  const skipAnim = prefersReducedMotion() || typeof Element.prototype.animate !== 'function';
  const prevBoxes = new Map();

  if (!skipAnim) {
    stageEl.querySelectorAll('[data-card-id]').forEach((node) => {
      prevBoxes.set(node.getAttribute('data-card-id'), node.getBoundingClientRect());
    });
  }

  mutateDomFn();

  if (skipAnim || prevBoxes.size === 0) return;

  stageEl.querySelectorAll('[data-card-id]').forEach((node) => {
    const id = node.getAttribute('data-card-id');
    const prev = prevBoxes.get(id);
    if (!prev) return;
    const next = node.getBoundingClientRect();
    const dx = prev.left - next.left;
    const dy = prev.top - next.top;
    if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return;

    node.animate(
      [
        { transform: `translate(${dx}px, ${dy}px) scale(1.04)` },
        { transform: `translate(${dx * 0.45}px, ${dy * 0.45 - 12}px) scale(1.06)` },
        { transform: 'translate(0px, 0px) scale(1)' }
      ],
      {
        duration,
        easing: 'cubic-bezier(0.22, 1, 0.36, 1)'
      }
    );
  });
}

function buildSortCards(values, unitSuffix = '') {
  const usedCounts = new Map();
  return values.map((val, i) => {
    const seen = usedCounts.get(val) || 0;
    usedCounts.set(val, seen + 1);
    return {
      uid: `c-${val}-${seen}`,
      value: val,
      rank: formatCardRank(val),
      suit: SUITS[i % SUITS.length],
      sublabel: unitSuffix ? `${val} ${unitSuffix}` : ''
    };
  });
}

/**
 * Reorder card objects to match target value array cleanly (preserving unique card UIDs).
 */
function alignCardsToValues(cards, values) {
  const pool = [...cards];
  const result = [];
  for (const val of values) {
    const idx = pool.findIndex((c) => c.value === val);
    if (idx >= 0) {
      result.push(pool.splice(idx, 1)[0]);
    }
  }
  return result;
}

/**
 * First-viewport live card table demo on Home ("Mulai Cepat").
 */
export function renderHeroCardDemo(container, onGoSearching, onGoSorting) {
  const searchDeck = [1, 2, 3, 5, 7, 8, 9].map((v, i) => ({
    uid: `hero-s-${v}`,
    value: v,
    rank: formatCardRank(v),
    suit: SUITS[i % SUITS.length]
  }));
  const sortInitial = [7, 3, 9, 2, 5];

  let mode = 'search'; // 'search' | 'sort'
  let timer = null;
  let stepCursor = 0;

  const table = el('section', { className: 'card-table', 'aria-label': 'Meja Kartu Remi Interaktif' });
  const header = el('div', { className: 'card-table__header' }, [
    el('h3', { className: 'card-table__title', textContent: 'Meja Kartu Remi — Coba Langsung' }),
    el('span', { className: 'card-table__badge', textContent: 'Sesuai Permainan Kartu Kelas' })
  ]);

  const controls = el('div', { className: 'card-table__controls' });
  const stage = el('div', { className: 'cards-stage' });
  const note = el('div', { className: 'table-note' });

  table.append(header, controls, stage, note);
  container.appendChild(table);

  function stopTimer() {
    if (timer) {
      clearInterval(timer);
      timer = null;
    }
  }

  function startSearchDemo() {
    stopTimer();
    mode = 'search';
    stepCursor = 0;
    render();
    const trace = binarySearchSteps(searchDeck.map((c) => c.value), 7);
    timer = setInterval(() => {
      if (stepCursor < trace.steps.length - 1) {
        stepCursor += 1;
        render();
      } else {
        stopTimer();
      }
    }, 950);
  }

  function startSortDemo() {
    stopTimer();
    mode = 'sort';
    stepCursor = 0;
    render();
    const trace = selectionSortSteps(sortInitial);
    timer = setInterval(() => {
      if (stepCursor < trace.passes.length) {
        stepCursor += 1;
        render();
      } else {
        stopTimer();
      }
    }, 950);
  }

  function renderControls() {
    controls.innerHTML = '';
    controls.append(
      el('button', {
        type: 'button',
        className: mode === 'search' ? 'btn btn--table-primary btn--sm' : 'btn btn--table btn--sm',
        textContent: 'Putar Binary Search (Cari 7)',
        onClick: startSearchDemo
      }),
      el('button', {
        type: 'button',
        className: mode === 'sort' ? 'btn btn--table-primary btn--sm' : 'btn btn--table btn--sm',
        textContent: 'Putar Selection Sort (5 Kartu)',
        onClick: startSortDemo
      }),
      el('button', {
        type: 'button',
        className: 'btn btn--table btn--sm',
        textContent: mode === 'search' ? 'Buka Modul Searching →' : 'Buka Modul Sorting →',
        onClick: () => (mode === 'search' ? onGoSearching() : onGoSorting())
      })
    );
  }

  function render() {
    renderControls();
    if (mode === 'search') {
      const vals = searchDeck.map((c) => c.value);
      const trace = binarySearchSteps(vals, 7);
      const cur = trace.steps[Math.min(stepCursor, trace.steps.length - 1)];

      stage.innerHTML = '';
      searchDeck.forEach((c, idx) => {
        const isOut = idx < cur.low || idx > cur.high;
        const isMid = idx === cur.mid;
        const isFound = isMid && cur.comparison === 'equal';
        const faceUp = isMid || (stepCursor > 0 && trace.steps.slice(0, stepCursor).some((s) => s.mid === idx));

        let state = 'default';
        if (isOut) state = 'eliminated';
        else if (isFound) state = 'found';
        else if (isMid) state = 'active';

        let ptr = '';
        let ptrVar = 'visible';
        if (isMid) {
          ptr = isFound ? 'KETEMU' : 'MID';
          ptrVar = isFound ? 'found' : 'mid';
        } else if (idx === cur.low && idx === cur.high) {
          ptr = 'L / H';
        } else if (idx === cur.low) {
          ptr = 'LOW';
        } else if (idx === cur.high) {
          ptr = 'HIGH';
        }

        stage.appendChild(
          createPlayingCard({
            id: c.uid,
            rank: c.rank,
            suit: c.suit,
            index: idx,
            faceUp,
            state,
            pointer: ptr,
            pointerVariant: ptrVar
          })
        );
      });
      note.textContent = `Binary Search (Cari kartu 7): ${cur.explanation}`;
      return;
    }

    // Sort mode with real FLIP card sliding
    const trace = selectionSortSteps(sortInitial);
    const sortCards = buildSortCards(sortInitial);
    const activeArr = stepCursor === 0 ? trace.initial : trace.passes[stepCursor - 1].arrayAfter;
    const orderedCards = alignCardsToValues(sortCards, activeArr);

    animateFlipMove(stage, () => {
      stage.innerHTML = '';
      orderedCards.forEach((c, idx) => {
        const isSorted = stepCursor > 0 && idx < stepCursor;
        const justPlaced = stepCursor > 0 && idx === stepCursor - 1;
        stage.appendChild(
          createPlayingCard({
            id: c.uid,
            rank: c.rank,
            suit: c.suit,
            index: idx,
            faceUp: true,
            state: justPlaced ? 'active' : isSorted ? 'sorted' : 'default',
            pointer: justPlaced ? 'TERKECIL' : isSorted ? 'URUT' : '',
            pointerVariant: isSorted ? 'found' : 'mid'
          })
        );
      });
    });

    note.textContent =
      stepCursor === 0
        ? `Kartu awal acak: [${trace.initial.join(', ')}]. Mulai Selection Sort dari kiri.`
        : trace.passes[stepCursor - 1].explanation;
  }

  render();
}

/**
 * Upgraded Searching Simulator: supports Playing Cards (1-9, face-down) & RM Fiktif,
 * Auto-Play Binary vs Linear Search, plus hands-on "Tebak Sendiri" (Search Challenge IV).
 */
export function renderSearchingSimulator(container, spec) {
  const cardDeck = [1, 2, 3, 4, 5, 6, 7, 8, 9];
  const rmDeck = [...spec.defaultArray];

  let datasetKind = 'cards'; // 'cards' | 'rm'
  let interactionMode = 'watch'; // 'watch' | 'play'
  let algo = 'binary';
  let target = 7;
  let stepIdx = 0;
  let autoTimer = null;

  // For hands-on "Tebak Sendiri" mode
  let guessedIndices = new Set();
  let lastGuessFeedback = 'Semua kartu masih tertutup. Ketuk kartu mana saja untuk mulai mencari target.';

  const table = el('section', { className: 'card-table' });
  const header = el('div', { className: 'card-table__header' }, [
    el('h3', { className: 'card-table__title', textContent: 'Meja Kartu Searching' }),
    el('span', { className: 'card-table__badge', id: 'search-mode-badge', textContent: 'Kartu Remi 1–9 (Alpro 14)' })
  ]);

  const controls = el('div', { className: 'card-table__controls' });
  const presetRow = el('div', { className: 'btn-group', style: 'margin-top:0;margin-bottom:0.5rem;' });
  const stage = el('div', { className: 'cards-stage' });
  const navRow = el('div', { className: 'btn-group' });
  const note = el('div', { className: 'table-note' });
  const compareNote = el('p', { className: 'small', style: 'color:#C2D9D2;margin-top:0.55rem;' });

  table.append(header, controls, presetRow, stage, navRow, note, compareNote);
  container.appendChild(table);

  function stopAuto() {
    if (autoTimer) {
      clearInterval(autoTimer);
      autoTimer = null;
    }
  }

  function currentArray() {
    return datasetKind === 'cards' ? cardDeck : rmDeck;
  }

  function resetPlayGuess(newTarget = null) {
    stopAuto();
    if (newTarget !== null) target = newTarget;
    guessedIndices = new Set();
    lastGuessFeedback = `Target tersembunyi: ${target}. Coba temukan dengan klik kartu sesedikit mungkin!`;
  }

  function buildControls() {
    controls.innerHTML = '';

    const dataSel = el('select', { className: 'table-select', 'aria-label': 'Pilih jenis kartu' }, [
      el('option', { value: 'cards', textContent: 'Kartu Remi 1–9 (Tertutup)' }),
      el('option', { value: 'rm', textContent: 'Nomor RM Fiktif (Data Fiktif)' })
    ]);
    dataSel.value = datasetKind;
    dataSel.addEventListener('change', () => {
      stopAuto();
      datasetKind = dataSel.value;
      target = datasetKind === 'cards' ? 7 : spec.presets[0].target;
      stepIdx = 0;
      resetPlayGuess(target);
      render();
    });

    const modeSel = el('select', { className: 'table-select', 'aria-label': 'Mode latihan meja' }, [
      el('option', { value: 'watch', textContent: 'Tonton Langkah Algoritma' }),
      el('option', { value: 'play', textContent: 'Main Tebak Sendiri (Challenge)' })
    ]);
    modeSel.value = interactionMode;
    modeSel.addEventListener('change', () => {
      stopAuto();
      interactionMode = modeSel.value;
      stepIdx = 0;
      resetPlayGuess(target);
      render();
    });

    controls.append(dataSel, modeSel);

    if (interactionMode === 'watch') {
      const algoSel = el('select', { className: 'table-select', 'aria-label': 'Pilih algoritma' }, [
        el('option', { value: 'binary', textContent: 'Binary Search' }),
        el('option', { value: 'linear', textContent: 'Linear Search' })
      ]);
      algoSel.value = algo;
      algoSel.addEventListener('change', () => {
        stopAuto();
        algo = algoSel.value;
        stepIdx = 0;
        render();
      });

      const targetInput = el('input', {
        type: 'number',
        className: 'table-input',
        value: String(target),
        'aria-label': 'Angka target'
      });

      const applyBtn = el('button', {
        type: 'button',
        className: 'btn btn--table-primary btn--sm',
        textContent: 'Cari',
        onClick: () => {
          const val = Number(targetInput.value);
          if (Number.isFinite(val)) {
            stopAuto();
            target = val;
            stepIdx = 0;
            render();
          }
        }
      });

      controls.append(algoSel, targetInput, applyBtn);
    }

    // Presets
    presetRow.innerHTML = '';
    const presets =
      datasetKind === 'cards'
        ? [
            { label: 'Cari Kartu 7 (Seperti Slide)', target: 7 },
            { label: 'Cari Kartu 2', target: 2 },
            { label: 'Target Tidak Ada (10)', target: 10 }
          ]
        : spec.presets;

    for (const p of presets) {
      if (interactionMode === 'play' && !currentArray().includes(p.target)) continue;
      presetRow.appendChild(
        el('button', {
          type: 'button',
          className: target === p.target ? 'btn btn--table-primary btn--sm' : 'btn btn--table btn--sm',
          textContent: p.label,
          onClick: () => {
            stopAuto();
            target = p.target;
            stepIdx = 0;
            resetPlayGuess(target);
            render();
          }
        })
      );
    }
  }

  function render() {
    buildControls();
    const arr = currentArray();
    const badge = table.querySelector('#search-mode-badge');
    if (badge) {
      badge.textContent = datasetKind === 'cards' ? 'Kartu Remi 1–9 (Alpro 14)' : 'Data Fiktif • Nomor RM';
    }

    if (interactionMode === 'play') {
      const binOptimal = binarySearchSteps(arr, target);
      stage.innerHTML = '';
      arr.forEach((val, idx) => {
        const opened = guessedIndices.has(idx);
        const isHit = opened && val === target;
        stage.appendChild(
          createPlayingCard({
            id: `play-${datasetKind}-${idx}`,
            rank: datasetKind === 'cards' ? formatCardRank(val) : String(val),
            suit: SUITS[idx % SUITS.length],
            index: idx,
            sublabel: datasetKind === 'rm' ? 'RM' : '',
            faceUp: opened,
            state: isHit ? 'found' : opened ? 'active' : 'default',
            pointer: isHit ? 'KETEMU' : opened ? (val < target ? '< TARGET' : '> TARGET') : '',
            pointerVariant: isHit ? 'found' : 'visible',
            clickable: !opened,
            ariaLabel: `Buka kartu indeks ${idx}`,
            onClick: () => {
              if (guessedIndices.has(idx)) return;
              guessedIndices.add(idx);
              if (val === target) {
                lastGuessFeedback = `Ketemu kartu ${val} di indeks ${idx} dalam ${guessedIndices.size} tebakan (rekor Binary Search: ${binOptimal.comparisons} langkah).`;
              } else if (val < target) {
                lastGuessFeedback = `Kartu [${idx}] bernilai ${val} — masih terlalu kecil. Coba buka kartu di sebelah kanan.`;
              } else {
                lastGuessFeedback = `Kartu [${idx}] bernilai ${val} — terlalu besar. Coba buka kartu di sebelah kiri.`;
              }
              render();
            }
          })
        );
      });

      navRow.innerHTML = '';
      navRow.append(
        el('button', {
          type: 'button',
          className: 'btn btn--table btn--sm',
          textContent: 'Tutup Semua & Ulang',
          onClick: () => {
            resetPlayGuess(target);
            render();
          }
        }),
        el('span', {
          className: 'small',
          style: 'align-self:center;color:#F7F3E6;',
          textContent: `Jumlah buka kartu: ${guessedIndices.size}`
        })
      );

      note.textContent = lastGuessFeedback;
      compareNote.textContent =
        'Tips kelas: mulai dari kartu tengah agar langsung membuang separuh pilihan di setiap tebakan.';
      return;
    }

    // Watch Mode
    const binTrace = binarySearchSteps(arr, target);
    const linTrace = linearSearchSteps(arr, target);
    const trace = algo === 'binary' ? binTrace : linTrace;
    const total = trace.steps.length;
    if (stepIdx >= total) stepIdx = Math.max(0, total - 1);
    const cur = trace.steps[stepIdx];

    stage.innerHTML = '';
    arr.forEach((val, idx) => {
      let state = 'default';
      let pointer = '';
      let pointerVariant = 'visible';
      let faceUp = false;

      if (algo === 'binary' && cur) {
        const checkedSoFar = trace.steps.slice(0, stepIdx + 1).some((s) => s.mid === idx);
        faceUp = checkedSoFar;
        if (idx < cur.low || idx > cur.high) {
          state = 'eliminated';
        } else if (idx === cur.mid) {
          state = cur.comparison === 'equal' ? 'found' : 'active';
          pointer = cur.comparison === 'equal' ? 'KETEMU' : 'MID';
          pointerVariant = cur.comparison === 'equal' ? 'found' : 'mid';
        } else if (idx === cur.low && idx === cur.high) {
          pointer = 'L / H';
        } else if (idx === cur.low) {
          pointer = 'LOW';
        } else if (idx === cur.high) {
          pointer = 'HIGH';
        }
      } else if (algo === 'linear' && cur) {
        faceUp = idx <= cur.index;
        if (idx < cur.index) {
          state = 'eliminated';
        } else if (idx === cur.index) {
          state = cur.match ? 'found' : 'active';
          pointer = cur.match ? 'KETEMU' : 'CEK';
          pointerVariant = cur.match ? 'found' : 'mid';
        }
      }

      stage.appendChild(
        createPlayingCard({
          id: `watch-${datasetKind}-${idx}`,
          rank: datasetKind === 'cards' ? formatCardRank(val) : String(val),
          suit: SUITS[idx % SUITS.length],
          index: idx,
          sublabel: datasetKind === 'rm' ? 'RM' : '',
          faceUp,
          state,
          pointer,
          pointerVariant
        })
      );
    });

    navRow.innerHTML = '';
    navRow.append(
      el('button', {
        type: 'button',
        className: 'btn btn--table-primary btn--sm',
        textContent: autoTimer ? 'Jeda' : 'Putar Otomatis',
        onClick: () => {
          if (autoTimer) {
            stopAuto();
            render();
            return;
          }
          if (stepIdx >= total - 1) stepIdx = 0;
          render();
          autoTimer = setInterval(() => {
            if (stepIdx < total - 1) {
              stepIdx += 1;
              render();
            } else {
              stopAuto();
              render();
            }
          }, 900);
        }
      }),
      el('button', {
        type: 'button',
        className: 'btn btn--table btn--sm',
        textContent: '← Sebelumnya',
        disabled: stepIdx === 0 ? 'disabled' : null,
        onClick: () => {
          stopAuto();
          stepIdx = Math.max(0, stepIdx - 1);
          render();
        }
      }),
      el('button', {
        type: 'button',
        className: 'btn btn--table btn--sm',
        textContent: 'Berikutnya →',
        disabled: stepIdx >= total - 1 ? 'disabled' : null,
        onClick: () => {
          stopAuto();
          stepIdx = Math.min(total - 1, stepIdx + 1);
          render();
        }
      }),
      el('span', {
        className: 'small',
        style: 'align-self:center;color:#F7F3E6;margin-left:0.2rem;',
        textContent: `Langkah ${stepIdx + 1} dari ${total}`
      })
    );

    note.textContent = cur ? cur.explanation : '';
    const binStatus = binTrace.foundIndex >= 0 ? `ketemu di indeks ${binTrace.foundIndex}` : 'tidak ada';
    compareNote.textContent =
      `Ringkasan target ${target} (${binStatus}): Binary Search ${binTrace.comparisons} langkah vs Linear Search ${linTrace.comparisons} langkah.`;
  }

  render();
}

/**
 * Upgraded Sorting Simulator with real FLIP sliding playing cards, auto-play, shuffle, and UAS Pass Table.
 */
export function renderSortingSimulator(container, spec) {
  let activePresetIdx = 0;
  let customValues = null;
  let baseCards = buildSortCards(spec.presets[0].array, 'hr');
  let algo = 'selection';
  let stageIdx = 0; // 0 = Awal, 1..N = Pass / Step
  let speedMs = 750;
  let autoTimer = null;

  const table = el('section', { className: 'card-table' });
  const header = el('div', { className: 'card-table__header' }, [
    el('h3', { className: 'card-table__title', textContent: 'Meja Kartu Sorting (Animasi Geser & Tukar)' }),
    el('span', { className: 'card-table__badge', textContent: 'Data Fiktif • Kartu Lama Rawat' })
  ]);

  const controls = el('div', { className: 'card-table__controls' });
  const stage = el('div', { className: 'cards-stage' });
  const navRow = el('div', { className: 'btn-group' });
  const note = el('div', { className: 'table-note' });

  table.append(header, controls, stage, navRow, note);
  container.appendChild(table);

  const tableWrap = el('section', { className: 'card' });
  const tableTitle = el('h4', { textContent: 'Tabel Jejak Kertas UAS (Kondisi Tiap Pass)' });
  const tableHost = el('div');
  tableWrap.append(tableTitle, tableHost);
  container.appendChild(tableWrap);

  function stopAuto() {
    if (autoTimer) {
      clearInterval(autoTimer);
      autoTimer = null;
    }
  }

  function currentValues() {
    return customValues || spec.presets[activePresetIdx].array;
  }

  function shuffleNewHand() {
    stopAuto();
    const pool = [1, 2, 3, 4, 5, 6, 7, 8, 9];
    for (let i = pool.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    customValues = pool.slice(0, 5);
    baseCards = buildSortCards(customValues, 'hr');
    stageIdx = 0;
    render();
  }

  function buildControls() {
    controls.innerHTML = '';

    const algoSel = el('select', { className: 'table-select', 'aria-label': 'Pilih algoritma sorting' }, [
      el('option', { value: 'selection', textContent: 'Selection Sort' }),
      el('option', { value: 'insertion', textContent: 'Insertion Sort' }),
      el('option', { value: 'bubble', textContent: 'Bubble Sort' }),
      el('option', { value: 'merge', textContent: 'Merge Sort (Divide & Conquer)' })
    ]);
    algoSel.value = algo;
    algoSel.addEventListener('change', () => {
      stopAuto();
      algo = algoSel.value;
      stageIdx = 0;
      render();
    });

    const presetSel = el('select', { className: 'table-select', 'aria-label': 'Pilih susunan kartu' });
    spec.presets.forEach((p, i) => {
      presetSel.appendChild(el('option', { value: String(i), textContent: p.label }));
    });
    if (customValues) {
      presetSel.appendChild(el('option', { value: 'custom', textContent: `Kocokan Acak [${customValues.join(', ')}]` }));
      presetSel.value = 'custom';
    } else {
      presetSel.value = String(activePresetIdx);
    }
    presetSel.addEventListener('change', () => {
      stopAuto();
      if (presetSel.value !== 'custom') {
        customValues = null;
        activePresetIdx = Number(presetSel.value);
        baseCards = buildSortCards(spec.presets[activePresetIdx].array, 'hr');
        stageIdx = 0;
        render();
      }
    });

    const speedSel = el('select', { className: 'table-select', 'aria-label': 'Kecepatan animasi' }, [
      el('option', { value: '1150', textContent: 'Pelan' }),
      el('option', { value: '750', textContent: 'Normal' }),
      el('option', { value: '420', textContent: 'Cepat' })
    ]);
    speedSel.value = String(speedMs);
    speedSel.addEventListener('change', () => {
      speedMs = Number(speedSel.value);
    });

    const shuffleBtn = el('button', {
      type: 'button',
      className: 'btn btn--table btn--sm',
      textContent: 'Kocok 5 Kartu Baru',
      onClick: shuffleNewHand
    });

    controls.append(algoSel, presetSel, speedSel, shuffleBtn);
  }

  function render() {
    buildControls();
    const arr = currentValues();

    if (algo === 'merge') {
      const trace = mergeSortSteps(arr);
      const totalStates = trace.steps.length + 1; // 0 = initial, 1..N = steps
      if (stageIdx >= totalStates) stageIdx = totalStates - 1;

      animateFlipMove(stage, () => {
        stage.innerHTML = '';
        if (stageIdx === 0) {
          baseCards.forEach((c, idx) => {
            stage.appendChild(
              createPlayingCard({
                id: c.uid,
                rank: c.rank,
                suit: c.suit,
                index: idx,
                sublabel: c.sublabel,
                faceUp: true
              })
            );
          });
        } else {
          const cur = trace.steps[stageIdx - 1];
          const splitBox = el('div', { className: 'merge-split' });
          const leftCards = alignCardsToValues(baseCards, cur.left);
          const rightCards = alignCardsToValues(baseCards, cur.right);

          if (cur.type === 'divide') {
            const g1 = el('div', { className: 'merge-group' }, [
              el('span', { className: 'merge-group__label', textContent: 'Bagian Kiri' }),
              el('div', { className: 'cards-stage', style: 'min-height:auto;padding:0.2rem;' },
                leftCards.map((c) =>
                  createPlayingCard({ id: c.uid, rank: c.rank, suit: c.suit, sublabel: c.sublabel, faceUp: true, state: 'active' })
                )
              )
            ]);
            const g2 = el('div', { className: 'merge-group' }, [
              el('span', { className: 'merge-group__label', textContent: 'Bagian Kanan' }),
              el('div', { className: 'cards-stage', style: 'min-height:auto;padding:0.2rem;' },
                rightCards.map((c) =>
                  createPlayingCard({ id: c.uid, rank: c.rank, suit: c.suit, sublabel: c.sublabel, faceUp: true, state: 'active' })
                )
              )
            ]);
            splitBox.append(g1, g2);
          } else {
            const mergedCards = alignCardsToValues(baseCards, cur.result);
            const g = el('div', { className: 'merge-group' }, [
              el('span', { className: 'merge-group__label', textContent: 'Hasil Gabung Terurut' }),
              el('div', { className: 'cards-stage', style: 'min-height:auto;padding:0.2rem;' },
                mergedCards.map((c) =>
                  createPlayingCard({ id: c.uid, rank: c.rank, suit: c.suit, sublabel: c.sublabel, faceUp: true, state: 'sorted' })
                )
              )
            ]);
            splitBox.appendChild(g);
          }
          stage.appendChild(splitBox);
        }
      });

      renderNav(totalStates);
      note.textContent =
        stageIdx === 0
          ? `Kartu awal: [${arr.join(', ')}]. Klik Berikutnya untuk memecah (Divide) lalu menggabungkan (Merge).`
          : trace.steps[stageIdx - 1].explanation;

      tableHost.innerHTML = '';
      const tbl = el('table');
      tbl.appendChild(el('thead', {}, el('tr', {}, [
        el('th', { textContent: 'Tahap' }),
        el('th', { textContent: 'Jenis' }),
        el('th', { textContent: 'Keterangan' })
      ])));
      const tbody = el('tbody');
      trace.steps.forEach((s, i) => {
        tbody.appendChild(el('tr', { className: stageIdx === i + 1 ? 'row-active' : '' }, [
          el('td', { textContent: String(i + 1) }),
          el('td', { textContent: s.type === 'divide' ? 'Divide' : 'Merge' }),
          el('td', { textContent: s.explanation })
        ]));
      });
      tbl.appendChild(tbody);
      tableHost.appendChild(el('div', { className: 'table-scroll' }, tbl));
      return;
    }

    const trace =
      algo === 'selection'
        ? selectionSortSteps(arr)
        : algo === 'insertion'
          ? insertionSortSteps(arr)
          : bubbleSortSteps(arr);

    const totalStates = trace.passes.length + 1; // 0 = Awal, 1..N = Passes
    if (stageIdx >= totalStates) stageIdx = totalStates - 1;

    const passInfo = stageIdx === 0 ? null : trace.passes[stageIdx - 1];
    const displayArr = stageIdx === 0 ? trace.initial : passInfo.arrayAfter;
    const orderedCards = alignCardsToValues(baseCards, displayArr);

    animateFlipMove(stage, () => {
      stage.innerHTML = '';
      orderedCards.forEach((c, idx) => {
        let state = 'default';
        let pointer = '';
        let pointerVariant = 'visible';

        if (passInfo) {
          const pIdx = stageIdx - 1;
          if (algo === 'selection') {
            if (idx === passInfo.swappedWith) {
              state = 'active';
              pointer = 'MIN';
              pointerVariant = 'mid';
            } else if (idx < passInfo.swappedWith) {
              state = 'sorted';
              pointer = 'URUT';
              pointerVariant = 'found';
            }
          } else if (algo === 'insertion') {
            if (idx === passInfo.insertedAt) {
              state = 'active';
              pointer = 'KEY';
              pointerVariant = 'mid';
            } else if (idx <= pIdx + 1) {
              state = 'sorted';
              pointer = 'URUT';
              pointerVariant = 'found';
            }
          } else if (algo === 'bubble') {
            if (idx >= displayArr.length - 1 - pIdx) {
              state = 'sorted';
              pointer = 'URUT';
              pointerVariant = 'found';
            }
          }
        }

        stage.appendChild(
          createPlayingCard({
            id: c.uid,
            rank: c.rank,
            suit: c.suit,
            index: idx,
            sublabel: c.sublabel,
            faceUp: true,
            state,
            pointer,
            pointerVariant
          })
        );
      });
    }, Math.min(520, speedMs - 120));

    renderNav(totalStates);
    note.textContent =
      stageIdx === 0
        ? `Posisi awal sebelum diurutkan: [${trace.initial.join(', ')}]. Tekan Putar Otomatis atau Pass Berikutnya.`
        : passInfo.explanation;

    tableHost.innerHTML = '';
    const tbl = el('table');
    tbl.appendChild(el('thead', {}, el('tr', {}, [
      el('th', { textContent: 'Tahap' }),
      el('th', { textContent: 'Susunan Kartu' }),
      el('th', { textContent: 'Penjelasan Singkat' })
    ])));
    const tbody = el('tbody');
    tbody.appendChild(el('tr', { className: stageIdx === 0 ? 'row-active' : '' }, [
      el('td', { textContent: 'Awal' }),
      el('td', { textContent: `[${trace.initial.join(', ')}]` }),
      el('td', { textContent: 'Data acak sebelum diurutkan' })
    ]));
    trace.passes.forEach((p, idx) => {
      tbody.appendChild(el('tr', { className: stageIdx === idx + 1 ? 'row-active' : '' }, [
        el('td', { textContent: `Pass ${p.pass}` }),
        el('td', { textContent: `[${p.arrayAfter.join(', ')}]` }),
        el('td', { textContent: p.explanation })
      ]));
    });
    tbl.appendChild(tbody);
    tableHost.appendChild(el('div', { className: 'table-scroll' }, tbl));
  }

  function renderNav(totalStates) {
    navRow.innerHTML = '';
    navRow.append(
      el('button', {
        type: 'button',
        className: 'btn btn--table-primary btn--sm',
        textContent: autoTimer ? 'Jeda' : 'Putar Otomatis',
        onClick: () => {
          if (autoTimer) {
            stopAuto();
            render();
            return;
          }
          if (stageIdx >= totalStates - 1) stageIdx = 0;
          render();
          autoTimer = setInterval(() => {
            if (stageIdx < totalStates - 1) {
              stageIdx += 1;
              render();
            } else {
              stopAuto();
              render();
            }
          }, speedMs);
        }
      }),
      el('button', {
        type: 'button',
        className: 'btn btn--table btn--sm',
        textContent: '← Sebelumnya',
        disabled: stageIdx === 0 ? 'disabled' : null,
        onClick: () => {
          stopAuto();
          stageIdx = Math.max(0, stageIdx - 1);
          render();
        }
      }),
      el('button', {
        type: 'button',
        className: 'btn btn--table btn--sm',
        textContent: 'Berikutnya →',
        disabled: stageIdx >= totalStates - 1 ? 'disabled' : null,
        onClick: () => {
          stopAuto();
          stageIdx = Math.min(totalStates - 1, stageIdx + 1);
          render();
        }
      }),
      el('span', {
        className: 'small',
        style: 'align-self:center;color:#F7F3E6;margin-left:0.2rem;',
        textContent: stageIdx === 0 ? 'Kondisi Awal' : `Tahap ${stageIdx} dari ${totalStates - 1}`
      })
    );
  }

  render();
}

/**
 * Upgraded Strategy Simulator: Interactive Playing Cards (Min Card/Coin), Audit RME 2D DP Table, & Job Slots.
 */
export function renderStrategySimulator(container) {
  let activeTab = 'cards';

  const cardShell = el('section', { className: 'card' });
  cardShell.appendChild(el('h3', { textContent: 'Simulasi 4 Strategi Algoritma (Kartu & Kasus Audit RME)' }));
  const subtabs = el('div', { className: 'subtabs' });
  const body = el('div');
  cardShell.append(subtabs, body);
  container.appendChild(cardShell);

  const tabs = [
    { id: 'cards', label: '1. Kartu Minimum (Alpro 14)' },
    { id: 'rme', label: '2. Audit RME (Tabel DP)' },
    { id: 'jobs', label: '3. Jadwal Tugas MIK' }
  ];

  function renderTabs() {
    subtabs.innerHTML = '';
    for (const t of tabs) {
      subtabs.appendChild(
        el('button', {
          type: 'button',
          className: 'subtab',
          'aria-pressed': activeTab === t.id ? 'true' : 'false',
          textContent: t.label,
          onClick: () => {
            activeTab = t.id;
            renderTabs();
            renderBody();
          }
        })
      );
    }
  }

  function renderBody() {
    body.innerHTML = '';
    if (activeTab === 'cards') renderCardChallengeLab(body);
    else if (activeTab === 'rme') renderKnapsackLab(body);
    else renderJobLab(body);
  }

  renderTabs();
  renderBody();
}

function renderCardChallengeLab(host) {
  const presets = [
    { id: 'min14', kind: 'minCards', label: 'Minimum Card Fase 3 (Target 14)', items: [1, 3, 4, 6, 8, 9], target: 14 },
    { id: 'min20', kind: 'minCards', label: 'Minimum Card Fase 5 (Target 20)', items: [1, 2, 4, 5, 7, 8, 9], target: 20 },
    { id: 'coin6', kind: 'coin', label: 'Coin Change (Koin 1, 3, 4 → Target 6)', items: [1, 3, 4], target: 6 }
  ];
  let idx = 0;
  let pickedIndices = new Set();
  let revealComparison = false;

  const table = el('div', { className: 'card-table' });
  const controls = el('div', { className: 'card-table__controls' });
  const stage = el('div', { className: 'cards-stage' });
  const actions = el('div', { className: 'btn-group' });
  const note = el('div', { className: 'table-note' });
  const compareOut = el('div');

  table.append(controls, stage, actions, note, compareOut);
  host.appendChild(table);

  function render() {
    const p = presets[idx];
    controls.innerHTML = '';
    const sel = el('select', { className: 'table-select', 'aria-label': 'Pilih kasus permainan kartu' });
    presets.forEach((item, i) => sel.appendChild(el('option', { value: String(i), textContent: item.label })));
    sel.value = String(idx);
    sel.addEventListener('change', () => {
      idx = Number(sel.value);
      pickedIndices = new Set();
      revealComparison = false;
      render();
    });
    controls.appendChild(sel);

    stage.innerHTML = '';
    let currentSum = 0;
    p.items.forEach((val, i) => {
      const isPicked = pickedIndices.has(i);
      if (isPicked) currentSum += val;
      stage.appendChild(
        createPlayingCard({
          id: `strat-card-${p.id}-${i}`,
          rank: formatCardRank(val),
          suit: SUITS[i % SUITS.length],
          faceUp: true,
          state: isPicked ? 'picked' : 'default',
          pointer: isPicked ? 'DIPILIH' : '',
          pointerVariant: 'mid',
          clickable: p.kind === 'minCards',
          ariaLabel: `Pilih kartu ${val}`,
          onClick: () => {
            if (p.kind !== 'minCards') return;
            if (pickedIndices.has(i)) pickedIndices.delete(i);
            else pickedIndices.add(i);
            render();
          }
        })
      );
    });

    actions.innerHTML = '';
    if (p.kind === 'minCards') {
      actions.appendChild(
        el('button', {
          type: 'button',
          className: 'btn btn--table btn--sm',
          textContent: 'Kosongkan Pilihan',
          onClick: () => {
            pickedIndices = new Set();
            render();
          }
        })
      );
    }
    actions.appendChild(
      el('button', {
        type: 'button',
        className: 'btn btn--table-primary btn--sm',
        textContent: revealComparison ? 'Sembunyikan Jawaban Greedy vs DP' : 'Bandingkan Greedy vs DP',
        onClick: () => {
          revealComparison = !revealComparison;
          render();
        }
      })
    );

    if (p.kind === 'minCards') {
      const opt = solveMinimumCards(p.items, p.target);
      if (pickedIndices.size === 0) {
        note.textContent = `Ketuk kartu di meja agar jumlahnya pas ${p.target} dengan kartu sesedikit mungkin.`;
      } else if (currentSum === p.target) {
        const beatGreedy = pickedIndices.size === opt.dp.minCards;
        note.textContent = beatGreedy
          ? `Pas ${p.target} hanya dengan ${pickedIndices.size} kartu! Itu solusi paling hemat (DP).`
          : `Pas ${p.target} dengan ${pickedIndices.size} kartu. Bisakah kamu menyusunnya hanya dengan ${opt.dp.minCards} kartu?`;
      } else if (currentSum > p.target) {
        note.textContent = `Jumlah kartu pilihanmu ${currentSum}, melewati target ${p.target}. Kurangi satu kartu.`;
      } else {
        note.textContent = `Jumlah saat ini ${currentSum} / ${p.target} (${pickedIndices.size} kartu dipilih).`;
      }
    } else {
      note.textContent = 'Pada Coin Change, tiap nominal koin boleh dipakai berkali-kali. Klik tombol di atas untuk membandingkan Greedy vs DP.';
    }

    compareOut.innerHTML = '';
    if (revealComparison) {
      const box = el('div', { className: 'table-note', style: 'margin-top:0.65rem;' });
      if (p.kind === 'minCards') {
        const res = solveMinimumCards(p.items, p.target);
        box.append(
          el('div', { textContent: `Greedy (ambil terbesar dulu): ${res.greedy.used.join(' + ')} = ${p.target} → butuh ${res.greedy.count} kartu.` }),
          el('div', {
            style: 'margin-top:0.3rem;color:#6EE7B7;font-weight:700;',
            textContent: `Optimal (DP): ${res.dp.used.join(' + ')} = ${p.target} → hanya ${res.dp.minCards} kartu.`
          })
        );
      } else {
        const res = solveCoinChange(p.items, p.target);
        box.append(
          el('div', { textContent: `Greedy: ${res.greedy.used.join(' + ')} = ${p.target} → ${res.greedy.count} koin.` }),
          el('div', {
            style: 'margin-top:0.3rem;color:#6EE7B7;font-weight:700;',
            textContent: `Optimal (DP): ${res.dp.used.join(' + ')} = ${p.target} → ${res.dp.minCoins} koin.`
          })
        );
      }
      compareOut.appendChild(box);
    }
  }

  render();
}

function renderKnapsackLab(host) {
  const items = [
    { id: 'C', label: 'Poli C', weight: 2, value: 3 },
    { id: 'B', label: 'Poli B', weight: 3, value: 4 },
    { id: 'A', label: 'Poli A', weight: 4, value: 5 }
  ];
  const capacity = 6;
  const result = solveKnapsack01(items, capacity);
  const picked = new Set();
  let selectedCell = { i: 3, w: 6 };

  host.appendChild(
    el('p', {
      className: 'small',
      textContent:
        'Data Fiktif: Batas waktu audit 6 jam. Pilih kombinasi berkas poli untuk melampaui hasil Greedy (7 poin), lalu ketuk sel pada Tabel DP untuk melihat dua sel rujukan asalnya.'
    })
  );

  const pickRow = el('div', { className: 'btn-group' });
  const pickSummary = el('div', { className: 'step-narration' });
  host.append(pickRow, pickSummary);

  function renderPicker() {
    pickRow.innerHTML = '';
    let wSum = 0;
    let vSum = 0;
    for (const it of items) {
      const isPicked = picked.has(it.id);
      if (isPicked) {
        wSum += it.weight;
        vSum += it.value;
      }
      pickRow.appendChild(
        el('button', {
          type: 'button',
          className: isPicked ? 'btn btn--primary btn--sm' : 'btn btn--sm',
          textContent: `${isPicked ? '✓ ' : ''}${it.label} (${it.weight} jam, ${it.value} poin)`,
          onClick: () => {
            if (picked.has(it.id)) picked.delete(it.id);
            else picked.add(it.id);
            renderPicker();
          }
        })
      );
    }
    const over = wSum > capacity;
    pickSummary.textContent = over
      ? `Pilihanmu ${wSum} jam, melebihi batas ${capacity} jam. Lepas 1 poli.`
      : `Pilihanmu: ${wSum}/${capacity} jam, total ${vSum} poin. ${
          vSum === result.dp.optimalValue
            ? 'Ini kombinasi optimal (8 poin), lebih tinggi daripada Greedy (7 poin).'
            : 'Coba kombinasi lain sampai mendapat 8 poin.'
        }`;
  }
  renderPicker();

  host.appendChild(el('h4', { textContent: 'Tabel DP 2D Interaktif (Ketuk sel untuk sorot asal hitungannya)' }));
  const dpWrap = el('div', { className: 'table-scroll' });
  const dpNote = el('div', { className: 'step-narration' });
  host.append(dpWrap, dpNote);

  const pathSet = new Set(result.dp.pathCells.map((p) => `${p.i}-${p.w}`));

  function renderDpTable() {
    dpWrap.innerHTML = '';
    const tbl = el('table');
    const headCells = [el('th', { textContent: 'Item / Kapasitas w' })];
    for (let w = 0; w <= capacity; w += 1) {
      headCells.push(el('th', { textContent: `${w}j` }));
    }
    tbl.appendChild(el('thead', {}, el('tr', {}, headCells)));

    const refSkip = selectedCell.i > 0 ? `${selectedCell.i - 1}-${selectedCell.w}` : null;
    const curItem = selectedCell.i > 0 ? items[selectedCell.i - 1] : null;
    const refTake =
      curItem && selectedCell.w >= curItem.weight
        ? `${selectedCell.i - 1}-${selectedCell.w - curItem.weight}`
        : null;

    const tbody = el('tbody');
    for (let i = 0; i <= items.length; i += 1) {
      const rowCells = [
        el('th', {
          textContent: i === 0 ? '0 (Kosong)' : `${i}: ${items[i - 1].id} (${items[i - 1].weight}j, ${items[i - 1].value}p)`
        })
      ];
      for (let w = 0; w <= capacity; w += 1) {
        const key = `${i}-${w}`;
        let cls = 'dp-cell';
        if (key === `${selectedCell.i}-${selectedCell.w}`) cls += ' dp-cell--selected';
        else if (key === refTake) cls += ' dp-cell--ref-take';
        else if (key === refSkip) cls += ' dp-cell--ref-skip';
        else if (pathSet.has(key)) cls += ' dp-cell--path';

        rowCells.push(
          el('td', {
            className: cls,
            textContent: String(result.dp.table[i][w]),
            onClick: () => {
              selectedCell = { i, w };
              renderDpTable();
            }
          })
        );
      }
      tbody.appendChild(el('tr', {}, rowCells));
    }
    tbl.appendChild(tbody);
    dpWrap.appendChild(tbl);

    const meta = result.dp.cellMeta[selectedCell.i][selectedCell.w];
    dpNote.innerHTML = '';
    dpNote.append(
      el('strong', { textContent: `DP[${selectedCell.i}][${selectedCell.w}] = ${meta.value}: ` }),
      el('span', { textContent: meta.formula })
    );
  }

  renderDpTable();
}

function renderJobLab(host) {
  const jobs = [
    { id: 'J1', label: 'Rekap bulanan RM', profit: 110, deadline: 2 },
    { id: 'J2', label: 'Validasi harian', profit: 47, deadline: 1 },
    { id: 'J3', label: 'Audit mutu poli', profit: 25, deadline: 2 },
    { id: 'J4', label: 'Pembaruan kode ICD', profit: 20, deadline: 1 }
  ];
  const res = solveJobSequencing(jobs);
  let stepIdx = 0; // 0 = kosong, 1..4 = step

  const table = el('div', { className: 'card-table' });
  const slotsGrid = el('div', { className: 'slot-grid' });
  const navRow = el('div', { className: 'btn-group' });
  const note = el('div', { className: 'table-note' });
  table.append(
    el('p', {
      className: 'small',
      style: 'color:#C2D9D2;',
      textContent: 'Data Fiktif: 4 tugas diurutkan dari profit terbesar, lalu dimasukkan ke slot hari paling akhir yang masih ≤ deadline.'
    }),
    slotsGrid,
    navRow,
    note
  );
  host.appendChild(table);

  function render() {
    const snap = stepIdx === 0 ? [null, null] : res.steps[stepIdx - 1].slotsSnapshot;
    slotsGrid.innerHTML = '';
    snap.forEach((jobId, i) => {
      const jobObj = jobs.find((j) => j.id === jobId);
      slotsGrid.appendChild(
        el('div', { className: jobObj ? 'job-slot job-slot--filled' : 'job-slot' }, [
          el('div', { className: 'small', style: 'font-weight:700;', textContent: `Slot Hari ke-${i + 1}` }),
          el('div', {
            style: 'margin-top:0.25rem;font-weight:700;',
            textContent: jobObj ? `${jobObj.id} — ${jobObj.label}` : 'Kosong'
          }),
          jobObj
            ? el('div', { className: 'small muted', textContent: `Profit ${jobObj.profit} (Deadline ${jobObj.deadline})` })
            : null
        ])
      );
    });

    navRow.innerHTML = '';
    navRow.append(
      el('button', {
        type: 'button',
        className: 'btn btn--table btn--sm',
        textContent: '← Sebelumnya',
        disabled: stepIdx === 0 ? 'disabled' : null,
        onClick: () => {
          stepIdx = Math.max(0, stepIdx - 1);
          render();
        }
      }),
      el('button', {
        type: 'button',
        className: 'btn btn--table-primary btn--sm',
        textContent: 'Langkah Berikutnya →',
        disabled: stepIdx >= res.steps.length ? 'disabled' : null,
        onClick: () => {
          stepIdx = Math.min(res.steps.length, stepIdx + 1);
          render();
        }
      })
    );

    note.textContent =
      stepIdx === 0
        ? `Urutan cek Greedy berdasarkan profit tertinggi: ${res.sortedByProfit.map((j) => `${j.id}(${j.profit})`).join(' → ')}.`
        : `${res.steps[stepIdx - 1].note} (Total jadwal akhir: ${res.schedule.join(' → ')} = ${res.totalProfit} poin)`;
  }

  render();
}
