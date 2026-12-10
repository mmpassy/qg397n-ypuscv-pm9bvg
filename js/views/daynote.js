'use strict';
/* =========================================================
   Note de la journée : mon ressenti, ma fierté, et le « pourquoi »
   des priorités pas faites. Stockée dans state.days[date].journal.
   Relisable dans Plus > Mes notes.
   ========================================================= */
const MOODS = [['😊', 'Bien'], ['😌', 'Calme'], ['🔥', 'Motivée'], ['😐', 'Moyen'], ['😴', 'Fatiguée'], ['😰', 'Anxieuse'], ['😔', 'Bas']];
const moodOf = k => MOODS.find(m => m[1] === k);

function dayNote(ds) { return state.days[ds]?.journal || null; }
const hasNote = j => j && (j.mood || j.text || j.proud || j.tomorrow);

/* Carte sur l'écran Aujourd'hui */
function dayNoteCard(ds) {
  const j = dayNote(ds), mood = j?.mood && moodOf(j.mood);
  if (hasNote(j)) return UI.card({ cls: 'quiet', kicker: 'Note de la journée', title: `${mood ? mood[0] + ' ' + mood[1] : 'Ma note'}`,
    body: `${j.text ? `<p class="small" style="margin:0 0 12px">${esc(j.text.length > 160 ? j.text.slice(0, 157) + '…' : j.text)}</p>` : ''}${UI.btn('Modifier ma note', 'dnOpen', 'secondary', `data-id="${ds}"`)}` });
  const evening = nowMin() >= 17 * 60;
  return UI.card({ cls: 'quiet', kicker: 'Note de la journée', title: evening ? 'Comment s\'est passée ta journée ?' : 'Un mot sur ta journée ?',
    body: `<p class="small muted" style="margin:0 0 12px">${evening ? 'Ton ressenti, ce dont tu es fière, et pourquoi certaines choses n\'ont pas été faites.' : 'À remplir quand tu veux, même en 2 lignes.'}</p>${UI.btn('📝 Écrire ma note', 'dnOpen', evening ? 'primary' : 'secondary', `data-id="${ds}"`)}` });
}

/* Fiche d'écriture (aujourd'hui ou un jour passé) */
function dayNoteSheet(ds) {
  const d = day(ds), j = d.journal || {}, undone = PILLARS.filter(p => d.prio[p.id] && !d.prio[p.id].done);
  const chips = (name, list, cur, multi) => `<div class="opts" data-chips="${name}" ${multi ? 'data-multi="1"' : ''}>${list.map(([k, l]) => `<button type="button" class="chip ${(multi ? (cur || []).includes(k) : cur === k) ? 'on' : ''}" data-act="dnChip" data-v="${esc(k)}">${esc(l)}</button>`).join('')}<input type="hidden" name="${name}" value="${esc(multi ? (cur || []).join('|') : cur || '')}"></div>`;
  openSheet(`<form><div class="card-kicker">${fmtDate(ds).replace(/^./, c => c.toUpperCase())}</div><h2>Note de la journée</h2>
    <div class="field"><span>Mon humeur</span>${chips('mood', MOODS.map(([e, l]) => [l, e + ' ' + l]), j.mood, false)}</div>
    <div class="field"><span>Mon énergie</span>${chips('energy', [1, 2, 3, 4, 5].map(n => [String(n), n + ' · ' + ['très basse', 'basse', 'moyenne', 'bonne', 'au top'][n - 1]]), String(j.energy || ''), false)}</div>
    <label class="field"><span>Mon ressenti</span><textarea name="text" rows="4" placeholder="Comment je me sens, ce qui m'a marquée, ce qui m'a pesé…">${esc(j.text || '')}</textarea></label>
    ${undone.length ? `<div class="card-kicker" style="margin:8px 0">Pourquoi pas fait ?</div>${undone.map(p => { const pr = d.prio[p.id]; return `<div class="field"><span>${p.emoji} ${esc(pr.title)}</span>${chips('why_' + p.id, WHY_NOT.map(r => [r, r]), pr.why || [], true)}<textarea name="note_${p.id}" rows="2" placeholder="Ce qui s'est passé (optionnel)">${esc(pr.note || '')}</textarea></div>`; }).join('')}` : '<p class="small" style="margin:8px 0 16px">🌟 Toutes tes priorités sont faites. Qu\'est-ce qui t\'a aidée ?</p>'}
    <label class="field"><span>Ce dont je suis fière aujourd'hui</span><textarea name="proud" rows="2">${esc(j.proud || '')}</textarea></label>
    <label class="field"><span>Demain, je veux…</span><textarea name="tomorrow" rows="2">${esc(j.tomorrow || '')}</textarea></label>
    ${sheetActions('', 'Enregistrer')}</form>`, fd => {
    d.journal = { mood: fd.get('mood') || '', energy: +fd.get('energy') || 0, text: fd.get('text').trim(), proud: fd.get('proud').trim(), tomorrow: fd.get('tomorrow').trim(), at: nowHM() };
    for (const p of undone) { const pr = d.prio[p.id]; pr.why = (fd.get('why_' + p.id) || '').split('|').filter(Boolean); pr.note = fd.get('note_' + p.id).trim(); }
    save(); render(); toast('Note enregistrée. Bravo d\'avoir pris ce moment 🌙');
  });
}

/* Page « Mes notes » (dans Plus) */
function notesPage() {
  const days = Object.entries(state.days).filter(([, d]) => hasNote(d.journal)).sort((a, b) => b[0].localeCompare(a[0]));
  let h = UI.pageHead('Mes notes', days.length ? `${days.length} jour${days.length > 1 ? 's' : ''} noté${days.length > 1 ? 's' : ''}` : 'Ton journal du soir');
  h += `<div style="margin-bottom:16px">${UI.btn('📝 Note d\'aujourd\'hui', 'dnOpen', 'primary', `data-id="${today()}" style="width:100%"`)}</div>`;
  if (!days.length) return h + UI.card({ body: UI.empty('Tes notes apparaîtront ici. Elles restent sur ton téléphone, rien que pour toi.') });
  // humeurs des 14 derniers jours
  const last = days.slice(0, 14).reverse();
  h += `<section class="card"><div class="card-kicker">Humeur · derniers jours</div><div class="row" style="gap:6px; flex-wrap:wrap; margin-top:8px">${last.map(([ds, d]) => `<span title="${ds}" style="font-size:22px">${moodOf(d.journal.mood)?.[0] || '·'}</span>`).join('')}</div></section>`;
  h += `<label class="field" style="margin-bottom:8px"><input type="search" data-nsearch placeholder="Chercher un mot…" autocomplete="off"></label>`;
  h += days.map(([ds, d]) => { const j = d.journal, m = moodOf(j.mood), undone = PILLARS.filter(p => d.prio[p.id] && !d.prio[p.id].done && (d.prio[p.id].why?.length || d.prio[p.id].note));
    const txt = [j.text, j.proud, j.tomorrow, ...undone.map(p => d.prio[p.id].title + ' ' + (d.prio[p.id].why || []).join(' ') + ' ' + d.prio[p.id].note)].join(' ').toLowerCase();
    return `<section class="card note-item" data-q="${esc(txt)}"><div class="row between"><div><div class="card-kicker">${fmtDate(ds).replace(/^./, c => c.toUpperCase())}</div><h2 class="card-title" style="margin:0">${m ? m[0] + ' ' + m[1] : 'Ma note'}${j.energy ? ` · énergie ${j.energy}/5` : ''}</h2></div><button class="icon-btn" data-act="dnOpen" data-id="${ds}" aria-label="Modifier">✎</button></div>
      ${j.text ? `<p style="margin:12px 0 0">${esc(j.text)}</p>` : ''}
      ${undone.length ? `<div style="margin-top:12px">${undone.map(p => `<p class="small" style="margin:4px 0"><b>${p.emoji} ${esc(d.prio[p.id].title)}</b><br><span class="muted">${[...(d.prio[p.id].why || []), d.prio[p.id].note].filter(Boolean).map(esc).join(' · ')}</span></p>`).join('')}</div>` : ''}
      ${j.proud ? `<p class="small" style="margin:12px 0 0">🌟 <b>Fière :</b> ${esc(j.proud)}</p>` : ''}${j.tomorrow ? `<p class="small" style="margin:6px 0 0">➡️ <b>Demain :</b> ${esc(j.tomorrow)}</p>` : ''}</section>`; }).join('');
  return h;
}

Object.assign(ACTIONS, {
  dnOpen(el) { dayNoteSheet(el.dataset.id || today()); },
  dnChip(el) {
    const box = el.closest('[data-chips]'), input = box.querySelector('input'), v = el.dataset.v, multi = box.dataset.multi;
    if (multi) { const cur = input.value.split('|').filter(Boolean); const next = cur.includes(v) ? cur.filter(x => x !== v) : [...cur, v]; input.value = next.join('|'); el.classList.toggle('on'); }
    else { const on = el.classList.contains('on'); box.querySelectorAll('.chip').forEach(c => c.classList.remove('on')); if (!on) { el.classList.add('on'); input.value = v; } else input.value = ''; }
  },
});
document.addEventListener('input', e => {
  if (!e.target.matches?.('[data-nsearch]')) return;
  const q = e.target.value.trim().toLowerCase();
  document.querySelectorAll('.note-item').forEach(it => it.classList.toggle('hidden', !!q && !it.dataset.q.includes(q)));
});
MORE.splice(2, 0, ['notes', '📓', 'Mes notes du soir']);
MORE_VIEWS.notes = notesPage;
