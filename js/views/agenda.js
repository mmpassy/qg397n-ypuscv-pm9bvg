'use strict';
/* =========================================================
   Onglet To-do : mes tâches annexes, par jour, semaine, calendrier
   et boîte (sans date). Chaque tâche non faite se déplace en un tap
   (demain, un autre jour, semaine, mois). Le calendrier réunit tâches,
   rendez-vous santé, rappels et vidéos planifiées.
   Aucune tâche n'est jamais « en retard » : elles attendent d'être replacées.
   ========================================================= */
const GVIEWS = [['jour', 'Jour'], ['semaine', 'Semaine'], ['cal', 'Calendrier'], ['boite', 'Boîte']];
const gdate = () => state.ui.gdate || today();
const cap = s => s.replace(/^./, c => c.toUpperCase());
const monthStart = ds => ds.slice(0, 8) + '01';
function addMonths(ds, n) { const d = parseD(monthStart(ds)); d.setMonth(d.getMonth() + n); return iso(d); }
const tasksOn = ds => state.tasks.filter(t => t.date === ds).sort((a, b) => (a.goal === GEN ? 0 : 1) - (b.goal === GEN ? 0 : 1) || (a.created || '').localeCompare(b.created || ''));
function itemsOn(ds) {
  return {
    tasks: tasksOn(ds),
    health: state.health.filter(h => h.date === ds),
    rems: state.reminders.filter(r => occursOn(r, ds) && r.repeat === 'none'),
    videos: state.content.videos.filter(v => v.date === ds && v.stage !== 'publiee'),
  };
}

/* Une tâche, avec ses boutons de déplacement */
function taskLine(t, { move = true, pill = false } = {}) {
  const g = goal(t.goal), base = t.date && t.date >= today() ? t.date : today();
  const shiftLbl = base === today() ? 'Demain' : '+1 jour';
  const meta = [pill && t.goal !== GEN ? `${g.emoji} ${esc(g.name)}` : '', t.est ? `${t.est} min` : '', t.note ? `📝 ${esc(t.note)}` : ''].filter(Boolean).join(' · ');
  return `<div class="item ${t.done ? 'done' : ''}" style="align-items:flex-start; padding:12px 0">${UI.check(t.done, 'taskToggle', t.id, 'var(--gold)')}
    <div class="what"><div data-act="gEdit" data-id="${t.id}" role="button"><b>${esc(t.title)}</b>${meta ? `<span class="small muted">${meta}</span>` : ''}</div>
    ${!t.done && move ? `<div class="opts" style="margin-top:8px"><button class="chip" data-act="gShift" data-id="${t.id}" style="min-height:34px; font-size:13px">→ ${shiftLbl}</button><button class="chip" data-act="gMove" data-id="${t.id}" style="min-height:34px; font-size:13px">📅 Autre jour</button></div>` : ''}</div></div>`;
}

/* Navigation de date */
function dateNav(label, unit) {
  return `<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:12px"><button class="icon-btn" style="flex:none" data-act="gNav" data-n="-1" data-u="${unit}" aria-label="Précédent">‹</button><b style="text-align:center;flex:1;min-width:0">${label}</b><button class="icon-btn" style="flex:none" data-act="gNav" data-n="1" data-u="${unit}" aria-label="Suivant">›</button></div>`;
}

/* ---------- Vues ---------- */
function agendaDay() {
  const ds = gdate(), isToday = ds === today(), it = itemsOn(ds);
  let h = dateNav(`${cap(fmtDate(ds))}${isToday ? ' ·\u00a0auj.' : ''}`, 'day');
  if (!isToday) h += `<div style="text-align:center; margin:-4px 0 12px"><button class="chip" data-act="gToday">↩ Revenir à aujourd'hui</button></div>`;
  if (isToday) {
    const late = state.tasks.filter(t => t.goal === GEN && !t.done && t.date && t.date < today());
    if (late.length) h += UI.card({ cls: 'quiet', kicker: 'À replacer', title: `${late.length} tâche${late.length > 1 ? 's' : ''} en attente`, body: `<p class="small muted" style="margin:0 0 4px">Rien n'est perdu. Choisis quand les faire.</p>${late.map(t => `<div class="item" style="align-items:flex-start; padding:12px 0"><div class="what"><div data-act="gEdit" data-id="${t.id}" role="button"><b>${esc(t.title)}</b><span class="small muted">prévue ${relDay(t.date)}</span></div><div class="opts" style="margin-top:8px"><button class="chip" data-act="gMoveTo" data-id="${t.id}" data-w="today" style="min-height:34px; font-size:13px">Aujourd'hui</button><button class="chip" data-act="gMoveTo" data-id="${t.id}" data-w="tomorrow" style="min-height:34px; font-size:13px">Demain</button><button class="chip" data-act="gMove" data-id="${t.id}" style="min-height:34px; font-size:13px">📅 Autre jour</button></div></div></div>`).join('')}` });
  }
  h += `<form class="inline-add" data-form="gtodo" style="margin-bottom:16px"><input placeholder="Ajouter pour ${isToday ? 'aujourd\'hui' : relDay(ds)}…" enterkeyhint="done" autocomplete="off"><button class="btn btn-primary" aria-label="Ajouter">+</button></form>`;
  h += `<section class="card" style="padding:4px 20px">${it.tasks.length ? it.tasks.map(t => taskLine(t, { pill: true })).join('') : UI.empty(isToday ? 'Rien de prévu. Ajoute ce qui te passe par la tête.' : 'Rien ce jour-là.')}</section>`;
  h += otherItems(it);
  return h;
}
function otherItems(it) {
  const rows = [...it.health.map(x => `<div class="item"><span class="ico">🩺</span><div class="what"><b>${esc(x.type)}${x.who ? ' · ' + esc(x.who) : ''}</b><span class="small muted">${x.time || ''}${x.place ? ' · ' + esc(x.place) : ''}</span></div></div>`),
    ...it.rems.map(r => `<div class="item"><span class="ico">🔔</span><div class="what"><b>${esc(r.title)}</b><span class="small muted">${r.time || ''}</span></div></div>`),
    ...it.videos.map(v => `<div class="item"><span class="ico">🎬</span><div class="what"><b>${esc(v.title)}</b><span class="small muted">À publier${v.time ? ' · ' + v.time : ''}</span></div></div>`)];
  return rows.length ? UI.card({ kicker: 'Aussi ce jour-là', body: rows.join('') }) : '';
}

function agendaWeek() {
  const ws = weekStart(gdate()), we = addDays(ws, 6);
  let h = dateNav(`${fmtDate(ws).split(' ').slice(1).join(' ')} → ${fmtDate(we).split(' ').slice(1).join(' ')}`, 'week');
  h += `<form class="inline-add" data-form="gtodo" style="margin-bottom:16px"><input placeholder="Ajouter à cette semaine (sans jour)…" enterkeyhint="done" autocomplete="off"><button class="btn btn-primary" aria-label="Ajouter">+</button></form>`;
  const loose = genOpen().filter(t => t.due?.k === 'week' && t.due.v === ws);
  if (loose.length) h += UI.card({ kicker: 'Cette semaine', title: 'À placer dans un jour', body: loose.map(t => taskLine(t)).join('') });
  for (let k = 0; k < 7; k++) {
    const ds = addDays(ws, k), it = itemsOn(ds), n = it.tasks.length;
    h += `<section class="card ${ds === today() ? 'accent' : ''}" style="padding:12px 20px"><div class="row between"><div><b>${cap(JOURS[parseD(ds).getDay()])} ${parseD(ds).getDate()}</b>${ds === today() ? ' <span class="pill" style="--c:var(--gold)">aujourd\'hui</span>' : ''}</div><button class="chip" data-act="gAddDay" data-id="${ds}" style="min-height:34px">+ Ajouter</button></div>
      ${n ? it.tasks.map(t => taskLine(t, { pill: true })).join('') : '<p class="small muted" style="margin:8px 0 0">Rien de prévu.</p>'}
      ${(it.health.length || it.videos.length || it.rems.length) ? `<div class="small muted" style="margin-top:8px">${[...it.health.map(x => '🩺 ' + esc(x.type)), ...it.videos.map(() => '🎬 vidéo'), ...it.rems.map(r => '🔔 ' + esc(r.title))].join(' · ')}</div>` : ''}</section>`;
  }
  return h;
}

function agendaCal() {
  const ds = gdate(), first = monthStart(ds), d0 = parseD(first), offset = (d0.getDay() + 6) % 7;
  const nDays = new Date(d0.getFullYear(), d0.getMonth() + 1, 0).getDate();
  let h = dateNav(cap(`${MOIS[d0.getMonth()]} ${d0.getFullYear()}`), 'month');
  h += `<section class="card" style="padding:12px"><div class="cal">${['L', 'M', 'M', 'J', 'V', 'S', 'D'].map(x => `<div class="cal-h">${x}</div>`).join('')}${Array(offset).fill('<div></div>').join('')}`;
  for (let n = 1; n <= nDays; n++) {
    const day_ = `${first.slice(0, 8)}${pad(n)}`, it = itemsOn(day_), open = it.tasks.filter(t => !t.done).length, done = it.tasks.filter(t => t.done).length;
    h += `<button class="cal-d ${day_ === ds ? 'sel' : ''} ${day_ === today() ? 'today' : ''}" data-act="gDay" data-id="${day_}"><span>${n}</span><span class="cal-dots">${open ? '<i style="background:var(--gold)"></i>' : ''}${done && !open ? '<i style="background:var(--p4)"></i>' : ''}${it.health.length ? '<i style="background:var(--p5)"></i>' : ''}${it.videos.length ? '<i style="background:var(--p2)"></i>' : ''}${it.rems.length ? '<i style="background:var(--p1)"></i>' : ''}</span></button>`;
  }
  h += `</div><p class="small muted" style="margin:12px 0 0; text-align:center"><i class="dot" style="background:var(--gold)"></i> tâche · <i class="dot" style="background:var(--p5)"></i> santé · <i class="dot" style="background:var(--p2)"></i> vidéo · <i class="dot" style="background:var(--p1)"></i> rappel</p></section>`;
  const it = itemsOn(ds), ym = ds.slice(0, 7);
  h += `<div class="row between" style="margin:8px 0"><h2 class="card-title" style="margin:0">${cap(fmtDate(ds))}</h2><button class="chip" data-act="gAddDay" data-id="${ds}">+ Ajouter</button></div>`;
  h += `<section class="card" style="padding:4px 20px">${it.tasks.length ? it.tasks.map(t => taskLine(t, { pill: true })).join('') : UI.empty('Rien de prévu ce jour-là.')}</section>` + otherItems(it);
  const loose = genOpen().filter(t => t.due?.k === 'month' && t.due.v === ym);
  if (loose.length) h += UI.card({ kicker: 'Ce mois-ci', title: 'À placer dans un jour', body: loose.map(t => taskLine(t)).join('') });
  return h;
}

function agendaBox() {
  const open = genOpen(), none = open.filter(t => !t.date && !t.due), wk = open.filter(t => !t.date && t.due?.k === 'week'), mo = open.filter(t => !t.date && t.due?.k === 'month');
  let h = `<p class="small muted" style="margin:0 0 12px">La boîte : tout ce qui n'a pas encore de jour. Place-le quand tu sais.</p>`;
  h += `<form class="inline-add" data-form="gtodo" style="margin-bottom:16px"><input placeholder="Ajouter à la boîte…" enterkeyhint="done" autocomplete="off"><button class="btn btn-primary" aria-label="Ajouter">+</button></form>`;
  h += `<section class="card" style="padding:4px 20px">${none.length ? none.map(t => taskLine(t)).join('') : UI.empty('La boîte est vide.')}</section>`;
  if (wk.length) h += UI.card({ kicker: 'Dans la semaine', body: wk.map(t => taskLine(t)).join('') });
  if (mo.length) h += UI.card({ kicker: 'Dans le mois', body: mo.map(t => taskLine(t)).join('') });
  const sug = open.filter(t => suggestGoal(t.title)).length;
  if (sug) h += `<div style="margin-bottom:16px">${UI.btn(`✨ Classer dans mes objectifs · ${sug}`, 'gAuto', 'secondary', 'style="width:100%"')}</div>`;
  const done = state.tasks.filter(t => t.goal === GEN && t.done).sort((a, b) => (b.doneAt || '').localeCompare(a.doneAt || '')).slice(0, 30);
  if (done.length) h += UI.fold({ id: 'gdone2', open: false, title: `Faites · ${done.length}`, body: done.map(t => taskLine(t, { move: false })).join('') });
  return h;
}

VIEWS.todo = () => {
  const tab = state.ui.gtab && GVIEWS.some(v => v[0] === state.ui.gtab) ? state.ui.gtab : 'jour';
  const open = genOpen(), late = open.filter(t => t.date && t.date < today()).length;
  let h = UI.pageHead('To-do', 'Mes tâches annexes, sans pression.');
  h += `<div class="seg">${GVIEWS.map(([k, l]) => `<button class="${tab === k ? 'on' : ''}" data-act="gTab" data-id="${k}">${l}${k === 'boite' && open.filter(t => !t.date).length ? ' · ' + open.filter(t => !t.date).length : ''}</button>`).join('')}</div>`;
  return h + ({ jour: agendaDay, semaine: agendaWeek, cal: agendaCal, boite: agendaBox }[tab])();
};

/* ---------- Déplacer ---------- */
function moveSheet(t) {
  const ws = weekStart(today()), nextMon = addDays(ws, 7);
  const opts = [['today', 'Aujourd\'hui'], ['tomorrow', 'Demain'], ['plus2', 'Après-demain'], ['nextmon', 'Lundi prochain'], ['week', 'Cette semaine (sans jour)'], ['month', 'Ce mois-ci (sans jour)'], ['later', 'Plus tard (boîte)']];
  openSheet(`<form><div class="card-kicker">Déplacer</div><h2>${esc(t.title)}</h2>
    <div class="opts" style="margin-bottom:16px">${opts.map(([k, l]) => `<button type="button" class="chip" data-act="gMoveTo" data-id="${t.id}" data-w="${k}">${l}</button>`).join('')}</div>
    <label class="field"><span>Ou un jour précis</span><input type="date" name="date" value="${t.date && t.date >= today() ? t.date : addDays(today(), 1)}" min="${today()}"></label>
    ${sheetActions('', 'Déplacer')}</form>`, fd => { if (fd.get('date')) moveTask(t, 'date', fd.get('date')); });
}
function moveTask(t, when, dateStr) {
  const before = t.date;
  if (when === 'today') { when = 'date'; dateStr = today(); }
  if (when === 'tomorrow') { when = 'date'; dateStr = addDays(today(), 1); }
  if (when === 'plus2') { when = 'date'; dateStr = addDays(today(), 2); }
  if (when === 'nextmon') { when = 'date'; dateStr = addDays(weekStart(today()), 7); }
  applyWhen(t, when, dateStr);
  if (before && before <= today() && t.date !== before) t.postponed = (t.postponed || 0) + 1;
  save(); closeSheet(); render();
  toast(t.date ? `Déplacé : ${relDay(t.date)}.` : when === 'later' ? 'Rangé dans la boîte.' : `Déplacé : ${whenLabel(t).toLowerCase()}.`);
}

Object.assign(ACTIONS, {
  gTab(el) { state.ui.gtab = el.dataset.id; save(); render(); scrollTo(0, 0); },
  gToday() { state.ui.gdate = today(); save(); render(); },
  gDay(el) { state.ui.gdate = el.dataset.id; save(); render(); },
  gNav(el) {
    const n = +el.dataset.n, u = el.dataset.u, ds = gdate();
    state.ui.gdate = u === 'day' ? addDays(ds, n) : u === 'week' ? addDays(ds, 7 * n) : addMonths(ds, n);
    if (u === 'month') { const m = parseD(state.ui.gdate); const t = parseD(today()); if (m.getFullYear() === t.getFullYear() && m.getMonth() === t.getMonth()) state.ui.gdate = today(); }
    save(); render();
  },
  gAddDay(el) { gSheet(null, { date: el.dataset.id }); },
  gShift(el) { const t = state.tasks.find(x => x.id === el.dataset.id); if (!t) return; const base = t.date && t.date >= today() ? t.date : today(); moveTask(t, 'date', addDays(base, 1)); },
  gMove(el) { const t = state.tasks.find(x => x.id === el.dataset.id); if (t) moveSheet(t); },
  gMoveTo(el) { const t = state.tasks.find(x => x.id === el.dataset.id); if (t) moveTask(t, el.dataset.w, null); },
});
