'use strict';
/* =========================================================
   To-do générale : tout ce qui passe par la tête, géré par jour,
   semaine, mois ou « plus tard ». Je propose ensuite de ranger
   chaque tâche dans le bon objectif (un tap, ou tout d'un coup).
   Données : state.tasks avec goal 'general'. Quand : t.date (jour)
   ou t.due = { k: 'week' | 'month', v: lundi | 'AAAA-MM' }.
   Rien de personnel ici : les noms de projets viennent des noms
   d'objectifs enregistrés sur l'appareil.
   ========================================================= */
const GEN = 'general';
const GTABS = [['jour', 'Aujourd\'hui'], ['semaine', 'Semaine'], ['mois', 'Mois'], ['plus', 'Plus tard']];
const GTAB_WHEN = { jour: 'today', semaine: 'week', mois: 'month', plus: 'later' };
const ymOf = ds => ds.slice(0, 7);
const nextMonthYm = () => { const d = parseD(today()); d.setMonth(d.getMonth() + 1, 1); return ymOf(iso(d)); };
const gnorm = s => (s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/* Dans quelle colonne tombe une tâche ? */
function bucketOf(t) {
  const ws = weekStart(today()), we = addDays(ws, 7), ym = ymOf(today());
  if (t.date) return t.date === today() ? 'jour' : (t.date >= ws && t.date < we) ? 'semaine' : ymOf(t.date) === ym ? 'mois' : 'plus';
  if (t.due?.k === 'week') return t.due.v <= ws ? 'semaine' : ymOf(t.due.v) === ym ? 'mois' : 'plus';
  if (t.due?.k === 'month') return t.due.v <= ym ? 'mois' : 'plus';
  return 'plus';
}
const genOpen = () => state.tasks.filter(t => t.goal === GEN && !t.done);
const whenLabel = t => t.date ? relDay(t.date) : t.due?.k === 'week' ? (t.due.v <= weekStart(today()) ? 'Cette semaine' : 'Semaine prochaine') : t.due?.k === 'month' ? (t.due.v <= ymOf(today()) ? 'Ce mois-ci' : 'Mois prochain') : '';
function applyWhen(t, when, dateStr) {
  const ws = weekStart(today()); t.date = null; t.due = null;
  if (when === 'today') t.date = today(); else if (when === 'tomorrow') t.date = addDays(today(), 1); else if (when === 'date' && dateStr) t.date = dateStr;
  else if (when === 'week') t.due = { k: 'week', v: ws }; else if (when === 'nextweek') t.due = { k: 'week', v: addDays(ws, 7) };
  else if (when === 'month') t.due = { k: 'month', v: ymOf(today()) }; else if (when === 'nextmonth') t.due = { k: 'month', v: nextMonthYm() };
}
function whenOf(t) {
  if (t.date) return t.date === today() ? 'today' : t.date === addDays(today(), 1) ? 'tomorrow' : 'date';
  if (t.due?.k === 'week') return t.due.v <= weekStart(today()) ? 'week' : 'nextweek';
  if (t.due?.k === 'month') return t.due.v <= ymOf(today()) ? 'month' : 'nextmonth';
  return 'later';
}

/* Quel objectif correspond le mieux ? Mots-clés génériques + mots des noms d'objectifs de l'appareil. */
const KEYWORDS = {
  emploi: ['candidature', 'postuler', 'cv', 'lettre de motivation', 'linkedin', 'entretien', 'offre d', 'recruteur', 'france travail', 'pole emploi', 'indeed', 'relancer', 'recrut'],
  ebook: ['ebook', 'page de vente', 'couverture', 'prestataire'],
  promo: ['tiktok', 'video', 'filmer', 'tourner', 'tournage', 'publier', 'script', 'montage', 'reseaux', 'instagram', 'reel', 'commentaire', 'abonnes'],
  marque: ['cosmetique', 'marque', 'packaging', 'fournisseur', 'formule', 'logo'],
  budget: ['budget', 'facture', 'banque', 'impot', 'assurance', 'payer', 'paiement', 'loyer', 'epargne', 'comptab', 'depense', 'abonnement', 'remboursement', 'voiture'],
  immo: ['immobilier', 'appartement', 'notaire', 'visite', 'credit', 'apport', 'courtier', 'pret immo'],
  sport: ['sport', 'salle', 'courir', 'running', 'seance', 'yoga', 'entrainement', 'pilates', 'muscu', 'natation', 'velo'],
  forme: ['poids', 'regime', 'alimentation', 'calories', 'nutrition', 'perdre'],
  sante: ['rdv', 'rendez-vous', 'medecin', 'dentiste', 'docteur', 'pharmacie', 'prise de sang', 'ordonnance', 'gyneco', 'kine', 'dermato', 'ophtalmo', 'mutuelle', 'secu'],
  lecture: ['lire', 'lecture', 'livre', 'chapitre', 'pages'],
  ia: ['chatgpt', 'claude', 'prompt', 'intelligence artificielle', 'automatis'],
  beaute: ['masque', 'massage', 'peau', 'skincare', 'gommage', 'creme', 'serum', 'visage'],
  soin: ['ongles', 'manucure', 'coiffeur', 'coiffure', 'epilation', 'bain', 'spa', 'detente'],
  culture: ['expo', 'musee', 'cinema', 'film', 'concert', 'theatre', 'documentaire', 'serie'],
  sorties: ['sortie', 'resto', 'restaurant', 'amis', 'brunch', 'balade', 'anniversaire', 'soiree'],
  zen: ['mediter', 'meditation', 'respiration', 'gratitude'],
  journal: ['journal', 'bilan'],
  devperso: ['developpement perso', 'podcast', 'formation', 'apprendre'],
  perso: ['menage', 'courses', 'linge', 'rangement', 'lessive', 'ranger', 'cuisine', 'vaisselle', 'poubelle', 'colis'],
};
const STOP = new Set(['mon', 'ma', 'mes', 'ton', 'les', 'des', 'une', 'pour', 'avec', 'dans', 'sur', 'projet', 'perso', 'maison', 'general', 'objectif']);
const nameWords = gid => gnorm(goal(gid).name).split(/[^a-z0-9]+/).filter(w => w.length >= 4 && !STOP.has(w));
function suggestGoal(title) {
  const words = gnorm(title).split(/[^a-z0-9]+/).filter(Boolean), s = ' ' + words.join(' ') + ' ';
  let best = null, top = 0, tie = false;
  for (const g of state.goals) {
    if (g.id === GEN) continue;
    let n = (KEYWORDS[g.id] || []).filter(w => (w.length <= 3 ? s.includes(' ' + w + ' ') : s.includes(w))).length;
    n += 2 * nameWords(g.id).filter(w => words.some(x => x === w || (x.length > 4 && w.startsWith(x)))).length;
    if (n > top) { top = n; best = g.id; tie = false; } else if (n && n === top) tie = true;
  }
  return !tie && best ? best : null;
}

/* ---------- Page ---------- */
function gRow(t) {
  const sg = !t.done && suggestGoal(t.title), g = sg && goal(sg);
  const chip = t.done ? '' : g ? `<button class="chip" data-act="gFile" data-id="${t.id}" data-g="${sg}" style="margin-top:8px; min-height:36px; font-size:13px; max-width:100%">Ranger dans ${g.emoji} ${esc(g.name.length > 20 ? g.name.slice(0, 19) + '…' : g.name)} →</button>` : `<button class="chip" data-act="gPick" data-id="${t.id}" style="margin-top:8px; min-height:36px; font-size:13px">Classer…</button>`;
  return `<div class="item ${t.done ? 'done' : ''}" style="align-items:flex-start; padding:12px 0">${UI.check(t.done, 'taskToggle', t.id, 'var(--gold)')}
    <div class="what"><div data-act="gEdit" data-id="${t.id}" role="button"><b>${esc(t.title)}</b><span class="small muted">${[whenLabel(t), t.est ? t.est + ' min' : ''].filter(Boolean).join(' · ')}${t.note ? ' · 📝 ' + esc(t.note) : ''}</span></div>${chip}</div></div>`;
}
function gtodoPage() {
  const tab = state.ui.gtab || 'jour', open = genOpen(), counts = Object.fromEntries(GTABS.map(([k]) => [k, open.filter(t => bucketOf(t) === k).length]));
  const list = open.filter(t => bucketOf(t) === tab).sort((a, b) => (a.date || '9').localeCompare(b.date || '9') || (a.created || '').localeCompare(b.created || ''));
  let h = `<button class="btn btn-quiet" data-act="back" style="margin-left:-12px">‹ Objectifs</button>`;
  h += UI.pageHead('To-do générale', 'Vide ta tête ici. Je t\'aide à ranger après.');
  h += `<div class="seg">${GTABS.map(([k, l]) => `<button class="${tab === k ? 'on' : ''}" data-act="gTab" data-id="${k}">${l}${counts[k] ? ` · ${counts[k]}` : ''}</button>`).join('')}</div>`;
  const ph = { jour: 'Ajouter pour aujourd\'hui…', semaine: 'Ajouter pour cette semaine…', mois: 'Ajouter pour ce mois-ci…', plus: 'Ajouter pour plus tard…' }[tab];
  h += `<form class="inline-add" data-form="gtodo" style="margin-bottom:16px"><input placeholder="${ph}" enterkeyhint="done" autocomplete="off"><button class="btn btn-primary" aria-label="Ajouter">+</button></form>`;
  h += `<section class="card" style="padding:8px 20px">${list.length ? list.map(gRow).join('') : UI.empty(tab === 'jour' ? 'Rien pour aujourd\'hui. Ajoute ce qui te passe par la tête.' : 'Rien ici.')}</section>`;
  const sug = open.filter(t => suggestGoal(t.title)).length;
  if (sug) h += `<div style="margin-bottom:16px">${UI.btn(`✨ Classer pour moi · ${sug}`, 'gAuto', 'secondary', 'style="width:100%"')}</div>`;
  const done = state.tasks.filter(t => t.goal === GEN && t.done).sort((a, b) => (b.doneAt || '').localeCompare(a.doneAt || '')).slice(0, 30);
  if (done.length) h += UI.fold({ id: 'gdone', open: false, title: `Faites · ${done.length}`, body: done.map(gRow).join('') });
  return h;
}
FORMS.gtodo = (f, v) => {
  const t = { id: uid(), title: v, goal: GEN, date: null, due: null, time: null, est: estFor(GEN), steps: [], done: false, created: today(), postponed: 0, edits: 0 };
  const tab = state.ui.gtab || 'jour', gd = state.ui.gdate || today();
  if (tab === 'jour' || tab === 'cal') applyWhen(t, 'date', gd); else if (tab === 'semaine') { t.due = { k: 'week', v: weekStart(gd) }; } else applyWhen(t, 'later');
  state.tasks.push(t);
  const sg = suggestGoal(v); toast(sg ? `Ajouté. Ça ressemble à « ${goal(sg).name} » : tu peux le ranger.` : 'Ajouté.');
};

/* Carte sur l'écran Aujourd'hui */
function gtodayCard() {
  const open = genOpen(), list = open.filter(t => bucketOf(t) === 'jour'), late = open.filter(t => t.date && t.date < today());
  if (!list.length && !late.length) return '';
  return UI.card({ kicker: 'To-do', title: list.length ? `Aujourd'hui · ${list.length}` : 'Rien de prévu aujourd\'hui', body: list.slice(0, 5).map(t => `<div class="item">${UI.check(false, 'taskToggle', t.id, 'var(--gold)')}<div class="what" data-act="gEdit" data-id="${t.id}" role="button"><b>${esc(t.title)}</b></div></div>`).join('') + (late.length ? `<p class="small muted" style="margin:8px 0 0">${late.length} tâche${late.length > 1 ? 's' : ''} à replacer quand tu veux.</p>` : '') + `<div style="margin-top:8px"><button class="btn btn-quiet" data-act="gOpen">Ouvrir ma to-do ›</button></div>` });
}
function gtodoEntryCard() {
  const o = genOpen(), j = o.filter(t => bucketOf(t) === 'jour').length;
  return `<button class="card menu-row" data-act="gOpen" style="width:100%; text-align:left"><span class="ico">📥</span><span class="what"><b style="font-weight:600">To-do</b><div class="small muted">${o.length ? `${o.length} à faire${j ? ` · ${j} aujourd'hui` : ''}` : 'Vide ta tête ici, je range après'}</div></span></button>`;
}

/* ---------- Fiches ---------- */
const goalOptions = cur => `${PILLARS.map(p => `<optgroup label="${p.name}">${state.goals.filter(g => g.pillar === p.id).map(g => `<option value="${g.id}" ${g.id === cur ? 'selected' : ''}>${g.emoji} ${esc(g.name)}</option>`).join('')}</optgroup>`).join('')}<optgroup label="Perso">${state.goals.filter(g => !g.pillar && g.id !== GEN).map(g => `<option value="${g.id}" ${g.id === cur ? 'selected' : ''}>${g.emoji} ${esc(g.name)}</option>`).join('')}</optgroup>`;
function gSheet(t, preset = {}) {
  const isNew = !t; t = t || { title: '', goal: GEN, est: estFor(GEN), date: preset.date || null, due: null };
  const w = isNew ? (preset.date ? 'date' : GTAB_WHEN[state.ui.gtab || 'jour'] || 'later') : whenOf(t);
  const opts = [['today', 'Aujourd\'hui'], ['tomorrow', 'Demain'], ['week', 'Cette semaine'], ['nextweek', 'Semaine prochaine'], ['month', 'Ce mois-ci'], ['nextmonth', 'Mois prochain'], ['later', 'Plus tard'], ['date', 'Un jour précis…']];
  openSheet(`<form><h2>${isNew ? 'Nouvelle tâche' : 'Modifier'}</h2>
    <label class="field"><span>Quoi ?</span><input name="title" required value="${esc(t.title)}"></label>
    <div class="grid2"><label class="field"><span>Quand ?</span><select name="when">${opts.map(([k, l]) => `<option value="${k}" ${k === w ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
    <label class="field"><span>Jour précis</span><input type="date" name="date" value="${t.date || ''}"></label></div>
    <label class="field"><span>Durée</span><select name="est">${[...new Set([...EST_OPTS, t.est || 15])].sort((a, b) => a - b).map(m => `<option value="${m}" ${m === (t.est || 15) ? 'selected' : ''}>${fmtDur(m)}</option>`).join('')}</select></label>
    <label class="field"><span>Ranger dans</span><select name="goal"><option value="${GEN}" selected>📥 Général (je range plus tard)</option>${goalOptions('')}</select></label>
    <label class="field"><span>Ma note</span><textarea name="note">${esc(t.note || '')}</textarea></label>
    ${sheetActions(isNew ? '' : 'task:' + t.id)}</form>`, fd => {
    const data = { title: fd.get('title').trim(), goal: fd.get('goal'), est: +fd.get('est'), note: fd.get('note').trim() };
    if (isNew) { t = { id: uid(), done: false, created: today(), postponed: 0, edits: 0, steps: [] }; state.tasks.push(t); }
    if (data.est !== (t.est || 15)) data.estUser = true;
    Object.assign(t, data); applyWhen(t, fd.get('when'), fd.get('date'));
    save(); render(); toast(data.goal === GEN ? (isNew ? 'Ajouté.' : 'Enregistré.') : `Rangé dans ${goal(data.goal).name}.`);
  });
}
function gPickSheet(t) {
  openSheet(`<div class="card-kicker">Classer</div><h2>${esc(t.title)}</h2>
    ${PILLARS.map(p => `<div class="card-kicker" style="margin:16px 0 4px">${p.emoji} ${p.name}</div><div class="opts">${state.goals.filter(g => g.pillar === p.id).map(g => `<button class="chip" data-act="gFile" data-id="${t.id}" data-g="${g.id}">${g.emoji} ${esc(g.name)}</button>`).join('')}</div>`).join('')}
    <div class="card-kicker" style="margin:16px 0 4px">🏠 Perso</div><div class="opts">${state.goals.filter(g => !g.pillar && g.id !== GEN).map(g => `<button class="chip" data-act="gFile" data-id="${t.id}" data-g="${g.id}">${g.emoji} ${esc(g.name)}</button>`).join('')}</div>`);
}
function gAutoSheet() {
  const rows = genOpen().map(t => [t, suggestGoal(t.title)]).filter(r => r[1]);
  const sel = (id, cur) => `<select name="g_${id}"><option value="">Laisser en général</option>${goalOptions(cur)}</select>`;
  openSheet(`<form><h2>Je range pour toi</h2><p class="muted small">Vérifie, change si besoin, puis valide. Rien ne bouge avant.</p>
    ${rows.map(([t, g]) => `<label class="field"><span>${esc(t.title)}</span>${sel(t.id, g)}</label>`).join('')}
    ${sheetActions('', 'Ranger')}</form>`, fd => {
    let n = 0; for (const [t] of rows) { const g = fd.get('g_' + t.id); if (g) { t.goal = g; n++; } }
    save(); render(); toast(n ? `${n} tâche${n > 1 ? 's rangées' : ' rangée'}.` : 'Rien changé.');
  });
}

Object.assign(ACTIONS, {
  gOpen() { state.ui.tab = 'todo'; state.ui.sub = null; state.ui.gtab = 'jour'; state.ui.gdate = today(); save(); render(); scrollTo(0, 0); },
  gTab(el) { state.ui.gtab = el.dataset.id; save(); render(); },
  gEdit(el) { const t = state.tasks.find(x => x.id === el.dataset.id); if (t) t.goal === GEN ? gSheet(t) : taskSheet(t); },
  gPick(el) { const t = state.tasks.find(x => x.id === el.dataset.id); if (t) gPickSheet(t); },
  gFile(el) { const t = state.tasks.find(x => x.id === el.dataset.id); if (!t) return; t.goal = el.dataset.g; if (!t.estUser) t.est = Math.max(t.est || 0, estFor(t.goal)); save(); closeSheet(); render(); toast(`Rangé dans ${goal(t.goal).name}.`); },
  gAuto() { gAutoSheet(); },
});
