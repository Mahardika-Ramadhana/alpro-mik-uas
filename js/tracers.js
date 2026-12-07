import { solveKnapsack01 } from './algorithms.js';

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
 * VisuAlgo-style synchronized Pseudocode Panel.
 */
export function createPseudocodePanel(title, lines) {
  const box = el('aside', { className: 'pseudo-panel', 'aria-label': title });
  const head = el('div', { className: 'pseudo-panel__head' }, [
    el('span', { textContent: title }),
    el('span', { className: 'small muted', textContent: 'Pseudocode' })
  ]);
  const list = el('div', { className: 'pseudo-lines' });
  const lineEls = lines.map((txt, idx) => {
    const row = el('div', { className: 'pseudo-line', textContent: `${idx + 1}. ${txt}` });
    list.appendChild(row);
    return row;
  });
  box.append(head, list);

  return {
    element: box,
    setActiveLine(activeIdx) {
      lineEls.forEach((row, i) => {
        row.className = i === activeIdx ? 'pseudo-line pseudo-line--active' : 'pseudo-line';
      });
    },
    setLines(newTitle, newLines) {
      head.firstChild.textContent = newTitle;
      list.innerHTML = '';
      lineEls.length = 0;
      newLines.forEach((txt, idx) => {
        const row = el('div', { className: 'pseudo-line', textContent: `${idx + 1}. ${txt}` });
        list.appendChild(row);
        lineEls.push(row);
      });
    }
  };
}

/**
 * Python Tutor-style Step-by-Step Memory Frame & Call Stack Tracer (Zero Backend).
 */
export function renderPythonTutorWidget(container) {
  const scenarios = {
    bug_avg: {
      label: '1. Bug Rata-Rata (Data Fiktif)',
      code: [
        'def rata_kunjungan(a, b):',
        '    return a + b / 2',
        '',
        'hasil = rata_kunjungan(20, 40)',
        'print(hasil)'
      ],
      fixedCode: [
        'def rata_kunjungan(a, b):',
        '    return (a + b) / 2',
        '',
        'hasil = rata_kunjungan(20, 40)',
        'print(hasil)'
      ],
      stepsBug: [
        { line: 0, frames: [{ name: 'Global', vars: {} }], out: '', note: 'Python membaca definisi fungsi rata_kunjungan.' },
        { line: 3, frames: [{ name: 'Global', vars: {} }], out: '', note: 'Memanggil rata_kunjungan(20, 40).' },
        { line: 1, frames: [{ name: 'Global', vars: {} }, { name: 'rata_kunjungan', vars: { a: 20, b: 40 } }], out: '', note: 'Hitung b / 2 dulu: 40 / 2 = 20.0, lalu 20 + 20.0 = 40.0.' },
        { line: 1, frames: [{ name: 'Global', vars: {} }, { name: 'rata_kunjungan', vars: { a: 20, b: 40, 'return': '40.0 (Logic Error)' } }], out: '', note: 'Mengembalikan 40.0 (meleset dari niat 30.0).' },
        { line: 4, frames: [{ name: 'Global', vars: { hasil: 40.0 } }], out: '40.0', note: 'Mencetak 40.0 ke layar.' }
      ],
      stepsFixed: [
        { line: 0, frames: [{ name: 'Global', vars: {} }], out: '', note: 'Python membaca definisi fungsi rata_kunjungan.' },
        { line: 3, frames: [{ name: 'Global', vars: {} }], out: '', note: 'Memanggil rata_kunjungan(20, 40).' },
        { line: 1, frames: [{ name: 'Global', vars: {} }, { name: 'rata_kunjungan', vars: { a: 20, b: 40 } }], out: '', note: 'Kurung memaksa (a + b) dihitung dulu: 20 + 40 = 60, lalu 60 / 2 = 30.0.' },
        { line: 1, frames: [{ name: 'Global', vars: {} }, { name: 'rata_kunjungan', vars: { a: 20, b: 40, 'return': '30.0 (Benar)' } }], out: '', note: 'Mengembalikan 30.0.' },
        { line: 4, frames: [{ name: 'Global', vars: { hasil: 30.0 } }], out: '30.0', note: 'Mencetak 30.0 sesuai rata-rata yang benar.' }
      ]
    },
    elif_trap: {
      label: '2. Jebakan Urutan elif BOR (Data Fiktif)',
      code: [
        'bor = 82',
        'if bor >= 60:',
        '    status = "Ideal"',
        'elif bor >= 80:',
        '    status = "Tinggi"',
        'print(status)'
      ],
      steps: [
        { line: 0, frames: [{ name: 'Global', vars: { bor: 82 } }], out: '', note: 'Simpan nilai BOR fiktif = 82.' },
        { line: 1, frames: [{ name: 'Global', vars: { bor: 82 } }], out: '', note: 'Cek cabang pertama: apakah 82 >= 60? Benar (True).' },
        { line: 2, frames: [{ name: 'Global', vars: { bor: 82, status: '"Ideal"' } }], out: '', note: 'Masuk ke blok if, status diisi "Ideal". Cabang elif di bawahnya dilewati!' },
        { line: 5, frames: [{ name: 'Global', vars: { bor: 82, status: '"Ideal"' } }], out: 'Ideal', note: 'Mencetak "Ideal" (Semantic Error karena urutan syarat kurang tepat).' }
      ]
    },
    recursion_stack: {
      label: '3. Call Stack Rekursif hitung(4)',
      code: [
        'def hitung(n):',
        '    if n <= 1:',
        '        return 1',
        '    return n + hitung(n - 1)',
        '',
        'print(hitung(4))'
      ],
      steps: [
        { line: 5, frames: [{ name: 'Global', vars: {} }], out: '', note: 'Mulai memanggil hitung(4).' },
        { line: 3, frames: [{ name: 'hitung(4)', vars: { n: 4 } }], out: '', note: '4 > 1, butuh hitung(3) terlebih dulu (menunggu).' },
        { line: 3, frames: [{ name: 'hitung(4)', vars: { n: 4 } }, { name: 'hitung(3)', vars: { n: 3 } }], out: '', note: '3 > 1, panggil hitung(2).' },
        { line: 3, frames: [{ name: 'hitung(4)', vars: { n: 4 } }, { name: 'hitung(3)', vars: { n: 3 } }, { name: 'hitung(2)', vars: { n: 2 } }], out: '', note: '2 > 1, panggil hitung(1).' },
        { line: 2, frames: [{ name: 'hitung(4)', vars: { n: 4 } }, { name: 'hitung(3)', vars: { n: 3 } }, { name: 'hitung(2)', vars: { n: 2 } }, { name: 'hitung(1)', vars: { n: 1, 'return': 1 } }], out: '', note: 'Basis tercapai! n <= 1 mengembalikan 1.' },
        { line: 3, frames: [{ name: 'hitung(4)', vars: { n: 4 } }, { name: 'hitung(3)', vars: { n: 3 } }, { name: 'hitung(2)', vars: { n: 2, 'return': '2 + 1 = 3' } }], out: '', note: 'hitung(2) selesai: 2 + 1 = 3.' },
        { line: 3, frames: [{ name: 'hitung(4)', vars: { n: 4 } }, { name: 'hitung(3)', vars: { n: 3, 'return': '3 + 3 = 6' } }], out: '', note: 'hitung(3) selesai: 3 + 3 = 6.' },
        { line: 5, frames: [{ name: 'Global', vars: { 'hasil': '4 + 6 = 10' } }], out: '10', note: 'hitung(4) mengembalikan 10 dan dicetak ke layar.' }
      ]
    }
  };

  let activeKey = 'bug_avg';
  let useFixed = false;
  let stepIdx = 0;

  const box = el('section', { className: 'studio-shell' });
  const toolbar = el('div', { className: 'studio-toolbar' });
  const grid = el('div', { className: 'pt-grid' });
  const codeHost = el('div');
  const frameHost = el('div');
  const noteEl = el('div', { className: 'step-narration' });
  grid.append(codeHost, frameHost);
  box.append(el('h3', { style: 'margin-top:0;', textContent: 'Trace Kode & Memori Variabel (Ala Python Tutor)' }), toolbar, grid, noteEl);
  container.appendChild(box);

  function currentSteps() {
    const s = scenarios[activeKey];
    if (activeKey === 'bug_avg') return useFixed ? s.stepsFixed : s.stepsBug;
    return s.steps;
  }

  function currentLines() {
    const s = scenarios[activeKey];
    if (activeKey === 'bug_avg' && useFixed) return s.fixedCode;
    return s.code;
  }

  function render() {
    const steps = currentSteps();
    if (stepIdx >= steps.length) stepIdx = steps.length - 1;
    const step = steps[stepIdx];
    const lines = currentLines();

    toolbar.innerHTML = '';
    const left = el('div', { className: 'toolbar-group' });
    const right = el('div', { className: 'toolbar-group' });

    const sel = el('select', { className: 'studio-select', 'aria-label': 'Pilih contoh kode' });
    Object.entries(scenarios).forEach(([k, v]) => {
      sel.appendChild(el('option', { value: k, textContent: v.label }));
    });
    sel.value = activeKey;
    sel.addEventListener('change', () => {
      activeKey = sel.value;
      useFixed = false;
      stepIdx = 0;
      render();
    });
    left.appendChild(sel);

    if (activeKey === 'bug_avg') {
      left.appendChild(
        el('button', {
          type: 'button',
          className: useFixed ? 'btn btn--soft btn--sm' : 'btn btn--sm',
          textContent: useFixed ? 'Lihat Versi Bug' : 'Aktifkan Perbaikan: (a + b) / 2',
          onClick: () => {
            useFixed = !useFixed;
            stepIdx = 0;
            render();
          }
        })
      );
    }

    right.append(
      el('button', {
        type: 'button',
        className: 'btn btn--sm',
        textContent: '◀ Mundur',
        disabled: stepIdx === 0 ? 'disabled' : null,
        onClick: () => {
          stepIdx = Math.max(0, stepIdx - 1);
          render();
        }
      }),
      el('button', {
        type: 'button',
        className: 'btn btn--primary btn--sm',
        textContent: 'Maju ▶',
        disabled: stepIdx >= steps.length - 1 ? 'disabled' : null,
        onClick: () => {
          stepIdx = Math.min(steps.length - 1, stepIdx + 1);
          render();
        }
      }),
      el('button', {
        type: 'button',
        className: 'btn btn--sm',
        textContent: 'Reset',
        onClick: () => {
          stepIdx = 0;
          render();
        }
      }),
      el('span', {
        className: 'telemetry-readout',
        textContent: `Baris ${stepIdx + 1}/${steps.length}`
      })
    );
    toolbar.append(left, right);

    // Render Code with Execution Arrow
    codeHost.innerHTML = '';
    const codeBox = el('div', { className: 'pt-code-box' });
    lines.forEach((lineText, i) => {
      const isCur = i === step.line;
      codeBox.appendChild(
        el('div', { className: isCur ? 'pt-code-line pt-code-line--cur' : 'pt-code-line' }, [
          el('span', { className: 'pt-arrow', textContent: isCur ? '→' : ' ' }),
          el('span', { textContent: lineText || ' ' })
        ])
      );
    });
    codeHost.appendChild(codeBox);

    // Render Memory Frames + Console Output
    frameHost.innerHTML = '';
    const fBox = el('div', { className: 'pt-frames-box' });
    fBox.appendChild(el('div', { className: 'small', style: 'font-weight:700;margin-bottom:0.45rem;', textContent: 'Frames Memori & Call Stack' }));
    step.frames.forEach((fr) => {
      const card = el('div', { className: 'pt-frame' }, [
        el('div', { className: 'pt-frame__title', textContent: fr.name })
      ]);
      const entries = Object.entries(fr.vars);
      if (entries.length === 0) {
        card.appendChild(el('div', { className: 'small muted', textContent: '(belum ada variabel)' }));
      } else {
        entries.forEach(([k, v]) => {
          card.appendChild(
            el('div', { className: 'pt-var-row' }, [
              el('span', { textContent: k }),
              el('strong', { textContent: String(v) })
            ])
          );
        });
      }
      fBox.appendChild(card);
    });

    fBox.appendChild(
      el('div', { className: 'pt-frame', style: 'margin-bottom:0;' }, [
        el('div', { className: 'pt-frame__title', style: 'color:var(--emerald-dark);', textContent: 'Output Layar' }),
        el('div', { style: 'font-family:var(--font-mono);font-size:0.88rem;', textContent: step.out || '(belum mencetak)' })
      ])
    );
    frameHost.appendChild(fBox);

    noteEl.textContent = step.note;
  }

  render();
}

/**
 * Clickable 2D DP Grid for Audit RME (highlights parent reference cells on tap).
 */
export function renderInteractiveDpGrid(container) {
  const items = [
    { id: 'C', label: 'Poli C', weight: 2, value: 3 },
    { id: 'B', label: 'Poli B', weight: 3, value: 4 },
    { id: 'A', label: 'Poli A', weight: 4, value: 5 }
  ];
  const capacity = 6;
  const result = solveKnapsack01(items, capacity);
  let selectedCell = { i: 3, w: 6 };
  const pathSet = new Set(result.dp.pathCells.map((p) => `${p.i}-${p.w}`));

  const card = el('section', { className: 'card' });
  card.appendChild(el('h3', { textContent: 'Eksplorasi Mandiri Tabel DP 2D (Ketuk Sel untuk Cek Rujukan)' }));
  card.appendChild(
    el('p', {
      className: 'small muted',
      textContent:
        'Data Fiktif: Sel biru muda = pilihan tidak mengambil poli (DP[i-1][w]), sel kuning = pilihan mengambil poli (DP[i-1][w - waktu] + poin).'
    })
  );

  const dpWrap = el('div', { className: 'table-scroll' });
  const dpNote = el('div', { className: 'step-narration' });
  card.append(dpWrap, dpNote);
  container.appendChild(card);

  function render() {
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
              render();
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

  render();
}

/**
 * Interactive Boundary Value Test Case checker for BOR 0..100 (>= 60 Ideal).
 */
export function renderBoundaryTester(container) {
  let val = 60;
  const presets = [-10, 0, 59, 60, 61, 80, 100, 120];

  const card = el('section', { className: 'card' });
  card.appendChild(el('h3', { textContent: 'Uji Data Test Case: Normal, Boundary & Invalid (BOR 0–100, Ideal >= 60)' }));
  card.appendChild(el('p', { className: 'small muted', textContent: 'Data Fiktif: Ketuk angka batas di bawah atau ketik nilai lain untuk melihat kategori uji.' }));

  const btnRow = el('div', { className: 'btn-group' });
  const resultBox = el('div', { className: 'step-narration' });
  card.append(btnRow, resultBox);
  container.appendChild(card);

  function classify(n) {
    if (n < 0 || n > 100) {
      return `Input ${n} → Invalid Input (di luar rentang 0–100, program wajib menolak).`;
    }
    if ([0, 59, 60, 61, 100].includes(n)) {
      const status = n >= 60 ? 'Ideal' : 'Belum Ideal';
      return `Input ${n} → Boundary Value (nilai batas untuk menguji syarat >= 60 atau rentang 0–100). Output: ${status}.`;
    }
    const status = n >= 60 ? 'Ideal' : 'Belum Ideal';
    return `Input ${n} → Normal Testing (data umum valid). Output: ${status}.`;
  }

  function render() {
    btnRow.innerHTML = '';
    presets.forEach((p) => {
      btnRow.appendChild(
        el('button', {
          type: 'button',
          className: val === p ? 'btn btn--primary btn--sm' : 'btn btn--sm',
          textContent: String(p),
          onClick: () => {
            val = p;
            render();
          }
        })
      );
    });
    resultBox.textContent = classify(val);
  }

  render();
}
