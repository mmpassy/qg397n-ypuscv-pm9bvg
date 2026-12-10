'use strict';
/* =========================================================
   Objectifs : 5 piliers, to-do par objectif, progression, indicateurs
   ========================================================= */
const METRICS = [
  ['candidatures', 'Candidatures envoyées', '💼', 'sum'], ['videos', 'Vidéos publiées', '🎬', 'sum'], ['ventes', 'Ventes', '💶', 'sum'],
  ['seances', 'Séances de sport', '🏃‍♀️', 'sum'], ['poids', 'Poids (kg)', '⚖️', 'last'], ['pages', 'Pages lues', '📚', 'sum'], ['epargne', 'Épargne du mois (€)', '🏦', 'sum'],
];
function weekPillarPct(pid) {
  const ws = weekStart(today()), we = addDays(ws, 7), elapsed = daysBetween(ws, today()) + 1;
  let done = 0; for (let k = 0; k < elapsed; k++) { const d = state.days[addDays(ws, k)]; if (d?.prio[pid]?.done) done++; }
  const tasks = state.tasks.filter(t => goalPillar(t.goal) === pid && t.done && t.doneAt >= ws && t.doneAt < we && !Object.values(state.days).some(d => d.prio?.[pid]?.taskId === t.id)).length;
  return { pct: Math.min(100, (done + tasks * 0.5) / 7 * 100), done };
}
function goalStats(gid) {
  const ws = weekStart(today()), ts = state.tasks.filter(t => t.goal === gid);
  return { open: ts.filter(t => !t.done).length, done: ts.filter(t => t.done).length, week: doneCount(gid, ws, addDays(ws, 7)) };
}
function metricValue(key, scope = 'month') {
  const from = scope === 'month' ? today().slice(0, 8) + '01' : weekStart(today());
  const rows = (state.metrics || []).filter(m => m.k === key && m.d >= from);
  const def = METRICS.find(m => m[0] === key);
  if (def[3] === 'last') { const all = (state.metrics || []).filter(m => m.k === key).sort((a, b) => a.d.localeCompare(b.d)); return all.length ? all[all.length - 1].v : null; }
  let v = rows.reduce((s, m) => s + m.v, 0);
  if (key === 'videos') v += state.content.videos.filter(x => x.stage === 'publiee' && (x.pubAt || '') >= from).length;
  if (key === 'candidatures') v += (state.logs || []).filter(l => l.goal === 'emploi' && l.date >= from).length || state.tasks.filter(t => t.goal === 'emploi' && t.done && t.doneAt >= from).length;
  if (key === 'seances') v += state.tasks.filter(t => t.goal === 'sport' && t.done && t.doneAt >= from).length + Object.entries(state.days).filter(([ds, d]) => ds >= from && d.prio?.p4?.goal === 'sport' && d.prio.p4.done).length;
  return v;
}

VIEWS.goals = () => {
  if (state.ui.sub?.startsWith('goal:')) return goalPage(state.ui.sub.slice(5));
  if (state.ui.sub?.startsWith('hist:')) return historyPage(state.ui.sub.slice(5));
  if (state.ui.sub === 'recap') return recapPage();
  if (state.ui.sub === 'todo') return gtodoPage();
  let h = UI.pageHead('Objectifs', 'Tes 5 piliers, cette semaine');
  h += `<section class="card"><div class="stack">${PILLARS.map(p => { const s = weekPillarPct(p.id);
    return `<div><div class="row between small"><span>${p.emoji} ${p.name}</span><span class="num muted">${s.done}/7 j</span></div>${UI.gauge(s.pct, p.color)}</div>`; }).join('')}</div></section>`;
  h += gtodoEntryCard();
  for (const p of PILLARS) {
    const gs = state.goals.filter(g => g.pillar === p.id);
    h += UI.fold({ id: `pillar-${p.id}`, open: foldOpen(`pillar-${p.id}`, false), kicker: p.name, title: `${p.emoji} ${gs.map(g => g.name).slice(0, 3).join(' · ')}${gs.length > 3 ? '…' : ''}`, cls: 'accent',
      body: gs.map(g => { const s = goalStats(g.id); return `<button class="menu-row" data-act="sub" data-id="goal:${g.id}"><span class="ico">${g.emoji}</span><span class="what"><b style="font-weight:500">${esc(g.name)}</b><div class="small muted">${g.target ? `${s.week}/${g.target} cette semaine` : `${s.done} faites`} · ${s.open} à faire</div>${g.target ? UI.gauge(s.week / g.target * 100, p.color) : ''}</span></button>`; }).join('') });
  }
  const perso = state.goals.filter(g => !g.pillar && g.id !== 'general');
  h += UI.fold({ id: 'pillar-pm', open: false, title: '🏠 Perso & maison', body: perso.map(g => `<button class="menu-row" data-act="sub" data-id="goal:${g.id}"><span class="ico">${g.emoji}</span><span class="what">${esc(g.name)}<div class="small muted">${goalStats(g.id).open} à faire</div></span></button>`).join('') });
  h += UI.fold({ id: 'metrics', open: foldOpen('metrics', false), title: 'Indicateurs du mois', body: `<div class="stack">${METRICS.map(([k, l, e]) => { const v = metricValue(k);
    return `<div class="item"><span class="ico">${e}</span><div class="what"><b>${l}</b></div><span class="kpi" style="font-size:22px">${v ?? '–'}</span>${UI.btn('+', 'metricAdd', 'secondary', `data-id="${k}" style="min-height:44px; width:44px; padding:0"`)}</div>`; }).join('')}</div>` });
  h += `<div class="stack">${UI.btn('📚 Mon récap : tout ce que j\'ai fait', 'sub', 'primary', 'data-id="recap" style="width:100%"')}${UI.btn('Nouvel objectif', 'goalSheet', 'secondary', 'style="width:100%"')}</div>`;
  return h;
};

function goalPage(gid) {
  const g = goal(gid), p = pillar(g.pillar), s = goalStats(gid);
  let h = `<button class="btn btn-quiet" data-act="back" style="margin-left:-12px">‹ Objectifs</button>`;
  h += UI.pageHead(`${g.emoji} ${esc(g.name)}`, `${p.name}${g.target ? ` · rythme ${g.target}/semaine` : ''}`, `<button class="icon-btn" data-act="goalSheet" data-id="${gid}" aria-label="Modifier">✎</button>`);
  if (g.target) h += UI.card({ body: `<div class="small muted" style="margin-bottom:8px">Cette semaine : ${s.week}/${g.target}</div>${UI.gauge(s.week / g.target * 100, p.color, Math.min(100, Math.round(s.week / g.target * 100)) + ' %')}<p class="small" style="margin:8px 0 0">${s.week >= g.target ? 'Rythme atteint. Solide.' : s.week ? 'Ça avance. Une action de plus aujourd\'hui ?' : 'Une seule petite action suffit pour lancer la semaine.'}</p>` });
  h += journalCard(gid);
  { const nh = historyEntries(gid).length; h += `<button class="btn btn-secondary" data-act="sub" data-id="hist:${gid}" style="width:100%; margin-bottom:16px">📚 Tout l'historique${nh ? ' · ' + nh : ''}</button>`; }
  const open = state.tasks.filter(t => t.goal === gid && !t.done), done = state.tasks.filter(t => t.goal === gid && t.done).slice(-8).reverse();
  h += UI.card({ title: 'À faire', body: (open.length ? open.map(t => taskRow(t)).join('') : UI.empty('Rien ici. Ajoute un premier petit pas.')) + `<div style="margin-top:8px">${UI.btn('Ajouter', 'taskNewGoal', 'primary', `data-id="${gid}" style="width:100%"`)}</div>` });
  if (SUGGEST[gid]) h += UI.fold({ id: `sugg-${gid}`, open: !open.length, title: 'Idées de petits pas', body: `<div class="opts">${SUGGEST[gid].map(x => `<button class="chip" data-act="suggestAdd" data-id="${gid}" data-t="${esc(x)}">+ ${esc(x)}</button>`).join('')}</div>` });
  if (done.length) h += UI.fold({ id: `done-${gid}`, open: false, title: `Fait · ${s.done}`, body: done.map(t => taskRow(t)).join('') });
  return h;
}
function taskRow(t) {
  const c = pillar(goal(t.goal).pillar).color;
  const when = t.date ? ` · ${relDay(t.date)}${t.time ? ' ' + t.time : ''}` : '';
  return `<div class="item ${t.done ? 'done' : ''}">${UI.check(t.done, 'taskToggle', t.id, c)}<div class="what" data-act="taskEdit" data-id="${t.id}" role="button"><b>${esc(t.title)}</b><span class="small muted">${t.est || 15} min → prévois ${Math.round((t.est || 15) * ADHD_FACTOR)}${when}${t.steps?.length ? ` · ${t.steps.filter(s => s.d).length}/${t.steps.length} étapes` : ''}${t.note ? ` · 📝 ${esc(t.note)}` : ''}</span></div>${!t.done && t.date !== today() ? UI.btn('Aujourd\'hui', 'taskToday', 'secondary', `data-id="${t.id}" style="min-height:40px; padding:0 12px; font-size:13px"`) : ''}</div>`;
}

/* ---------- Tâche (création / modification) ---------- */
function taskSheet(t, preset = {}) {
  const isNew = !t;
  t = t || { title: '', goal: preset.goal || 'perso', date: preset.date ?? null, time: '', est: estFor(preset.goal || 'perso'), steps: [] };
  openSheet(`<form><h2>${isNew ? 'Nouvelle petite action' : 'Modifier'}</h2>
    <label class="field"><span>Quoi ?</span><input name="title" required value="${esc(t.title)}" placeholder="Une action concrète"></label>
    <label class="field"><span>Objectif</span><select name="goal">${PILLARS.map(p => `<optgroup label="${p.name}">${state.goals.filter(g => g.pillar === p.id).map(g => `<option value="${g.id}" ${g.id === t.goal ? 'selected' : ''}>${g.emoji} ${esc(g.name)}</option>`).join('')}</optgroup>`).join('')}<optgroup label="Perso">${state.goals.filter(g => !g.pillar).map(g => `<option value="${g.id}" ${g.id === t.goal ? 'selected' : ''}>${g.emoji} ${esc(g.name)}</option>`).join('')}</optgroup></select></label>
    <div class="grid2"><label class="field"><span>Jour (vide = plus tard)</span><input type="date" name="date" value="${t.date || ''}"></label>
    <label class="field"><span>Durée estimée</span><select name="est">${[...new Set([...EST_OPTS, t.est || 15])].sort((a, b) => a - b).map(m => `<option value="${m}" ${m === (t.est || 15) ? 'selected' : ''}>${fmtDur(m)}</option>`).join('')}</select></label></div>
    <p class="small muted" style="margin-top:-8px">Tu peux la rallonger quand tu veux. Je prévois ×1,5 dans ton planning.</p>
    <label class="field"><span>Étapes de moins de 10 min (une par ligne)</span><textarea name="steps" placeholder="Ouvrir le fichier&#10;Écrire la première phrase">${esc((t.steps || []).map(s => s.t).join('\n'))}</textarea></label>
    <label class="field"><span>Ma note (pourquoi c'est fait, ou pas)</span><textarea name="note" placeholder="Ex. fait en 10 min après le déjeuner · pas fait : trop fatiguée">${esc(t.note || '')}</textarea></label>
    ${sheetActions(isNew ? '' : 'task:' + t.id)}</form>`, fd => {
    const old = t.steps || [];
    const steps = fd.get('steps').split('\n').map(s => s.trim()).filter(Boolean).map(s => ({ t: s, d: old.find(o => o.t === s)?.d || false }));
    const data = { title: fd.get('title').trim(), goal: fd.get('goal'), date: fd.get('date') || null, est: +fd.get('est'), steps, note: fd.get('note').trim() };
    if (!isNew && data.est !== t.est || isNew && data.est !== estFor(data.goal)) data.estUser = true;
    if (isNew) state.tasks.push({ id: uid(), done: false, created: today(), postponed: 0, edits: 0, ...data });
    else { if (data.title !== t.title) t.edits = (t.edits || 0) + 1; Object.assign(t, data); }
    save(); render(); toast(isNew ? 'Ajouté.' : 'Enregistré.');
  });
}
function goalSheet(g) {
  const isNew = !g; g = g || { name: '', emoji: '⭐', pillar: 'p5', target: 3 };
  openSheet(`<form><h2>${isNew ? 'Nouvel objectif' : 'Objectif'}</h2>
    <div class="grid2"><label class="field"><span>Emoji</span><input name="emoji" value="${esc(g.emoji)}" maxlength="4"></label><label class="field"><span>Rythme / semaine</span><input type="number" min="0" max="21" name="target" value="${g.target || 0}"></label></div>
    <label class="field"><span>Durée habituelle d'une action</span><select name="est">${[...new Set([...EST_OPTS, g.est || DEFAULT_EST[g.id] || 25])].sort((a, b) => a - b).map(m => `<option value="${m}" ${m === (g.est || DEFAULT_EST[g.id] || 25) ? 'selected' : ''}>${fmtDur(m)}</option>`).join('')}</select></label>
    <label class="field"><span>Nom</span><input name="name" required value="${esc(g.name)}"></label>
    <label class="field"><span>Pilier</span><select name="pillar">${PILLARS.map(p => `<option value="${p.id}" ${p.id === g.pillar ? 'selected' : ''}>${p.emoji} ${p.name}</option>`).join('')}<option value="" ${!g.pillar ? 'selected' : ''}>🏠 Perso & maison</option></select></label>
    ${sheetActions(isNew || DEFAULT_GOALS.some(x => x.id === g.id) ? '' : 'goal:' + g.id)}</form>`, fd => {
    const data = { name: fd.get('name').trim(), emoji: fd.get('emoji').trim() || '⭐', target: +fd.get('target') || 0, pillar: fd.get('pillar') || null, est: +fd.get('est') || 25 };
    if (isNew) state.goals.push({ id: uid(), ...data }); else Object.assign(g, data);
    save(); render();
  });
}
Object.assign(ACTIONS, {
  taskNewGoal(el) { taskSheet(null, { goal: el.dataset.id }); },
  taskEdit(el) { taskSheet(state.tasks.find(t => t.id === el.dataset.id)); },
  taskToday(el) { const t = state.tasks.find(x => x.id === el.dataset.id); t.date = today(); save(); render(); toast('Ajouté à aujourd\'hui.'); },
  suggestAdd(el) { state.tasks.push({ id: uid(), title: el.dataset.t, goal: el.dataset.id, date: null, est: estFor(el.dataset.id), steps: [], done: false, created: today(), postponed: 0, edits: 0 }); save(); render(); toast('Ajouté.'); },
  goalSheet(el) { goalSheet(el.dataset.id ? goal(el.dataset.id) : null); },
  metricAdd(el) {
    const [k, l, e, mode] = METRICS.find(m => m[0] === el.dataset.id);
    openSheet(`<form><h2>${e} ${l}</h2><label class="field"><span>${mode === 'last' ? 'Valeur du jour' : 'Combien aujourd\'hui ?'}</span><input type="number" step="0.1" name="v" required inputmode="decimal" value="${mode === 'last' ? '' : 1}"></label>${sheetActions('')}</form>`, fd => {
      (state.metrics ||= []).push({ k, d: today(), v: +fd.get('v') }); save(); render(); toast('Noté.'); });
  },
});
