import {
  renderSearchingSimulator,
  renderSortingSimulator,
  renderStrategySimulator
} from './simulators.js';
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
  let activeView = 'home';

  function updateNetworkPill() {
    if (!offlinePill) return;
    if (navigator.onLine) {
      offlinePill.textContent = 'Siap Offline (PWA)';
      offlinePill.className = 'pill pill--offline';
    } else {
      offlinePill.textContent = 'Mode Offline Aktif';
      offlinePill.className = 'pill pill--offline';
    }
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
        el('h2', { textContent: 'Konten belum termuat' }),
        el('p', {
          textContent:
            'Koneksi terputus sebelum file materi selesai diunduh. Muat ulang halaman saat sinyal stabil sekali saja; setelah itu seluruh materi bisa dipakai offline.'
        })
      ])
    );
    return;
  }

  if (footerCredit) {
    footerCredit.textContent = modulesData.sourceCredit;
  }

  const navItems = [
    { id: 'home', label: 'Mulai Cepat' },
    ...modulesData.pillars.map((p) => ({ id: p.id, label: p.shortTitle })),
    { id: 'tryout', label: 'Simulasi 4 Soal UAS' }
  ];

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
    activeView = viewId;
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

  function countPillarDone(pillar) {
    return pillar.drills.filter((d) => progress.done[d.id]).length;
  }

  function renderHome() {
    const hero = el('section', { className: 'card card--calm' }, [
      el('span', { className: 'section-kicker', textContent: 'Persiapan 4 Soal UAS • MIK' }),
      el('h2', { textContent: 'Pahami alur algoritmanya dengan tenang — tanpa harus jago ngoding' }),
      el('p', {
        textContent:
          'Format UAS terdiri dari 4 soal utama. Sebagian besar menguji logika algoritma (Searching, Sorting, dan 4 Strategi Algoritma), sementara bagian kode Python hanya porsi kecil untuk membaca output atau menemukan bug sederhana.'
      }),
      el('p', {
        className: 'small muted',
        textContent:
          'Tidak ada peringkat publik, tidak ada timer, dan salah mencoba tidak mengurangi nilai apa pun. Semua studi kasus menggunakan Data Fiktif.'
      }),
      el('div', { className: 'btn-group' }, [
        el('button', {
          type: 'button',
          className: 'btn btn--primary',
          textContent: 'Mulai 1 Latihan Pertama (< 3 Menit)',
          onClick: () => switchView('searching', '#card-search-d1')
        }),
        el('button', {
          type: 'button',
          className: 'btn btn--soft',
          textContent: 'Langsung Cek Simulasi 4 Soal UAS',
          onClick: () => switchView('tryout')
        })
      ])
    ]);
    mainHost.appendChild(hero);

    const grid = el('section', { className: 'pillar-grid' });
    for (const pillar of modulesData.pillars) {
      const doneCount = countPillarDone(pillar);
      const totalCount = pillar.drills.length;
      let statusCls = 'badge-status';
      let statusLabel = `${doneCount}/${totalCount} dicoba`;
      if (doneCount === totalCount && totalCount > 0) {
        statusCls += ' badge-status--done';
        statusLabel = `Lengkap (${doneCount}/${totalCount})`;
      } else if (doneCount > 0) {
        statusCls += ' badge-status--progress';
      }

      grid.appendChild(
        el('article', { className: 'pillar-card' }, [
          el('div', {}, [
            el('div', { className: 'pillar-meta' }, [
              el('span', { className: 'badge-priority', textContent: pillar.priorityLabel }),
              el('span', { className: statusCls, textContent: statusLabel })
            ]),
            el('h3', { style: 'margin-top:0.55rem;', textContent: pillar.title }),
            el('p', { className: 'small muted', textContent: pillar.summary })
          ]),
          el('div', { className: 'btn-group' }, [
            el('button', {
              type: 'button',
              className: 'btn btn--soft btn--sm',
              textContent: `Buka (${pillar.estimatedMinutes} menit)`,
              onClick: () => switchView(pillar.id)
            })
          ])
        ])
      );
    }
    mainHost.appendChild(grid);

    const tipCard = el('section', { className: 'card', style: 'margin-top:1rem;' }, [
      el('h3', { textContent: 'Catatan Cepat Pemakaian di HP & Sinyal Lemah' }),
      el('ul', {}, [
        el('li', {}, 'Setelah halaman ini terbuka sekali, seluruh materi, simulator, dan latihan tersimpan di perangkat sehingga tetap jalan saat offline.'),
        el('li', {}, 'Progresmu hanya disimpan secara pribadi di browser perangkat ini.'),
      ]),
      el('div', { className: 'btn-group' }, [
        el('button', {
          type: 'button',
          className: 'btn btn--sm',
          textContent: 'Reset Progres Pribadi',
          onClick: () => {
            progress = { done: {}, feelings: {} };
            saveProgress(progress);
            renderMain();
          }
        })
      ])
    ]);
    mainHost.appendChild(tipCard);
  }

  function renderPillar(pillar) {
    const header = el('section', { className: 'card card--calm' }, [
      el('span', { className: 'section-kicker', textContent: `${pillar.priorityLabel} • Estimasi ${pillar.estimatedMinutes} menit` }),
      el('h2', { textContent: pillar.title }),
      el('p', { textContent: pillar.summary })
    ]);
    mainHost.appendChild(header);

    for (const sec of pillar.sections) {
      const card = el('section', { className: sec.isTrap ? 'card card--trap' : 'card' });
      if (sec.isTrap) {
        card.appendChild(el('span', { className: 'section-kicker section-kicker--warn', textContent: 'Perhatian Khusus' }));
      }
      card.appendChild(el('h3', { textContent: sec.heading }));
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

    if (pillar.simulator) {
      if (pillar.simulator.type === 'searching') renderSearchingSimulator(mainHost, pillar.simulator);
      else if (pillar.simulator.type === 'sorting') renderSortingSimulator(mainHost, pillar.simulator);
      else if (pillar.simulator.type === 'strategy') renderStrategySimulator(mainHost, pillar.simulator);
    }

    mainHost.appendChild(el('h3', { style: 'margin:1rem 0 0.6rem;', textContent: 'Latihan Terpandu (Bebas Salah)' }));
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
      el('section', { className: 'card card--calm' }, [
        el('span', { className: 'section-kicker', textContent: tryoutData.dataNotice }),
        el('h2', { textContent: tryoutData.title }),
        el('p', { textContent: tryoutData.subtitle }),
        el('div', { className: 'step-narration', id: 'tryout-summary' }, [
          el('strong', { textContent: `Status Latihan Pribadimu: ${donePartsCount} dari ${allParts.length} sub-bagian sudah berhasil diselesaikan.` }),
          el('div', { className: 'small muted', textContent: 'Gunakan petunjuk bertahap jika ragu. Setiap bagian terhubung ke materi ulangannya.' })
        ])
      ])
    );

    for (const q of tryoutData.questions) {
      const qWrap = el('section', { className: 'card' });
      qWrap.appendChild(el('span', { className: 'section-kicker', textContent: `Soal ${q.number} • ${q.scenarioBadge}` }));
      qWrap.appendChild(el('h3', { textContent: q.topic }));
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
              `Status Latihan Pribadimu: ${newCount} dari ${allParts.length} sub-bagian sudah berhasil diselesaikan.`;
          }
        });
      }

      qWrap.appendChild(
        el('div', { className: 'btn-group' }, [
          el('button', {
            type: 'button',
            className: 'btn btn--soft btn--sm',
            textContent: 'Ulang Materi & Simulasi Topik Ini',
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
      const pillar = modulesData.pillars.find((p) => p.id === activeView);
      if (pillar) renderPillar(pillar);
      else renderHome();
    }
  }

  renderNav();
  renderMain();
}

initApp();
