'use strict';
/* =========================================================
   Plus : Santé & sommeil, Maison & repas, Revue du dimanche,
   Frameworks, Réglages, Sauvegarde
   ========================================================= */
const MORE = [
  ['sante', '🩺', 'Santé & sommeil'], ['maison', '🏠', 'Maison & repas'], ['revue', '🗓️', 'Revue du dimanche'],
  ['frameworks', '📐', 'Frameworks'], ['reglages', '⚙︎', 'Réglages'], ['sauvegarde', '💾', 'Sauvegarde'],
];
VIEWS.more = () => {
  const sub = state.ui.sub;
  if (sub && MORE_VIEWS[sub]) return `<button class="btn btn-quiet" data-act="back" style="margin-left:-12px">‹ Plus</button>` + MORE_VIEWS[sub]();
  return UI.pageHead('Plus', 'Tout le reste, rangé.') + `<section class="card" style="padding:8px 20px">${MORE.map(([k, e, l]) => `<button class="menu-row" data-act="sub" data-id="${k}"><span class="ico">${e}</span><span class="what">${l}</span></button>`).join('')}</section>`;
};
const MORE_VIEWS = {};

/* ---------- Santé & sommeil ---------- */
function sleepAvg(days = 7) {
  const rows = Object.entries(state.days).filter(([ds, d]) => d.sleepH && daysBetween(ds, today()) < days);
  return rows.length ? rows.reduce((s, [, d]) => s + d.sleepH, 0) / rows.length : null;
}
MORE_VIEWS.sante = () => {
  const t = today(), up = state.health.filter(h => h.date >= t).sort((a, b) => (a.date + (a.time || '')).localeCompare(b.date + (b.time || ''))), past = state.health.filter(h => h.date < t).sort((a, b) => b.date.localeCompare(a.date));
  const avg = sleepAvg();
  let h = UI.pageHead('Santé & sommeil', up.length ? `Prochain RDV ${relDay(up[0].date)}` : 'Aucun RDV à venir');
  h += UI.card({ kicker: 'Sommeil · 7 jours', title: avg ? `${avg.toFixed(1).replace('.', ',')} h en moyenne` : 'Pas encore de données',
    body: `${avg && avg < 7 ? `<p class="small">En dessous de 7 h. Je te propose un coucher à 22h30 cette semaine.</p>${UI.btn('Coucher à 22h30', 'bed2230', 'secondary')}` : '<p class="small muted">Chaque matin, je te demande à quelle heure tu t\'es couchée.</p>'}` });
  const card = x => { const d = parseD(x.date); return `<div class="item" data-act="healthEdit" data-id="${x.id}" role="button"><div style="width:48px; text-align:center"><div class="kpi" style="font-size:24px">${d.getDate()}</div><div class="small muted">${MOIS_C[d.getMonth()]}</div></div><div class="what"><b>${esc(x.type)}${x.who ? ' · ' + esc(x.who) : ''}</b><span class="small muted">${x.time || ''}${x.place ? ' · ' + esc(x.place) : ''}${x.followup ? ' · 📝 suivi noté' : ''}</span></div></div>`; };
  h += UI.card({ title: 'À venir', body: (up.length ? up.map(card).join('') : UI.empty('Ajoute tes prochains rendez-vous : je te les rappelle avant.')) + `<div class="stack" style="margin-top:8px">${UI.btn('Nouveau RDV', 'healthEdit', 'primary', 'style="width:100%"')}${up.length ? UI.btn('📅 Ajouter au Calendrier', 'ics', 'secondary', 'data-id="health" style="width:100%"') : ''}</div>` });
  if (past.length) h += UI.fold({ id: 'health-past', open: false, title: 'Historique & suivi', body: past.map(card).join('') });
  return h;
};
const HEALTH_TYPES = ['Médecin généraliste', 'Gynécologue', 'Dentiste', 'Dermatologue', 'Ophtalmologue', 'Kiné', 'Prise de sang', 'Radiologie / échographie', 'Psy', 'Nutritionniste', 'Autre spécialiste'];
const BEFORE_OPTS = [[10080, '1 semaine'], [1440, '1 jour'], [180, '3 h'], [60, '1 h'], [30, '30 min']];
function healthSheet(x) {
  const isNew = !x; x = x || { type: '', who: '', date: today(), time: '', place: '', phone: '', notes: '', followup: '', before: [1440, 120] };
  openSheet(`<form><h2>${isNew ? 'Nouveau rendez-vous' : 'Rendez-vous'}</h2>
    <label class="field"><span>Type</span><input name="type" list="htypes" required value="${esc(x.type)}"><datalist id="htypes">${HEALTH_TYPES.map(t => `<option value="${t}">`).join('')}</datalist></label>
    <label class="field"><span>Praticien·ne</span><input name="who" value="${esc(x.who)}"></label>
    <div class="grid2"><label class="field"><span>Date</span><input type="date" name="date" required value="${x.date}"></label><label class="field"><span>Heure</span><input type="time" name="time" value="${x.time}"></label></div>
    <label class="field"><span>Lieu</span><input name="place" value="${esc(x.place)}"></label>
    <label class="field"><span>Téléphone</span><input name="phone" type="tel" value="${esc(x.phone || '')}"></label>
    <div class="field"><span>Me prévenir avant</span><div class="opts">${BEFORE_OPTS.map(([m, l]) => `<label><input type="checkbox" name="before" value="${m}" ${x.before.includes(m) ? 'checked' : ''}>${l}</label>`).join('')}</div></div>
    <label class="field"><span>À apporter / questions</span><textarea name="notes">${esc(x.notes)}</textarea></label>
    <label class="field"><span>Notes de suivi</span><textarea name="followup">${esc(x.followup)}</textarea></label>
    ${sheetActions(isNew ? '' : 'health:' + x.id)}</form>`, fd => {
    const data = { type: fd.get('type').trim(), who: fd.get('who').trim(), date: fd.get('date'), time: fd.get('time'), place: fd.get('place').trim(), phone: fd.get('phone').trim(), notes: fd.get('notes'), followup: fd.get('followup'), before: fd.getAll('before').map(Number) };
    if (isNew) state.health.push({ id: uid(), ...data }); else Object.assign(x, data);
    save(); render(); toast('Rendez-vous enregistré.');
  });
}
Object.assign(ACTIONS, {
  healthEdit(el) { healthSheet(state.health.find(x => x.id === el.dataset.id)); },
  bed2230() { state.settings.bed = '22:30'; for (const ds of Object.keys(state.days)) if (ds > today()) delete state.days[ds]; state.settings.templatesDirty = true; save(); render(); toast('Coucher à 22h30 à partir de ce soir. Les blocs du soir se recalent.'); },
  sleepAnswer(el) {
    const bedM = hm2m(el.dataset.id), wake = hm2m(isWeekend(today()) ? state.settings.wake.we : state.settings.wake.wk);
    const h = ((wake - bedM + 1440) % 1440) / 60; const d = day(today()); d.sleepH = Math.round(h * 10) / 10; d.sleepBed = el.dataset.id; save(); render();
    toast(h < 7 ? `${d.sleepH} h. On allège un peu la journée si besoin.` : `${d.sleepH} h. Bien.`);
  },
});

/* ---------- Maison & repas ---------- */
const CHORES_TXT = { 1: 'Salle de bain', 2: 'Poubelles + frigo', 3: 'Aspirateur', 4: 'Linge', 5: 'Bureau + chambre', 6: 'Grand ménage + linge + courses', 0: 'Préparation des repas' };
MORE_VIEWS.maison = () => {
  const ws = weekStart(today()), m = state.meals ||= { week: null, picks: [], list: [] };
  if (m.week !== ws) { m.week = ws; m.picks = []; m.list = []; }
  let h = UI.pageHead('Maison & repas', 'Hors des 5 priorités, mais ça libère la tête.');
  const skipped = resetSkipped();
  h += UI.card({ title: 'Cette semaine', body: `${[1, 2, 3, 4, 5, 6, 0].map(wd => { const ds = addDays(ws, (wd + 6) % 7); return `<div class="item"><div class="what"><b>${JOURS[wd].replace(/^./, c => c.toUpperCase())}</b><span class="small muted">${CHORES_TXT[wd]}</span></div>${ds === today() ? '<span class="pill" style="--c:var(--gold)">aujourd\'hui</span>' : ''}</div>`; }).join('')}
    ${skipped >= 3 ? '<p class="small" style="margin-top:12px">Reset sauté 3 soirs de suite : j\'ajoute 30 min au ménage de samedi. On rattrape tranquillement samedi.</p>' : '<p class="small muted" style="margin-top:12px">Semaine : machine à la pause · dîner = plat du dimanche · reset de 15 min le soir.</p>'}` });
  h += UI.card({ kicker: 'Repas de la semaine', title: m.picks.length ? `${m.picks.length} plat${m.picks.length > 1 ? 's' : ''} prévu${m.picks.length > 1 ? 's' : ''}` : 'Choisis 2 ou 3 plats',
    body: RECIPES.map((r, i) => `<div class="item"><button class="check ${m.picks.includes(i) ? 'on' : ''}" data-act="mealPick" data-id="${i}" style="--c:var(--p4)">${m.picks.includes(i) ? '✓' : ''}</button><div class="what"><b>${esc(r.t)}</b><span class="small muted">${r.min} min</span></div></div>`).join('') });
  const list = mealList();
  if (list.length) h += UI.card({ title: 'Liste de courses', body: list.map(it => `<div class="item ${m.list.includes(it) ? 'done' : ''}">${UI.check(m.list.includes(it), 'shopToggle', esc(it), 'var(--p4)')}<div class="what"><b>${esc(it)}</b></div></div>`).join('') });
  return h;
};
function mealList() { const m = state.meals; return [...new Set(m.picks.flatMap(i => RECIPES[i]?.ing || []))]; }
function resetSkipped() {
  let n = 0; for (let k = 1; k <= 3; k++) { const d = state.days[addDays(today(), -k)]; const b = d?.blocks.find(x => x.t.startsWith('Reset maison')); if (b && !b.done) n++; }
  return n;
}
Object.assign(ACTIONS, {
  mealPick(el) { const m = state.meals, i = +el.dataset.id; m.picks = m.picks.includes(i) ? m.picks.filter(x => x !== i) : [...m.picks, i]; save(); render(); },
  shopToggle(el) { const m = state.meals, it = el.dataset.id; m.list = m.list.includes(it) ? m.list.filter(x => x !== it) : [...m.list, it]; save(); render(); },
});

/* ---------- Revue du dimanche (une question par écran) ---------- */
function weekReport() {
  const ws = state.ui.reviewWeek || weekStart(today()), days = [...Array(7)].map((_, k) => addDays(ws, k)).filter(ds => ds <= today());
  const byPillar = {}, byGoal = {}; let held = 0, total = 0, prio = 0, unused = 0; const unusedSlots = {};
  for (const ds of days) { const d = state.days[ds]; if (!d) continue;
    for (const b of d.blocks) { const dur = b.e - b.s;
      if (b.done && b.p) { byPillar[b.p] = (byPillar[b.p] || 0) + dur; const g = b.slot && d.prio[b.p] ? d.prio[b.p].goal : b.g; if (g) byGoal[g] = (byGoal[g] || 0) + dur; }
      if (FLEX_KINDS.includes(b.k) && b.k !== 'buffer') { total++; if (b.done) held++; else { unused += dur; const slot = m2hm(b.s); unusedSlots[slot] = (unusedSlots[slot] || 0) + dur; } } }
    prio += PILLARS.filter(p => d.prio[p.id]?.done).length; }
  for (const t of state.tasks) if (t.actual && t.doneAt >= ws && t.doneAt < addDays(ws, 7)) byGoal[t.goal] = (byGoal[t.goal] || 0) + t.actual;
  const tasksDone = state.tasks.filter(t => t.done && t.doneAt >= ws && t.doneAt < addDays(ws, 7));
  const pats = {}; for (const ds of days) for (const p of detectPatterns(ds)) pats[p.cat] = (pats[p.cat] || 0) + 1;
  const topPat = Object.entries(pats).sort((a, b) => b[1] - a[1])[0];
  const whyNot = {}; for (const ds of days) for (const p of Object.values(state.days[ds]?.prio || {})) if (!p.done) for (const r of p.why || []) whyNot[r] = (whyNot[r] || 0) + 1;
  const topWhy = Object.entries(whyNot).sort((a, b) => b[1] - a[1]).slice(0, 2);
  const pushed = state.tasks.filter(t => (t.postponed || 0) >= 2).sort((a, b) => b.postponed - a.postponed)[0];
  const sleeps = days.map(ds => state.days[ds]).filter(d => d?.sleepH);
  const est = state.tasks.filter(t => t.actual && t.est && t.doneAt >= ws);
  return { topWhy, ws, days, byPillar, byGoal, held, total, prio, unused, unusedSlot: Object.entries(unusedSlots).sort((a, b) => b[1] - a[1])[0], tasksDone, topPat, pushed,
    sleepAvg: sleeps.length ? sleeps.reduce((s, d) => s + d.sleepH, 0) / sleeps.length : null,
    bedAvg: sleeps.filter(d => d.sleepBed).length ? m2hm(Math.round(sleeps.filter(d => d.sleepBed).reduce((s, d) => s + ((hm2m(d.sleepBed) + 720) % 1440), 0) / sleeps.filter(d => d.sleepBed).length) - 720) : null,
    estGap: est.length ? Math.round(est.reduce((s, t) => s + t.actual / t.est, 0) / est.length * 100) : null };
}
MORE_VIEWS.revue = () => {
  const r = weekReport(), step = state.ui.reviewStep || 0, rev = (state.reviews ||= {})[r.ws] ||= { moves: ['', '', ''], intention: '', best: '', why: '' };
  const nav = (last) => `<div class="row" style="margin-top:24px">${step > 0 ? UI.btn('‹', 'revStep', 'secondary', 'data-id="-1"') : ''}${last ? UI.btn('Terminer', 'revDone', 'primary', 'style="flex:1"') : UI.btn('Suivant', 'revStep', 'primary', 'data-id="1" style="flex:1"')}</div>`;
  const maxP = Math.max(1, ...Object.values(r.byPillar));
  const order = state.profile.priorityOrder || [], topGoal = Object.entries(r.byGoal).sort((a, b) => b[1] - a[1])[0];
  const sky = [...Array(7)].map((_, k) => skyOf(addDays(r.ws, 7 + k))).find(s => ['Nouvelle lune', 'Pleine lune'].includes(s.phase[0]));
  const screens = [
    ['Ce qui a avancé', `<p class="kpi">${r.prio} priorités</p><p class="muted">${r.tasksDone.length} tâches faites · ${r.total ? Math.round(r.held / r.total * 100) : 0} % des blocs tenus.</p>`],
    ['La vérité de la semaine', (r.topPat ? `<p>${esc(TRUTHS[r.topPat[0]][0][0])}</p><p class="small muted">Schéma le plus fréquent : ${r.topPat[0]}.${r.pushed ? ` Tâche la plus repoussée : « ${esc(r.pushed.title)} » (${r.pushed.postponed} fois).` : ''}</p>` : '<p>Pas de schéma frein détecté cette semaine. Continue exactement comme ça.</p>') + (r.topWhy.length ? `<p class="small">Ce que tu as noté le plus quand ce n'était pas fait : <b>${r.topWhy.map(([w, n]) => `${esc(w)} (${n})`).join(', ')}</b>.</p>` : '')],
    ['Heures investies', `${PILLARS.map(p => `<div style="margin-bottom:12px"><div class="row between small"><span>${p.emoji} ${p.name}</span><span class="num muted">${fmtDur(r.byPillar[p.id] || 0)}</span></div>${UI.gauge((r.byPillar[p.id] || 0) / maxP * 100, p.color)}</div>`).join('')}<p class="small muted">Temps disponible non utilisé : ${fmtDur(r.unused)}${r.unusedSlot ? `, surtout vers ${r.unusedSlot[0]}` : ''}.${r.estGap ? ` Tes tâches ont pris ${r.estGap} % du temps estimé.` : ''}</p>`],
    ['Le temps vs l\'importance', `<p>Le plus de temps : <b>${topGoal ? esc(goal(topGoal[0]).name) : '—'}</b>${topGoal ? ` (${fmtDur(topGoal[1])})` : ''}.</p><p>Le plus important : <b>${esc(goal(order[0] || 'emploi').name)}</b>.</p><p class="small muted">${topGoal && topGoal[0] !== order[0] ? 'Écart à corriger la semaine prochaine.' : 'Aligné. Bravo.'}</p>`],
    ['Réseaux', `<p class="kpi">${state.content.videos.filter(v => v.stage === 'publiee' && (v.pubAt || '') >= r.ws).length} vidéos</p><label class="field"><span>Quelle vidéo a le mieux marché ?</span><input data-rev="best" value="${esc(rev.best)}"></label><label class="field"><span>Pourquoi, selon toi ? (refais-en 2 dans ce style)</span><input data-rev="why" value="${esc(rev.why)}"></label>`],
    ['Sommeil', `<p class="kpi">${r.sleepAvg ? r.sleepAvg.toFixed(1).replace('.', ',') + ' h' : '—'}</p><p class="muted">Lever ${state.settings.wake.wk} · coucher moyen ${r.bedAvg || '—'}.</p>`],
    ['Tes 3 big moves', `<p class="small muted">Trois maximum. Ce qui changerait vraiment la semaine.</p>${[0, 1, 2].map(i => `<label class="field"><span>Big move ${i + 1}</span><input data-rev="moves.${i}" value="${esc(rev.moves[i])}"></label>`).join('')}`],
    ['Ton intention', `${sky ? `<p class="small muted">Le ciel de la semaine : ${sky.phase[1]} ${sky.phase[0]}. ${sky.phase[2]}</p>` : ''}<label class="field"><span>Une phrase d'intention</span><input data-rev="intention" value="${esc(rev.intention)}"></label>`],
  ];
  const [title, body] = screens[Math.min(step, screens.length - 1)];
  return UI.pageHead('Revue du dimanche', `${step + 1}/${screens.length} · 5 minutes`) + UI.card({ cls: 'hero', title, body: body + nav(step >= screens.length - 1) });
};
document.addEventListener('input', e => { const k = e.target.dataset?.rev; if (!k) return; const rev = state.reviews[weekReport().ws]; if (k.startsWith('moves.')) rev.moves[+k.split('.')[1]] = e.target.value; else rev[k] = e.target.value; save(); });
Object.assign(ACTIONS, {
  revStep(el) { state.ui.reviewStep = Math.max(0, (state.ui.reviewStep || 0) + +el.dataset.id); save(); render(); scrollTo(0, 0); },
  revDone() { const rev = state.reviews[weekReport().ws];
    for (const mv of rev.moves.filter(Boolean)) if (!state.tasks.some(t => t.title === mv)) state.tasks.push({ id: uid(), title: mv, goal: 'perso', date: null, est: 25, steps: [], done: false, created: today(), bigMove: true });
    state.ui.reviewStep = 0; state.ui.sub = null; save(); render(); toast('Revue faite. Tes big moves sont dans tes objectifs.'); },
});

/* ---------- Frameworks ---------- */
MORE_VIEWS.frameworks = () => UI.pageHead('Frameworks', 'Une idée par fiche, appliquée à toi.') +
  FRAMEWORKS.map(f => UI.fold({ id: `fw-${f.id}`, open: false, title: f.t, body: `<p>${esc(f.idea)}</p><p class="small"><b>Pour toi aujourd'hui :</b> ${esc(f.apply())}</p>` })).join('');

/* ---------- Réglages ---------- */
MORE_VIEWS.reglages = () => {
  const st = state.settings, p = state.profile;
  const sw = (k, l, on) => `<label class="switch"><span>${l}</span><input type="checkbox" class="toggle" data-act="setToggle" data-id="${k}" ${on ? 'checked' : ''}></label>`;
  return UI.pageHead('Réglages', '') +
    UI.card({ title: 'Moi', body: `${UI.btn('Prénom et thème astral', 'profileSheet', 'secondary', 'style="width:100%"')}` }) +
    UI.card({ title: 'Horaires & modèles', body: `<p class="small muted">Lever ${st.wake.wk} / ${st.wake.we} · coucher ${st.bed} · ${esc(st.work.label)} ${st.work.start}–${st.work.end}</p><div class="stack">${UI.btn('Mes horaires', 'hoursSheet', 'secondary', 'style="width:100%"')}${UI.btn('Mes modèles de journée', 'gotoTemplates', 'secondary', 'style="width:100%"')}</div>` }) +
    UI.card({ title: 'Affichage', body: `<div class="seg">${[['auto', 'Auto'], ['light', 'Clair'], ['dark', 'Sombre']].map(([k, l]) => `<button class="${st.theme === k ? 'on' : ''}" data-act="theme" data-id="${k}">${l}</button>`).join('')}</div>${sw('showBible', 'Verset du jour', st.showBible)}${sw('showNeuro', 'Anecdote neurosciences', st.showNeuro)}${sw('showCulture', 'Point culture du jour', st.showCulture !== false)}${sw('liveNews', 'Actus du jour en ligne (Wikipédia, facultatif)', !!st.liveNews)}` }) +
    UI.card({ title: 'Rappels', body: `${sw('blockAlerts', 'Ordres de mission (5 min avant chaque bloc)', st.blockAlerts !== false)}${sw('backupReminder', 'Rappel de sauvegarde le dimanche', st.backupReminder)}<div class="stack" style="margin-top:8px">${UI.btn('Activer les notifications', 'enableNotif', 'secondary', 'style="width:100%"')}${UI.btn('📅 Exporter ma semaine', 'ics', 'secondary', 'data-id="week" style="width:100%"')}</div>` }) +
    UI.card({ title: 'Mes comptes réseaux', body: accounts().map(a => `<div class="item"><div class="what"><b>${esc(a.name)}</b><span class="small muted">${esc(a.product || '')}</span></div></div>`).join('') + UI.btn('Modifier mes comptes', 'accountsSheet', 'secondary', 'style="width:100%; margin-top:8px"') });
};
Object.assign(ACTIONS, {
  setToggle(el) { state.settings[el.dataset.id] = el.checked; save(); },
  theme(el) { state.settings.theme = el.dataset.id; save(); render(); },
  gotoTemplates() { state.ui.tab = 'planning'; state.ui.planSeg = 'modeles'; state.ui.sub = null; save(); render(); },
  profileSheet() {
    const p = state.profile, sel = (n, v) => `<select name="${n}"><option value="">—</option>${SIGNS.map(s => `<option ${s === v ? 'selected' : ''}>${s}</option>`).join('')}</select>`;
    openSheet(`<form><h2>Moi</h2><label class="field"><span>Prénom</span><input name="name" value="${esc(p.name)}"></label>
      <div class="grid3"><label class="field"><span>☉ Soleil</span>${sel('soleil', p.chart.soleil)}</label><label class="field"><span>☽ Lune</span>${sel('lune', p.chart.lune)}</label><label class="field"><span>↑ Ascendant</span>${sel('asc', p.chart.asc)}</label></div>
      <label class="field"><span>Ma phrase d'ancrage</span><input name="anchor" value="${esc(p.anchor)}"></label>
      <p class="small muted">${p.natal ? 'Thème natal complet enregistré sur cet appareil : les transits du jour sont calculés.' : 'Pour les transits précis, ouvre ton lien personnel.'}</p>${sheetActions('')}</form>`, fd => {
      Object.assign(p, { name: fd.get('name').trim(), anchor: fd.get('anchor').trim() }); Object.assign(p.chart, { soleil: fd.get('soleil'), lune: fd.get('lune'), asc: fd.get('asc') }); save(); render(); });
  },
  accountsSheet() {
    const list = accounts();
    openSheet(`<form><h2>Mes comptes</h2>${list.map((a, i) => `<div class="grid2"><label class="field"><span>Compte ${i + 1}</span><input name="n${i}" value="${esc(a.name)}"></label><label class="field"><span>Produit</span><input name="p${i}" value="${esc(a.product || '')}"></label></div>`).join('')}
      <div class="grid2"><label class="field"><span>Nouveau compte</span><input name="nn"></label><label class="field"><span>Produit</span><input name="np"></label></div>${sheetActions('')}</form>`, fd => {
      const out = list.map((a, i) => ({ ...a, name: fd.get('n' + i).trim() || a.name, product: fd.get('p' + i).trim() }));
      if (fd.get('nn').trim()) out.push({ id: uid(), name: fd.get('nn').trim(), product: fd.get('np').trim() });
      state.profile.accounts = out; save(); render(); });
  },
});

/* ---------- Sauvegarde ---------- */
MORE_VIEWS.sauvegarde = () => UI.pageHead('Sauvegarde', 'Tes données restent sur cet appareil uniquement.') +
  UI.card({ body: `<p class="small muted" style="margin-top:0">Sauvegarde chaque dimanche, et pour passer de l'iPhone au Mac. Le fichier contient tes données personnelles : garde-le pour toi.</p>
    <p class="small">${state.settings.lastBackup ? `Dernière sauvegarde : ${relDay(state.settings.lastBackup)}.` : 'Aucune sauvegarde pour l\'instant.'}</p>
    <div class="stack">${UI.btn('Sauvegarder', 'backup', 'primary', 'style="width:100%"')}<label class="btn btn-secondary" style="width:100%">Restaurer un fichier<input type="file" accept=".json,application/json" data-restore hidden></label></div>` })
  + UI.card({ cls: 'quiet', body: `<p class="small" style="margin:0">Version installée : <b>${APP_VERSION}</b></p>` }) + UI.card({ title: 'Copies automatiques', body: `<p class="small muted" style="margin-top:0">Chaque jour, l'appli garde une copie de tes données sur ton téléphone (les 10 dernières). Si quelque chose disparaît, reviens à une copie.</p>
    ${snapshots().slice().reverse().map((x, i, arr) => `<div class="item"><div class="what"><b>${relDay(x.d).replace(/^./, c => c.toUpperCase())} · ${x.at}</b><span class="small muted">${x.r === 'auto' ? 'Copie du jour' : x.r === 'avant-lien' ? 'Avant l\'installation du lien' : 'Avant une restauration'}</span></div>${UI.btn('Revenir', 'snapAsk', 'secondary', `data-id="${arr.length - 1 - i}" style="min-height:40px; padding:0 12px; font-size:13px"`)}</div>`).join('') || UI.empty('Première copie demain matin.')}` })
  + UI.card({ cls: 'quiet', body: `<p class="small" style="margin:0"><b>Pour garder tes données sur iPhone :</b> ne supprime jamais l'icône de l'écran d'accueil. Pour une mise à jour, ferme l'appli (glisse-la vers le haut) puis rouvre-la. Supprimer l'icône efface ses données : c'est une règle d'Apple.</p>` });
Object.assign(ACTIONS, {
  snapAsk(el) { const x = snapshots()[+el.dataset.id]; if (!x) return;
    openSheet(`<h2>Revenir à la copie de ${relDay(x.d)} (${x.at}) ?</h2><p class="muted small">Tes données actuelles sont gardées dans une copie, tu pourras y revenir.</p>
      <div class="row" style="margin-top:16px">${UI.btn('Annuler', 'close', 'secondary', 'style="flex:1"')}${UI.btn('Revenir', 'snapGo', 'primary', `data-id="${el.dataset.id}" style="flex:1"`)}</div>`); },
  snapGo(el) { const x = snapshots()[+el.dataset.id]; if (!x) return;
    snapshot('avant-retour', true); state = upgrade(JSON.parse(x.data)); save(); closeSheet(); render(); toast('Copie restaurée.'); },
  backup() { state.settings.lastBackup = today(); save(); downloadBlob(new Blob([JSON.stringify(state)], { type: 'application/json' }), `ma-journee-${today()}.json`); },
});
document.addEventListener('change', e => {
  if (!e.target.matches('[data-restore]')) return; const f = e.target.files[0]; if (!f) return;
  f.text().then(txt => { try { const s = JSON.parse(txt); if (!s.tasks) throw 0; snapshot('avant-retour', true); state = upgrade(s.v === 2 ? s : migrateV1(s)); save(); render(); toast('Sauvegarde restaurée.'); } catch { toast('Fichier non reconnu.'); } });
});
