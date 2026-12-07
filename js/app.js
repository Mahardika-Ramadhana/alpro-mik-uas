import { CinemaPlayer } from './manim-engine.js';
import {
  SEARCH_RM_ARRAY,
  SEARCH_CARD_ARRAY,
  buildSearchingTimeline,
  buildSortingTimeline,
  buildStrategyTimeline,
  buildCodingTimeline
} from './scenes.js';
import {
  selectionSortSteps,
  insertionSortSteps,
  bubbleSortSteps,
  mergeSortSteps
} from './algorithms.js';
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
            'Koneksi terputus sebelum file materi selesai diunduh. Muat ulang sekali saat sinyal stabil, lalu seluruh animasi bisa dipakai offline.'
        })
      ])
    );
    return;
  }

  if (footerCredit) {
    footerCredit.textContent = modulesData.sourceCredit;
  }

  const navItems = [
    ...modulesData.pillars.map((p) => ({ id: p.id, label: p.shortTitle })),
    { id: 'tryout', label: 'Uji 4 Soal UAS' }
  ];
  const validViews = navItems.map((item) => item.id);
  const initialHash = window.location.hash.slice(1);
  let activeView = validViews.includes(initialHash) ? initialHash : 'searching';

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
      history.replaceState(null, '', viewId === 'searching' ? './' : `#${viewId}`);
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

  function renderSearchingCinema(host) {
    let mode = 'cards';
    let algo = 'binary';
    let target = 7;

    const wrap = el('section', { className: 'cinema-wrapper' });
    const toolbar = el('div', { className: 'cinema-toolbar' });
    const playerHost = el('div');
    wrap.append(toolbar, playerHost);
    host.appendChild(wrap);

    const player = new CinemaPlayer(playerHost);
    activePlayer = player;

    function rebuild() {
      toolbar.innerHTML = '';
      const left = el('div', { className: 'cinema-toolbar__group' });
      const right = el('div', { className: 'cinema-toolbar__group' });

      const modeSel = el('select', { className: 'cinema-select', 'aria-label': 'Jenis kartu' }, [
        el('option', { value: 'cards', textContent: 'Kartu Remi 1–9' }),
        el('option', { value: 'rm', textContent: 'Nomor RM Fiktif' })
      ]);
      modeSel.value = mode;
      modeSel.addEventListener('change', () => {
        mode = modeSel.value;
        target = mode === 'cards' ? 7 : 160;
        rebuild();
      });

      const algoSel = el('select', { className: 'cinema-select', 'aria-label': 'Algoritma pencarian' }, [
        el('option', { value: 'binary', textContent: 'Binary Search' }),
        el('option', { value: 'linear', textContent: 'Linear Search' })
      ]);
      algoSel.value = algo;
      algoSel.addEventListener('change', () => {
        algo = algoSel.value;
        rebuild();
      });

      const targetInput = el('input', {
        type: 'number',
        className: 'cinema-input',
        value: String(target),
        'aria-label': 'Target pencarian'
      });

      const goBtn = el('button', {
        type: 'button',
        className: 'btn btn--cyan btn--sm',
        textContent: 'Animasikan',
        onClick: () => {
          const parsed = Number(targetInput.value);
          if (Number.isFinite(parsed)) {
            target = parsed;
            rebuild();
          }
        }
      });

      left.append(modeSel, algoSel, targetInput, goBtn);

      const quickTargets =
        mode === 'cards'
          ? [
              { label: 'Cari 7', t: 7 },
              { label: 'Tidak Ada (10)', t: 10 }
            ]
          : [
              { label: 'RM 160', t: 160 },
              { label: 'Tidak Ada (140)', t: 140 }
            ];
      quickTargets.forEach((q) => {
        right.appendChild(
          el('button', {
            type: 'button',
            className: target === q.t ? 'btn btn--soft btn--sm' : 'btn btn--dark btn--sm',
            textContent: q.label,
            onClick: () => {
              target = q.t;
              rebuild();
            }
          })
        );
      });

      toolbar.append(left, right);
      player.setTimeline(buildSearchingTimeline({ mode, algo, target }), true);
    }

    rebuild();
  }

  function renderSortingCinema(host) {
    let algo = 'selection';
    let values = [7, 3, 9, 2, 5];

    const wrap = el('section', { className: 'cinema-wrapper' });
    const toolbar = el('div', { className: 'cinema-toolbar' });
    const playerHost = el('div');
    wrap.append(toolbar, playerHost);
    host.appendChild(wrap);

    const traceCard = el('section', { className: 'card' });
    traceCard.appendChild(el('h3', { textContent: 'Tabel Jejak Kertas UAS (Sinkron dengan Animasi)' }));
    const traceHost = el('div');
    traceCard.appendChild(traceHost);
    host.appendChild(traceCard);

    let activePassIndex = -1;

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
          el('th', { textContent: 'Susunan Kartu' }),
          el('th', { textContent: 'Penjelasan' })
        ])));
        tbody.appendChild(el('tr', { className: activePassIndex === -1 ? 'row-active' : '' }, [
          el('td', { textContent: 'Awal' }),
          el('td', { textContent: `[${trace.initial.join(', ')}]` }),
          el('td', { textContent: 'Susunan kartu acak' })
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
        renderTraceTable();
      }
    });
    activePlayer = player;

    function rebuild() {
      toolbar.innerHTML = '';
      const left = el('div', { className: 'cinema-toolbar__group' });
      const right = el('div', { className: 'cinema-toolbar__group' });

      const algoSel = el('select', { className: 'cinema-select', 'aria-label': 'Algoritma sorting' }, [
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

      const presetSel = el('select', { className: 'cinema-select', 'aria-label': 'Data kartu' }, [
        el('option', { value: '7,3,9,2,5', textContent: 'Latihan [7, 3, 9, 2, 5]' }),
        el('option', { value: '8,4,6,1,5', textContent: 'Poli [8, 4, 6, 1, 5]' }),
        el('option', { value: '2,3,6,5,8', textContent: 'Hampir Urut [2, 3, 6, 5, 8]' })
      ]);
      const valKey = values.join(',');
      if (['7,3,9,2,5', '8,4,6,1,5', '2,3,6,5,8'].includes(valKey)) {
        presetSel.value = valKey;
      } else {
        presetSel.appendChild(el('option', { value: valKey, textContent: `Kocokan [${values.join(', ')}]` }));
        presetSel.value = valKey;
      }
      presetSel.addEventListener('change', () => {
        values = presetSel.value.split(',').map(Number);
        activePassIndex = -1;
        rebuild();
      });

      const shuffleBtn = el('button', {
        type: 'button',
        className: 'btn btn--soft btn--sm',
        textContent: 'Kocok 5 Kartu Baru',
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

      left.append(algoSel, presetSel);
      right.append(shuffleBtn);
      toolbar.append(left, right);

      renderTraceTable();
      player.setTimeline(buildSortingTimeline({ values, algo }), true);
    }

    rebuild();
  }

  function renderStrategyCinema(host) {
    let subMode = 'cards';

    const wrap = el('section', { className: 'cinema-wrapper' });
    const toolbar = el('div', { className: 'cinema-toolbar' });
    const playerHost = el('div');
    wrap.append(toolbar, playerHost);
    host.appendChild(wrap);

    const player = new CinemaPlayer(playerHost);
    activePlayer = player;

    const tabs = [
      { id: 'cards', label: '1. Kartu Minimum (Greedy vs DP)' },
      { id: 'knapsack', label: '2. Tabel DP Audit RME' },
      { id: 'jobs', label: '3. Jadwal Tugas MIK' }
    ];

    function rebuild() {
      toolbar.innerHTML = '';
      const grp = el('div', { className: 'cinema-toolbar__group' });
      tabs.forEach((t) => {
        grp.appendChild(
          el('button', {
            type: 'button',
            className: subMode === t.id ? 'btn btn--cyan btn--sm' : 'btn btn--dark btn--sm',
            textContent: t.label,
            onClick: () => {
              subMode = t.id;
              rebuild();
            }
          })
        );
      });
      toolbar.appendChild(grp);
      player.setTimeline(buildStrategyTimeline({ subMode }), true);
    }

    rebuild();
  }

  function renderCodingCinema(host) {
    let subMode = 'bug';

    const wrap = el('section', { className: 'cinema-wrapper' });
    const toolbar = el('div', { className: 'cinema-toolbar' });
    const playerHost = el('div');
    wrap.append(toolbar, playerHost);
    host.appendChild(wrap);

    const player = new CinemaPlayer(playerHost);
    activePlayer = player;

    const tabs = [
      { id: 'bug', label: '1. Animasi Tracing Logic Error' },
      { id: 'boundary', label: '2. Garis Bilangan Test Case' }
    ];

    function rebuild() {
      toolbar.innerHTML = '';
      const grp = el('div', { className: 'cinema-toolbar__group' });
      tabs.forEach((t) => {
        grp.appendChild(
          el('button', {
            type: 'button',
            className: subMode === t.id ? 'btn btn--cyan btn--sm' : 'btn btn--dark btn--sm',
            textContent: t.label,
            onClick: () => {
              subMode = t.id;
              rebuild();
            }
          })
        );
      });
      toolbar.appendChild(grp);
      player.setTimeline(buildCodingTimeline({ subMode }), true);
    }

    rebuild();
  }

  function renderPillar(pillar) {
    const header = el('section', { className: 'card' }, [
      el('h2', { textContent: pillar.title }),
      el('div', { className: 'meta-row' }, [
        el('span', { className: 'tag-chip tag-chip--accent', textContent: pillar.priorityLabel }),
        el('span', { className: 'tag-chip', textContent: `Estimasi ${pillar.estimatedMinutes} menit` }),
        el('span', { className: 'tag-chip', textContent: 'Tonton animasinya atau geser timeline' })
      ]),
      el('p', { textContent: pillar.summary })
    ]);
    mainHost.appendChild(header);

    if (pillar.id === 'searching') renderSearchingCinema(mainHost);
    else if (pillar.id === 'sorting') renderSortingCinema(mainHost);
    else if (pillar.id === 'strategies') renderStrategyCinema(mainHost);
    else if (pillar.id === 'coding') renderCodingCinema(mainHost);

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
          el('div', { className: 'small muted', textContent: 'Pakai petunjuk bertahap kalau masih ragu, lalu cek ulang animasinya.' })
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
            textContent: 'Tonton Animasi Topik Ini',
            onClick: () => switchView(q.pillarRef)
          })
        ])
      );
      mainHost.appendChild(qWrap);
    }
  }

  function renderMain() {
    mainHost.innerHTML = '';
    if (activeView === 'tryout') {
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
