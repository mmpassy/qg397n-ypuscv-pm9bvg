'use strict';
/* =========================================================
   Page principale « Aujourd'hui »
   ========================================================= */
const greet = () => { const h = new Date().getHours(); return h < 5 ? 'Douce nuit' : h < 18 ? 'Bonjour' : 'Bonsoir'; };

/* ---------- Vérité du jour (choisie selon les données récentes) ---------- */
function truthCategory(ds) {
  const sig = detectPatterns(ds);
  if (sig.length) return sig[0].cat;
  const cats = Object.keys(TRUTHS);
  return cats[dayNum(ds) % cats.length];
}
function truthOfDay(ds) {
  const d = day(ds);
  if (d.low) return { cat: 'douce', t: SOFT_TRUTHS[dayNum(ds) % SOFT_TRUTHS.length] };
  if (d.truth) return { cat: d.truth.cat, t: TRUTHS[d.truth.cat][d.truth.i] };
  const cat = truthCategory(ds), seen = (state.seen.truths ||= {})[cat] ||= [];
  if (seen.length >= TRUTHS[cat].length) seen.length = 0;           // catégorie épuisée : on recommence
  const free = TRUTHS[cat].map((_, i) => i).filter(i => !seen.includes(i));
  const i = free[dayHash(ds + cat) % free.length]; seen.push(i);
  d.truth = { cat, i }; save();
  return { cat, t: TRUTHS[cat][i] };
}
/* Détection des schémas (règles simples sur les données locales) — complétée à l'étape 5 */
function detectPatterns(ds) {
  const out = [];
  const pushed = state.tasks.filter(t => !t.done && (t.postponed || 0) >= 3);
  if (pushed.length) out.push({ cat: 'seuil', msg: `« ${pushed[0].title} » a été repoussée ${pushed[0].postponed} fois.`, task: pushed[0] });
  const v = state.content.videos;
  const lastPub = v.filter(x => x.stage === 'publiee' && x.pubAt).map(x => x.pubAt).sort().pop();
  if (v.length && (!lastPub || daysBetween(lastPub, ds) >= 2)) out.push({ cat: 'promotion', msg: lastPub ? `Aucune publication depuis ${daysBetween(lastPub, ds)} jours.` : 'Aucune vidéo publiée pour l\'instant.' });
  const sleeps = Object.entries(state.days).filter(([k, d]) => k <= ds && d.sleepH).sort().slice(-2);
  if (sleeps.length === 2 && sleeps.every(([, d]) => d.sleepH < 7)) out.push({ cat: 'sommeil', msg: 'Moins de 7 h de sommeil deux nuits de suite.' });
  const fronts = new Set(state.tasks.filter(t => t.created === ds).map(t => t.goal));
  if (fronts.size > 3) out.push({ cat: 'dispersion', msg: `Tu as ouvert ${fronts.size} projets différents aujourd'hui.` });
  return out;
}

/* ---------- Ce que montre la carte MAINTENANT ---------- */
function nowCard(ds) {
  const d = day(ds), m = nowMin(), bed = hm2m(state.settings.bed) || 1380;
  if (m >= bed - 90 || m < hm2m(isWeekend(ds) ? state.settings.wake.we : state.settings.wake.wk) - 60) return closingCard(ds);
  const b = currentBlock(ds, m);
  if (!b) return UI.card({ cls: 'hero', kicker: 'Maintenant', title: 'Temps libre', body: `<p class="muted">Rien de prévu sur ce créneau. Respire, ou avance une priorité.</p>` });
  const p = pillar(b.p), left = b.e - m;
  if (b.locked) {
    const nb = nextBlock(ds, b.e - 1);
    return UI.card({ cls: 'hero accent', color: 'var(--line)', kicker: `Maintenant · ${m2hm(b.s)}–${m2hm(b.e)}`, title: esc(b.t),
      body: `<p class="muted">Concentration sur le travail. Rien de perso ici.</p>${nb ? `<p class="small muted">Prochain bloc perso : ${esc(blockLabel(nb) || nb.t)} à ${m2hm(nb.s)}.</p>` : ''}` });
  }
  const pr = b.slot && d.prio[b.p], label = pr ? pr.title : (b.k === 'courage' ? courageLabel() : b.t);
  const task = pr?.taskId ? state.tasks.find(t => t.id === pr.taskId) : null;
  const done = pr ? pr.done : b.done;
  const late = lateBlock(ds, m);
  const steps = task?.steps?.length ? `<ul class="steps">${task.steps.map((s, i) => `<li class="${s.d ? 'done' : ''}">${UI.check(s.d, 'step', `${task.id}:${i}`, p.color)}<span>${esc(s.t)}</span></li>`).join('')}</ul>` : '';
  const addStep = task ? `<form class="inline-add" data-form="addStep" data-id="${task.id}"><input name="s" placeholder="${task.steps?.length ? 'Ajouter une étape (< 10 min)…' : 'Trop gros ? Découpe : première étape…'}" autocomplete="off"><button class="btn btn-secondary" style="min-height:44px">+</button></form>` : '';
  const running = Timer.run && Timer.run.block === b.id;
  const main = done ? `<button class="btn btn-secondary btn-block" disabled>Fait ✓</button>`
    : running ? UI.btn('Fait ✓', 'blockDone', 'primary', `data-id="${b.id}" style="width:100%"`)
    : UI.btn('Je lance', 'launch', 'primary', `data-id="${b.id}" style="width:100%"`);
  return `${late ? UI.card({ cls: 'quiet', body: `<div class="row between"><span>${late.msg}</span>${UI.btn('Je décale', 'shift', 'secondary', `data-id="${late.block.id}" data-min="${late.min}"`)}</div>` }) : ''}
  <section class="card hero accent" style="--c:${p.color}">
    <div class="row between"><div class="card-kicker num">Maintenant · ${m2hm(b.s)}–${m2hm(b.e)}</div>${b.p ? UI.pill(b.p) : ''}</div>
    <h2 class="card-title">${esc(label)}</h2>
    ${label !== b.t ? `<div class="small muted">${esc(b.t)}</div>` : ''}
    <div class="num" style="margin:8px 0 16px; color:var(--gold)">encore ${fmtDur(left)}</div>
    ${d.low ? `<p class="small muted">Journée basse énergie : la version minuscule suffit. Commence par respirer.</p>` : ''}
    <div id="timerBox"></div>
    ${main}${steps}${addStep}
    <div class="row" style="justify-content:space-between; margin-top:8px">
      <button class="btn btn-quiet" data-act="later" data-id="${b.id}">Demain</button>
      <button class="btn btn-quiet" data-act="other" data-id="${b.id}">Autre</button>
      <button class="btn btn-quiet" data-act="shiftAsk" data-id="${b.id}">Je décale</button>
    </div>
  </section>`;
}
function courageLabel() {
  const v = state.content.videos.find(x => x.stage === 'script') || state.content.videos.find(x => x.stage === 'idee');
  return v ? `Filmer : ${v.title}` : 'Filmer une vidéo';
}
/* bloc prioritaire terminé et non coché : proposer de décaler (jamais le mot « retard ») */
function lateBlock(ds, m) {
  if (ds !== today()) return null;
  const d = day(ds);
  const b = d.blocks.find(x => !x.done && (x.slot || ['courage', 'sport'].includes(x.k)) && x.e <= m && m - x.e < 45 && !x.skipped && !x.shiftAsked);
  if (!b) return null;
  const min = Math.min(45, Math.max(5, Math.round((m - b.s) / 5) * 5 - (b.e - b.s) + 15));
  return { block: b, min: 15, msg: `« ${blockLabel(b) || b.t} » n'est pas coché. Je décale de 15 min ?` };
}

/* ---------- Clôture (à partir de 1 h 30 avant le coucher) ---------- */
function closingCard(ds) {
  const d = day(ds), score = prioScore(ds);
  const tracked = d.blocks.filter(b => !['buffer', 'work', 'sleep', 'free', 'routine'].includes(b.k));
  const held = tracked.length ? Math.round(tracked.filter(b => b.done).length / tracked.length * 100) : 0;
  const left = PILLARS.filter(p => !d.prio[p.id]?.done);
  return `<section class="card hero accent" style="--c:var(--gold)">
    <div class="card-kicker">Clôture</div>
    <h2 class="card-title">${score}/5 priorités${held ? ` · ${held} % des blocs tenus` : ''}</h2>
    <p class="muted">${score >= 4 ? 'Journée solide. Tu peux être fière.' : score >= 2 ? 'Tu as avancé. Le reste se replace demain, sans drame.' : 'Journée légère. Demain repart à zéro, en douceur.'}</p>
    ${left.length ? `<div class="stack">${left.map(p => `<div class="item">${UI.check(false, 'prioDone', p.id, p.color)}<div class="what"><b>${esc(d.prio[p.id].title)}</b>${d.prio[p.id].why?.length || d.prio[p.id].note ? `<span class="small muted">📝 ${esc([...(d.prio[p.id].why || []), d.prio[p.id].note].filter(Boolean).join(' · '))}</span>` : UI.pill(p.id)}</div>${UI.btn('Pourquoi ?', 'prioSheet', 'quiet', `data-id="${p.id}" style="min-height:40px; padding:0 10px; font-size:13px"`)}</div>`).join('')}</div>` : ''}
    ${UI.btn(hasNote(d.journal) ? '📝 Ma note de la journée ✓' : '📝 Écrire ma note de la journée', 'dnOpen', 'secondary', `data-id="${ds}" style="width:100%; margin-top:16px"`)}
    ${d.closed ? `<p class="small muted" style="margin-top:16px">Demain est prêt. Écrans off, tu as bien travaillé.</p>` : UI.btn('Préparer demain', 'prepTomorrow', 'primary', 'style="width:100%; margin-top:16px"')}
  </section>`;
}

/* ---------- La page ---------- */
VIEWS.today = () => {
  const ds = today(), d = day(ds), sky = skyOf(ds), name = state.profile.name;
  const low = d.low;
  let h = UI.pageHead(`${greet()}${name ? ' ' + esc(name) : ''}`, `<span style="text-transform:capitalize">${fmtDate(ds)}</span> · ${sky.phase[1]} ${sky.phase[0]}`,
    `<button class="icon-btn ${low ? 'on' : ''}" data-act="lowEnergy" aria-label="Journée basse énergie" title="Journée basse énergie">${low ? '🌙' : '🔋'}</button>`);
  h += nowCard(ds);

  // Question sommeil du matin (une tape, pas de saisie)
  if (!d.sleepH && new Date().getHours() < 13) {
    const opts = ['22:00', '22:30', '23:00', '23:30', '00:00', '00:30', '01:00'];
    h += UI.card({ cls: 'quiet sleep-q', kicker: 'Sommeil', title: 'Tu t\'es endormie vers quelle heure ?',
      body: `<div class="opts">${opts.map(o => `<button class="chip" data-act="sleepAnswer" data-id="${o}">${o.replace(':', 'h')}</button>`).join('')}</div>` });
  }

  // 5 priorités
  const score = prioScore(ds);
  h += `<section class="card"><div class="row between" style="margin-bottom:12px"><h2 class="card-title" style="margin:0">Mes 5 priorités</h2><span class="num muted">${score}/5</span></div>
    <div class="prio-row">${PILLARS.map(p => { const pr = d.prio[p.id]; return `<button class="prio ${pr?.done ? 'done' : ''}" style="--c:${p.color}" data-act="prioSheet" data-id="${p.id}"><span class="dot"><span>${pr?.done ? '✓' : goal(pr?.goal).emoji}</span></span>${p.short}</button>`; }).join('')}</div></section>`;

  h += dayNoteCard(ds);

  // Vérité du jour
  const { cat, t } = truthOfDay(ds), sig = detectPatterns(ds)[0];
  h += UI.fold({ id: `truth-${ds}`, open: foldOpen(`truth-${ds}`, new Date().getHours() < 12), kicker: low ? 'Version douce' : 'Vérité du jour', title: low ? 'Pour aujourd\'hui' : 'Ce que je vois',
    body: `<div class="stack">
      ${sig && !low ? `<p class="small muted">${esc(sig.msg)}</p>` : ''}
      <p><b>🔥</b> ${esc(t[0])}</p><p><b>🎯</b> ${esc(t[1])}</p>
      <div class="row between"><p style="margin:0; flex:1"><b>⏱</b> ${esc(t[2])}</p>${UI.btn('Je lance', 'launchStep', 'secondary', `data-id="${esc(t[2])}"`)}</div>
      <p class="small muted">✨ ${esc(astroTruth(ds, cat))}</p>
      ${state.profile.anchor && (cat === 'seuil' || cat === 'regard' || cat === 'promotion') ? `<p class="quote">« ${esc(state.profile.anchor)} »</p>` : ''}
    </div>` });

  // Ensuite
  const nb = nextBlock(ds);
  if (nb) h += UI.card({ kicker: `Ensuite · ${m2hm(nb.s)}`, title: esc(blockLabel(nb) || nb.t), body: `<div class="row between">${nb.p ? UI.pill(nb.p) : '<span></span>'}<button class="btn btn-quiet" data-act="tab" data-id="planning">Voir toute la journée ›</button></div>` });

  h += gtodayCard();

  // Temps du jour
  const tb = timeBudget(ds);
  const closing = ds === today() && nowMin() >= hm2m(state.settings.bed) - 90;
  if (tb.avail > 0 && !closing) h += `<p class="small muted num" style="text-align:center; margin:0 0 16px">Disponible ${fmtDur(tb.avail)} · Prévu ${fmtDur(tb.planned)} · Marge ${tb.margin >= 0 ? fmtDur(tb.margin) : '0 min'}</p>`;
  if (tb.over && !low && tb.avail > 0 && !closing) h += UI.card({ cls: 'quiet', body: `<div class="row between"><span class="small">Tu as prévu ${fmtDur(tb.planned)} pour ${fmtDur(tb.avail)} disponibles. Qu'est-ce qu'on déplace ?</span>${UI.btn('Alléger', 'lighten', 'secondary')}</div>` });

  // Inspiration
  const st = state.settings;
  const cards = [`<div><div class="card-kicker">✨ Astro</div><p class="quote">${esc(astroInspiration(ds))}</p></div>`];
  if (st.showBible) { const [v, ref] = rotate(BIBLE, ds, 1); cards.push(`<div><div class="card-kicker">📖 Verset</div><p class="quote">« ${esc(v)} »</p><p class="small muted">${esc(ref)} · Louis Segond</p></div>`); }
  if (st.showNeuro) { const [n, src] = rotate(NEURO, ds, 7); cards.push(`<div><div class="card-kicker">🧠 Neurosciences</div><p>${esc(n)}</p><p class="small muted">${esc(src)}</p></div>`); }
  cards.push(`<div><div class="card-kicker">🌱 Développement personnel</div><p class="quote">${esc(rotate(DEVPERSO, ds, 5))}</p></div>`);
  h += UI.fold({ id: 'inspiration', open: foldOpen('inspiration', false), title: 'Inspiration du jour', body: `<div class="carousel">${cards.join('')}</div>` });
  if (typeof strategyTeaser === 'function') h += strategyTeaser();
  if (typeof cultureCard === 'function') h += cultureCard(ds);
  return h;
};

/* ---------- Astro : éclairage personnel ---------- */
const ASTRO_BY_CAT = { perfectionnisme: 'saturne', seuil: 'soleil', regard: 'soleil', promotion: 'lune', dispersion: 'mercure', discipline: 'asc', argent: 'venus', corps: 'mars', emploi: 'asc', sommeil: 'lune', douce: 'lune' };
function astroTruth(ds, cat) {
  const notes = state.profile.astroNotes || [];
  const key = ASTRO_BY_CAT[cat];
  const n = notes.find(x => x.k === key) || null;
  return n ? n.t : astroLine(ds);
}
function astroInspiration(ds) {
  const s = skyOf(ds), base = astroLine(ds);
  const extra = s.phase[0] === 'Nouvelle lune' ? ' Écris une intention ce soir.' : s.phase[0] === 'Pleine lune' ? ' Fais ton bilan ce soir.' : '';
  return base + extra;
}

/* ---------- Actions de la page ---------- */
Object.assign(ACTIONS, {
  lowEnergy() { const d = day(today()); d.low = !d.low; d.truth = null; save(); render(); toast(d.low ? 'Journée basse énergie : version minuscule, ton doux.' : 'Retour au rythme normal.'); },
  launch(el) { const b = day(today()).blocks.find(x => x.id === el.dataset.id); const pr = b.slot && day(today()).prio[b.p];
    Timer.start(pr?.taskId || b.id, Math.min(60, Math.max(5, b.e - nowMin()))); Timer.run.block = b.id; save(); render(); },
  blockDone(el) { markBlock(el.dataset.id, true); },
  launchStep(el) {
    const t = { id: uid(), title: el.dataset.id, goal: 'perso', date: today(), time: null, est: 10, steps: [], done: false, created: today() };
    state.tasks.push(t); Timer.start(t.id, 10); render();
  },
  prioSheet(el) { prioSheet(el.dataset.id); },
  prioDone(el) { setPriorityDone(today(), el.dataset.id, !day(today()).prio[el.dataset.id].done); celebrate(); render(); },
  prioSwap(el) { swapPriority(today(), el.dataset.id); prioSheet(el.dataset.id); render(); },
  prepTomorrow() { const d = day(today()); d.closed = true; const tm = day(addDays(today(), 1)); save(); render();
    const first = tm.blocks.find(b => !['routine', 'buffer'].includes(b.k) || b.slot);
    toast(`Demain : ${first ? `${m2hm(first.s)} ${blockLabel(first) || first.t}` : 'prêt'}. Tenue de sport prête ?`, 5000); },
  step(el) { const [id, i] = el.dataset.id.split(':'); const t = state.tasks.find(x => x.id === id); t.steps[i].d = !t.steps[i].d; save(); haptic();
    if (t.steps.every(s => s.d)) toast('Toutes les étapes sont faites. Coche le bloc.'); render(); },
  later(el) {
    const ds = today(), d = day(ds), b = d.blocks.find(x => x.id === el.dataset.id);
    if (b.slot && d.prio[b.p]) { const pr = d.prio[b.p]; const tm = day(addDays(ds, 1)); tm.prio[b.p] = { ...pr, done: false };
      if (pr.taskId) { const t = state.tasks.find(x => x.id === pr.taskId); if (t) { t.date = addDays(ds, 1); t.postponed = (t.postponed || 0) + 1; } } }
    b.skipped = true; b.done = false; save(); render(); toast('Replacé demain. On avance quand même aujourd\'hui.');
  },
  other(el) { const d = day(today()), b = d.blocks.find(x => x.id === el.dataset.id);
    if (b.slot && b.p) { swapPriority(today(), b.p); render(); return; }
    const open = PILLARS.filter(p => !d.prio[p.id]?.done); if (open.length) prioSheet(open[0].id); },
  shiftAsk(el) {
    openSheet(`<h2>Je décale de…</h2><p class="muted small">Je prends d'abord sur les tampons, puis sur le non prioritaire. Jamais sur ton sommeil.</p>
      <div class="opts">${[5, 10, 15, 20, 30, 45].map(n => `<label><input type="radio" name="m" value="${n}" ${n === 15 ? 'checked' : ''}>${n} min</label>`).join('')}</div>
      <div style="margin-top:16px">${UI.btn('Décaler', 'shiftGo', 'primary', `data-id="${el.dataset.id}" style="width:100%"`)}</div>`);
  },
  shiftGo(el) { const n = +($('#sheet input[name=m]:checked')?.value || 15); closeSheet(); shiftFrom(today(), el.dataset.id, n); render(); toast(`Décalé de ${n} min. Le reste suit.`); },
  shift(el) { const d = day(today()); const b = d.blocks.find(x => x.id === el.dataset.id); b.shiftAsked = true;
    const nxt = d.blocks.find(x => x.s >= nowMin() && !x.locked); if (nxt) shiftFrom(today(), nxt.id, +el.dataset.min); render(); toast('C\'est décalé. On continue.'); },
  lighten() { lightenSheet(); },
});
function markBlock(id, done) {
  const ds = today(), d = day(ds), b = d.blocks.find(x => x.id === id); if (!b) return;
  b.done = done; if (Timer.run?.block === id) Timer.stop();
  if (b.slot && b.p) setPriorityDone(ds, b.p, done);
  else if (b.g) { const pid = goal(b.g).pillar; if (pid && d.prio[pid]?.goal === b.g) setPriorityDone(ds, pid, done); }
  save(); if (done) celebrate(); render();
}
function celebrate() { haptic(); toast(pick(['Fait. ✨', 'Une preuve de plus.', 'C\'est comme ça qu\'on construit.', 'Validé. Suivant.', 'Bien joué.'], String(Date.now()))); }

/* ---------- Feuille d'une priorité ---------- */
/* Durée prévue d'une priorité : celle de la tâche liée, sinon la durée habituelle de l'objectif */
function prioMinutes(pid) {
  const pr = day(today()).prio[pid], t = pr.taskId && state.tasks.find(x => x.id === pr.taskId);
  const m = t?.est || estFor(pr.goal); return day(today()).low ? Math.min(m, 10) : m;
}
function prioEstBox(pid) {
  const cur = prioMinutes(pid), opts = [...new Set([15, 30, 45, 60, 90, 120, cur])].sort((a, b) => a - b);
  return `<div style="margin-top:16px"><div class="card-kicker">Durée prévue</div>
    <div class="opts" style="margin-top:8px">${opts.map(m => `<button type="button" class="chip ${m === cur ? 'on' : ''}" data-act="prioEst" data-id="${pid}" data-m="${m}">${fmtDur(m)}</button>`).join('')}
    <label class="chip" style="display:inline-flex; align-items:center; gap:6px">autre <input type="number" min="5" max="480" step="5" inputmode="numeric" data-est-input="${pid}" style="width:56px; border:0; background:transparent; font:inherit" placeholder="min"></label></div></div>`;
}
function setPrioEst(pid, m) {
  m = Math.max(5, Math.min(480, Math.round(m))); const pr = day(today()).prio[pid]; let t = pr.taskId && state.tasks.find(x => x.id === pr.taskId);
  if (!t) { t = { id: uid(), title: pr.title, goal: pr.goal, date: today(), steps: [], done: !!pr.done, created: today() }; state.tasks.push(t); pr.taskId = t.id; }
  t.est = m; t.estUser = true; save(); prioSheet(pid); render();
}
function prioSheet(pid) {
  const d = day(today()), pr = d.prio[pid], p = pillar(pid), g = goal(pr.goal);
  const mini = d.low ? `<p class="small muted">Version minuscule : 2 minutes suffisent aujourd'hui.</p>` : '';
  openSheet(`<div class="card-kicker">${p.emoji} ${p.name}</div><h2>${esc(pr.title)}</h2>
    <p class="muted small">${g.emoji} ${esc(g.name)}</p>${mini}
    ${prioJournal(pid)}
    ${prioEstBox(pid)}
    <div class="stack" style="margin-top:16px">
      ${UI.btn(pr.done ? 'Annuler ✓' : 'Fait ✓', 'prioDoneSheet', 'primary', `data-id="${pid}" style="width:100%"`)}
      ${UI.btn(`Je lance ${fmtDur(prioMinutes(pid))}`, 'prioLaunch', 'secondary', `data-id="${pid}" style="width:100%"`)}
      ${UI.btn('✍️ Écrire ma propre priorité', 'prioWrite', 'secondary', `data-id="${pid}" style="width:100%"`)}
      ${UI.btn('Échanger l\'objectif', 'prioSwap', 'quiet', `data-id="${pid}" style="width:100%"`)}
    </div>
    ${noteBox('prio', pid, pr)}`);
}
/* Écrire sa propre priorité (ex. « écrire dans mon carnet ») */
function prioWriteSheet(pid) {
  const d = day(today()), pr = d.prio[pid], p = pillar(pid), gs = state.goals.filter(g => g.pillar === pid && g.id !== 'general');
  const sug = [...new Set([...(SUGGEST[pr.goal] || []), ...gs.flatMap(g => SUGGEST[g.id] || [])])].slice(0, 6);
  openSheet(`<form><div class="card-kicker">${p.emoji} ${p.name}</div><h2>Ma priorité du jour</h2>
    <label class="field"><span>Qu'est-ce que tu fais ?</span><input name="title" value="${pr.custom ? esc(pr.title) : ''}" placeholder="Ex. écrire dans mon carnet" autocomplete="off" autofocus></label>
    ${sug.length ? `<div class="small muted" style="margin-bottom:6px">Ou une idée :</div><div class="opts" style="display:flex; flex-wrap:wrap; gap:6px; margin-bottom:12px">${sug.map(x => `<button type="button" class="chip" data-act="prioFill" data-t="${esc(x)}">${esc(x)}</button>`).join('')}</div>` : ''}
    <label class="field"><span>Rangée dans</span><select name="goal">${gs.map(g => `<option value="${g.id}" ${g.id === pr.goal ? 'selected' : ''}>${g.emoji} ${esc(g.name)}</option>`).join('')}</select></label>
    ${sheetActions('', 'Enregistrer')}</form>`, fd => {
    const title = (fd.get('title') || '').trim(); if (!title) return;
    const gid = fd.get('goal') || pr.goal;
    d.prio[pid] = { goal: gid, title, taskId: null, done: false, custom: true, why: pr.why, note: pr.note };
    const b = d.blocks.find(x => x.slot && x.p === pid); if (b) b.done = false;
    save(); render(); toast('Priorité écrite ✍️');
  });
}
Object.assign(ACTIONS, {
  prioWrite(el) { prioWriteSheet(el.dataset.id); },
  prioFill(el) { const i = el.closest('form').querySelector('[name=title]'); i.value = el.dataset.t; i.focus(); },
  prioDoneSheet(el) { const pid = el.dataset.id; setPriorityDone(today(), pid, !day(today()).prio[pid].done); closeSheet(); celebrate(); render(); },
  prioLaunch(el) { const pr = day(today()).prio[el.dataset.id];
    let id = pr.taskId; if (!id) { const t = { id: uid(), title: pr.title, goal: pr.goal, date: today(), est: estFor(pr.goal), steps: [], done: false, created: today() }; state.tasks.push(t); pr.taskId = t.id; id = t.id; }
    closeSheet(); Timer.start(id, prioMinutes(el.dataset.id)); render(); },
  prioEst(el) { setPrioEst(el.dataset.id, +el.dataset.m); },
});

/* ---------- Alléger la journée ---------- */
function lightenSheet() {
  const ts = state.tasks.filter(t => t.date === today() && !t.done);
  openSheet(`<h2>Qu'est-ce qu'on déplace ?</h2><p class="muted small">Garde les 5 priorités. Le reste peut attendre demain.</p>
    ${ts.length ? ts.map(t => `<div class="item"><div class="what"><b>${esc(t.title)}</b><span class="small muted">${fmtDur(Math.round((t.est || 15) * ADHD_FACTOR))} prévues</span></div>${UI.btn('Demain', 'taskTomorrow', 'secondary', `data-id="${t.id}"`)}</div>`).join('') : UI.empty('Rien à déplacer : ce sont tes priorités.')}
    <button class="btn btn-secondary btn-block" data-act="close" style="margin-top:16px">Fermer</button>`);
}
ACTIONS.taskTomorrow = el => { const t = state.tasks.find(x => x.id === el.dataset.id); t.date = addDays(today(), 1); t.postponed = (t.postponed || 0) + 1; save(); lightenSheet(); render(); };

/* ---------- Formulaires en ligne (ajout d'étape) ---------- */
document.addEventListener('submit', e => {
  const f = e.target.closest('[data-form]'); if (!f) return; e.preventDefault();
  const v = f.querySelector('input')?.value.trim(); if (!v) return;
  if (f.dataset.form === 'addStep') { const t = state.tasks.find(x => x.id === f.dataset.id); (t.steps ||= []).push({ t: v, d: false }); t.edits = (t.edits || 0) + 1; }
  FORMS[f.dataset.form]?.(f, v);
  save(); render();
});
const FORMS = {};

/* ---------- Bouton « Je bloque » ---------- */
const BLOCKERS = {
  peur: ['😨', 'Peur', 'regard', 'Version minuscule : fais-le sans que personne ne le voie. Filme, écris ou prépare, sans publier ni envoyer.'],
  flou: ['🌫️', 'Flou', 'dispersion', 'Version minuscule : écris en une phrase ce que « fini » veut dire. Juste la phrase.'],
  gros: ['🏔️', 'Trop gros', 'perfectionnisme', 'Version minuscule : la toute première action physique (ouvrir le fichier, prendre le téléphone). Rien d\'autre.'],
  envie: ['😶', 'Pas envie', 'discipline', 'Version minuscule : 2 minutes. Tu as le droit d\'arrêter après.'],
  fatigue: ['🪫', 'Fatigue', 'douce', 'Version minuscule : respire une minute, bois de l\'eau, puis 5 minutes seulement.'],
};
ACTIONS.stuck = () => openSheet(`<h2>Qu'est-ce qui bloque ?</h2><div class="stack">${Object.entries(BLOCKERS).map(([k, [e, l]]) => `<button class="menu-row" data-act="stuckGo" data-id="${k}"><span class="ico">${e}</span><span class="what">${l}</span></button>`).join('')}</div>`);
ACTIONS.stuckGo = el => {
  const [, label, cat, tiny] = BLOCKERS[el.dataset.id];
  const bank = cat === 'douce' ? SOFT_TRUTHS : TRUTHS[cat], t = bank[dayHash(today() + el.dataset.id + Date.now()) % bank.length];
  const b0 = currentBlock(), b = b0 && !['work', 'buffer', 'sleep', 'routine', 'house'].includes(b0.k) ? b0 : null;
  const dd = day(today()), np = PILLARS.map(x => dd.prio[x.id]).find(x => x && !x.done);
  const what = b ? (blockLabel(b) || b.t) : np ? np.title : 'ta prochaine tâche';
  openSheet(`<div class="card-kicker">${label}</div><h2>${esc(t[0])}</h2><p class="muted">${esc(tiny)}</p>
    <p class="small muted">Pour : ${esc(what)}</p>
    ${cat === 'regard' && state.profile.anchor ? `<p class="quote">« ${esc(state.profile.anchor)} »</p>` : ''}
    <div class="stack" style="margin-top:16px">${UI.btn(el.dataset.id === 'fatigue' ? 'Respirer d\'abord' : 'Je lance 5 min', el.dataset.id === 'fatigue' ? 'breathe' : 'stuckTimer', 'primary', 'style="width:100%"')}</div>`);
};
ACTIONS.stuckTimer = () => { const b = currentBlock(); const pr = b?.slot && day(today()).prio[b.p];
  let id = pr?.taskId; if (!id) { const t = { id: uid(), title: pr ? pr.title : 'Version minuscule', goal: pr ? pr.goal : 'perso', date: today(), est: pr ? estFor(pr.goal) : 5, steps: [], done: false, created: today() }; state.tasks.push(t); id = t.id; if (pr) pr.taskId = id; }
  closeSheet(); Timer.start(id, 5); if (b) Timer.run.block = b.id; save(); render(); };

document.addEventListener('change', e => { const pid = e.target.dataset?.estInput; if (pid && +e.target.value) setPrioEst(pid, +e.target.value); });

ACTIONS.timerMore = () => { if (Timer.run) { Timer.run.minutes += 10; state.timer = Timer.run; save(); toast('+10 minutes. Prends ton temps.'); } };
