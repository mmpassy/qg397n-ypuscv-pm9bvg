'use strict';
/* =========================================================
   Composants : une seule version de chacun, réutilisée partout
   ========================================================= */
const UI = {
  pageHead(title, sub, actions = '') {
    return `<header class="page-head"><div><h1>${title}</h1>${sub ? `<div class="sub">${sub}</div>` : ''}</div>
      <div class="head-actions">${actions}<button class="icon-btn" data-act="breathe" aria-label="Respirer">🫧</button></div></header>`;
  },
  card({ title = '', kicker = '', body = '', cls = '', color = '', attrs = '' }) {
    return `<section class="card ${cls}" ${color ? `style="--c:${color}"` : ''} ${attrs}>${kicker ? `<div class="card-kicker">${kicker}</div>` : ''}${title ? `<h2 class="card-title">${title}</h2>` : ''}${body}</section>`;
  },
  fold({ id, title, body, open = false, cls = '', kicker = '' }) {
    return `<details class="card fold ${cls}" data-fold="${id}" ${open ? 'open' : ''}><summary><div>${kicker ? `<div class="card-kicker">${kicker}</div>` : ''}<h2 class="card-title">${title}</h2></div></summary>${body}</details>`;
  },
  pill(pid, label) { const p = pillar(pid); return `<span class="pill" style="--c:${p.color}">${esc(label ?? p.short)}</span>`; },
  goalPill(gid) { const g = goal(gid); return UI.pill(g.pillar, `${g.emoji} ${g.name}`); },
  gauge(pct, color, label) { return `<div class="gauge-row"><div class="gauge" style="--c:${color || 'var(--gold)'}"><i style="width:${clamp(Math.round(pct), 0, 100)}%"></i></div>${label !== undefined ? `<span class="num">${label}</span>` : ''}</div>`; },
  btn(label, act, kind = 'primary', extra = '') { return `<button class="btn btn-${kind}" data-act="${act}" ${extra}>${label}</button>`; },
  check(on, act, id, color) { return `<button class="check ${on ? 'on' : ''}" data-act="${act}" data-id="${id}" ${color ? `style="--c:${color}"` : ''} aria-label="${on ? 'Fait' : 'Marquer comme fait'}">${on ? '✓' : ''}</button>`; },
  empty(text, action = '') { return `<div class="empty"><p>${text}</p>${action}</div>`; },
};

/* ---------- Feuille du bas (toutes les saisies) ---------- */
let sheetOnSave = null, sheetOnClose = null;
function openSheet(html, onSave, onClose) {
  $('#sheet').innerHTML = `<div class="sheet-top"><div class="grip"></div><button type="button" class="sheet-x" data-act="close" aria-label="Fermer">✕</button></div>${html}`;
  $('#sheet').scrollTop = 0; $('#sheet').style.transform = '';
  $('#sheetWrap').classList.remove('hidden');
  sheetOnSave = onSave; sheetOnClose = onClose;
  const f = $('#sheet form');
  if (f) f.addEventListener('submit', e => { e.preventDefault(); if (sheetOnSave && sheetOnSave(new FormData(f), f) !== false) closeSheet(); });
}
function closeSheet() {
  $('#sheetWrap').classList.add('hidden'); $('#sheet').innerHTML = '';
  const cb = sheetOnClose; sheetOnSave = sheetOnClose = null; if (cb) cb();
}
const sheetActions = (del, saveLabel = 'Enregistrer') => `<div class="row" style="margin-top:8px"><button type="button" class="btn btn-secondary" style="flex:1" data-act="close">Annuler</button><button class="btn btn-primary" style="flex:1">${saveLabel}</button></div>${del ? `<button type="button" class="btn btn-quiet btn-block" data-act="delete" data-id="${del}">Supprimer</button>` : ''}`;

/* ---------- Toast ---------- */
function toast(msg, ms = 3000) {
  const t = $('#toast'); t.textContent = msg; t.classList.remove('hidden');
  clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.add('hidden'), ms);
}
function haptic() { try { navigator.vibrate?.(12); } catch { } }

/* ---------- Respiration (1 minute, carré 4-4-4-4) ---------- */
let breathTimer = null;
function openBreath() {
  openSheet(`<h2>Une minute pour respirer</h2><div class="breath"><div class="orb" id="orb"></div><p id="breathTxt">Installe-toi…</p></div>
    <p class="muted small" style="text-align:center">Inspire 4 s · garde 4 s · expire 4 s · pause 4 s</p>
    <button class="btn btn-secondary btn-block" data-act="close">J'ai fini</button>`, null, () => { clearInterval(breathTimer); breathTimer = null; });
  const steps = [['Inspire…', true], ['Garde l\'air…', true], ['Expire doucement…', false], ['Pause…', false]];
  let i = 0;
  const tick = () => {
    const o = $('#orb'); if (!o) return clearInterval(breathTimer);
    if (i >= 16) { $('#breathTxt').textContent = 'Tu es là. C\'est assez.'; o.classList.remove('in'); return clearInterval(breathTimer); }
    const [txt, inn] = steps[i % 4]; $('#breathTxt').textContent = txt; o.classList.toggle('in', inn); i++;
  };
  tick(); breathTimer = setInterval(tick, 4000);
}

/* ---------- Minuteur (temps réel enregistré sur la tâche) ---------- */
const Timer = {
  run: null, // { taskId, start, minutes }
  start(taskId, minutes = 10) {
    Timer.run = { taskId, start: Date.now(), minutes }; state.timer = Timer.run; save(); Timer.loop(); toast(`Go. ${minutes} minutes. Rien d'autre n'existe.`);
  },
  stop(record = true) {
    const r = Timer.run; if (!r) return 0;
    const spent = Math.max(1, Math.round((Date.now() - r.start) / 60000));
    if (record) { const t = state.tasks.find(x => x.id === r.taskId); if (t) t.actual = (t.actual || 0) + spent; }
    Timer.run = null; state.timer = null; save(); return spent;
  },
  left() { const r = Timer.run; return r ? Math.max(0, r.start + r.minutes * 60000 - Date.now()) : 0; },
  loop() {
    clearInterval(Timer._i);
    Timer._i = setInterval(() => {
      const box = $('#timerBox');
      if (!Timer.run) return clearInterval(Timer._i);
      const left = Timer.left();
      if (box) box.innerHTML = left ? `<div class="timer"><span>⏱</span><b>${pad(Math.floor(left / 60000))}:${pad(Math.floor(left / 1000) % 60)}</b><button type="button" class="chip" data-act="timerMore">+10 min</button></div>` : '';
      if (!left) { const m = Timer.stop(); notify('Minuteur terminé 🌟', `${m} min. Tu as commencé : le plus dur est fait.`); render(); }
    }, 1000);
  },
};

/* Fermer une fiche : glisser vers le bas (depuis le haut de la fiche), touche Échap sur Mac */
(() => {
  let y0 = null, dy = 0, sh = null;
  document.addEventListener('touchstart', e => {
    sh = e.target.closest?.('#sheet'); if (!sh) return;
    const onTop = e.target.closest('.sheet-top');
    y0 = (onTop || sh.scrollTop <= 0) ? e.touches[0].clientY : null; dy = 0;
  }, { passive: true });
  document.addEventListener('touchmove', e => {
    if (y0 === null || !sh) return;
    dy = e.touches[0].clientY - y0;
    if (dy > 0 && (sh.scrollTop <= 0 || e.target.closest('.sheet-top'))) { sh.style.transition = 'none'; sh.style.transform = `translateX(-50%) translateY(${dy}px)`; if (e.cancelable) e.preventDefault(); }
    else if (dy < 0) { y0 = null; sh.style.transform = ''; }
  }, { passive: false });
  document.addEventListener('touchend', () => {
    if (y0 === null || !sh) return;
    sh.style.transition = '';
    if (dy > 90) { sh.style.transform = `translateX(-50%) translateY(100%)`; setTimeout(() => { closeSheet(); sh.style.transform = ''; }, 180); }
    else sh.style.transform = '';
    y0 = null; dy = 0;
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#sheetWrap').classList.contains('hidden')) closeSheet(); });
})();
