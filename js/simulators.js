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

/**
 * Helper to create a DOM element safely with attributes and text/children.
 */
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
 * Render the interactive Linear vs Binary Search simulator.
 */
export function renderSearchingSimulator(container, spec) {
  const arr = [...spec.defaultArray];
  let algo = 'binary';
  let target = spec.presets[0].target;
  let currentStepIdx = 0;

  const box = el('section', { className: 'sim-box' });
  box.appendChild(el('span', { className: 'section-kicker', textContent: spec.dataLabel }));
  box.appendChild(el('h3', { textContent: spec.title }));

  const controls = el('div', { className: 'sim-controls' });
  const algoSelect = el('select', { className: 'sim-select', 'aria-label': 'Pilih algoritma pencarian' }, [
    el('option', { value: 'binary', textContent: 'Binary Search (Bagi Dua)' }),
    el('option', { value: 'linear', textContent: 'Linear Search (Satu per Satu)' })
  ]);
  algoSelect.addEventListener('change', () => {
    algo = algoSelect.value;
    currentStepIdx = 0;
    update();
  });

  const targetInput = el('input', {
    type: 'number',
    className: 'sim-input',
    value: target,
    'aria-label': 'Target Nomor RM'
  });

  const goBtn = el('button', {
    type: 'button',
    className: 'btn btn--primary btn--sm',
    textContent: 'Mulai Trace',
    onClick: () => {
      const parsed = Number(targetInput.value);
      if (Number.isFinite(parsed)) {
        target = parsed;
        currentStepIdx = 0;
        update();
      }
    }
  });

  controls.append(algoSelect, targetInput, goBtn);
  box.appendChild(controls);

  const presetRow = el('div', { className: 'btn-group' });
  for (const p of spec.presets) {
    presetRow.appendChild(
      el('button', {
        type: 'button',
        className: 'btn btn--soft btn--sm',
        textContent: p.label,
        onClick: () => {
          target = p.target;
          targetInput.value = String(target);
          currentStepIdx = 0;
          update();
        }
      })
    );
  }
  box.appendChild(presetRow);

  const arrayHost = el('div');
  const navRow = el('div', { className: 'btn-group' });
  const narrationHost = el('div');
  const compareHost = el('p', { className: 'small muted' });
  box.append(arrayHost, navRow, narrationHost, compareHost);
  container.appendChild(box);

  function update() {
    const binTrace = binarySearchSteps(arr, target);
    const linTrace = linearSearchSteps(arr, target);
    const trace = algo === 'binary' ? binTrace : linTrace;
    const total = trace.steps.length;
    if (currentStepIdx >= total) currentStepIdx = Math.max(0, total - 1);
    const step = trace.steps[currentStepIdx];

    arrayHost.innerHTML = '';
    const row = el('div', { className: 'array-row' });
    arr.forEach((val, idx) => {
      let cls = 'array-cell';
      let tag = '';
      if (algo === 'binary' && step) {
        if (idx < step.low || idx > step.high) cls += ' array-cell--out';
        if (idx === step.mid) {
          cls += step.comparison === 'equal' ? ' array-cell--found' : ' array-cell--active';
          tag = 'MID';
        } else if (idx === step.low && idx === step.high) {
          tag = 'L/H';
        } else if (idx === step.low) {
          tag = 'LOW';
        } else if (idx === step.high) {
          tag = 'HIGH';
        }
      } else if (algo === 'linear' && step) {
        if (idx < step.index) cls += ' array-cell--out';
        if (idx === step.index) {
          cls += step.match ? ' array-cell--found' : ' array-cell--active';
          tag = 'CEK';
        }
      }

      row.appendChild(
        el('div', { className: cls }, [
          el('span', { className: 'array-cell__idx', textContent: `[${idx}]` }),
          el('span', { className: 'array-cell__val', textContent: String(val) }),
          el('span', { className: 'array-cell__tag', textContent: tag || '\u00A0' })
        ])
      );
    });
    arrayHost.appendChild(row);

    navRow.innerHTML = '';
    navRow.append(
      el('button', {
        type: 'button',
        className: 'btn btn--sm',
        textContent: '← Sebelumnya',
        disabled: currentStepIdx === 0 ? 'disabled' : null,
        onClick: () => {
          currentStepIdx = Math.max(0, currentStepIdx - 1);
          update();
        }
      }),
      el('button', {
        type: 'button',
        className: 'btn btn--primary btn--sm',
        textContent: 'Langkah Berikutnya →',
        disabled: currentStepIdx >= total - 1 ? 'disabled' : null,
        onClick: () => {
          currentStepIdx = Math.min(total - 1, currentStepIdx + 1);
          update();
        }
      }),
      el('span', {
        className: 'small muted',
        style: 'align-self:center;margin-left:0.25rem;',
        textContent: `Langkah ${currentStepIdx + 1} dari ${total}`
      })
    );

    narrationHost.innerHTML = '';
    if (step) {
      const boxMsg = el('div', { className: 'step-narration' }, [
        el('strong', { textContent: `Langkah ${step.step}: ` }),
        el('span', { textContent: step.explanation }),
        algo === 'binary' && step.nextAction
          ? el('div', { className: 'small muted', style: 'margin-top:0.25rem;', textContent: step.nextAction })
          : null
      ]);
      narrationHost.appendChild(boxMsg);
    }

    const binStatus = binTrace.foundIndex >= 0 ? `ketemu di indeks ${binTrace.foundIndex}` : 'tidak ditemukan';
    compareHost.textContent =
      `Perbandingan untuk target ${target} (${binStatus}): Binary Search = ${binTrace.comparisons} langkah vs Linear Search = ${linTrace.comparisons} langkah.`;
  }

  update();
}

/**
 * Render the interactive Sorting simulator + UAS Pass Trace Table.
 */
export function renderSortingSimulator(container, spec) {
  let activePresetIdx = 0;
  let algo = 'selection';
  let passIdx = 0;

  const box = el('section', { className: 'sim-box' });
  box.appendChild(el('span', { className: 'section-kicker', textContent: spec.dataLabel }));
  box.appendChild(el('h3', { textContent: spec.title }));

  const controls = el('div', { className: 'sim-controls' });
  const algoSelect = el('select', { className: 'sim-select', 'aria-label': 'Pilih algoritma sorting' }, [
    el('option', { value: 'selection', textContent: 'Selection Sort (Cari Terkecil)' }),
    el('option', { value: 'insertion', textContent: 'Insertion Sort (Sisipkan Kartu)' }),
    el('option', { value: 'bubble', textContent: 'Bubble Sort (Tukar Bersebelahan)' }),
    el('option', { value: 'merge', textContent: 'Merge Sort (Divide & Conquer)' })
  ]);
  algoSelect.addEventListener('change', () => {
    algo = algoSelect.value;
    passIdx = 0;
    update();
  });

  const presetSelect = el('select', { className: 'sim-select', 'aria-label': 'Pilih contoh data' });
  spec.presets.forEach((p, idx) => {
    presetSelect.appendChild(el('option', { value: idx, textContent: p.label }));
  });
  presetSelect.addEventListener('change', () => {
    activePresetIdx = Number(presetSelect.value);
    passIdx = 0;
    update();
  });

  controls.append(algoSelect, presetSelect);
  box.appendChild(controls);

  const cardsHost = el('div');
  const navRow = el('div', { className: 'btn-group' });
  const narrationHost = el('div');
  const tableHost = el('div');
  box.append(cardsHost, navRow, narrationHost, tableHost);
  container.appendChild(box);

  function update() {
    const arr = spec.presets[activePresetIdx].array;
    cardsHost.innerHTML = '';
    navRow.innerHTML = '';
    narrationHost.innerHTML = '';
    tableHost.innerHTML = '';

    if (algo === 'merge') {
      const trace = mergeSortSteps(arr);
      const total = trace.steps.length;
      if (passIdx >= total) passIdx = Math.max(0, total - 1);
      const cur = trace.steps[passIdx];

      const row = el('div', { className: 'array-row' });
      cur.result.forEach((val, idx) => {
        row.appendChild(
          el('div', { className: cur.type === 'merge' ? 'array-cell array-cell--found' : 'array-cell array-cell--active' }, [
            el('span', { className: 'array-cell__idx', textContent: `[${idx}]` }),
            el('span', { className: 'array-cell__val', textContent: String(val) }),
            el('span', { className: 'array-cell__tag', textContent: cur.type.toUpperCase() })
          ])
        );
      });
      cardsHost.appendChild(row);
      buildNav(total);
      narrationHost.appendChild(
        el('div', { className: 'step-narration', textContent: `Langkah ${passIdx + 1}: ${cur.explanation}` })
      );

      const tbl = el('table');
      tbl.appendChild(el('thead', {}, el('tr', {}, [
        el('th', { textContent: 'Tahap' }),
        el('th', { textContent: 'Jenis' }),
        el('th', { textContent: 'Proses' })
      ])));
      const tbody = el('tbody');
      trace.steps.forEach((s, idx) => {
        tbody.appendChild(el('tr', {
          style: idx === passIdx ? 'background:#F0FDFA;font-weight:600;' : ''
        }, [
          el('td', { textContent: String(idx + 1) }),
          el('td', { textContent: s.type === 'divide' ? 'Divide (Pecah)' : 'Merge (Gabung)' }),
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

    const total = trace.passes.length;
    if (passIdx >= total) passIdx = Math.max(0, total - 1);
    const cur = trace.passes[passIdx];

    const row = el('div', { className: 'array-row' });
    cur.arrayAfter.forEach((val, idx) => {
      let cls = 'array-cell';
      let tag = '';
      if (algo === 'selection') {
        if (idx <= passIdx) cls += ' array-cell--sorted';
        if (idx === cur.swappedWith) tag = 'POS';
      } else if (algo === 'insertion') {
        if (idx <= passIdx + 1) cls += ' array-cell--sorted';
        if (idx === cur.insertedAt) {
          cls = 'array-cell array-cell--active';
          tag = 'KEY';
        }
      } else if (algo === 'bubble') {
        if (idx >= cur.arrayAfter.length - 1 - passIdx) cls += ' array-cell--sorted';
      }

      row.appendChild(
        el('div', { className: cls }, [
          el('span', { className: 'array-cell__idx', textContent: `[${idx}]` }),
          el('span', { className: 'array-cell__val', textContent: String(val) }),
          el('span', { className: 'array-cell__tag', textContent: tag || '\u00A0' })
        ])
      );
    });
    cardsHost.appendChild(row);
    buildNav(total);
    narrationHost.appendChild(el('div', { className: 'step-narration', textContent: cur.explanation }));

    // Paper-ready UAS Pass Trace Table
    tableHost.appendChild(el('h4', { textContent: 'Tabel Jejak Kertas UAS (Kondisi Tiap Pass)' }));
    const tbl = el('table');
    tbl.appendChild(el('thead', {}, el('tr', {}, [
      el('th', { textContent: 'Tahap' }),
      el('th', { textContent: 'Isi Array' }),
      el('th', { textContent: 'Keterangan' })
    ])));
    const tbody = el('tbody');
    tbody.appendChild(el('tr', {}, [
      el('td', { textContent: 'Awal' }),
      el('td', { textContent: `[${trace.initial.join(', ')}]` }),
      el('td', { textContent: 'Data sebelum diurutkan' })
    ]));
    trace.passes.forEach((p, idx) => {
      tbody.appendChild(el('tr', {
        style: idx === passIdx ? 'background:#F0FDFA;font-weight:600;' : ''
      }, [
        el('td', { textContent: `Pass ${p.pass}` }),
        el('td', { textContent: `[${p.arrayAfter.join(', ')}]` }),
        el('td', { textContent: p.explanation })
      ]));
    });
    tbl.appendChild(tbody);
    tableHost.appendChild(el('div', { className: 'table-scroll' }, tbl));
  }

  function buildNav(total) {
    navRow.append(
      el('button', {
        type: 'button',
        className: 'btn btn--sm',
        textContent: '← Pass Sebelumnya',
        disabled: passIdx === 0 ? 'disabled' : null,
        onClick: () => {
          passIdx = Math.max(0, passIdx - 1);
          update();
        }
      }),
      el('button', {
        type: 'button',
        className: 'btn btn--primary btn--sm',
        textContent: 'Pass Berikutnya →',
        disabled: passIdx >= total - 1 ? 'disabled' : null,
        onClick: () => {
          passIdx = Math.min(total - 1, passIdx + 1);
          update();
        }
      }),
      el('span', {
        className: 'small muted',
        style: 'align-self:center;margin-left:0.25rem;',
        textContent: `Tahap ${passIdx + 1} dari ${total}`
      })
    );
  }

  update();
}

/**
 * Render the 3-tab Strategy Simulator (Audit RME Knapsack + Card Challenges + Job Sequencing).
 */
export function renderStrategySimulator(container, spec) {
  let activeTab = 'rme';

  const box = el('section', { className: 'sim-box' });
  box.appendChild(el('span', { className: 'section-kicker', textContent: spec.dataLabel }));
  box.appendChild(el('h3', { textContent: spec.title }));

  const subtabs = el('div', { className: 'subtabs' });
  const body = el('div');
  box.append(subtabs, body);
  container.appendChild(box);

  const tabs = [
    { id: 'rme', label: '1. Audit RME (Knapsack)' },
    { id: 'cards', label: '2. Kartu & Coin Change' },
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
    if (activeTab === 'rme') renderKnapsackLab(body);
    else if (activeTab === 'cards') renderCardLab(body);
    else renderJobLab(body);
  }

  renderTabs();
  renderBody();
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
        'Data Fiktif: Batas waktu audit 6 jam. Coba pilih poli di bawah ini untuk mengalahkan strategi Greedy (7 poin), lalu ketuk sel mana saja pada Tabel DP untuk melihat rumus asalnya.'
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
    pickSummary.innerHTML = '';
    pickSummary.appendChild(
      el('span', {
        textContent: over
          ? `Pilihanmu: ${wSum} jam (melebihi batas ${capacity} jam!). Kurangi 1 poli.`
          : `Pilihanmu: ${wSum}/${capacity} jam, total ${vSum} poin. ${
              vSum === result.dp.optimalValue
                ? 'Tepat! Kamu menemukan solusi Optimal (8 poin) yang mengalahkan Greedy!'
                : 'Coba cari kombinasi agar mencapai 8 poin.'
            }`
      })
    );
  }
  renderPicker();

  // Comparison Greedy vs Optimal
  const compWrap = el('div', { className: 'table-scroll' });
  const compTbl = el('table');
  compTbl.appendChild(el('thead', {}, el('tr', {}, [
    el('th', { textContent: 'Strategi' }),
    el('th', { textContent: 'Poli Dipilih' }),
    el('th', { textContent: 'Total Waktu' }),
    el('th', { textContent: 'Total Poin' })
  ])));
  const compBody = el('tbody');
  compBody.append(
    el('tr', {}, [
      el('td', { textContent: 'Greedy (Rasio Poin/Waktu)' }),
      el('td', { textContent: result.greedyByRatio.chosenIds.join(' + ') }),
      el('td', { textContent: `${result.greedyByRatio.weight} jam` }),
      el('td', { textContent: `${result.greedyByRatio.value} poin (belum optimal)` })
    ]),
    el('tr', { style: 'background:#DCFCE7;font-weight:600;' }, [
      el('td', { textContent: 'Brute Force & Dynamic Programming' }),
      el('td', { textContent: result.dp.chosenIds.join(' + ') }),
      el('td', { textContent: '6 jam' }),
      el('td', { textContent: `${result.dp.optimalValue} poin (Optimal)` })
    ])
  );
  compTbl.appendChild(compBody);
  compWrap.appendChild(compTbl);
  host.appendChild(compWrap);

  // Interactive Clickable 2D DP Table
  host.appendChild(el('h4', { textContent: 'Tabel DP 2D Interaktif (Ketuk sel untuk lihat rumus DP[i][w])' }));
  const dpWrap = el('div', { className: 'table-scroll' });
  const dpNote = el('div', { className: 'step-narration' });
  host.append(dpWrap, dpNote);

  const pathSet = new Set(result.dp.pathCells.map((p) => `${p.i}-${p.w}`));

  function renderDpTable() {
    dpWrap.innerHTML = '';
    const tbl = el('table');
    const headCells = [el('th', { textContent: 'Item / w' })];
    for (let w = 0; w <= capacity; w += 1) {
      headCells.push(el('th', { textContent: String(w) }));
    }
    tbl.appendChild(el('thead', {}, el('tr', {}, headCells)));

    const tbody = el('tbody');
    for (let i = 0; i <= items.length; i += 1) {
      const rowCells = [
        el('th', {
          textContent: i === 0 ? '0 (Kosong)' : `${i}: ${items[i - 1].id} (${items[i - 1].weight}j, ${items[i - 1].value}p)`
        })
      ];
      for (let w = 0; w <= capacity; w += 1) {
        const isSel = selectedCell.i === i && selectedCell.w === w;
        const isPath = pathSet.has(`${i}-${w}`);
        let cls = 'dp-cell';
        if (isPath) cls += ' dp-cell--path';
        if (isSel) cls += ' dp-cell--selected';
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

function renderCardLab(host) {
  const presets = [
    { id: 'min14', kind: 'minCards', label: 'Minimum Card Fase 3 (Target 14)', items: [1, 3, 4, 6, 8, 9], target: 14 },
    { id: 'min20', kind: 'minCards', label: 'Minimum Card Fase 5 (Target 20)', items: [1, 2, 4, 5, 7, 8, 9], target: 20 },
    { id: 'coin6', kind: 'coin', label: 'Coin Change (Koin 1, 3, 4 → Target 6)', items: [1, 3, 4], target: 6 }
  ];
  let idx = 0;

  const sel = el('select', { className: 'sim-select', 'aria-label': 'Pilih kasus kartu' });
  presets.forEach((p, i) => sel.appendChild(el('option', { value: i, textContent: p.label })));
  const out = el('div');
  sel.addEventListener('change', () => {
    idx = Number(sel.value);
    render();
  });

  host.append(sel, out);

  function render() {
    out.innerHTML = '';
    const p = presets[idx];
    if (p.kind === 'minCards') {
      const res = solveMinimumCards(p.items, p.target);
      out.append(
        el('p', {
          className: 'small',
          style: 'margin-top:0.65rem;',
          textContent: `Kartu tersedia (pakai maksimal 1×): [${p.items.join(', ')}], Target = ${p.target}.`
        }),
        el('div', { className: 'step-narration' }, [
          el('div', { textContent: `Greedy (ambil terbesar dulu): ${res.greedy.used.join(' + ')} = ${p.target} (${res.greedy.count} kartu)` }),
          el('div', { style: 'margin-top:0.35rem;font-weight:700;color:#15803D;', textContent: `Optimal (DP): ${res.dp.used.join(' + ')} = ${p.target} (${res.dp.minCards} kartu — lebih hemat!)` })
        ])
      );
    } else {
      const res = solveCoinChange(p.items, p.target);
      out.append(
        el('p', {
          className: 'small',
          style: 'margin-top:0.65rem;',
          textContent: `Koin tersedia (jumlah tak terbatas): [${p.items.join(', ')}], Target = ${p.target}.`
        }),
        el('div', { className: 'step-narration' }, [
          el('div', { textContent: `Greedy: ${res.greedy.used.join(' + ')} = ${p.target} (${res.greedy.count} koin)` }),
          el('div', { style: 'margin-top:0.35rem;font-weight:700;color:#15803D;', textContent: `Optimal (DP): ${res.dp.used.join(' + ')} = ${p.target} (${res.dp.minCoins} koin)` })
        ])
      );
    }
  }
  render();
}

function renderJobLab(host) {
  const jobs = [
    { id: 'J1', label: 'Rekap laporan bulanan RM', profit: 110, deadline: 2 },
    { id: 'J2', label: 'Validasi kunjungan harian', profit: 47, deadline: 1 },
    { id: 'J3', label: 'Audit mutu berkas poli', profit: 25, deadline: 2 },
    { id: 'J4', label: 'Pembaruan daftar kode ICD', profit: 20, deadline: 1 }
  ];
  const res = solveJobSequencing(jobs);

  host.appendChild(
    el('p', {
      className: 'small',
      textContent: 'Data Fiktif (diadaptasi dari kasus Job Sequencing kuliah): setiap tugas butuh 1 hari, maksimal 2 slot hari. Strategi Greedy mengurutkan poin/profit tertinggi lalu menempatkan di slot paling akhir yang masih ≤ deadline.'
    })
  );

  const wrap = el('div', { className: 'table-scroll' });
  const tbl = el('table');
  tbl.appendChild(el('thead', {}, el('tr', {}, [
    el('th', { textContent: 'Langkah' }),
    el('th', { textContent: 'Slot 1 (Hari-1)' }),
    el('th', { textContent: 'Slot 2 (Hari-2)' }),
    el('th', { textContent: 'Keputusan Greedy' })
  ])));
  const tbody = el('tbody');
  res.steps.forEach((s, i) => {
    tbody.appendChild(el('tr', {}, [
      el('td', { textContent: String(i + 1) }),
      el('td', { textContent: s.slotsSnapshot[0] || '-' }),
      el('td', { textContent: s.slotsSnapshot[1] || '-' }),
      el('td', { textContent: s.note })
    ]));
  });
  tbl.appendChild(tbody);
  wrap.appendChild(tbl);
  host.appendChild(wrap);

  host.appendChild(
    el('div', {
      className: 'step-narration',
      textContent: `Urutan jadwal akhir: ${res.schedule.join(' → ')} dengan total poin = ${res.totalProfit}.`
    })
  );
}
