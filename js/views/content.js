'use strict';
/* =========================================================
   Contenu : promotion réseaux (priorité absolue), pipeline vidéos,
   calendrier, idées, ebooks, statistiques
   ========================================================= */
const STAGES = [['idee', 'Idée'], ['script', 'Script'], ['filmee', 'Filmée'], ['montee', 'Montée'], ['publiee', 'Publiée']];
const stageName = k => (STAGES.find(s => s[0] === k) || STAGES[0])[1];
const accounts = () => state.profile.accounts?.length ? state.profile.accounts : [{ id: 'main', name: 'Mon compte', product: 'Mon ebook' }];
const account = id => accounts().find(a => a.id === id) || accounts()[0];
const families = accId => (state.profile.families || {})[accId] || ['Conseils', 'Coulisses', 'Avant / après', 'Questions'];
const reserve = () => state.content.videos.filter(v => v.stage === 'montee').length;

function contentAlerts() {
  const v = state.content.videos, t = today(), out = [];
  const stale = v.filter(x => x.stage === 'filmee' || x.stage === 'montee').filter(x => x.filmedAt && daysBetween(x.filmedAt, t) >= 3);
  if (stale.length) out.push(`« ${stale[0].title} » est filmée depuis ${daysBetween(stale[0].filmedAt, t)} jours. Elle est assez bien. Publie-la.`);
  const r = reserve();
  if (r <= 2) out.push(`Réserve basse (${r} prête${r > 1 ? 's' : ''}). Ton prochain bloc Business devient un bloc tournage.`);
  const ws = weekStart(t);
  const impr = state.tasks.filter(x => ['ebook', 'rituel'].includes(x.goal) && x.created >= ws && !/promo|vidéo|filmer|publier|tiktok/i.test(x.title)).length;
  const promo = state.tasks.filter(x => x.goal === 'promo' && x.created >= ws).length + v.filter(x => (x.updated || '') >= ws).length;
  if (impr > promo) out.push('Ton ebook est prêt. Ce qui manque, ce n\'est pas une meilleure version, ce sont des gens qui le voient.');
  return out;
}
function filmStats() {
  const v = state.content.videos.filter(x => x.filmMin && x.filmedAt), t = today();
  const avg = arr => arr.length ? Math.round(arr.reduce((s, x) => s + x.filmMin, 0) / arr.length) : null;
  return { now: avg(v.filter(x => daysBetween(x.filmedAt, t) < 14)), before: avg(v.filter(x => { const n = daysBetween(x.filmedAt, t); return n >= 14 && n < 28; })) };
}

VIEWS.content = () => {
  const seg = state.ui.contentSeg || 'pipeline';
  let h = UI.pageHead('Contenu', 'Sans visibilité, pas de ventes.');
  const sales = metricValue('ventes'), r = reserve();
  h += `<section class="card hero"><div class="row between"><div><div class="card-kicker">Ventes ce mois-ci</div><div class="kpi">${sales || 0}</div></div>
    <div style="text-align:right"><div class="card-kicker">Prêtes à publier</div><div class="kpi" style="color:${r <= 2 ? 'var(--amber)' : 'inherit'}">${r}</div></div></div>
    <div class="row" style="margin-top:16px">${UI.btn('+ Vente', 'metricAdd', 'secondary', 'data-id="ventes" style="flex:1"')}${UI.btn('+ Vidéo', 'videoNew', 'primary', 'style="flex:1"')}</div></section>`;
  for (const a of contentAlerts().slice(0, 1)) h += UI.card({ cls: 'quiet', body: `<p class="small" style="margin:0">${esc(a)}</p>` });
  h += `<div class="seg">${[['pipeline', 'Pipeline'], ['calendrier', 'Calendrier'], ['idees', 'Idées'], ['ebooks', 'Ebooks'], ['stats', 'Stats']].map(([k, l]) => `<button class="${seg === k ? 'on' : ''}" data-act="contentSeg" data-id="${k}">${l}</button>`).join('')}</div>`;
  return h + ({ pipeline: cPipeline, calendrier: cCalendar, idees: cIdeas, ebooks: cEbooks, stats: cStats }[seg])();
};

function videoCard(v) {
  const a = account(v.account);
  const nxt = STAGES[STAGES.findIndex(s => s[0] === v.stage) + 1];
  return `<div class="item" draggable="true" data-video="${v.id}"><div class="what" data-act="videoEdit" data-id="${v.id}" role="button"><b>${esc(v.title)}</b><span class="small muted">${esc(a.name)}${v.family ? ' · ' + esc(v.family) : ''}${v.date ? ' · ' + relDay(v.date) : ''}</span></div>${nxt ? UI.btn(`→ ${nxt[1]}`, 'videoNext', 'secondary', `data-id="${v.id}" style="min-height:40px; padding:0 12px; font-size:13px"`) : ''}</div>`;
}
function cPipeline() {
  const st = state.ui.stage || 'script', v = state.content.videos;
  let h = `<div class="chips kanban-chips" style="margin-bottom:16px">${STAGES.map(([k, l]) => `<button class="chip ${st === k ? 'on' : ''}" data-act="stage" data-id="${k}">${l} · ${v.filter(x => x.stage === k).length}</button>`).join('')}</div>`;
  const list = v.filter(x => x.stage === st).sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  h += `<section class="card kanban-mobile">${list.length ? list.map(videoCard).join('') : UI.empty(st === 'publiee' ? 'Rien de publié pour l\'instant. La première est la plus dure.' : 'Rien ici.')}</section>`;
  h += `<div class="kanban">${STAGES.map(([k, l]) => `<div class="kcol" data-drop="${k}"><div class="card-kicker">${l} · ${v.filter(x => x.stage === k).length}</div>${v.filter(x => x.stage === k).map(videoCard).join('')}</div>`).join('')}</div>`;
  const fs = filmStats();
  if (fs.now) h += UI.card({ cls: 'quiet', body: `<p class="small" style="margin:0">⏱ Temps moyen par vidéo : <b>${fs.now} min</b>${fs.before ? ` (il y a 2 semaines : ${fs.before} min)` : ''}.${fs.before && fs.now < fs.before * 0.85 ? ' Tu accélères. Choisis : raccourcir le bloc courage (et dormir plus) ou filmer plus de vidéos dans le même temps.' : ''}</p>` });
  return h;
}
function cCalendar() {
  const t = today(), v = state.content.videos;
  let h = `<section class="card"><div class="strip7">${[...Array(7)].map((_, k) => { const ds = addDays(t, k), dd = parseD(ds), n = v.filter(x => x.date === ds).length;
    return `<div class="${k === 0 ? 'today' : ''}">${JOURS[dd.getDay()].slice(0, 3)}<b>${dd.getDate()}</b><div class="dots">${[...Array(Math.min(n, 3))].map(() => '<i style="--c:var(--p2)"></i>').join('')}</div></div>`; }).join('')}</div>
    <p class="small muted" style="margin:12px 0 0">Objectif : 1 à 2 vidéos par jour.</p></section>`;
  const sched = v.filter(x => x.date && x.date >= t && x.stage !== 'publiee').sort((a, b) => (a.date + (a.time || '')).localeCompare(b.date + (b.time || '')));
  h += UI.card({ title: 'Prévu', body: sched.length ? sched.map(videoCard).join('') : UI.empty('Aucune publication planifiée. Choisis une vidéo prête et donne-lui une date.') });
  const ready = v.filter(x => !x.date && ['montee', 'filmee'].includes(x.stage));
  if (ready.length) h += UI.card({ title: 'À planifier', body: ready.map(videoCard).join('') });
  return h;
}
function cIdeas() {
  const ideas = state.content.ideas, accs = accounts();
  let h = `<form class="inline-add" data-form="idea" style="margin-bottom:16px"><input placeholder="Nouvelle idée…" autocomplete="off"><button class="btn btn-primary" style="min-height:44px">+</button></form>`;
  h += `<div class="row" style="margin-bottom:16px">${UI.btn('🎲 Idée au hasard', 'ideaRandom', 'secondary', 'style="flex:1"')}</div>`;
  for (const a of accs) for (const f of [...families(a.id), '']) {
    const list = ideas.filter(i => (i.account || accs[0].id) === a.id && (i.family || '') === f);
    if (!list.length) continue;
    h += UI.fold({ id: `idea-${a.id}-${f}`, open: false, kicker: a.name, title: `${f || 'Sans famille'} · ${list.length}`,
      body: list.map(i => `<div class="item"><div class="what"><b>${esc(i.t)}</b></div>${UI.btn('→ Script', 'ideaToVideo', 'secondary', `data-id="${i.id}" style="min-height:40px; padding:0 12px; font-size:13px"`)}</div>`).join('') });
  }
  if (!ideas.length) h += UI.empty('Note ici toutes tes idées. Même les moyennes.');
  return h;
}
function cEbooks() {
  const imp = state.content.improvements;
  return UI.card({ kicker: 'Règle 80/20', title: 'Améliorations prévues', body: `<p class="small muted">Tant que l'ebook est en vente : 80 % du temps Business pour la promotion, 20 % maximum pour améliorer.</p>
    ${imp.map(i => `<div class="item ${i.done ? 'done' : ''}">${UI.check(i.done, 'imprToggle', i.id, 'var(--p2)')}<div class="what"><b>${esc(i.t)}</b></div><button class="btn btn-quiet" data-act="imprDel" data-id="${i.id}" aria-label="Supprimer">✕</button></div>`).join('') || UI.empty('Aucune amélioration en attente. Parfait : tout le temps va à la promotion.')}
    <form class="inline-add" data-form="impr"><input placeholder="Amélioration (vraiment nécessaire ?)…" autocomplete="off"><button class="btn btn-secondary" style="min-height:44px">+</button></form>` });
}
function cStats() {
  const ws = weekStart(today()), pub = state.content.videos.filter(v => v.stage === 'publiee' && (v.pubAt || '') >= ws).length;
  let h = UI.card({ kicker: 'Cette semaine', title: `${pub} vidéo${pub > 1 ? 's' : ''} publiée${pub > 1 ? 's' : ''}`, body: `${UI.gauge(pub / 7 * 100, 'var(--p2)', '/ 7–14')}` });
  const rows = (state.content.stats || []).slice(-6).reverse();
  h += UI.card({ title: 'Saisie rapide', body: `${UI.btn('+ Ajouter les chiffres du jour', 'statAdd', 'primary', 'style="width:100%"')}
    ${rows.map(s => `<div class="item"><div class="what"><b>${relDay(s.d)} · ${esc(account(s.account).name)}</b><span class="small muted num">${s.views ?? '–'} vues · ${s.followers ?? '–'} abonnés · ${s.clicks ?? '–'} clics · ${s.sales ?? '–'} ventes</span></div></div>`).join('')}` });
  return h;
}

/* ---------- Actions ---------- */
function videoSheet(v, preset = {}) {
  const isNew = !v; v = v || { title: preset.title || '', account: accounts()[0].id, family: '', stage: preset.stage || 'idee', date: '', time: '', notes: '' };
  openSheet(`<form><h2>${isNew ? 'Nouvelle vidéo' : 'Vidéo'}</h2>
    <label class="field"><span>Titre / accroche</span><input name="title" required value="${esc(v.title)}"></label>
    <div class="grid2"><label class="field"><span>Compte</span><select name="account">${accounts().map(a => `<option value="${a.id}" ${a.id === v.account ? 'selected' : ''}>${esc(a.name)}</option>`).join('')}</select></label>
    <label class="field"><span>Étape</span><select name="stage">${STAGES.map(([k, l]) => `<option value="${k}" ${k === v.stage ? 'selected' : ''}>${l}</option>`).join('')}</select></label></div>
    <label class="field"><span>Famille</span><input name="family" list="fams" value="${esc(v.family)}"><datalist id="fams">${accounts().flatMap(a => families(a.id)).map(f => `<option value="${esc(f)}">`).join('')}</datalist></label>
    <div class="grid2"><label class="field"><span>Publication</span><input type="date" name="date" value="${v.date || ''}"></label><label class="field"><span>Heure</span><input type="time" name="time" value="${v.time || ''}"></label></div>
    <label class="field"><span>Script, notes, hashtags</span><textarea name="notes">${esc(v.notes || '')}</textarea></label>
    ${sheetActions(isNew ? '' : 'video:' + v.id)}</form>`, fd => {
    const data = { title: fd.get('title').trim(), account: fd.get('account'), stage: fd.get('stage'), family: fd.get('family').trim(), date: fd.get('date') || null, time: fd.get('time') || null, notes: fd.get('notes'), updated: today() };
    if (data.stage === 'publiee' && v.stage !== 'publiee') data.pubAt = today();
    if (['filmee', 'montee'].includes(data.stage) && !v.filmedAt) data.filmedAt = today();
    if (isNew) state.content.videos.push({ id: uid(), created: today(), ...data }); else Object.assign(v, data);
    save(); render();
  });
}
function advanceVideo(v, stage) {
  v.stage = stage; v.updated = today();
  if (stage === 'filmee' && !v.filmedAt) {
    v.filmedAt = today();
    openSheet(`<form><h2>Filmée ✨</h2><label class="field"><span>Temps de tournage pour cette vidéo (min)</span><input type="number" name="m" inputmode="numeric" value="${Timer.run ? Math.max(1, Math.round((Date.now() - Timer.run.start) / 60000)) : ''}"></label>${sheetActions('', 'Noter')}</form>`, fd => { if (+fd.get('m')) v.filmMin = +fd.get('m'); save(); render(); });
  }
  if (stage === 'publiee') { v.pubAt = today(); const d = day(today()); if (d.prio.p2?.goal === 'promo' && !d.prio.p2.done) setPriorityDone(today(), 'p2', true); toast('Publiée. Tu t\'es montrée. ✨'); }
  save(); render();
}
Object.assign(ACTIONS, {
  contentSeg(el) { state.ui.contentSeg = el.dataset.id; save(); render(); },
  stage(el) { state.ui.stage = el.dataset.id; save(); render(); },
  videoNew() { videoSheet(null, { stage: state.ui.stage || 'idee' }); },
  videoEdit(el) { videoSheet(state.content.videos.find(v => v.id === el.dataset.id)); },
  videoNext(el) { const v = state.content.videos.find(x => x.id === el.dataset.id); const i = STAGES.findIndex(s => s[0] === v.stage); advanceVideo(v, STAGES[i + 1][0]); },
  ideaRandom() { const ideas = state.content.ideas; if (!ideas.length) return toast('Ta banque d\'idées est vide.'); const i = ideas[Math.floor(Math.random() * ideas.length)];
    openSheet(`<div class="card-kicker">${esc(i.family || 'Idée')}</div><h2>${esc(i.t)}</h2><div class="stack">${UI.btn('En faire un script', 'ideaToVideo', 'primary', `data-id="${i.id}" style="width:100%"`)}${UI.btn('Une autre', 'ideaRandom', 'secondary', 'style="width:100%"')}</div>`); },
  ideaToVideo(el) { const i = state.content.ideas.find(x => x.id === el.dataset.id); state.content.ideas = state.content.ideas.filter(x => x !== i);
    state.content.videos.push({ id: uid(), title: i.t, account: i.account || accounts()[0].id, family: i.family || '', stage: 'script', created: today(), updated: today() }); save(); closeSheet(); render(); toast('Ajoutée en Script.'); },
  imprToggle(el) { const i = state.content.improvements.find(x => x.id === el.dataset.id); i.done = !i.done; save(); render(); },
  imprDel(el) { state.content.improvements = state.content.improvements.filter(x => x.id !== el.dataset.id); save(); render(); },
  statAdd() {
    openSheet(`<form><h2>Chiffres du jour</h2><label class="field"><span>Compte</span><select name="account">${accounts().map(a => `<option value="${a.id}">${esc(a.name)}</option>`).join('')}</select></label>
      <div class="grid2"><label class="field"><span>Vues</span><input type="number" name="views" inputmode="numeric"></label><label class="field"><span>Abonnés</span><input type="number" name="followers" inputmode="numeric"></label>
      <label class="field"><span>Clics vers le site</span><input type="number" name="clicks" inputmode="numeric"></label><label class="field"><span>Ventes</span><input type="number" name="sales" inputmode="numeric"></label></div>${sheetActions('')}</form>`, fd => {
      const n = k => fd.get(k) === '' ? null : +fd.get(k);
      const s = { d: today(), account: fd.get('account'), views: n('views'), followers: n('followers'), clicks: n('clicks'), sales: n('sales') };
      (state.content.stats ||= []).push(s); if (s.sales) (state.metrics ||= []).push({ k: 'ventes', d: today(), v: s.sales }); save(); render(); toast('Noté.');
    });
  },
});
FORMS.idea = (f, v) => state.content.ideas.unshift({ id: uid(), t: v, family: '', account: accounts()[0].id });
FORMS.impr = (f, v) => state.content.improvements.push({ id: uid(), t: v, done: false });

/* glisser-déposer entre colonnes (Mac) */
document.addEventListener('dragstart', e => { const c = e.target.closest?.('[data-video]'); if (c) e.dataTransfer.setData('text/plain', c.dataset.video); });
document.addEventListener('dragover', e => { if (e.target.closest?.('[data-drop]')) e.preventDefault(); });
document.addEventListener('drop', e => { const col = e.target.closest?.('[data-drop]'); if (!col) return; e.preventDefault();
  const v = state.content.videos.find(x => x.id === e.dataTransfer.getData('text/plain')); if (v && v.stage !== col.dataset.drop) advanceVideo(v, col.dataset.drop); });
