'use strict';
/* =========================================================
   Planning : journée minutée, semaine, modèles, rappels
   ========================================================= */
const REPEAT_LBL = { none: 'Une fois', daily: 'Tous les jours', weekdays: 'Lun → ven', weekly: 'Chaque semaine' };

VIEWS.planning = () => {
  const seg = state.ui.planSeg || 'jour', ds = state.ui.planningDate || today();
  let h = UI.pageHead('Planning', seg === 'jour' ? `<span style="text-transform:capitalize">${fmtDate(ds)}</span>` : 'Ta semaine, minutée',
    `<button class="icon-btn" data-act="ics" data-id="week" aria-label="Exporter ma semaine">📅</button>`);
  h += `<div class="seg">${[['jour', 'Jour'], ['semaine', 'Semaine'], ['modeles', 'Modèles'], ['rappels', 'Rappels']].map(([k, l]) => `<button class="${seg === k ? 'on' : ''}" data-act="planSeg" data-id="${k}">${l}</button>`).join('')}</div>`;
  if (state.settings.templatesDirty) h += UI.card({ cls: 'quiet', body: `<div class="row between"><span class="small">Tu as modifié un modèle. Réexporte ta semaine vers le Calendrier.</span>${UI.btn('Exporter', 'ics', 'secondary', 'data-id="week"')}</div>` });
  return h + ({ jour: planDay, semaine: planWeek, modeles: planTemplates, rappels: planReminders }[seg])(ds);
};

function planDay(ds) {
  const d = day(ds), m = ds === today() ? nowMin() : -1;
  let h = `<div class="row between" style="margin-bottom:8px"><button class="btn btn-quiet" data-act="planDate" data-id="-1">‹ Veille</button>
    ${ds !== today() ? `<button class="btn btn-quiet" data-act="planDate" data-id="0">Aujourd'hui</button>` : ''}<button class="btn btn-quiet" data-act="planDate" data-id="1">Lendemain ›</button></div>`;
  const rows = d.blocks.map((b, i) => {
    const cur = m >= b.s && m < b.e, lbl = b.slot && d.prio[b.p] ? d.prio[b.p].title : null;
    const doneFlag = b.slot && d.prio[b.p] ? d.prio[b.p].done : b.done;
    return `<div class="block ${doneFlag ? 'done' : ''} ${b.locked ? 'locked' : ''} ${cur ? 'current' : ''}" data-act="blockSheet" data-id="${b.id}" role="button">
      <div class="time">${m2hm(b.s)} – ${m2hm(b.e)}</div>
      <div class="what"><b>${b.locked ? '🔒 ' : ''}${esc(b.t)}</b>${lbl ? `<span class="small muted">${esc(lbl)}</span>` : b.p ? UI.pill(b.p) : ''}${b.note ? `<span class="small muted">📝 ${esc(b.note)}</span>` : ''}</div>
      ${b.locked || b.k === 'buffer' ? '' : UI.check(doneFlag, 'blockToggle', b.id, b.p ? pillar(b.p).color : 'var(--gold)')}
    </div>`;
  }).join('');
  h += `<section class="card" style="padding:8px 20px">${rows || UI.empty('Aucun bloc ce jour-là.')}</section>`;
  const extra = state.tasks.filter(t => t.date === ds && !Object.values(d.prio).some(p => p.taskId === t.id));
  h += UI.fold({ id: 'plan-extra', open: foldOpen('plan-extra', extra.length > 0), title: `Aussi ce jour-là${extra.length ? ` · ${extra.length}` : ''}`,
    body: (extra.length ? extra.map(t => `<div class="item ${t.done ? 'done' : ''}">${UI.check(t.done, 'taskToggle', t.id, pillar(goal(t.goal).pillar).color)}<div class="what"><b>${esc(t.title)}</b><span class="small muted">Tu as dit ${t.est || 15} min → prévois ${Math.round((t.est || 15) * ADHD_FACTOR)}</span></div></div>`).join('') : UI.empty('Rien en plus. C\'est très bien comme ça.'))
      + `<div style="margin-top:8px">${UI.btn('Ajouter une tâche', 'taskNew', 'secondary', `data-id="${ds}" style="width:100%"`)}</div>` });
  h += `<div class="row" style="justify-content:center">${UI.btn('Réappliquer le modèle', 'rebuild', 'quiet', `data-id="${ds}"`)}</div>`;
  return h;
}

function planWeek() {
  const ws = weekStart(today());
  let h = `<section class="card"><div class="strip7">`;
  for (let k = 0; k < 7; k++) {
    const ds = addDays(ws, k), d = day(ds, ds >= today()), dd = parseD(ds);
    const dots = d ? PILLARS.map(p => `<i style="--c:${p.color}; opacity:${d.prio[p.id]?.done ? 1 : .25}"></i>`).join('') : '';
    h += `<div class="${ds === today() ? 'today' : ''}" data-act="planOpen" data-id="${ds}" role="button">${JOURS[dd.getDay()].slice(0, 3)}<b>${dd.getDate()}</b><div class="dots">${dots}</div></div>`;
  }
  h += `</div></section>`;
  for (let k = 0; k < 7; k++) {
    const ds = addDays(ws, k); if (ds < today()) continue;
    const d = day(ds), tpl = templateFor(ds);
    h += UI.fold({ id: `w-${ds}`, open: false, kicker: tpl.name, title: `<span style="text-transform:capitalize">${fmtDate(ds)}</span>`,
      body: d.blocks.filter(b => b.p || b.k === 'house').map(b => `<div class="block"><div class="time">${m2hm(b.s)}</div><div class="what"><b>${esc(b.slot && d.prio[b.p] ? d.prio[b.p].title : b.t)}</b></div>${b.p ? `<span class="pill" style="--c:${pillar(b.p).color}"></span>` : ''}</div>`).join('') });
  }
  h += UI.btn('📅 Exporter ma semaine', 'ics', 'primary', 'data-id="week" style="width:100%"');
  return h;
}

function planTemplates() {
  const T = templates(), st = state.settings;
  let h = UI.card({ kicker: 'Horaires', title: 'Mes repères', body: `<p class="small muted">Lever ${st.wake.wk} (semaine) · ${st.wake.we} (week-end) · Coucher ${st.bed}<br>${esc(st.work.label)} ${st.work.start}–${st.work.end}, pause ${st.work.lunchStart}–${st.work.lunchEnd} 🔒</p>${UI.btn('Modifier mes horaires', 'hoursSheet', 'secondary', 'style="width:100%"')}` });
  for (const [k, t] of Object.entries(T)) {
    const blocks = t.same ? T[t.same].blocks : t.blocks;
    h += UI.fold({ id: `tpl-${k}`, open: false, title: esc(t.name), kicker: t.same ? `Comme ${T[t.same].name}, rotation : ${goal(t.rotation).name}` : `${blocks.length} blocs`,
      body: t.same ? '<p class="small muted">Même structure. Le bloc rotation devient une session ebook.</p>' : blocks.map((b, i) => `<div class="block" data-act="tplBlock" data-id="${k}:${i}" role="button"><div class="time">${anchorLabel(b)}</div><div class="what"><b>${esc(b.t)}</b>${b.d ? `<span class="small muted">${b.d} min</span>` : ''}</div>${b.p ? `<span class="pill" style="--c:${pillar(b.p).color}"></span>` : ''}</div>`).join('') });
  }
  return h;
}
const anchorLabel = b => ({ wake: `lever ${b.o ? '+' + b.o : ''}`, bed: `coucher ${b.o}`, lunch: `pause ${b.o ? '+' + b.o : ''}`, workEnd: `fin travail ${b.o ? '+' + b.o : ''}`, work: 'travail 🔒', work2: 'travail 🔒', fill: 'entre-deux', abs: m2hm(b.o) }[b.a] || '');

function planReminders() {
  const t = today();
  const supported = 'Notification' in window, standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  let h = '';
  if (!(supported && Notification.permission === 'granted' && state.settings.notif))
    h += UI.card({ cls: 'quiet', body: `<p class="small" style="margin-top:0">Sur iPhone, les notifications web ne sont fiables qu'appli ouverte. Le Calendrier Apple est ton canal principal.</p>${standalone || !/iPhone|iPad/.test(navigator.userAgent) ? UI.btn('Activer les notifications', 'enableNotif', 'secondary') : '<p class="small muted">Installe d\'abord l\'appli sur l\'écran d\'accueil.</p>'}` });
  const todays = state.reminders.filter(r => occursOn(r, t)).sort((a, b) => a.time.localeCompare(b.time));
  const others = state.reminders.filter(r => !todays.includes(r));
  const row = r => `<div class="item" data-act="remSheet" data-id="${r.id}" role="button"><div class="num" style="width:52px; font-weight:600">${r.time}</div><div class="what"><b>${esc(r.title)}</b><span class="small muted">${r.repeat === 'none' ? relDay(r.date) : REPEAT_LBL[r.repeat]}</span></div><input type="checkbox" class="toggle" data-act="remActive" data-id="${r.id}" ${r.active ? 'checked' : ''} aria-label="Actif"></div>`;
  h += UI.card({ title: 'Aujourd\'hui', body: todays.length ? todays.map(row).join('') : UI.empty('Aucun rappel aujourd\'hui.') });
  if (others.length) h += UI.fold({ id: 'rem-all', open: false, title: `Tous mes rappels · ${others.length}`, body: others.map(row).join('') });
  h += `<p class="small muted">En plus : un ordre de mission 5 min avant et au début de chaque bloc, et les rappels du soir (tenue de sport, coucher dans 1 h, écrans off).</p>`;
  h += `<div class="stack">${UI.btn('Nouveau rappel', 'remSheet', 'primary', 'style="width:100%"')}${UI.btn('📅 Exporter mes rappels', 'ics', 'secondary', 'data-id="reminders" style="width:100%"')}</div>`;
  return h;
}

/* ---------- Actions ---------- */
Object.assign(ACTIONS, {
  planSeg(el) { state.ui.planSeg = el.dataset.id; save(); render(); },
  planDate(el) { const n = +el.dataset.id; state.ui.planningDate = n ? addDays(state.ui.planningDate || today(), n) : today(); save(); render(); },
  planOpen(el) { state.ui.planningDate = el.dataset.id; state.ui.planSeg = 'jour'; save(); render(); },
  rebuild(el) { rebuildDay(el.dataset.id); save(); render(); toast('Modèle réappliqué.'); },
  blockToggle(el) {
    const ds = state.ui.planningDate || today(), d = day(ds), b = d.blocks.find(x => x.id === el.dataset.id);
    const now = b.slot && d.prio[b.p] ? !d.prio[b.p].done : !b.done;
    if (ds === today()) return markBlock(b.id, now);
    b.done = now; if (b.slot && b.p) setPriorityDone(ds, b.p, now); save(); render();
  },
  taskToggle(el) { const t = state.tasks.find(x => x.id === el.dataset.id); t.done = !t.done; t.doneAt = t.done ? today() : null; if (t.done) celebrate(); save(); render(); },
  blockSheet(el) {
    const ds = state.ui.planningDate || today(), d = day(ds), b = d.blocks.find(x => x.id === el.dataset.id); if (!b || b.locked) return;
    const i = d.blocks.indexOf(b);
    openSheet(`<form><div class="card-kicker num">${m2hm(b.s)} – ${m2hm(b.e)}</div><h2>${esc(b.t)}</h2>
      <label class="field"><span>Nom du bloc (ce jour-là)</span><input name="t" value="${esc(b.t)}"></label>
      <label class="field"><span>Durée</span><select name="d">${[5, 10, 15, 20, 25, 30, 45, 60, 90, 120, 180].map(n => `<option value="${n}" ${n === b.e - b.s ? 'selected' : ''}>${fmtDur(n)}</option>`).join('')}${[5, 10, 15, 20, 25, 30, 45, 60, 90, 120, 180].includes(b.e - b.s) ? '' : `<option selected value="${b.e - b.s}">${fmtDur(b.e - b.s)}</option>`}</select></label>
      <label class="field"><span>Ma note (pourquoi tenu, ou pas)</span><textarea name="note" placeholder="Ex. décalé à cause d'une réunion">${esc(b.note || '')}</textarea></label>
      <div class="row" style="margin-bottom:16px">${i > 0 && !d.blocks[i - 1].locked ? UI.btn('↑ Avant', 'blockMove', 'secondary', `data-id="${b.id}" data-dir="-1"`) : ''}${i < d.blocks.length - 1 && !d.blocks[i + 1].locked ? UI.btn('↓ Après', 'blockMove', 'secondary', `data-id="${b.id}" data-dir="1"`) : ''}</div>
      ${sheetActions('')}</form>`, fd => {
      b.t = fd.get('t').trim() || b.t; b.note = fd.get('note').trim(); const nd = +fd.get('d'), diff = nd - (b.e - b.s);
      if (diff) { b.e += diff; const nx = d.blocks[i + 1]; if (nx && !nx.locked) shiftFrom(ds, nx.id, diff); }
      save(); render();
    });
  },
  blockMove(el) {
    const ds = state.ui.planningDate || today(), d = day(ds), i = d.blocks.findIndex(x => x.id === el.dataset.id), j = i + +el.dataset.dir;
    const a = d.blocks[i], b = d.blocks[j]; if (!b || b.locked) return;
    const start = Math.min(a.s, b.s), [first, second] = j < i ? [a, b] : [b, a];
    const d1 = first.e - first.s, d2 = second.e - second.s;
    first.s = start; first.e = start + d1; second.s = first.e; second.e = second.s + d2;
    d.blocks[Math.min(i, j)] = first; d.blocks[Math.max(i, j)] = second;
    save(); closeSheet(); render(); toast('Déplacé. Les heures sont recalculées.');
  },
  taskNew(el) { taskSheet(null, { date: el.dataset.id || null }); },
  hoursSheet() { hoursSheet(); },
  tplBlock(el) { tplBlockSheet(el.dataset.id); },
  remSheet(el) { remSheet(state.reminders.find(r => r.id === el.dataset.id)); },
  remActive(el) { const r = state.reminders.find(x => x.id === el.dataset.id); r.active = el.checked; save(); },
});

function hoursSheet() {
  const st = state.settings, w = st.work;
  openSheet(`<form><h2>Mes horaires</h2>
    <div class="grid2"><label class="field"><span>Lever semaine</span><input type="time" name="wk" value="${st.wake.wk}"></label><label class="field"><span>Lever week-end</span><input type="time" name="we" value="${st.wake.we}"></label></div>
    <label class="field"><span>Coucher</span><input type="time" name="bed" value="${st.bed}"></label>
    <label class="field"><span>Nom du travail</span><input name="label" value="${esc(w.label)}"></label>
    <div class="grid2"><label class="field"><span>Début</span><input type="time" name="start" value="${w.start}"></label><label class="field"><span>Fin</span><input type="time" name="end" value="${w.end}"></label></div>
    <div class="grid2"><label class="field"><span>Pause début</span><input type="time" name="ls" value="${w.lunchStart}"></label><label class="field"><span>Pause fin</span><input type="time" name="le" value="${w.lunchEnd}"></label></div>
    <p class="small muted">Les blocs se recalent automatiquement. Ton sommeil n'est jamais raccourci.</p>${sheetActions('')}</form>`, fd => {
    Object.assign(st.wake, { wk: fd.get('wk'), we: fd.get('we') }); st.bed = fd.get('bed');
    Object.assign(w, { label: fd.get('label').trim() || 'Travail', start: fd.get('start'), end: fd.get('end'), lunchStart: fd.get('ls'), lunchEnd: fd.get('le') });
    for (const ds of Object.keys(state.days)) if (ds >= today()) rebuildDay(ds);
    st.templatesDirty = true; save(); render(); toast('Horaires mis à jour. Tout est recalé.');
  });
}
function tplBlockSheet(ref) {
  const [k, i] = ref.split(':'); if (!state.templates) state.templates = JSON.parse(JSON.stringify(DEFAULT_TEMPLATES));
  const b = state.templates[k].blocks[+i];
  if (['work', 'work2', 'fill'].includes(b.a)) return toast(b.a === 'fill' ? 'Ce bloc remplit l\'espace libre automatiquement.' : 'Le travail est verrouillé : modifie-le dans tes horaires.');
  openSheet(`<form><h2>${esc(b.t)}</h2>
    <label class="field"><span>Nom</span><input name="t" value="${esc(b.t)}"></label>
    <label class="field"><span>Durée</span><select name="d">${[5, 10, 15, 20, 25, 30, 35, 45, 50, 60, 90, 120, 135, 180].map(n => `<option value="${n}" ${n === b.d ? 'selected' : ''}>${fmtDur(n)}</option>`).join('')}</select></label>
    <label class="field"><span>Pilier</span><select name="p"><option value="">Aucun</option>${PILLARS.map(p => `<option value="${p.id}" ${p.id === b.p ? 'selected' : ''}>${p.emoji} ${p.name}</option>`).join('')}</select></label>
    ${sheetActions('')}</form>`, fd => {
    Object.assign(b, { t: fd.get('t').trim() || b.t, d: +fd.get('d'), p: fd.get('p') || null });
    for (const ds of Object.keys(state.days)) if (ds > today()) delete state.days[ds];
    state.settings.templatesDirty = true; save(); render(); toast('Modèle mis à jour (à partir de demain).');
  });
}
function remSheet(r) {
  const isNew = !r; r = r || { title: '', date: today(), time: '09:00', repeat: 'none', goal: 'perso', active: true };
  openSheet(`<form><h2>${isNew ? 'Nouveau rappel' : 'Rappel'}</h2>
    <label class="field"><span>Me rappeler de…</span><input name="title" required value="${esc(r.title)}"></label>
    <div class="grid2"><label class="field"><span>À partir du</span><input type="date" name="date" required value="${r.date}"></label><label class="field"><span>Heure</span><input type="time" name="time" required value="${r.time}"></label></div>
    <label class="field"><span>Répéter</span><select name="repeat">${Object.entries(REPEAT_LBL).map(([k, l]) => `<option value="${k}" ${k === r.repeat ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
    ${sheetActions(isNew ? '' : 'rem:' + r.id)}</form>`, fd => {
    const data = { title: fd.get('title').trim(), date: fd.get('date'), time: fd.get('time'), repeat: fd.get('repeat') };
    if (isNew) state.reminders.push({ id: uid(), active: true, goal: 'perso', ...data }); else Object.assign(r, data);
    save(); render(); toast('Rappel enregistré.');
  });
}

/* ---------- Suppression générique ---------- */
ACTIONS.delete = el => {
  const [kind, id] = el.dataset.id.split(':');
  const lists = { rem: 'reminders', task: 'tasks', health: 'health' };
  if (lists[kind]) state[lists[kind]] = state[lists[kind]].filter(x => x.id !== id);
  if (kind === 'video') state.content.videos = state.content.videos.filter(x => x.id !== id);
  if (kind === 'log') state.logs = state.logs.filter(x => x.id !== id);
  if (kind === 'goal') state.goals = state.goals.filter(x => x.id !== id);
  save(); closeSheet(); render(); toast('Supprimé.');
};
