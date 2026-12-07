import {
  renderHeroCardDemo,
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
            'Koneksi terputus sebelum file materi selesai diunduh. Muat ulang sekali saat sinyal stabil, lalu seluruh halaman bisa dipakai offline.'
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

  function countPillarDone(pillar) {
    return pillar.drills.filter((d) => progress.done[d.id]).length;
  }

  function renderHome() {
    const hero = el('section', { className: 'hero-stage' }, [
      el('h2', { textContent: 'Latihan 4 Soal UAS pakai Meja Kartu Remi' }),
      el('p', {
        className: 'hero-lead',
        textContent:
          'UAS hanya berisi 4 soal dan mayoritas menguji alur algoritma (Searching, Sorting, Strategi), sedangkan bagian kode Python cuma porsi kecil. Coba mainkan kartunya langsung di meja di bawah.'
      }),
      el('div', { className: 'btn-group' }, [
        el('button', {
          type: 'button',
          className: 'btn btn--primary',
          textContent: 'Coba Latihan Pertama (< 3 Menit)',
          onClick: () => switchView('searching', '#card-search-d1')
        }),
        el('button', {
          type: 'button',
          className: 'btn btn--soft',
          textContent: 'Buka Simulasi 4 Soal UAS',
          onClick: () => switchView('tryout')
        })
      ])
    ]);
    mainHost.appendChild(hero);

    // First-viewport signature playing-card workshop table
    renderHeroCardDemo(
      mainHost,
      () => switchView('searching'),
      () => switchView('sorting')
    );

    // Clean workbook study path (instead of 4 identical grid cards)
    const pathBox = el('section', { className: 'study-path' });
    pathBox.appendChild(
      el('div', { className: 'study-path__head' }, [
        el('h3', { textContent: 'Alur Belajar Menuju 4 Soal UAS' }),
        el('span', { className: 'small muted', textContent: 'Tanpa nilai & tanpa timer' })
      ])
    );

    for (const pillar of modulesData.pillars) {
      const doneCount = countPillarDone(pillar);
      const totalCount = pillar.drills.length;
      let statusCls = 'badge-status';
      let statusLabel = `${doneCount}/${totalCount} selesai`;
      if (doneCount === totalCount && totalCount > 0) {
        statusCls += ' badge-status--done';
      } else if (doneCount > 0) {
        statusCls += ' badge-status--progress';
      }

      pathBox.appendChild(
        el('div', { className: 'study-row' }, [
          el('div', { className: 'study-row__info' }, [
            el('h4', { className: 'study-row__title', textContent: pillar.title }),
            el('p', { className: 'small muted', style: 'margin:0;', textContent: pillar.summary })
          ]),
          el('div', { className: 'study-row__actions' }, [
            el('span', { className: 'tag-chip tag-chip--accent', textContent: pillar.priorityLabel }),
            el('span', { className: statusCls, textContent: statusLabel }),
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

    const noteCard = el('section', { className: 'card', style: 'margin-top:1rem;' }, [
      el('h3', { textContent: 'Catatan Pemakaian di HP' }),
      el('p', {
        className: 'small muted',
        textContent:
          'Sekali terbuka saat ada sinyal, seluruh kartu simulasi dan soal tersimpan offline di perangkatmu. Progres hanya tersimpan pribadi di browser ini.'
      }),
      el('div', { className: 'btn-group' }, [
        el('button', {
          type: 'button',
          className: 'btn btn--sm',
          textContent: 'Reset Catatan Latihan',
          onClick: () => {
            progress = { done: {}, feelings: {} };
            saveProgress(progress);
            renderMain();
          }
        })
      ])
    ]);
    mainHost.appendChild(noteCard);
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

    if (pillar.simulator) {
      if (pillar.simulator.type === 'searching') renderSearchingSimulator(mainHost, pillar.simulator);
      else if (pillar.simulator.type === 'sorting') renderSortingSimulator(mainHost, pillar.simulator);
      else if (pillar.simulator.type === 'strategy') renderStrategySimulator(mainHost, pillar.simulator);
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
          el('div', { className: 'small muted', textContent: 'Pakai petunjuk bertahap kalau masih ragu, lalu cek ulang materinya.' })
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
            textContent: 'Buka Simulasi Kartu Topik Ini',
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
