import { CinemaPlayer } from './manim-engine.js';
import {
  SEARCH_RM_ARRAY,
  SEARCH_CARD_ARRAY,
  PSEUDOCODE,
  buildSearchingTimeline,
  buildSortingTimeline,
  buildStrategyTimeline
} from './scenes.js';
import {
  isSortedAscending,
  selectionSortSteps,
  insertionSortSteps,
  bubbleSortSteps,
  mergeSortSteps
} from './algorithms.js';
import {
  createPseudocodePanel,
  renderPythonTutorWidget,
  renderInteractiveDpGrid,
  renderBoundaryTester
} from './tracers.js';
import {
  renderMcqCard,
  renderParsonsCard,
  renderReflectionBox
} from './practice.js';

const STORAGE_KEY = 'alpro_mik_progress_v1';

function loadProgress() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { done: {}, feelings: {} };
    const parsed = JSON.parse(raw);
    return {
      done: parsed.done || {},
      feelings: parsed.feelings || {}
    };
  } catch {
    return { done: {}, feelings: {} };
  }
}

function saveProgress(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors gracefully
  }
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

function parseNumberList(rawText, minLen = 3, maxLen = 10) {
  const nums = rawText
    .split(/[\s,;]+/)
    .map((s) => s.trim())
    .filter(Boolean)
    .map(Number)
    .filter((n) => Number.isFinite(n) && n >= 0 && n <= 999);
  if (nums.length < minLen) return null;
  return nums.slice(0, maxLen);
}

function createLegendBar(items) {
  return el(
    'div',
    { className: 'legend-bar' },
    items.map((it) =>
      el('span', { className: 'legend-item' }, [
        el('span', { className: 'legend-swatch', style: `background:${it.color};` }),
        el('span', { textContent: it.label })
      ])
    )
  );
}

async function initApp() {
  const navHost = document.getElementById('nav-tabs');
  const mainHost = document.getElementById('main-content');
  const footerCredit = document.getElementById('footer-credit');
  const offlinePill = document.getElementById('offline-pill');

  let progress = loadProgress();
  let activePlayer = null;

  function updateNetworkPill() {
    if (!offlinePill) return;
    offlinePill.textContent = navigator.onLine ? 'Siap Offline (PWA)' : 'Mode Offline Aktif';
    offlinePill.className = 'pill pill--offline';
  }
  window.addEventListener('online', updateNetworkPill);
  window.addEventListener('offline', updateNetworkPill);
  updateNetworkPill();

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }

  let modulesData;
  let tryoutData;
  try {
    const [modRes, tryRes] = await Promise.all([
      fetch('./data/modules.json'),
      fetch('./data/uas-tryout.json')
    ]);
    modulesData = await modRes.json();
    tryoutData = await tryRes.json();
  } catch {
    mainHost.innerHTML = '';
    mainHost.appendChild(
      el('div', { className: 'card card--trap' }, [
        el('h2', { textContent: 'Materi belum termuat' }),
        el('p', {
          textContent:
            'Koneksi terputus sebelum file materi selesai diunduh. Muat ulang sekali saat sinyal stabil, lalu seluruh materi dan animasi bisa dipakai offline.'
        })
      ])
    );
    return;
  }

  if (footerCredit) {
    footerCredit.textContent = modulesData.sourceCredit;
  }

  const navItems = [
    { id: 'home', label: 'Beranda' },
    ...modulesData.pillars.map((p) => ({ id: p.id, label: p.shortTitle })),
    { id: 'tryout', label: 'Uji 4 Soal UAS' }
  ];
  const validViews = navItems.map((item) => item.id);
  const initialHash = window.location.hash.slice(1);
  let activeView = validViews.includes(initialHash) ? initialHash : 'home';

  function markDone(itemId) {
    progress = {
      ...progress,
      done: { ...progress.done, [itemId]: true }
    };
    saveProgress(progress);
  }

  function setFeeling(pillarId, feeling) {
    progress = {
      ...progress,
      feelings: { ...progress.feelings, [pillarId]: feeling }
    };
    saveProgress(progress);
  }

  function switchView(viewId, focusSelector = null) {
    if (activePlayer) {
      activePlayer.destroy();
      activePlayer = null;
    }
    activeView = viewId;
    if (history.replaceState) {
      history.replaceState(null, '', viewId === 'home' ? './' : `#${viewId}`);
    }
    renderNav();
    renderMain();
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (focusSelector) {
      requestAnimationFrame(() => {
        const target = document.querySelector(focusSelector);
        if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }
  }

  function renderNav() {
    navHost.innerHTML = '';
    for (const item of navItems) {
      navHost.appendChild(
        el('button', {
          type: 'button',
          className: 'nav-tab',
          role: 'tab',
          'aria-selected': activeView === item.id ? 'true' : 'false',
          textContent: item.label,
          onClick: () => switchView(item.id)
        })
      );
    }
  }

  function renderHome() {
    let heroAlgo = 'selection';
    let heroStyle = 'bars';
    let heroValues = [7, 3, 9, 2, 5, 8, 4];

    const split = el('section', { className: 'hero-split' });

    const leftCol = el('div', {}, [
      el('h2', { className: 'hero-display', textContent: 'Lihat cara algoritma bekerja.' }),
      el('p', {
        className: 'hero-copy',
        textContent:
          'Persiapan 4 soal UAS Alpro MIK: fokus ke visualisasi Searching, Sorting, Strategi DP, dan Trace Kode Python. Ubah angkanya sendiri, ikuti tiap baris langkah, lalu uji di 4 soal mirip UAS.'
      }),
      el('div', { className: 'btn-group' }, [
        el('button', {
          type: 'button',
          className: 'btn btn--primary',
          textContent: 'Buka Studio Sorting',
          onClick: () => switchView('sorting')
        }),
        el('button', {
          type: 'button',
          className: 'btn',
          textContent: 'Coba Uji 4 Soal UAS',
          onClick: () => switchView('tryout')
        })
      ]),
      el('p', {
        className: 'hero-footnote',
        textContent: 'Gratis, tanpa login, 100% Data Fiktif, dan tetap jalan saat offline.'
      })
    ]);

    const widget = el('div', { className: 'live-widget' });
    const topbar = el('div', { className: 'widget-topbar' });
    const algoSeg = el('div', { className: 'segmented' });
    const styleSeg = el('div', { className: 'segmented' });
    const telemetry = el('span', { className: 'telemetry-readout', textContent: '0 banding • 0 tukar' });
    topbar.append(algoSeg, styleSeg, telemetry);

    const canvasHost = el('div');
    const footer = el('div', { className: 'widget-footer' });
    const monoStatus = el('span', { className: 'mono-status', textContent: 'siap dijalankan' });
    const footBtns = el('div', { className: 'toolbar-group' });
    footer.append(monoStatus, footBtns);

    widget.append(topbar, canvasHost, footer);
    split.append(leftCol, widget);
    mainHost.appendChild(split);

    const player = new CinemaPlayer(canvasHost, {
      compact: true,
      loop: true,
      onBeatChange: (beat) => {
        telemetry.textContent = `${beat.compares || 0} banding • ${beat.swaps || 0} tukar`;
        monoStatus.textContent = beat.monoStatus || beat.caption;
      }
    });
    activePlayer = player;

    const pauseBtn = el('button', {
      type: 'button',
      className: 'btn btn--primary btn--sm',
      textContent: 'Jeda',
      onClick: () => {
        player.togglePlay();
        pauseBtn.textContent = player.isPlaying ? 'Jeda' : 'Putar';
      }
    });

    const shuffleBtn = el('button', {
      type: 'button',
      className: 'btn btn--sm',
      textContent: 'Kocok',
      onClick: () => {
        const pool = [1, 2, 3, 4, 5, 6, 7, 8, 9];
        for (let i = pool.length - 1; i > 0; i -= 1) {
          const j = Math.floor(Math.random() * (i + 1));
          [pool[i], pool[j]] = [pool[j], pool[i]];
        }
        heroValues = pool.slice(0, heroStyle === 'cards' ? 5 : 7);
        reloadHero();
      }
    });
    footBtns.append(shuffleBtn, pauseBtn);

    function reloadHero() {
      algoSeg.innerHTML = '';
      [
        { id: 'selection', label: 'Selection' },
        { id: 'insertion', label: 'Insertion' },
        { id: 'bubble', label: 'Bubble' }
      ].forEach((a) => {
        algoSeg.appendChild(
          el('button', {
            type: 'button',
            className: 'seg-btn',
            'aria-pressed': heroAlgo === a.id ? 'true' : 'false',
            textContent: a.label,
            onClick: () => {
              heroAlgo = a.id;
              reloadHero();
            }
          })
        );
      });

      styleSeg.innerHTML = '';
      [
        { id: 'bars', label: 'Batang' },
        { id: 'cards', label: 'Kartu Remi' }
      ].forEach((st) => {
        styleSeg.appendChild(
          el('button', {
            type: 'button',
            className: 'seg-btn',
            'aria-pressed': heroStyle === st.id ? 'true' : 'false',
            textContent: st.label,
            onClick: () => {
              heroStyle = st.id;
              if (heroStyle === 'cards' && heroValues.length > 5) {
                heroValues = [7, 3, 9, 2, 5];
              }
              reloadHero();
            }
          })
        );
      });

      player.setTimeline(
        buildSortingTimeline({ values: heroValues, algo: heroAlgo, visualStyle: heroStyle }),
        true
      );
      pauseBtn.textContent = player.isPlaying ? 'Jeda' : 'Putar';
    }

    reloadHero();

    // Study Path Workbook List
    const pathBox = el('section', { className: 'study-path' });
    pathBox.appendChild(
      el('div', { className: 'study-path__head' }, [
        el('h3', { textContent: 'Peta Materi Menuju 4 Soal UAS' }),
        el('span', { className: 'small muted', textContent: 'Tanpa nilai publik & tanpa timer' })
      ])
    );

    for (const pillar of modulesData.pillars) {
      const doneCount = pillar.drills.filter((d) => progress.done[d.id]).length;
      const totalCount = pillar.drills.length;
      let statusCls = 'badge-status';
      if (doneCount === totalCount && totalCount > 0) statusCls += ' badge-status--done';
      else if (doneCount > 0) statusCls += ' badge-status--progress';

      pathBox.appendChild(
        el('div', { className: 'study-row' }, [
          el('div', {}, [
            el('h4', { className: 'study-row__title', textContent: pillar.title }),
            el('p', { className: 'small muted', style: 'margin:0;', textContent: pillar.summary })
          ]),
          el('div', { className: 'study-row__actions' }, [
            el('span', { className: 'tag-chip tag-chip--accent', textContent: pillar.priorityLabel }),
            el('span', { className: statusCls, textContent: `${doneCount}/${totalCount} selesai` }),
            el('button', {
              type: 'button',
              className: 'btn btn--soft btn--sm',
              textContent: `Buka (${pillar.estimatedMinutes} mnt)`,
              onClick: () => switchView(pillar.id)
            })
          ])
        ])
      );
    }
    mainHost.appendChild(pathBox);

    // Curated Top External Visualizers Reference Strip
    const refCard = el('section', { className: 'card' }, [
      el('h3', { textContent: 'Referensi Situs Visual Terbaik (Untuk Eksplorasi Tambahan)' }),
      el('p', {
        className: 'small muted',
        textContent:
          'Desain web ini memadukan pola terbaik dari situs visualisasi algoritma berikut agar tetap bisa kamu pakai offline maupun saat sinyal lemah:'
      }),
      el('div', { className: 'ref-links' }, [
        el('div', { className: 'ref-item' }, [
          el('strong', { textContent: 'Algorithms.live' }),
          el('p', { className: 'small muted', textContent: 'Sorting, Searching, & matriks Dynamic Programming.' }),
          el('a', { href: 'https://algorithms.live/', target: '_blank', rel: 'noopener noreferrer', textContent: 'algorithms.live ↗' })
        ]),
        el('div', { className: 'ref-item' }, [
          el('strong', { textContent: 'See Algorithms' }),
          el('p', { className: 'small muted', textContent: 'Input angka bebas & kontrol kecepatan Sorting/Searching.' }),
          el('a', { href: 'https://see-algorithms.com/', target: '_blank', rel: 'noopener noreferrer', textContent: 'see-algorithms.com ↗' })
        ]),
        el('div', { className: 'ref-item' }, [
          el('strong', { textContent: 'VisuAlgo (NUS)' }),
          el('p', { className: 'small muted', textContent: 'Sinkronisasi pseudocode & pohon rekursi vs DP.' }),
          el('a', { href: 'https://visualgo.net/en/sorting', target: '_blank', rel: 'noopener noreferrer', textContent: 'visualgo.net ↗' })
        ]),
        el('div', { className: 'ref-item' }, [
          el('strong', { textContent: 'Python Tutor & AlgoRythmics' }),
          el('p', { className: 'small muted', textContent: 'Trace variabel memori Python & tarian pengurutan.' }),
          el('span', { className: 'small' }, [
            el('a', { href: 'https://pythontutor.com/visualize.html', target: '_blank', rel: 'noopener noreferrer', textContent: 'pythontutor.com ↗' }),
            ' · ',
            el('a', { href: 'https://www.youtube.com/@AlgoRythmics', target: '_blank', rel: 'noopener noreferrer', textContent: 'AlgoRythmics ↗' })
          ])
        ])
      ])
    ]);
    mainHost.appendChild(refCard);
  }

  function renderSearchingStudio(host) {
    let values = [...SEARCH_CARD_ARRAY];
    let isRm = false;
    let algo = 'binary';
    let target = 7;
    let visualStyle = 'cards';

    const shell = el('section', { className: 'studio-shell' });
    const toolbar = el('div', { className: 'studio-toolbar' });
    const grid = el('div', { className: 'studio-grid' });
    const leftStage = el('div');
    const rightCol = el('div');
    const errorMsg = el('p', { className: 'small', style: 'color:var(--amber);margin:0 0 0.5rem;' });

    const playerHost = el('div');
    const legend = createLegendBar([
      { color: '#0F4C4C', label: 'Tertutup' },
      { color: '#F59E0B', label: 'Sedang Dicek (MID/CEK)' },
      { color: '#10B981', label: 'Ditemukan' }
    ]);
    leftStage.append(errorMsg, playerHost, legend);

    const pseudo = createPseudocodePanel('Alur Binary Search', PSEUDOCODE.binary);
    const telemetryCard = el('div', { className: 'step-narration', style: 'margin-top:0.75rem;' }, [
      el('div', { className: 'small muted', textContent: 'Status Langkah' }),
      el('div', { className: 'mono-status', id: 'search-mono', textContent: 'siap' })
    ]);
    rightCol.append(pseudo.element, telemetryCard);
    grid.append(leftStage, rightCol);
    shell.append(toolbar, grid);
    host.appendChild(shell);

    const player = new CinemaPlayer(playerHost, {
      onBeatChange: (beat) => {
        if (typeof beat.pseudoLine === 'number') pseudo.setActiveLine(beat.pseudoLine);
        const m = document.getElementById('search-mono');
        if (m) m.textContent = beat.monoStatus || beat.caption;
      }
    });
    activePlayer = player;

    function rebuild() {
      errorMsg.textContent = '';
      if (algo === 'binary' && !isSortedAscending(values)) {
        values = [...values].sort((a, b) => a - b);
        errorMsg.textContent = 'Binary Search wajib terurut — angka otomatis diurutkan naik terlebih dahulu.';
      }

      toolbar.innerHTML = '';
      const g1 = el('div', { className: 'toolbar-group' });
      const g2 = el('div', { className: 'toolbar-group' });

      const algoSel = el('select', { className: 'studio-select', 'aria-label': 'Pilih algoritma' }, [
        el('option', { value: 'binary', textContent: 'Binary Search' }),
        el('option', { value: 'linear', textContent: 'Linear Search' })
      ]);
      algoSel.value = algo;
      algoSel.addEventListener('change', () => {
        algo = algoSel.value;
        pseudo.setLines(
          algo === 'binary' ? 'Alur Binary Search' : 'Alur Linear Search',
          PSEUDOCODE[algo]
        );
        rebuild();
      });

      const arrInput = el('input', {
        type: 'text',
        className: 'studio-input studio-input--wide',
        value: values.join(', '),
        'aria-label': 'Daftar angka (pisah koma)'
      });
      const targetInput = el('input', {
        type: 'number',
        className: 'studio-input studio-input--num',
        value: String(target),
        'aria-label': 'Target dicari'
      });

      const applyBtn = el('button', {
        type: 'button',
        className: 'btn btn--primary btn--sm',
        textContent: 'Terapkan',
        onClick: () => {
          const parsed = parseNumberList(arrInput.value, 3, 10);
          const tVal = Number(targetInput.value);
          if (!parsed) {
            errorMsg.textContent = 'Masukkan minimal 3 angka bulat valid dipisahkan koma.';
            return;
          }
          if (!Number.isFinite(tVal)) return;
          isRm = false;
          values = parsed;
          target = tVal;
          rebuild();
        }
      });

      g1.append(algoSel, arrInput, targetInput, applyBtn);

      const presetCardBtn = el('button', {
        type: 'button',
        className: !isRm ? 'btn btn--soft btn--sm' : 'btn btn--sm',
        textContent: 'Kartu 1–9',
        onClick: () => {
          isRm = false;
          values = [...SEARCH_CARD_ARRAY];
          target = 7;
          rebuild();
        }
      });
      const presetRmBtn = el('button', {
        type: 'button',
        className: isRm ? 'btn btn--soft btn--sm' : 'btn btn--sm',
        textContent: 'RM Fiktif',
        onClick: () => {
          isRm = true;
          values = [...SEARCH_RM_ARRAY];
          target = 160;
          rebuild();
        }
      });

      const styleSeg = el('div', { className: 'segmented' }, [
        el('button', {
          type: 'button',
          className: 'seg-btn',
          'aria-pressed': visualStyle === 'cards' ? 'true' : 'false',
          textContent: 'Kartu',
          onClick: () => {
            visualStyle = 'cards';
            rebuild();
          }
        }),
        el('button', {
          type: 'button',
          className: 'seg-btn',
          'aria-pressed': visualStyle === 'bars' ? 'true' : 'false',
          textContent: 'Batang',
          onClick: () => {
            visualStyle = 'bars';
            rebuild();
          }
        })
      ]);

      g2.append(presetCardBtn, presetRmBtn, styleSeg);
      toolbar.append(g1, g2);

      pseudo.setLines(
        algo === 'binary' ? 'Alur Binary Search' : 'Alur Linear Search',
        PSEUDOCODE[algo]
      );
      player.setTimeline(buildSearchingTimeline({ values, algo, target, visualStyle, isRm }), true);
    }

    rebuild();
  }

  function renderSortingStudio(host) {
    let algo = 'selection';
    let values = [7, 3, 9, 2, 5];
    let visualStyle = 'bars';
    let activePassIndex = -1;

    const shell = el('section', { className: 'studio-shell' });
    const toolbar = el('div', { className: 'studio-toolbar' });
    const grid = el('div', { className: 'studio-grid' });
    const leftStage = el('div');
    const rightCol = el('div');
    const errorMsg = el('p', { className: 'small', style: 'color:var(--amber);margin:0 0 0.5rem;' });

    const playerHost = el('div');
    const legend = createLegendBar([
      { color: '#D4D4D8', label: 'Belum diurutkan' },
      { color: '#F59E0B', label: 'Sedang dipindah/key' },
      { color: '#10B981', label: 'Sudah posisi final' }
    ]);
    leftStage.append(errorMsg, playerHost, legend);

    const pseudo = createPseudocodePanel('Alur Selection Sort', PSEUDOCODE.selection);
    const telemetryCard = el('div', { className: 'step-narration', style: 'margin-top:0.75rem;' }, [
      el('div', { className: 'small muted', textContent: 'Statistik & Status' }),
      el('div', { className: 'mono-status', id: 'sort-telemetry', textContent: '0 banding • 0 tukar' }),
      el('div', { className: 'small muted', id: 'sort-mono', style: 'margin-top:0.25rem;', textContent: '' })
    ]);
    rightCol.append(pseudo.element, telemetryCard);
    grid.append(leftStage, rightCol);
    shell.append(toolbar, grid);
    host.appendChild(shell);

    const traceCard = el('section', { className: 'card' });
    traceCard.appendChild(el('h3', { textContent: 'Tabel Jejak Kertas UAS (Sinkron dengan Animasi)' }));
    const traceHost = el('div');
    traceCard.appendChild(traceHost);
    host.appendChild(traceCard);

    function renderTraceTable() {
      traceHost.innerHTML = '';
      const tbl = el('table');
      const tbody = el('tbody');

      if (algo === 'merge') {
        const trace = mergeSortSteps(values);
        tbl.appendChild(el('thead', {}, el('tr', {}, [
          el('th', { textContent: 'Tahap' }),
          el('th', { textContent: 'Jenis' }),
          el('th', { textContent: 'Proses' })
        ])));
        trace.steps.forEach((s, idx) => {
          tbody.appendChild(el('tr', { className: activePassIndex === idx ? 'row-active' : '' }, [
            el('td', { textContent: String(idx + 1) }),
            el('td', { textContent: s.type === 'divide' ? 'Divide' : 'Merge' }),
            el('td', { textContent: s.explanation })
          ]));
        });
      } else {
        const trace =
          algo === 'selection'
            ? selectionSortSteps(values)
            : algo === 'insertion'
              ? insertionSortSteps(values)
              : bubbleSortSteps(values);

        tbl.appendChild(el('thead', {}, el('tr', {}, [
          el('th', { textContent: 'Tahap' }),
          el('th', { textContent: 'Susunan' }),
          el('th', { textContent: 'Penjelasan' })
        ])));
        tbody.appendChild(el('tr', { className: activePassIndex === -1 ? 'row-active' : '' }, [
          el('td', { textContent: 'Awal' }),
          el('td', { textContent: `[${trace.initial.join(', ')}]` }),
          el('td', { textContent: 'Data acak sebelum diurutkan' })
        ]));
        trace.passes.forEach((p, idx) => {
          tbody.appendChild(el('tr', { className: activePassIndex === idx ? 'row-active' : '' }, [
            el('td', { textContent: `Pass ${p.pass}` }),
            el('td', { textContent: `[${p.arrayAfter.join(', ')}]` }),
            el('td', { textContent: p.explanation })
          ]));
        });
      }

      tbl.appendChild(tbody);
      traceHost.appendChild(el('div', { className: 'table-scroll' }, tbl));
    }

    const player = new CinemaPlayer(playerHost, {
      onBeatChange: (beat) => {
        activePassIndex = typeof beat.passIndex === 'number' ? beat.passIndex : -1;
        if (typeof beat.pseudoLine === 'number') pseudo.setActiveLine(beat.pseudoLine);
        const tel = document.getElementById('sort-telemetry');
        if (tel) tel.textContent = `${beat.compares || 0} banding • ${beat.swaps || 0} tukar`;
        const mono = document.getElementById('sort-mono');
        if (mono) mono.textContent = beat.monoStatus || '';
        renderTraceTable();
      }
    });
    activePlayer = player;

    function rebuild() {
      errorMsg.textContent = '';
      toolbar.innerHTML = '';
      const g1 = el('div', { className: 'toolbar-group' });
      const g2 = el('div', { className: 'toolbar-group' });

      const algoSel = el('select', { className: 'studio-select', 'aria-label': 'Pilih algoritma sorting' }, [
        el('option', { value: 'selection', textContent: 'Selection Sort' }),
        el('option', { value: 'insertion', textContent: 'Insertion Sort' }),
        el('option', { value: 'bubble', textContent: 'Bubble Sort' }),
        el('option', { value: 'merge', textContent: 'Merge Sort (Divide & Conquer)' })
      ]);
      algoSel.value = algo;
      algoSel.addEventListener('change', () => {
        algo = algoSel.value;
        activePassIndex = -1;
        rebuild();
      });

      const arrInput = el('input', {
        type: 'text',
        className: 'studio-input studio-input--wide',
        value: values.join(', '),
        'aria-label': 'Masukkan angka (pisah koma)'
      });

      const applyBtn = el('button', {
        type: 'button',
        className: 'btn btn--primary btn--sm',
        textContent: 'Urutkan',
        onClick: () => {
          const parsed = parseNumberList(arrInput.value, 3, 8);
          if (!parsed) {
            errorMsg.textContent = 'Masukkan 3 sampai 8 angka bulat dipisahkan koma.';
            return;
          }
          values = parsed;
          activePassIndex = -1;
          rebuild();
        }
      });

      g1.append(algoSel, arrInput, applyBtn);

      const shuffleBtn = el('button', {
        type: 'button',
        className: 'btn btn--soft btn--sm',
        textContent: 'Kocok 5 Kartu',
        onClick: () => {
          const pool = [1, 2, 3, 4, 5, 6, 7, 8, 9];
          for (let i = pool.length - 1; i > 0; i -= 1) {
            const j = Math.floor(Math.random() * (i + 1));
            [pool[i], pool[j]] = [pool[j], pool[i]];
          }
          values = pool.slice(0, 5);
          activePassIndex = -1;
          rebuild();
        }
      });

      const styleSeg = el('div', { className: 'segmented' }, [
        el('button', {
          type: 'button',
          className: 'seg-btn',
          'aria-pressed': visualStyle === 'bars' ? 'true' : 'false',
          textContent: 'Batang',
          onClick: () => {
            visualStyle = 'bars';
            rebuild();
          }
        }),
        el('button', {
          type: 'button',
          className: 'seg-btn',
          'aria-pressed': visualStyle === 'cards' ? 'true' : 'false',
          textContent: 'Kartu Remi',
          onClick: () => {
            visualStyle = 'cards';
            rebuild();
          }
        })
      ]);

      g2.append(shuffleBtn, styleSeg);
      toolbar.append(g1, g2);

      const titles = {
        selection: 'Alur Selection Sort',
        insertion: 'Alur Insertion Sort',
        bubble: 'Alur Bubble Sort',
        merge: 'Alur Merge Sort'
      };
      pseudo.setLines(titles[algo], PSEUDOCODE[algo]);
      renderTraceTable();
      player.setTimeline(
        buildSortingTimeline({ values, algo, visualStyle, showSublabel: true }),
        true
      );
    }

    rebuild();
  }

  function renderStrategyStudio(host) {
    let subMode = 'knapsack';

    const shell = el('section', { className: 'studio-shell' });
    const toolbar = el('div', { className: 'studio-toolbar' });
    const grid = el('div', { className: 'studio-grid' });
    const leftStage = el('div');
    const rightCol = el('div');

    const playerHost = el('div');
    leftStage.appendChild(playerHost);

    const pseudo = createPseudocodePanel('Transisi DP 0/1 Knapsack', PSEUDOCODE.knapsack);
    rightCol.appendChild(pseudo.element);
    grid.append(leftStage, rightCol);
    shell.append(toolbar, grid);
    host.appendChild(shell);

    renderInteractiveDpGrid(host);

    const player = new CinemaPlayer(playerHost, {
      onBeatChange: (beat) => {
        if (typeof beat.pseudoLine === 'number') pseudo.setActiveLine(beat.pseudoLine);
      }
    });
    activePlayer = player;

    const tabs = [
      { id: 'knapsack', label: '1. Audit RME (Tabel DP)', pseudoKey: 'knapsack', pseudoTitle: 'Transisi DP 0/1 Knapsack' },
      { id: 'cards', label: '2. Kartu Minimum (Greedy vs DP)', pseudoKey: 'knapsack', pseudoTitle: 'Perbandingan Greedy vs DP' },
      { id: 'jobs', label: '3. Jadwal Tugas MIK', pseudoKey: 'jobs', pseudoTitle: 'Alur Job Sequencing' }
    ];

    function rebuild() {
      toolbar.innerHTML = '';
      const grp = el('div', { className: 'toolbar-group' });
      tabs.forEach((t) => {
        grp.appendChild(
          el('button', {
            type: 'button',
            className: subMode === t.id ? 'btn btn--primary btn--sm' : 'btn btn--sm',
            textContent: t.label,
            onClick: () => {
              subMode = t.id;
              rebuild();
            }
          })
        );
      });
      toolbar.appendChild(grp);
      const activeTab = tabs.find((t) => t.id === subMode);
      pseudo.setLines(activeTab.pseudoTitle, PSEUDOCODE[activeTab.pseudoKey]);
      player.setTimeline(buildStrategyTimeline({ subMode }), true);
    }

    rebuild();
  }

  function renderPillar(pillar) {
    const header = el('section', { className: 'card' }, [
      el('h2', { textContent: pillar.title }),
      el('div', { className: 'meta-row' }, [
        el('span', { className: 'tag-chip tag-chip--accent', textContent: pillar.priorityLabel }),
        el('span', { className: 'tag-chip', textContent: `Estimasi ${pillar.estimatedMinutes} menit` })
      ]),
      el('p', { textContent: pillar.summary })
    ]);
    mainHost.appendChild(header);

    if (pillar.id === 'searching') renderSearchingStudio(mainHost);
    else if (pillar.id === 'sorting') renderSortingStudio(mainHost);
    else if (pillar.id === 'strategies') renderStrategyStudio(mainHost);
    else if (pillar.id === 'coding') {
      renderPythonTutorWidget(mainHost);
      renderBoundaryTester(mainHost);
    }

    for (const sec of pillar.sections) {
      const card = el('section', { className: sec.isTrap ? 'card card--trap' : 'card' });
      card.appendChild(el('h3', { textContent: sec.heading }));
      if (sec.isTrap) {
        card.appendChild(
          el('div', { className: 'meta-row' }, [
            el('span', { className: 'tag-chip tag-chip--warn', textContent: 'Sering Bikin Salah di Kertas UAS' })
          ])
        );
      }
      for (const para of sec.body) {
        card.appendChild(el('p', { textContent: para }));
      }
      if (sec.comparisonTable) {
        const tbl = el('table');
        tbl.appendChild(
          el('thead', {}, el('tr', {}, sec.comparisonTable.headers.map((h) => el('th', { textContent: h }))))
        );
        const tbody = el('tbody');
        for (const r of sec.comparisonTable.rows) {
          tbody.appendChild(el('tr', {}, r.map((cell) => el('td', { textContent: cell }))));
        }
        tbl.appendChild(tbody);
        card.appendChild(el('div', { className: 'table-scroll' }, tbl));
      }
      mainHost.appendChild(card);
    }

    mainHost.appendChild(el('h3', { style: 'margin:1.25rem 0 0.6rem;', textContent: 'Coba Latihannya' }));
    for (const drill of pillar.drills) {
      const savedDone = Boolean(progress.done[drill.id]);
      if (drill.kind === 'parsons') {
        renderParsonsCard(mainHost, drill, savedDone, (id) => markDone(id));
      } else {
        renderMcqCard(mainHost, drill, savedDone, (id) => markDone(id));
      }
    }

    renderReflectionBox(mainHost, pillar, progress.feelings[pillar.id], (pid, feeling) => setFeeling(pid, feeling));
  }

  function renderTryout() {
    const allParts = tryoutData.questions.flatMap((q) => q.parts);
    const donePartsCount = allParts.filter((p) => progress.done[p.id]).length;

    mainHost.appendChild(
      el('section', { className: 'card' }, [
        el('h2', { textContent: tryoutData.title }),
        el('div', { className: 'meta-row' }, [
          el('span', { className: 'tag-chip tag-chip--accent', textContent: tryoutData.dataNotice })
        ]),
        el('p', { textContent: tryoutData.subtitle }),
        el('div', { className: 'step-narration', id: 'tryout-summary' }, [
          el('strong', { textContent: `Catatan latihan pribadi: ${donePartsCount} dari ${allParts.length} bagian sudah kamu selesaikan.` }),
          el('div', { className: 'small muted', textContent: 'Pakai petunjuk bertahap kalau masih ragu, lalu cek ulang studionya.' })
        ])
      ])
    );

    for (const q of tryoutData.questions) {
      const qWrap = el('section', { className: 'card' });
      qWrap.appendChild(el('h3', { textContent: `Soal ${q.number} — ${q.topic}` }));
      qWrap.appendChild(
        el('div', { className: 'meta-row' }, [
          el('span', { className: 'tag-chip', textContent: q.scenarioBadge })
        ])
      );
      qWrap.appendChild(el('pre', {
        style: 'white-space:pre-wrap;font-family:inherit;margin:0 0 0.75rem;',
        textContent: q.prompt
      }));

      for (const part of q.parts) {
        renderMcqCard(qWrap, part, Boolean(progress.done[part.id]), (id) => {
          markDone(id);
          const summaryEl = document.getElementById('tryout-summary');
          if (summaryEl) {
            const newCount = allParts.filter((p) => progress.done[p.id]).length;
            summaryEl.querySelector('strong').textContent =
              `Catatan latihan pribadi: ${newCount} dari ${allParts.length} bagian sudah kamu selesaikan.`;
          }
        });
      }

      qWrap.appendChild(
        el('div', { className: 'btn-group' }, [
          el('button', {
            type: 'button',
            className: 'btn btn--soft btn--sm',
            textContent: 'Buka Studio Visual Topik Ini',
            onClick: () => switchView(q.pillarRef)
          })
        ])
      );
      mainHost.appendChild(qWrap);
    }
  }

  function renderMain() {
    mainHost.innerHTML = '';
    if (activeView === 'home') {
      renderHome();
    } else if (activeView === 'tryout') {
      renderTryout();
    } else {
      const pillar = modulesData.pillars.find((p) => p.id === activeView) || modulesData.pillars[0];
      renderPillar(pillar);
    }
  }

  renderNav();
  renderMain();
}

initApp();
