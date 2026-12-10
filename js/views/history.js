'use strict';
/* =========================================================
   Historique : tout ce qui est déjà fait, par objectif, avec
   date, détails, recherche et export. + Récap global.
   Sources : journal (state.logs), tâches faites, priorités faites,
   vidéos publiées (objectif promotion).
   ========================================================= */
const fmtShort = s => { const d = parseD(s); return `${d.getDate()} ${MOIS_C[d.getMonth()]}${d.getFullYear() !== new Date().getFullYear() ? ' ' + d.getFullYear() : ''}`; };
const monthLabel = s => { const d = parseD(s); return `${MOIS[d.getMonth()]} ${d.getFullYear()}`.replace(/^./, c => c.toUpperCase()); };

/* Toutes les actions faites pour un objectif, de la plus récente à la plus ancienne */
function historyEntries(gid) {
  const out = [], linked = new Set();
  for (const l of state.logs || []) if (l.goal === gid) out.push({ date: l.date, at: l.at || '', kind: 'log', log: l,
    title: isJob(gid) ? `${l.poste || 'Candidature'}${l.societe ? ' · ' + l.societe : ''}` : `${l.qty > 1 ? '×' + l.qty + ' · ' : ''}${l.text || goal(gid).name}`,
    sub: isJob(gid) ? [l.source, jobStatus(l.status)[2] + ' ' + jobStatus(l.status)[1]].filter(Boolean).join(' · ') : '', note: l.note || '' });
  for (const d of Object.values(state.days)) for (const p of Object.values(d.prio || {})) if (p.taskId && p.done) linked.add(p.taskId);
  for (const t of state.tasks) if (t.goal === gid && t.done) { out.push({ date: t.doneAt || t.date || t.created, at: '', kind: 'task', task: t, title: t.title, sub: t.actual ? `${t.actual} min passées` : '', note: t.note || '' }); linked.delete(t.id); }
  for (const [ds, d] of Object.entries(state.days)) for (const p of Object.values(d.prio || {})) if (p.goal === gid && p.done && !(p.taskId && state.tasks.some(t => t.id === p.taskId && t.done)))
    out.push({ date: ds, at: p.doneAt || '', kind: 'prio', title: p.title, sub: 'Priorité du jour', note: [...(p.why || []), p.note].filter(Boolean).join(' · ') });
  if (gid === 'promo') for (const v of state.content.videos) if (v.stage === 'publiee') out.push({ date: v.pubAt || v.updated || v.created || today(), at: '', kind: 'video', title: v.title, sub: `Vidéo publiée${v.account ? ' · ' + accounts().find(a => a.id === v.account)?.name : ''}`, note: v.notes || '' });
  return out.filter(e => e.date).sort((a, b) => (b.date + b.at).localeCompare(a.date + a.at));
}
const periodFrom = k => k === '7' ? addDays(today(), -6) : k === '30' ? addDays(today(), -29) : '0000-00-00';

function entryRow(e) {
  const act = e.kind === 'log' ? `data-act="logEdit" data-id="${e.log.id}"` : e.kind === 'task' ? `data-act="taskEdit" data-id="${e.task.id}"` : '';
  return `<div class="item hist-item" data-q="${esc((e.title + ' ' + e.sub + ' ' + e.note + ' ' + (e.log?.lien || '')).toLowerCase())}">
    <div style="width:52px; text-align:center" class="small muted num">${fmtShort(e.date).replace(/ (\d{4})$/, '<br>$1')}</div>
    <div class="what" ${act} ${act ? 'role="button"' : ''}><b>${esc(e.title)}</b>${e.sub ? `<span class="small muted">${esc(e.sub)}</span>` : ''}${e.note ? `<span class="small muted">📝 ${esc(e.note)}</span>` : ''}${e.log?.lien ? `<a class="small" href="${esc(e.log.lien)}" target="_blank" rel="noopener noreferrer" style="color:var(--gold)">Voir l'offre ↗</a>` : ''}</div></div>`;
}
function groupByMonth(list) {
  let h = '', cur = '';
  for (const e of list) { const m = monthLabel(e.date); if (m !== cur) { cur = m; h += `<div class="card-kicker" style="margin:16px 0 4px">${m}</div>`; } h += entryRow(e); }
  return h;
}

function historyPage(gid) {
  const g = goal(gid), p = pillar(g.pillar), job = isJob(gid), per = state.ui.histPeriod || 'all';
  const all = historyEntries(gid), list = all.filter(e => e.date >= periodFrom(per));
  let h = `<button class="btn btn-quiet" data-act="back" style="margin-left:-12px">‹ ${esc(g.name)}</button>`;
  h += UI.pageHead('Historique', `${g.emoji} ${esc(g.name)}`);
  const n = e => e.reduce((s, x) => s + (x.log?.qty || 1), 0);
  const month = all.filter(e => e.date >= today().slice(0, 8) + '01');
  let kpis = `<div class="row between"><div><div class="card-kicker">Au total</div><div class="kpi">${n(all)}</div></div><div style="text-align:center"><div class="card-kicker">Ce mois-ci</div><div class="kpi">${n(month)}</div></div><div style="text-align:right"><div class="card-kicker">7 derniers jours</div><div class="kpi">${n(all.filter(e => e.date >= periodFrom('7')))}</div></div></div>`;
  if (job) {
    const logs = all.filter(e => e.kind === 'log').map(e => e.log), by = k => JOB_STATUS.map(([s, l, em]) => [em, l, logs.filter(x => (x.status || 'envoyee') === s).length]).filter(x => x[2]);
    const src = {}; for (const l of logs) if (l.source) src[l.source] = (src[l.source] || 0) + 1;
    const topSrc = Object.entries(src).sort((a, b) => b[1] - a[1])[0];
    const answered = logs.filter(l => ['entretien', 'offre', 'non'].includes(l.status)).length;
    kpis += `<p class="small muted" style="margin:12px 0 0">${by().map(([em, l, c]) => `${em} ${l} ${c}`).join(' · ') || ''}${logs.length ? `<br>Taux de réponse : ${Math.round(answered / logs.length * 100)} %` : ''}${topSrc ? ` · Source qui revient le plus : ${esc(topSrc[0])}` : ''}</p>`;
  }
  h += UI.card({ body: kpis });
  h += `<div class="seg">${[['7', '7 jours'], ['30', '30 jours'], ['all', 'Tout']].map(([k, l]) => `<button class="${per === k ? 'on' : ''}" data-act="histPeriod" data-id="${k}">${l}</button>`).join('')}</div>`;
  h += `<label class="field" style="margin-bottom:8px"><input type="search" data-hsearch placeholder="Chercher (poste, entreprise…)" autocomplete="off"></label>`;
  h += `<section class="card" style="padding:4px 20px 16px">${list.length ? groupByMonth(list) : UI.empty(per === 'all' ? 'Rien pour l\'instant. Chaque action que tu notes arrive ici.' : 'Rien sur cette période.')}<p class="small muted hist-none hidden" style="text-align:center">Aucun résultat.</p></section>`;
  h += `<div class="stack">${UI.btn(job ? '+ Ajouter une candidature passée' : '+ Ajouter ce que j\'ai déjà fait', 'logNew', 'primary', `data-id="${gid}" style="width:100%"`)}${all.length ? UI.btn('⬇︎ Exporter en tableau (CSV)', 'histCsv', 'secondary', `data-id="${gid}" style="width:100%"`) : ''}</div>`;
  return h;
}

/* Récap de tous les objectifs sur une période */
function recapPage() {
  const per = state.ui.histPeriod || '30', from = periodFrom(per);
  let h = `<button class="btn btn-quiet" data-act="back" style="margin-left:-12px">‹ Objectifs</button>`;
  h += UI.pageHead('Mon récap', per === 'all' ? 'Depuis le début' : `Les ${per} derniers jours`);
  h += `<div class="seg">${[['7', '7 jours'], ['30', '30 jours'], ['all', 'Tout']].map(([k, l]) => `<button class="${per === k ? 'on' : ''}" data-act="histPeriod" data-id="${k}">${l}</button>`).join('')}</div>`;
  let total = 0; const rows = [];
  for (const g of state.goals) { const es = historyEntries(g.id).filter(e => e.date >= from); const c = es.reduce((s, x) => s + (x.log?.qty || 1), 0); if (c) rows.push({ g, c, last: es[0]?.date }); total += c; }
  h += UI.card({ cls: 'hero', kicker: 'Actions faites', title: `${total} ✨`, body: `<p class="muted small" style="margin:0">${total ? 'Tout ça, c\'est toi. Rien n\'est perdu.' : 'Rien noté sur cette période. Une petite action suffit pour commencer.'}</p>` });
  for (const p of [...PILLARS, { id: null, name: 'Perso & maison', emoji: '🏠', color: 'var(--muted)' }]) {
    const rs = rows.filter(r => (r.g.pillar || null) === p.id); if (!rs.length) continue;
    const sum = rs.reduce((s, r) => s + r.c, 0), max = Math.max(...rs.map(r => r.c));
    h += UI.card({ kicker: `${p.emoji} ${p.name}`, title: `${sum} action${sum > 1 ? 's' : ''}`, color: p.color,
      body: rs.sort((a, b) => b.c - a.c).map(r => `<button class="menu-row" data-act="sub" data-id="hist:${r.g.id}"><span class="ico">${r.g.emoji}</span><span class="what"><b style="font-weight:500">${esc(r.g.name)}</b><div class="small muted">Dernière : ${relDay(r.last)}</div>${UI.gauge(r.c / max * 100, p.color)}</span><span class="kpi" style="font-size:22px">${r.c}</span></button>`).join('') });
  }
  return h;
}

Object.assign(ACTIONS, {
  histPeriod(el) { state.ui.histPeriod = el.dataset.id; save(); render(); },
  histCsv(el) {
    const gid = el.dataset.id, job = isJob(gid), q = v => `"${String(v ?? '').replace(/"/g, '""')}"`, rows = historyEntries(gid);
    const head = job ? ['Date', 'Poste', 'Entreprise', 'Source', 'Statut', 'Lien', 'Note'] : ['Date', 'Action', 'Détail', 'Note'];
    const body = rows.map(e => job && e.log ? [e.date, e.log.poste, e.log.societe, e.log.source, jobStatus(e.log.status)[1], e.log.lien, e.log.note] : [e.date, e.title, e.sub, e.note]);
    const csv = '﻿' + [head, ...body].map(r => r.map(q).join(';')).join('\r\n');
    downloadBlob(new Blob([csv], { type: 'text/csv;charset=utf-8' }), `historique-${gid}-${today()}.csv`);
  },
});
document.addEventListener('input', e => {
  if (!e.target.matches?.('[data-hsearch]')) return;
  const q = e.target.value.trim().toLowerCase(); let n = 0;
  document.querySelectorAll('.hist-item').forEach(it => { const ok = !q || it.dataset.q.includes(q); it.classList.toggle('hidden', !ok); if (ok) n++; });
  document.querySelector('.hist-none')?.classList.toggle('hidden', n > 0 || !q);
});
