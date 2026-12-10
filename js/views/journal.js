'use strict';
/* =========================================================
   Journal : ce que j'ai vraiment fait (quantité + détails),
   et mes notes « pourquoi » sur chaque priorité, tâche ou bloc.
   Candidatures : poste, entreprise, lien, statut, relance.
   ========================================================= */
const JOB_GOAL = 'emploi';
const JOB_STATUS = [['envoyee', 'Envoyée', '📨'], ['relancee', 'Relancée', '🔁'], ['entretien', 'Entretien', '🗣️'], ['offre', 'Offre', '🎉'], ['non', 'Pas retenue', '🍂']];
const JOB_SOURCES = ['LinkedIn', 'Indeed', 'Welcome to the Jungle', 'Site de l\'entreprise', 'Réseau / contact', 'Candidature spontanée', 'Autre'];
const WHY_DONE = ['Motivée', 'Facile finalement', 'Bloc respecté', 'Version minuscule', 'Énergie du matin', 'Quelqu\'un m\'a aidée'];
const WHY_NOT = ['Pas le temps', 'Fatigue', 'Peur / blocage', 'Oublié', 'Imprévu', 'Trop gros', 'Pas prioritaire aujourd\'hui'];
const jobStatus = k => JOB_STATUS.find(s => s[0] === k) || JOB_STATUS[0];
const isJob = gid => gid === JOB_GOAL;
const logsFor = (gid, ds) => (state.logs || []).filter(l => l.goal === gid && (!ds || l.date === ds));
const logQty = (gid, ds) => logsFor(gid, ds).reduce((s, l) => s + (l.qty || 1), 0);

/* Ligne d'un élément du journal */
function logRow(l, showDate = true) {
  if (isJob(l.goal)) {
    const st = jobStatus(l.status), relance = l.status === 'envoyee' && daysBetween(l.date, today()) >= 7;
    return `<div class="item"><div class="what" data-act="logEdit" data-id="${l.id}" role="button"><b>${esc(l.poste || 'Candidature')}${l.societe ? ' · ' + esc(l.societe) : ''}</b>
      <span class="small muted">${showDate ? relDay(l.date) + ' · ' : ''}${esc(l.source || '')}${l.note ? ' · 📝 ' + esc(l.note) : ''}</span></div>
      ${relance ? '<span class="pill" style="--c:var(--gold)">à relancer</span>' : ''}<button class="chip" data-act="jobNext" data-id="${l.id}">${st[2]} ${st[1]}</button></div>`;
  }
  return `<div class="item"><div class="what" data-act="logEdit" data-id="${l.id}" role="button"><b>${l.qty > 1 ? `×${l.qty} · ` : ''}${esc(l.text || goal(l.goal).name)}</b>
    <span class="small muted">${showDate ? relDay(l.date) : ''}${l.note ? (showDate ? ' · ' : '') + '📝 ' + esc(l.note) : ''}</span></div></div>`;
}

/* Dans la fiche d'une priorité : ce que j'ai fait aujourd'hui pour cet objectif */
function prioJournal(pid) {
  const pr = day(today()).prio[pid], gid = pr.goal, list = logsFor(gid, today()), q = logQty(gid, today());
  const label = isJob(gid) ? (q ? `${q} candidature${q > 1 ? 's' : ''} aujourd'hui` : 'Aucune candidature notée aujourd\'hui') : (q ? `Fait ${q} fois aujourd'hui` : 'Rien de noté aujourd\'hui');
  return `<div class="card quiet" style="margin:16px 0 0; padding:16px">
    <div class="row between"><b class="small">${label}${q > 1 ? ' ✨' : ''}</b>${UI.btn(isJob(gid) ? '+ Candidature' : '+ J\'ai fait', 'logNew', 'secondary', `data-id="${gid}" data-prio="${pid}" style="min-height:40px; padding:0 12px; font-size:13px"`)}</div>
    ${list.length ? `<div style="margin-top:8px">${list.map(l => logRow(l, false)).join('')}</div>` : ''}</div>`;
}

/* Note « pourquoi » avec raisons en un tap. kind = prio | block | task */
function noteBox(kind, id, obj) {
  const reasons = obj.done ? WHY_DONE : WHY_NOT, why = obj.why || [];
  return `<div style="margin-top:20px"><div class="card-kicker">${obj.done ? 'Pourquoi ça a marché ?' : 'Pas encore fait ? Dis-moi pourquoi'}</div>
    <div class="opts" style="margin:8px 0 12px">${reasons.map(r => `<button type="button" class="chip ${why.includes(r) ? 'on' : ''}" data-act="whyChip" data-id="${kind}:${id}" data-r="${esc(r)}">${esc(r)}</button>`).join('')}</div>
    <label class="field" style="margin:0"><span>Ma note</span><textarea data-note="${kind}:${id}" placeholder="Ce qui s'est passé, en une phrase">${esc(obj.note || '')}</textarea></label></div>`;
}
function noteTarget(key) {
  const [kind, id] = key.split(':'), d = day(today());
  if (kind === 'prio') return d.prio[id];
  if (kind === 'block') return d.blocks.find(b => b.id === id);
  if (kind === 'task') return state.tasks.find(t => t.id === id);
}
document.addEventListener('input', e => {
  const k = e.target.dataset?.note; if (!k) return;
  const o = noteTarget(k); if (o) { o.note = e.target.value; save(); }
});
document.addEventListener('focusout', e => { if (e.target.dataset?.note) render(); });

/* Carte « Journal » sur la page d'un objectif */
function journalCard(gid) {
  const all = logsFor(gid).sort((a, b) => (b.date + (b.at || '')).localeCompare(a.date + (a.at || '')));
  const ws = weekStart(today()), week = all.filter(l => l.date >= ws).reduce((s, l) => s + (l.qty || 1), 0);
  if (isJob(gid)) {
    const counts = JOB_STATUS.map(([k, l, e]) => [e, l, all.filter(x => (x.status || 'envoyee') === k).length]).filter(x => x[2]);
    const [filter] = [state.ui.jobFilter || 'tout'];
    const shown = filter === 'tout' ? all : filter === 'relance' ? all.filter(l => l.status === 'envoyee' && daysBetween(l.date, today()) >= 7) : all.filter(l => (l.status || 'envoyee') === filter);
    const nRel = all.filter(l => l.status === 'envoyee' && daysBetween(l.date, today()) >= 7).length;
    return UI.card({ kicker: `${all.length} au total · ${week} cette semaine`, title: 'Mes candidatures',
      body: `${all.length ? `<div class="chips" style="margin-bottom:8px"><button class="chip ${filter === 'tout' ? 'on' : ''}" data-act="jobFilter" data-id="tout">Toutes · ${all.length}</button>${nRel ? `<button class="chip ${filter === 'relance' ? 'on' : ''}" data-act="jobFilter" data-id="relance">À relancer · ${nRel}</button>` : ''}${JOB_STATUS.map(([k, l, e]) => { const n = all.filter(x => (x.status || 'envoyee') === k).length; return n ? `<button class="chip ${filter === k ? 'on' : ''}" data-act="jobFilter" data-id="${k}">${e} ${l} · ${n}</button>` : ''; }).join('')}</div>` : ''}
        ${shown.length ? shown.slice(0, 40).map(l => logRow(l)).join('') : UI.empty('Note chaque candidature ici : poste, entreprise, lien. Tu verras ton vrai rythme.')}
        <div style="margin-top:8px">${UI.btn('+ Candidature', 'logNew', 'primary', `data-id="${gid}" style="width:100%"`)}</div>` });
  }
  return UI.fold({ id: `journal-${gid}`, open: foldOpen(`journal-${gid}`, all.length > 0), title: `Journal${week ? ` · ${week} cette semaine` : ''}`,
    body: (all.length ? all.slice(0, 20).map(l => logRow(l)).join('') : UI.empty('Note ce que tu as fait, même plus que prévu.')) + `<div style="margin-top:8px">${UI.btn('+ J\'ai fait', 'logNew', 'secondary', `data-id="${gid}" style="width:100%"`)}</div>` });
}

/* Fiche d'ajout / modification */
function logSheet(gid, l, prioId) {
  const isNew = !l, job = isJob(gid);
  l = l || { goal: gid, date: today(), qty: 1, text: '', note: '', poste: '', societe: '', lien: '', source: '', status: 'envoyee' };
  const body = job ? `
    <label class="field"><span>Poste</span><input name="poste" required value="${esc(l.poste)}" placeholder="Ex. Chargée de clientèle luxe"></label>
    <label class="field"><span>Entreprise</span><input name="societe" value="${esc(l.societe)}"></label>
    <label class="field"><span>Lien de l'offre</span><input name="lien" type="url" inputmode="url" value="${esc(l.lien)}" placeholder="https://"></label>
    <div class="grid2"><label class="field"><span>Où ?</span><select name="source"><option value="">—</option>${JOB_SOURCES.map(s => `<option ${s === l.source ? 'selected' : ''}>${esc(s)}</option>`).join('')}</select></label>
    <label class="field"><span>Statut</span><select name="status">${JOB_STATUS.map(([k, t, e]) => `<option value="${k}" ${k === (l.status || 'envoyee') ? 'selected' : ''}>${e} ${t}</option>`).join('')}</select></label></div>`
    : `<label class="field"><span>Qu'est-ce que tu as fait ?</span><input name="text" value="${esc(l.text)}" placeholder="${esc(goal(gid).name)}"></label>
    <label class="field"><span>Combien ?</span><input name="qty" type="number" min="1" max="99" inputmode="numeric" value="${l.qty || 1}"></label>`;
  openSheet(`<form><div class="card-kicker">${goal(gid).emoji} ${esc(goal(gid).name)}</div><h2>${isNew ? (job ? 'Nouvelle candidature' : 'J\'ai fait') : 'Modifier'}</h2>
    ${body}
    <label class="field"><span>Date</span><input type="date" name="date" value="${l.date}"></label>
    <label class="field"><span>Note</span><textarea name="note" placeholder="${job ? 'Contact, salaire, ressenti, prochaine étape…' : 'Pourquoi, comment, ce que j\'en retiens'}">${esc(l.note || '')}</textarea></label>
    ${sheetActions(isNew ? '' : 'log:' + l.id)}</form>`, fd => {
    const data = { goal: gid, date: fd.get('date') || today(), note: fd.get('note').trim() };
    if (job) Object.assign(data, { poste: fd.get('poste').trim(), societe: fd.get('societe').trim(), lien: fd.get('lien').trim(), source: fd.get('source'), status: fd.get('status'), qty: 1 });
    else Object.assign(data, { text: fd.get('text').trim(), qty: Math.max(1, +fd.get('qty') || 1) });
    (state.logs ||= []);
    if (isNew) state.logs.push({ id: uid(), at: nowHM(), ...data }); else Object.assign(l, data);
    // noter quelque chose pour l'objectif du jour = la priorité est faite
    const d = day(today()), pid = Object.keys(d.prio).find(k => d.prio[k].goal === gid);
    if (isNew && data.date === today() && pid && !d.prio[pid].done) { setPriorityDone(today(), pid, true); celebrate(); }
    save(); render();
    const q = logQty(gid, today()), tgt = 1;
    if (isNew && data.date === today()) toast(job ? (q > tgt ? `${q} candidatures aujourd'hui. Objectif dépassé ✨` : 'Candidature notée. Priorité Emploi faite ✓') : (q > 1 ? `${q} aujourd'hui. Au-delà de l'objectif ✨` : 'Noté ✓'));
    if (prioId) setTimeout(() => prioSheet(prioId), 50);
  });
}

Object.assign(ACTIONS, {
  logNew(el) { logSheet(el.dataset.id, null, el.dataset.prio); },
  logEdit(el) { const l = state.logs.find(x => x.id === el.dataset.id); if (l) logSheet(l.goal, l); },
  jobNext(el) { const l = state.logs.find(x => x.id === el.dataset.id); const i = JOB_STATUS.findIndex(s => s[0] === (l.status || 'envoyee')); l.status = JOB_STATUS[(i + 1) % JOB_STATUS.length][0]; l.statusAt = today(); save(); render(); },
  jobFilter(el) { state.ui.jobFilter = el.dataset.id; save(); render(); },
  whyChip(el) {
    const o = noteTarget(el.dataset.id); if (!o) return; const r = el.dataset.r;
    o.why = (o.why || []).includes(r) ? o.why.filter(x => x !== r) : [...(o.why || []), r];
    el.classList.toggle('on'); save();
  },
});
