'use strict';
/* =========================================================
   Moteur de journée : modèles, blocs minutés, 5 priorités,
   capacité, décalage. Les heures sont calculées à partir des
   réglages (lever, travail, coucher) : changer le lever recale tout.
   ========================================================= */

/* Un bloc de modèle : a = ancre (wake | lunch | workEnd | bed | abs | fill), o = décalage, d = durée
   k = type, p = pilier, g = objectif, slot = porte la priorité du pilier */
const B = (a, o, d, t, k, p = null, g = null, slot = false) => ({ a, o, d, t, k, p, g, slot });
const DEFAULT_TEMPLATES = {
  semaine: { name: 'Lun · Mer · Ven', days: [1, 3, 5], blocks: [
    B('wake', 0, 10, 'Réveil · eau · respiration, sans téléphone', 'routine', 'p1', 'zen', true),
    B('wake', 10, 35, 'Sport', 'sport', 'p4', 'sport', true),
    B('wake', 45, 25, 'Douche · soin · coiffure · tenue', 'routine'),
    B('wake', 70, 15, 'Petit-déjeuner + Vérité du jour', 'routine'),
    B('wake', 85, 60, 'Bloc courage : FILMER', 'courage', 'p2', 'promo'),
    B('fill', 0, 0, 'Tampon', 'buffer'),
    B('work', 0, 0, 'Travail', 'work'),
    B('lunch', 0, 30, 'Lancer une machine + déjeuner', 'house'),
    B('lunch', 30, 20, 'Une étape Emploi & Finances', 'slot', 'p3', null, true),
    B('lunch', 50, 10, 'Publier la vidéo du jour', 'promo', 'p2', 'promo'),
    B('work2', 0, 0, 'Travail', 'work'),
    B('workEnd', 0, 15, 'Transition : couper le travail, se changer', 'routine'),
    B('workEnd', 15, 45, 'Bloc Business : montage, scripts, vidéos d\'avance', 'business', 'p2', null, true),
    B('workEnd', 60, 45, 'Dîner + vaisselle', 'house'),
    B('workEnd', 105, 15, 'Engagement : commentaires, messages, idées', 'promo', 'p2', 'promo'),
    B('workEnd', 120, 45, 'Bloc rotation', 'rotation'),
    B('fill', 0, 0, 'Tampon', 'buffer'),
    B('bed', -120, 30, 'Lecture ou IA', 'reading', 'p5', null, true),
    B('bed', -90, 15, 'Clôture : cocher, préparer demain, tenue de sport', 'close'),
    B('bed', -75, 15, 'Reset maison', 'house'),
    B('bed', -60, 60, 'Déconnexion · routine du soir · écrans off', 'sleep'),
  ] },
  marjeu: { name: 'Mar · Jeu', days: [2, 4], same: 'semaine', rotation: 'ebook' },
  samedi: { name: 'Samedi', days: [6], blocks: [
    B('wake', 0, 10, 'Réveil + respiration', 'routine', 'p1', 'zen', true),
    B('wake', 10, 50, 'Sport (50 min)', 'sport', 'p4', 'sport', true),
    B('wake', 60, 45, 'Douche · coiffure · petit-déjeuner', 'routine'),
    B('wake', 105, 180, 'Tournage en série (6 à 9 vidéos)', 'courage', 'p2', 'promo', true),
    B('wake', 285, 135, 'Déjeuner + temps libre', 'free'),
    B('wake', 420, 120, 'Grand ménage + linge', 'house'),
    B('wake', 540, 60, 'Courses (ou commande)', 'house'),
    B('fill', 0, 0, 'Libre · sorties', 'free', 'p5', null, true),
    B('bed', -60, 60, 'Routine du soir', 'sleep'),
  ] },
  dimanche: { name: 'Dimanche', days: [0], blocks: [
    B('wake', 0, 10, 'Réveil + respiration', 'routine', 'p1', 'zen', true),
    B('wake', 10, 50, 'Sport (50 min)', 'sport', 'p4', 'sport', true),
    B('wake', 60, 45, 'Douche · petit-déjeuner', 'routine'),
    B('wake', 105, 180, 'Repos · verset · lecture', 'free', 'p5', 'lecture', true),
    B('wake', 285, 135, 'Préparation des repas de la semaine', 'house'),
    B('wake', 420, 180, 'Sorties · soin de soi · famille', 'free'),
    B('wake', 600, 60, 'Revue stratégique + statistiques', 'review', 'p2', null, true),
    B('fill', 0, 0, 'Préparer la semaine', 'free', 'p3', null, true),
    B('bed', -60, 60, 'Routine du soir', 'sleep'),
  ] },
};
const RESET_CHORES = { 1: 'salle de bain', 2: 'poubelles + frigo', 3: 'aspirateur', 4: 'linge', 5: 'bureau + chambre' };
const ROTATION = ['marque', 'budget', 'immo', 'soin'];
const FLEX_KINDS = ['courage', 'slot', 'business', 'promo', 'rotation', 'reading', 'buffer', 'free', 'review'];

const templates = () => state.templates || DEFAULT_TEMPLATES;
function templateFor(dateStr) {
  const wd = parseD(dateStr).getDay(), T = templates();
  const key = Object.keys(T).find(k => T[k].days.includes(wd)) || 'semaine';
  const t = T[key];
  return { key, ...t, blocks: (t.same ? T[t.same].blocks : t.blocks) };
}
function rotationGoal(dateStr, tpl) {
  if (tpl.rotation) return tpl.rotation;
  const d = parseD(dateStr), wk = Math.floor(dayNum(dateStr) / 7), k = [1, 3, 5].indexOf(d.getDay());
  return ROTATION[(wk * 3 + Math.max(0, k)) % ROTATION.length];
}

/* Calcule les blocs minutés d'une date à partir du modèle et des réglages */
function buildBlocks(dateStr) {
  const st = state.settings, tpl = templateFor(dateStr), wd = parseD(dateStr).getDay();
  const wake = hm2m(isWeekend(dateStr) ? st.wake.we : st.wake.wk), bed = hm2m(st.bed) || 1380;
  const w = st.work, working = w.on && w.days.includes(wd);
  const anchors = { wake, bed, lunch: hm2m(w.lunchStart), lunchEnd: hm2m(w.lunchEnd), workStart: hm2m(w.start), workEnd: working ? hm2m(w.end) : null };
  const out = [];
  tpl.blocks.forEach((b, i) => {
    let s, e;
    if (b.a === 'work') { if (!working) return; s = anchors.workStart; e = anchors.lunch; }
    else if (b.a === 'work2') { if (!working) return; s = anchors.lunchEnd; e = anchors.workEnd; }
    else if (['lunch', 'workEnd'].includes(b.a) && !working) return;
    else if (b.a === 'fill') { s = null; e = null; }
    else if (b.a === 'abs') { s = b.o; e = b.o + b.d; }
    else { s = anchors[b.a] + b.o; e = s + b.d + (wd === 6 && b.k === 'house' && b.t.startsWith('Grand ménage') && dateStr >= today() && typeof resetSkipped === 'function' && resetSkipped() >= 3 ? 30 : 0); }
    out.push({ i, t: b.t, k: b.k, p: b.p, g: b.g, slot: b.slot, s, e, locked: b.k === 'work' });
  });
  // remplit les blocs « fill » entre le précédent et le suivant ; supprime les blocs vides ou qui se chevauchent
  for (let j = 0; j < out.length; j++) if (out[j].s === null) {
    out[j].s = j ? out[j - 1].e : wake; out[j].e = out[j + 1] ? out[j + 1].s : bed;
  }
  const res = [];
  for (const b of out) {
    const prev = res[res.length - 1];
    if (prev && b.s < prev.e) b.s = prev.e;           // jamais de chevauchement
    if (b.e - b.s < 5) continue;
    res.push(b);
  }
  // personnalisation du jour : rotation, reset maison, nom du travail
  const rot = rotationGoal(dateStr, tpl);
  for (const b of res) {
    if (b.k === 'rotation') { b.g = rot; b.p = goal(rot).pillar; b.t = rot === 'ebook' ? `Session ${goal('ebook').name}` : `Rotation : ${goal(rot).name}`; }
    if (b.k === 'house' && b.t === 'Reset maison' && RESET_CHORES[wd]) b.t = `Reset maison : ${RESET_CHORES[wd]}`;
    if (b.k === 'work') b.t = st.work.label || 'Travail';
    if (b.k === 'business' && dateStr >= today() && typeof reserve === 'function' && reserve() <= 2) b.t = 'Bloc tournage : filmer des vidéos d\'avance (réserve basse)';
    b.id = `${dateStr}-${b.i}`;
  }
  return res;
}

/* ---------- Le jour (blocs + priorités) : créé à la première ouverture ---------- */
function day(dateStr, create = true) {
  let d = state.days[dateStr];
  if (!d && create) {
    d = state.days[dateStr] = { blocks: buildBlocks(dateStr).map(b => ({ ...b, done: false })), prio: {}, low: false, sleep: null, closed: false };
    pickPriorities(dateStr);
  }
  return d;
}
function rebuildDay(dateStr) {
  const old = state.days[dateStr]; if (!old) return day(dateStr);
  const prev = Object.fromEntries(old.blocks.map(b => [b.i, b]));
  old.blocks = buildBlocks(dateStr).map(b => { const o = prev[b.i] || {}; return { ...b, done: !!o.done, note: o.note, why: o.why }; });
  return old;
}

/* ---------- Les 5 priorités : une par pilier, l'objectif tourne selon les rythmes et l'oubli ---------- */
function doneCount(gid, from, to) {
  const linked = new Set(); for (const d of Object.values(state.days)) for (const p of Object.values(d.prio || {})) if (p.taskId && p.done) linked.add(p.taskId);
  const tasks = state.tasks.filter(t => t.goal === gid && t.done && t.doneAt >= from && t.doneAt < to && !linked.has(t.id)).length;
  // par jour : la priorité faite compte 1, mais si tu as noté plus (ex. 3 candidatures), c'est ce chiffre qui compte
  const perDay = {};
  for (const [ds, d] of Object.entries(state.days)) if (ds >= from && ds < to) for (const p of Object.values(d.prio || {})) if (p.goal === gid && p.done && !p.fromTask) perDay[ds] = Math.max(perDay[ds] || 0, 1);
  const logs = {}; for (const l of state.logs || []) if (l.goal === gid && l.date >= from && l.date < to) logs[l.date] = (logs[l.date] || 0) + (l.qty || 1);
  for (const [ds, q] of Object.entries(logs)) perDay[ds] = Math.max(perDay[ds] || 0, q);
  return tasks + Object.values(perDay).reduce((s, n) => s + n, 0);
}
function prioDoneCount(gid, from, to) {
  let n = 0; for (const [ds, d] of Object.entries(state.days)) if (ds >= from && ds < to) for (const p of Object.values(d.prio || {})) if (p.goal === gid && p.done && !p.fromTask) n++;
  return n;
}
function lastActionDays(gid) {
  let last = null;
  for (const t of state.tasks) if (t.goal === gid && t.done && t.doneAt && (!last || t.doneAt > last)) last = t.doneAt;
  for (const [ds, d] of Object.entries(state.days)) for (const p of Object.values(d.prio || {})) if (p.goal === gid && p.done && (!last || ds > last)) last = ds;
  return last ? daysBetween(last, today()) : 99;
}
function pickGoal(pid, dateStr, exclude = []) {
  const ws = weekStart(dateStr), elapsed = daysBetween(ws, dateStr) + 1;
  const order = state.profile.priorityOrder || [];
  const cands = state.goals.filter(g => g.pillar === pid && g.target > 0 && !exclude.includes(g.id));
  if (!cands.length) return state.goals.find(g => g.pillar === pid)?.id;
  const score = g => {
    const deficit = g.target * elapsed / 7 - doneCount(g.id, ws, addDays(ws, 7));
    const idx = order.indexOf(g.id), bonus = idx >= 0 ? (order.length - idx) * 0.6 : 0;
    return deficit + bonus + Math.min(lastActionDays(g.id), 7) * 0.15 + (dayHash(dateStr + g.id) % 10) / 100;
  };
  return cands.sort((a, b) => score(b) - score(a))[0].id;
}
function prioTitle(gid, dateStr) {
  const t = state.tasks.filter(x => x.goal === gid && !x.done && (!x.date || x.date === dateStr)).sort((a, b) => (a.date ? 0 : 1) - (b.date ? 0 : 1))[0];
  if (t) return { title: t.title, taskId: t.id };
  const list = SUGGEST[gid] || ['Une petite action (10 min)'];
  return { title: list[dayHash(dateStr + gid) % list.length], taskId: null };
}
function pickPriorities(dateStr) {
  const d = state.days[dateStr];
  for (const p of PILLARS) if (!d.prio[p.id]) { const g = pickGoal(p.id, dateStr); d.prio[p.id] = { goal: g, ...prioTitle(g, dateStr), done: false }; }
}
function swapPriority(dateStr, pid) {
  const d = day(dateStr), cur = d.prio[pid], goals = state.goals.filter(g => g.pillar === pid);
  const i = goals.findIndex(g => g.id === cur.goal), next = goals[(i + 1) % goals.length].id;
  d.prio[pid] = { goal: next, ...prioTitle(next, dateStr), done: false }; save();
}
function setPriorityDone(dateStr, pid, done = true) {
  const d = day(dateStr), p = d.prio[pid]; if (!p) return;
  p.done = done; p.doneAt = done ? nowHM() : null;
  if (p.taskId) { const t = state.tasks.find(x => x.id === p.taskId); if (t) { t.done = done; t.doneAt = done ? dateStr : null; if (done && !t.date) t.date = dateStr; } }
  for (const b of d.blocks) if (b.slot && b.p === pid) b.done = done;
  save();
}
const prioScore = dateStr => { const d = day(dateStr); return PILLARS.filter(p => d.prio[p.id]?.done).length; };

/* ---------- Maintenant / Ensuite ---------- */
function currentBlock(dateStr = today(), m = nowMin()) {
  const d = day(dateStr); return d.blocks.find(b => m >= b.s && m < b.e) || null;
}
function nextBlock(dateStr = today(), m = nowMin()) {
  const d = day(dateStr); return d.blocks.find(b => b.s > m && !b.done && b.k !== 'buffer') || null;
}
const blockLabel = b => {
  const d = state.days[today()];
  if (b.slot && b.p && d?.prio[b.p]) return d.prio[b.p].title;
  return null;
};

/* ---------- Temps du jour et capacité ---------- */
const ADHD_FACTOR = 1.5;
function timeBudget(dateStr) {
  const d = day(dateStr), m = dateStr === today() ? nowMin() : 0;
  const flex = d.blocks.filter(b => FLEX_KINDS.includes(b.k) && !b.done);
  const avail = flex.reduce((s, b) => s + Math.max(0, b.e - Math.max(b.s, m)), 0);
  const tasks = state.tasks.filter(t => t.date === dateStr && !t.done);
  const planned = Math.round(tasks.reduce((s, t) => s + (t.est || 15) * ADHD_FACTOR, 0))
    + PILLARS.filter(p => !d.prio[p.id]?.done && !d.prio[p.id]?.taskId).reduce((s, p) => s + estFor(d.prio[p.id].goal) * ADHD_FACTOR, 0);
  return { avail, planned, margin: avail - planned, over: planned > avail * 0.8 };
}

/* ---------- Je décale : absorbe le retard dans les tampons, puis raccourcit le non prioritaire ---------- */
function shiftFrom(dateStr, blockId, delay) {
  const d = day(dateStr), i = d.blocks.findIndex(b => b.id === blockId); if (i < 0) return 0;
  let end = d.blocks.findIndex((b, j) => j > i && (b.locked || b.k === 'sleep')); if (end < 0) end = d.blocks.length;
  const seg = d.blocks.slice(i, end), limit = end < d.blocks.length ? d.blocks[end].s : (hm2m(state.settings.bed) || 1380);
  seg[0].s += delay; seg[0].e += delay;
  for (let j = 1; j < seg.length; j++) { const dur = seg[j].e - seg[j].s; seg[j].s = seg[j - 1].e; seg[j].e = seg[j].s + dur; }
  let over = seg[seg.length - 1].e - limit;
  const shrink = (pred, min) => { for (const b of seg.slice(1)) { if (over <= 0) break; if (!pred(b)) continue; const can = Math.max(0, b.e - b.s - min); const cut = Math.min(can, over); b.e -= cut; over -= cut; } };
  if (over > 0) { shrink(b => b.k === 'buffer', 0); shrink(b => !b.slot && !['courage'].includes(b.k), 5); shrink(() => true, 5); }
  for (let j = 1; j < seg.length; j++) { const dur = seg[j].e - seg[j].s; seg[j].s = seg[j - 1].e; seg[j].e = seg[j].s + dur; }
  if (seg[seg.length - 1].e > limit) seg[seg.length - 1].e = limit;
  d.blocks = d.blocks.filter(b => b.e - b.s >= 1);
  save(); return delay;
}
