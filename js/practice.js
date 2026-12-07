/**
 * Interactive drill renderers (MCQ/PRIMM Predict, 2D Parsons Problems, and Reflection/WA export).
 * Designed without shaming scores, timers, or harsh red error banners.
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
 * Render an MCQ / PRIMM Predict card with progressive hints and calm feedback.
 */
export function renderMcqCard(container, item, savedDone, onComplete) {
  let selectedIdx = null;
  let hintLevel = 0;
  let checked = false;

  const card = el('article', { className: 'quiz-card', id: `card-${item.id}` });
  card.appendChild(el('p', { textContent: item.question, style: 'font-weight:600;' }));

  if (item.tag || savedDone) {
    const meta = el('div', { className: 'meta-row' });
    if (item.tag) meta.appendChild(el('span', { className: 'tag-chip', textContent: item.tag }));
    if (savedDone) {
      meta.appendChild(el('span', { className: 'badge-status badge-status--done', textContent: 'Sudah selesai' }));
    }
    card.appendChild(meta);
  }

  if (item.python_code) {
    card.appendChild(el('pre', { className: 'code-block', textContent: item.python_code }));
  }

  const optionsHost = el('div', { className: 'option-list' });
  const actionsHost = el('div', { className: 'btn-group' });
  const hintHost = el('div');
  const feedbackHost = el('div');

  card.append(optionsHost, actionsHost, hintHost, feedbackHost);
  container.appendChild(card);

  function renderOptions() {
    optionsHost.innerHTML = '';
    item.options.forEach((optText, idx) => {
      let cls = 'option-btn';
      if (selectedIdx === idx) cls += ' option-btn--selected';
      if (checked && selectedIdx === idx) {
        cls += idx === item.correctIndex ? ' option-btn--correct' : ' option-btn--gentle';
      }
      optionsHost.appendChild(
        el('button', {
          type: 'button',
          className: cls,
          textContent: `${String.fromCharCode(65 + idx)}. ${optText}`,
          onClick: () => {
            selectedIdx = idx;
            checked = false;
            feedbackHost.innerHTML = '';
            renderOptions();
          }
        })
      );
    });
  }

  function renderActions() {
    actionsHost.innerHTML = '';
    actionsHost.appendChild(
      el('button', {
        type: 'button',
        className: 'btn btn--primary btn--sm',
        textContent: 'Cek Jawaban',
        onClick: () => {
          if (selectedIdx === null) {
            feedbackHost.innerHTML = '';
            feedbackHost.appendChild(
              el('div', {
                className: 'feedback feedback--gentle',
                textContent: 'Pilih salah satu opsi dulu.'
              })
            );
            return;
          }
          checked = true;
          renderOptions();
          feedbackHost.innerHTML = '';
          const isOk = selectedIdx === item.correctIndex;
          if (isOk) {
            feedbackHost.appendChild(
              el('div', { className: 'feedback feedback--ok' }, [
                el('strong', { textContent: 'Benar. ' }),
                el('span', { textContent: item.explanation })
              ])
            );
            if (onComplete) onComplete(item.id, true);
          } else {
            feedbackHost.appendChild(
              el('div', { className: 'feedback feedback--gentle' }, [
                el('strong', { textContent: 'Belum pas. ' }),
                el('span', {
                  textContent:
                    'Cek lagi langkah awalnya atau buka Petunjuk di samping, lalu coba pilih ulang.'
                })
              ])
            );
          }
        }
      })
    );

    if (item.hints && item.hints.length > 0) {
      actionsHost.appendChild(
        el('button', {
          type: 'button',
          className: 'btn btn--soft btn--sm',
          textContent: hintLevel === 0 ? 'Lihat Petunjuk' : 'Petunjuk Berikutnya',
          onClick: () => {
            hintLevel = Math.min(item.hints.length, hintLevel + 1);
            renderHints();
          }
        })
      );
    }
  }

  function renderHints() {
    hintHost.innerHTML = '';
    for (let i = 0; i < hintLevel; i += 1) {
      hintHost.appendChild(
        el('div', { className: 'hint-box' }, [
          el('strong', { textContent: `Petunjuk ${i + 1}: ` }),
          el('span', { textContent: item.hints[i] })
        ])
      );
    }
  }

  renderOptions();
  renderActions();
}

/**
 * Render a mobile-friendly 2D Parsons Problem (tap Up/Down & Left/Right indent).
 */
export function renderParsonsCard(container, item, savedDone, onComplete) {
  const byId = Object.fromEntries(item.blocks.map((b) => [b.id, b]));
  let rows = item.initialOrder.map((id, idx) => ({
    id,
    code: byId[id].code,
    indent: item.initialIndents[idx] ?? 0
  }));
  let hintLevel = 0;

  const card = el('article', { className: 'quiz-card', id: `card-${item.id}` });
  card.appendChild(el('p', { textContent: item.question, style: 'font-weight:600;' }));

  if (item.tag || savedDone) {
    const meta = el('div', { className: 'meta-row' });
    if (item.tag) meta.appendChild(el('span', { className: 'tag-chip', textContent: item.tag }));
    if (savedDone) {
      meta.appendChild(el('span', { className: 'badge-status badge-status--done', textContent: 'Sudah selesai' }));
    }
    card.appendChild(meta);
  }

  const listHost = el('div', { className: 'parsons-list' });
  const actionsHost = el('div', { className: 'btn-group' });
  const hintHost = el('div');
  const feedbackHost = el('div');

  card.append(listHost, actionsHost, hintHost, feedbackHost);
  container.appendChild(card);

  function renderList() {
    listHost.innerHTML = '';
    rows.forEach((row, idx) => {
      const pad = '    '.repeat(row.indent);
      listHost.appendChild(
        el('div', { className: 'parsons-row' }, [
          el('code', { className: 'parsons-code', textContent: `${pad}${row.code}` }),
          el('div', { className: 'parsons-controls' }, [
            el('button', {
              type: 'button',
              className: 'parsons-btn',
              'aria-label': 'Naikkan baris',
              textContent: '▲',
              disabled: idx === 0 ? 'disabled' : null,
              onClick: () => {
                const next = [...rows];
                [next[idx - 1], next[idx]] = [next[idx], next[idx - 1]];
                rows = next;
                feedbackHost.innerHTML = '';
                renderList();
              }
            }),
            el('button', {
              type: 'button',
              className: 'parsons-btn',
              'aria-label': 'Turunkan baris',
              textContent: '▼',
              disabled: idx === rows.length - 1 ? 'disabled' : null,
              onClick: () => {
                const next = [...rows];
                [next[idx], next[idx + 1]] = [next[idx + 1], next[idx]];
                rows = next;
                feedbackHost.innerHTML = '';
                renderList();
              }
            }),
            el('button', {
              type: 'button',
              className: 'parsons-btn',
              'aria-label': 'Kurangi indentasi',
              textContent: '←',
              disabled: row.indent === 0 ? 'disabled' : null,
              onClick: () => {
                rows = rows.map((r, i) => (i === idx ? { ...r, indent: Math.max(0, r.indent - 1) } : r));
                feedbackHost.innerHTML = '';
                renderList();
              }
            }),
            el('button', {
              type: 'button',
              className: 'parsons-btn',
              'aria-label': 'Tambah indentasi',
              textContent: '→',
              disabled: row.indent >= 3 ? 'disabled' : null,
              onClick: () => {
                rows = rows.map((r, i) => (i === idx ? { ...r, indent: Math.min(3, r.indent + 1) } : r));
                feedbackHost.innerHTML = '';
                renderList();
              }
            })
          ])
        ])
      );
    });
  }

  actionsHost.append(
    el('button', {
      type: 'button',
      className: 'btn btn--primary btn--sm',
      textContent: 'Cek Susunan',
      onClick: () => {
        feedbackHost.innerHTML = '';
        const expected = item.blocks;
        const orderOk = rows.every((r, idx) => r.id === expected[idx].id);
        const indentOk = rows.every((r, idx) => r.indent === expected[idx].indent);
        if (orderOk && indentOk) {
          feedbackHost.appendChild(
            el('div', { className: 'feedback feedback--ok' }, [
              el('strong', { textContent: 'Benar. ' }),
              el('span', { textContent: item.explanation })
            ])
          );
          if (onComplete) onComplete(item.id, true);
        } else if (orderOk && !indentOk) {
          feedbackHost.appendChild(
            el('div', { className: 'feedback feedback--gentle' }, [
              el('strong', { textContent: 'Urutan barisnya sudah pas, tinggal indentasinya. ' }),
              el('span', {
                textContent:
                  'Geser kanan (→) untuk baris yang berada di dalam def, for, if, atau else.'
              })
            ])
          );
        } else {
          feedbackHost.appendChild(
            el('div', { className: 'feedback feedback--gentle' }, [
              el('strong', { textContent: 'Urutannya masih tertukar. ' }),
              el('span', { textContent: 'Gunakan ▲ / ▼ untuk menggeser baris, atau buka Petunjuk.' })
            ])
          );
        }
      }
    }),
    el('button', {
      type: 'button',
      className: 'btn btn--soft btn--sm',
      textContent: 'Petunjuk',
      onClick: () => {
        hintLevel = Math.min(item.hints.length, hintLevel + 1);
        hintHost.innerHTML = '';
        for (let i = 0; i < hintLevel; i += 1) {
          hintHost.appendChild(
            el('div', { className: 'hint-box' }, [
              el('strong', { textContent: `Petunjuk ${i + 1}: ` }),
              el('span', { textContent: item.hints[i] })
            ])
          );
        }
      }
    }),
    el('button', {
      type: 'button',
      className: 'btn btn--sm',
      textContent: 'Reset',
      onClick: () => {
        rows = item.initialOrder.map((id, idx) => ({
          id,
          code: byId[id].code,
          indent: item.initialIndents[idx] ?? 0
        }));
        feedbackHost.innerHTML = '';
        renderList();
      }
    })
  );

  renderList();
}

/**
 * Render 1-tap end-of-pillar reflection + copy-to-WA helper (zero backend).
 */
export function renderReflectionBox(container, pillar, currentFeeling, onSaveFeeling) {
  const box = el('section', { className: 'reflection-box' });
  box.appendChild(el('h3', { textContent: `Cek Pemahaman — ${pillar.shortTitle}` }));
  box.appendChild(
    el('p', {
      className: 'small muted',
      textContent:
        'Tersimpan di perangkat ini saja. Kalau masih ada yang mengganjal, salin pesan di bawah lalu kirim ke WA Asprak.'
    })
  );

  const feelings = [
    { id: 'paham', label: 'Sudah kebayang alurnya' },
    { id: 'ragu', label: 'Masih agak ragu' },
    { id: 'bingung', label: 'Perlu dibahas lagi di kelas' }
  ];

  const btnRow = el('div', { className: 'btn-group' });
  const statusMsg = el('p', { className: 'small muted', style: 'margin-top:0.6rem;' });

  function renderButtons() {
    btnRow.innerHTML = '';
    for (const f of feelings) {
      btnRow.appendChild(
        el('button', {
          type: 'button',
          className: currentFeeling === f.id ? 'btn btn--primary btn--sm' : 'btn btn--sm',
          textContent: f.label,
          onClick: () => {
            currentFeeling = f.id;
            onSaveFeeling(pillar.id, f.id);
            renderButtons();
            statusMsg.textContent = `Catatan tersimpan: "${f.label}".`;
          }
        })
      );
    }

    btnRow.appendChild(
      el('button', {
        type: 'button',
        className: 'btn btn--soft btn--sm',
        textContent: 'Salin Pesan Tanya ke WA Asprak',
        onClick: async () => {
          const text =
            `Halo Kak Asprak, aku lagi latihan "${pillar.title}" di Klinik UAS Alpro MIK. ` +
            `Boleh bantu jelasin bagian ... ya Kak?`;
          try {
            await navigator.clipboard.writeText(text);
            statusMsg.textContent = 'Pesan disalin. Tinggal tempel di chat WA Asprak.';
          } catch {
            statusMsg.textContent = `Salin manual pesan ini: ${text}`;
          }
        }
      })
    );
  }

  renderButtons();
  box.append(btnRow, statusMsg);
  container.appendChild(box);
}
