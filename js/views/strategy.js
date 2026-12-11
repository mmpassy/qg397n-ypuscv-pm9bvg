'use strict';
/* =========================================================
   Budget 2027 + Conseiller stratège
   Aucun chiffre perso dans le code : tout vient de state.budget
   (saisi dans l'appli ou posé par le lien personnel).
   ========================================================= */
const BUD = () => (state.budget = state.budget || { goal: 10000, year: 2027, saved: [] });
const num = v => { const n = parseFloat(String(v ?? '').replace(/\s/g, '').replace(',', '.')); return isFinite(n) ? n : 0; };
const eur = n => Math.round(n).toLocaleString('fr-FR').replace(/ /g, ' ') + ' €';
const eur2 = n => (Math.round(n * 100) / 100).toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).replace(/ /g, ' ') + ' €';
const mkey = ds => ds.slice(0, 7);
const addM = (key, n) => { const [y, m] = key.split('-').map(Number); const d = new Date(y, m - 1 + n, 1); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); };
const mLabel = key => { const [y, m] = key.split('-').map(Number); return (MOIS[m - 1] + ' ' + y).replace(/^./, c => c.toUpperCase()); };
const mShort = key => MOIS_C[+key.slice(5) - 1].replace(/^./, c => c.toUpperCase());

function bReady() { const b = BUD(); return !!(b.inc && b.rent !== undefined); }

/* Échéancier du crédit : liste de [mois, montant] */
function creditPlan(extra = 0) {
  const b = BUD(), c = b.credit || {}; let left = num(c.left); const pay = num(c.m) + extra; if (!(left > 0) || !(pay > 0)) return [];
  const day = c.day || 4, t = parseD(today());
  let key = mkey(today()); if (t.getDate() > day) key = addM(key, 1);
  const out = []; while (left > 0.005 && out.length < 120) { const a = Math.min(pay, left); out.push([key, a]); left -= a; key = addM(key, 1); }
  return out;
}
function carActive(key) { const c = BUD().car || {}; if (!num(c.m)) return false; const s = c.start || '2027-01'; return key >= s && key < addM(s, c.n || 36); }

/* Mois par mois sur l'année du plan */
function budgetYear(extra = 0) {
  const b = BUD(), y = b.year || 2027, plan = creditPlan(extra), rows = [];
  for (let i = 0; i < 12; i++) {
    const key = `${y}-${String(i + 1).padStart(2, '0')}`;
    const cred = plan.filter(p => p[0] === key).reduce((s, p) => s + p[1], 0);
    const on = carActive(key), car = on ? num(b.car.m) : 0, ins = on ? num(b.ins?.m) : 0;
    const fixed = num(b.rent) + car + ins + cred;
    rows.push({ key, cred, car, ins, fixed, free: num(b.inc) - fixed - num(b.living) - num(b.trips) });
  }
  return rows;
}
const yearFree = (extra = 0) => budgetYear(extra).reduce((s, r) => s + r.free, 0);
const savedTotal = () => (BUD().saved || []).reduce((s, x) => s + num(x.a), 0);

/* ---------- Page Budget ---------- */
function budgetPage() {
  const b = BUD(); let h = UI.pageHead(`Budget ${b.year || 2027}`, 'Tes chiffres restent sur ton téléphone.');
  h += `<div style="margin-bottom:16px">${UI.btn('✎ Mes chiffres', 'bdEdit', bReady() ? 'secondary' : 'primary', 'style="width:100%"')}</div>`;
  if (!bReady()) return h + UI.card({ body: UI.empty('Renseigne ton salaire, ton loyer et tes charges : je calcule ce qu\'il te reste, ta date de fin de crédit et ce qu\'il faut pour atteindre ton objectif d\'épargne.') });
  const rows = budgetYear(), goalY = num(b.goal) || 10000, free = rows.reduce((s, r) => s + r.free, 0), net = num(b.inc);
  const first = rows[0], last = rows[11], carShare = net ? (num(b.car?.m) + num(b.ins?.m)) / net : 0;
  h += `<section class="card"><div class="card-kicker">Objectif ${b.year || 2027}</div><h2 class="card-title" style="margin:0">${eur(goalY)} d'épargne</h2>
    <p class="small muted" style="margin:4px 0 8px">Soit ${eur(goalY / 12)} par mois.</p>
    ${UI.gauge(goalY ? savedTotal() / goalY * 100 : 0, 'var(--gold)', `${eur(savedTotal())}`)}
    <div class="row" style="margin-top:12px; gap:8px">${UI.btn('+ J\'ai épargné', 'bdSave', 'primary', 'style="flex:1"')}</div></section>`;
  h += `<section class="card"><div class="card-kicker">Chaque mois</div>
    <div class="row between"><span>Salaire net</span><b class="num">${eur2(net)}</b></div>
    <div class="row between"><span class="muted">Loyer</span><span class="num">− ${eur2(num(b.rent))}</span></div>
    ${num(b.credit?.m) ? `<div class="row between"><span class="muted">Crédit (le ${b.credit.day || 4})</span><span class="num">− ${eur2(num(b.credit.m))}</span></div>` : ''}
    ${num(b.car?.m) ? `<div class="row between"><span class="muted">Voiture (leasing)</span><span class="num">− ${eur2(num(b.car.m))}</span></div>` : ''}
    ${num(b.ins?.m) ? `<div class="row between"><span class="muted">Assurance (le ${b.ins.day || 6})</span><span class="num">− ${eur2(num(b.ins.m))}</span></div>` : ''}
    ${num(b.living) ? `<div class="row between"><span class="muted">Vie courante</span><span class="num">− ${eur2(num(b.living))}</span></div>` : ''}
    ${num(b.trips) ? `<div class="row between"><span class="muted">Voyages</span><span class="num">− ${eur2(num(b.trips))}</span></div>` : ''}
    <hr style="border:0; border-top:1px solid var(--line); margin:10px 0">
    <div class="row between"><b>Il te reste</b><b class="num">${eur2(first.free)}</b></div>
    ${last.free !== first.free ? `<p class="small muted" style="margin:6px 0 0">Après la fin du crédit : ${eur2(last.free)} par mois.</p>` : ''}
    ${num(b.tickets) ? `<p class="small muted" style="margin:6px 0 0">Tickets restaurant (${eur(num(b.tickets))}) : hors calcul, ils couvrent déjà une partie des repas.</p>` : ''}
    ${!num(b.living) ? `<p class="small" style="margin:10px 0 0; color:var(--gold)">⚠︎ « Vie courante » est vide (courses, téléphone, essence, plaisirs). Sans ça, le reste est faux. Note-la dans « Mes chiffres ».</p>` : ''}</section>`;
  const cmp = free >= goalY;
  h += `<section class="card"><div class="card-kicker">Sur ${b.year || 2027} avec ton salaire seul</div><h2 class="card-title" style="margin:0">${eur(free)} possibles</h2>
    <p style="margin:6px 0 0">${cmp ? `Ton objectif de ${eur(goalY)} est atteignable. Il faut le sécuriser par un virement automatique.` : `Il manque <b>${eur(goalY - free)}</b> pour atteindre ${eur(goalY)}, soit <b>${eur((goalY - free) / 12)} par mois</b> de revenu en plus ou de dépenses en moins.`}</p>
    ${num(b.car?.m) ? `<p class="small muted" style="margin:8px 0 0">Voiture + assurance = ${Math.round(carShare * 100)} % de ton salaire net${num(b.car.n) ? `, soit ${eur((num(b.car.m) + num(b.ins?.m)) * (b.car.n || 36))} sur ${b.car.n || 36} mois` : ''}.</p>` : ''}
    <div style="margin-top:12px">${rows.map(r => `<div class="row between small"><span class="muted">${mShort(r.key)}</span><span class="num">${eur(r.free)}</span></div>`).join('')}</div></section>`;
  const plan = creditPlan();
  if (plan.length) {
    const left = num(b.credit.left), xs = [0, 50, 100, 150, 220, 300], sel = state.ui.bdx ?? 0;
    const endOf = x => { const p = creditPlan(x); return p.length ? p[p.length - 1][0] : null; };
    h += `<section class="card"><div class="card-kicker">Crédit</div><h2 class="card-title" style="margin:0">${eur2(left)} restants</h2>
      <p class="small muted" style="margin:4px 0 10px">${plan.length} prélèvement${plan.length > 1 ? 's' : ''} : fin en ${mLabel(plan[plan.length - 1][0]).toLowerCase()}.</p>
      <div class="chips" style="display:flex; gap:6px; flex-wrap:wrap">${xs.map(x => `<button class="chip ${sel === x ? 'on' : ''}" data-act="bdExtra" data-id="${x}">${x ? '+' + x + ' €' : 'Normal'}</button>`).join('')}</div>
      ${sel ? `<p style="margin:10px 0 0">En ajoutant <b>${eur(sel)}</b> par mois : fini en <b>${mLabel(endOf(sel)).toLowerCase()}</b>, ${plan.length - creditPlan(sel).length} mois plus tôt.</p>` : ''}
      <p class="small muted" style="margin:10px 0 0">Si ce crédit est à 0 % ou presque, le rembourser plus vite ne t'économise pas d'intérêts : ça libère seulement du cash plus tôt. Vérifie le TAEG avant de te priver pour ça.</p></section>`;
  }
  const sv = [...(b.saved || [])].reverse().slice(0, 6);
  if (sv.length) h += `<section class="card"><div class="card-kicker">Épargne notée</div>${sv.map(x => `<div class="row between"><span class="small muted">${fmtShort(x.d)}</span><span class="num">${eur2(num(x.a))} <button class="icon-btn" style="width:32px;height:32px" data-act="bdDel" data-id="${x.id}" aria-label="Supprimer">✕</button></span></div>`).join('')}</section>`;
  return h;
}
function budgetSheet() {
  const b = BUD(), c = b.credit || {}, car = b.car || {}, ins = b.ins || {};
  const f = (n, l, v, step = '0.01') => `<label class="field"><span>${l}</span><input type="number" step="${step}" inputmode="decimal" name="${n}" value="${v ?? ''}"></label>`;
  openSheet(`<form><h2>Mes chiffres</h2>
    ${f('inc', 'Salaire net par mois (€)', b.inc)}${f('tickets', 'Tickets restaurant par mois (€)', b.tickets)}${f('rent', 'Loyer, charges comprises (€)', b.rent)}
    <div class="grid2">${f('cm', 'Crédit : mensualité', c.m)}${f('cleft', 'Crédit : reste à payer', c.left)}</div>${f('cday', 'Crédit : jour du prélèvement', c.day || 4, '1')}
    <div class="grid2">${f('carm', 'Leasing : loyer mensuel', car.m)}${f('carn', 'Leasing : nombre de loyers', car.n || 36, '1')}</div>
    <label class="field"><span>Leasing : premier mois</span><input type="month" name="cars" value="${car.start || '2027-01'}"></label>
    <div class="grid2">${f('insm', 'Assurance : par mois', ins.m)}${f('insd', 'Assurance : jour', ins.day || 6, '1')}</div>
    ${f('living', 'Vie courante estimée par mois : courses, téléphone, essence, plaisirs (€)', b.living)}${f('trips', 'Voyages et week-ends : mis de côté par mois (€)', b.trips)}
    ${f('goal', 'Objectif d\'épargne sur l\'année (€)', b.goal || 10000, '1')}${f('ebookNet', 'Ebook : ce que tu touches par vente (€)', b.ebookNet)}
    ${sheetActions('')}</form>`, fd => {
    Object.assign(b, { inc: num(fd.get('inc')), tickets: num(fd.get('tickets')), rent: num(fd.get('rent')), living: num(fd.get('living')), trips: num(fd.get('trips')), goal: num(fd.get('goal')) || 10000, ebookNet: num(fd.get('ebookNet')),
      credit: { m: num(fd.get('cm')), left: num(fd.get('cleft')), day: +fd.get('cday') || 4 }, car: { m: num(fd.get('carm')), n: +fd.get('carn') || 36, start: fd.get('cars') || '2027-01' }, ins: { m: num(fd.get('insm')), day: +fd.get('insd') || 6 } });
    save(); render(); toast('Chiffres enregistrés ✨');
  });
}

/* ---------- Conseiller stratège ---------- */
const MODELS = [
  ['Inversion', 'Au lieu de « comment réussir ? », demande « comment être sûre d\'échouer ? ». Puis ne fais pas ça.'],
  ['Coût d\'opportunité', 'Chaque heure donnée à une tâche à faible valeur est une heure retirée à ce qui fait grossir ta vie.'],
  ['Loi de Parkinson', 'Une tâche prend le temps qu\'on lui donne. Donne-lui la moitié.'],
  ['Effet de levier', 'Une vidéo vue 10 000 fois vaut mieux que dix conversations. Construis ce qui travaille quand tu dors.'],
  ['Prime de risque', 'Le confort a un prix caché : les années où rien ne change.'],
  ['Avantage composé', '1 % de mieux par jour, c\'est 37 fois mieux en un an. L\'irrégularité détruit la courbe.'],
  ['Pré-mortem', 'Imagine que ton projet a échoué dans six mois. Écris pourquoi. Corrige ça aujourd\'hui.'],
  ['Test minimum', 'Avant de perfectionner, vends. Une personne qui paie vaut mille avis encourageants.'],
  ['Contrainte', 'Une seule contrainte limite tout ton système. Trouve-la, et ne travaille que sur elle.'],
  ['Décision à deux sens', 'Réversible : décide en 5 minutes. Irréversible : prends le temps. Tu confonds souvent les deux.'],
  ['Standard d\'exécution', 'Ce que tu tolères devient ton niveau. Fixe le minimum non négociable de la semaine.'],
  ['Identité', 'Ne vise pas « publier », deviens « celle qui publie ». Les actions suivent l\'identité.']
];
const STRAT_LIST = ['Première vérité', 'Ensuite'];
function recentActions(gid, days = 7) { const from = addDays(today(), -(days - 1)); return historyEntries(gid).filter(e => e.date >= from).length; }
function prioRate(days = 14) {
  const out = {}; let tot = 0, ok = 0;
  for (const [ds, d] of Object.entries(state.days)) { if (daysBetween(ds, today()) >= days || ds > today()) continue;
    for (const p of PILLARS) { const pr = d.prio?.[p.id]; if (!pr) continue; out[p.id] = out[p.id] || { t: 0, d: 0 }; out[p.id].t++; tot++; if (pr.done) { out[p.id].d++; ok++; } } }
  return { out, tot, ok };
}
function strategyAnalysis() {
  const b = BUD(), truths = [], steps = [], blind = [];
  const goalY = num(b.goal) || 10000;
  if (!bReady()) truths.push('Tu veux 2027 transformateur et tu ne mesures pas ton argent. Ce qui n\'est pas chiffré reste un souhait. Renseigne tes chiffres : c\'est la première action de la semaine.');
  else {
    const rows = budgetYear(), free = rows.reduce((s, r) => s + r.free, 0), gap = goalY - free, req = goalY / 12;
    if (!num(b.living)) truths.push('Tu ne sais pas où part ton argent : « vie courante » est vide. Tout calcul sans cette ligne te ment. Note-la, même approximative.');
    else if (gap > 0) truths.push(`Avec ton seul salaire, tu mets ${eur(Math.max(0, free))} de côté en ${b.year || 2027}. L'objectif est de ${eur(goalY)}. Il manque ${eur(gap)}. Ce n'est pas un manque de discipline, c'est un manque de revenu : ni se priver davantage, ni espérer ne combleront ${eur(gap / 12)} par mois.`);
    else truths.push(`Sur le papier, ${eur(goalY)} est faisable (${eur(free)} possibles). Le danger n'est pas le calcul, c'est le « je mettrai de côté ce qui reste ». Il ne restera jamais rien.`);
    const share = num(b.inc) ? (num(b.car?.m) + num(b.ins?.m)) / num(b.inc) : 0;
    if (share > 0.18) truths.push(`Voiture + assurance engloutissent ${Math.round(share * 100)} % de ton net. C'est ton plus gros poste après le loyer, et il est verrouillé ${b.car?.n || 36} mois. Chaque euro de revenu en plus doit d'abord servir à le rendre indolore.`);
    const first = rows[0].free, last = rows[11].free;
    steps.push(`Mets en place un virement automatique le jour de la paie : ${eur(Math.max(10, Math.floor(Math.max(first, 0) * 0.5 / 10) * 10))} dès janvier (la moitié de ce qui te reste), puis ${eur(Math.max(10, Math.floor(Math.max(last, 0) * 0.8 / 10) * 10))} une fois le crédit fini. L'argent qu'on ne voit pas n'est pas dépensé.`);
    if (gap > 0) {
      const net = num(b.ebookNet);
      steps.push(net > 0 ? `Il te faut ${eur(gap / 12)} de revenu annexe par mois : environ ${Math.ceil(gap / 12 / net)} vente${Math.ceil(gap / 12 / net) > 1 ? 's' : ''} de ton ebook par mois. Compte à rebours : combien de personnes voient ton offre chaque semaine ?` : `Il te faut ${eur(gap / 12)} de revenu annexe par mois. Renseigne ce que tu touches par vente d'ebook dans « Mes chiffres » : je te dirai combien de ventes par mois il te faut.`);
    }
    if (creditPlan().length) steps.push(`Crédit : ne le rembourse plus vite que si le TAEG est élevé. Sinon, bâtis d'abord un coussin de ${eur(num(b.rent) * 3 + 600)} (environ 3 mois de loyer et d'imprévus), puis attaque-le.`);
  }
  const { out, tot, ok } = prioRate(14);
  if (tot >= 6) {
    const rate = ok / tot, worst = Object.entries(out).filter(([, v]) => v.t >= 3).sort((a, b2) => a[1].d / a[1].t - b2[1].d / b2[1].t)[0];
    truths.push(`Sur 14 jours, tu tiens ${Math.round(rate * 100)} % de tes priorités.${worst && worst[1].d / worst[1].t < 0.5 ? ` Le pilier « ${pillar(worst[0]).name} » est celui que tu évites (${worst[1].d}/${worst[1].t}).` : ''} Un plan ne vaut que ce qui se passe à 9 h un mardi.`);
  }
  const quiet = state.goals.filter(g => g.id !== 'general' && ['p2', 'p3'].includes(g.pillar) && recentActions(g.id) === 0);
  if (quiet.length >= 2) blind.push(`Zéro action cette semaine sur : ${quiet.slice(0, 5).map(g => g.emoji + ' ' + g.name).join(', ')}. Tu dis « tout est important ». Ce qui est tout aussi important ne l'est pas : choisis-en deux.`);
  const why = {}; for (const d of Object.values(state.days)) for (const p of Object.values(d.prio || {})) if (!p.done) for (const w of p.why || []) why[w] = (why[w] || 0) + 1;
  const topWhy = Object.entries(why).sort((a, b2) => b2[1] - a[1])[0];
  if (topWhy && topWhy[1] >= 3) blind.push(`Ta raison n°1 quand ça ne se fait pas : « ${topWhy[0]} » (${topWhy[1]} fois). C'est un schéma, pas un hasard. Que changer dans ta journée pour qu'il n'ait plus lieu ?`);
  blind.push('Angle mort classique : tu prépares pour te rassurer. Les vidéos publiées et les candidatures envoyées comptent. Les plans, non.');
  const lev = ['ebook', 'promo', 'marque'].map(id => state.goals.find(g => g.id === id)).filter(Boolean);
  if (lev.length) steps.push(`Règle 80/20 de la semaine : chaque jour, une action qui rapproche d'une vente (${lev.map(g => g.name).join(', ')}). Le reste est secondaire. Une action visible par des clients vaut dix actions privées.`);
  return { truths, steps, blind };
}
function strategyPage() {
  const a = strategyAnalysis(), m = rotate(MODELS, today(), 5);
  let h = UI.pageHead('Conseiller stratège', 'Franc, précis, sans excuses.');
  h += `<section class="card" style="border-left:3px solid var(--gold)"><div class="card-kicker">1 · La vérité du jour</div>${a.truths.map(t => `<p style="margin:8px 0">${esc(t)}</p>`).join('')}</section>`;
  h += `<section class="card"><div class="card-kicker">2 · Stratégie à fort levier</div><ol style="margin:8px 0 0; padding-left:20px">${a.steps.map(s => `<li style="margin:8px 0">${esc(s)}</li>`).join('')}</ol></section>`;
  h += `<section class="card"><div class="card-kicker">3 · Angles morts</div>${a.blind.map(t => `<p style="margin:8px 0">${esc(t)}</p>`).join('')}</section>`;
  h += `<section class="card quiet"><div class="card-kicker">📐 Modèle mental du jour · ${esc(m[0])}</div><p class="quote" style="margin:6px 0 0">${esc(m[1])}</p></section>`;
  h += `<div class="row" style="gap:8px">${UI.btn('💶 Mon budget', 'sub', 'secondary', 'data-id="budget" style="flex:1"')}${UI.btn('📐 Frameworks', 'sub', 'secondary', 'data-id="frameworks" style="flex:1"')}</div>`;
  return h;
}
function strategyTeaser() {
  const a = strategyAnalysis(); if (!a.truths.length) return '';
  return UI.card({ kicker: '🎯 Vérité du jour', body: `<p style="margin:6px 0 12px">${esc(a.truths[0])}</p><button class="btn btn-quiet" data-act="goStrat">Ma stratégie ›</button>` });
}

MORE.splice(0, 0, ['strat', '🎯', 'Conseiller stratège'], ['budget', '💶', 'Budget 2027']);
MORE_VIEWS.budget = budgetPage; MORE_VIEWS.strat = strategyPage;
Object.assign(ACTIONS, {
  bdEdit() { budgetSheet(); },
  bdExtra(el) { state.ui.bdx = +el.dataset.id; save(); render(); },
  bdSave() { openSheet(`<form><h2>J'ai épargné</h2><label class="field"><span>Montant (€)</span><input type="number" step="0.01" inputmode="decimal" name="a" autofocus></label>${sheetActions('', 'Noter')}</form>`, fd => { const a = num(fd.get('a')); if (a) { BUD().saved = BUD().saved || []; BUD().saved.push({ id: uid(), d: today(), a }); save(); render(); toast('Bravo. Chaque euro compte 🌱'); } }); },
  bdDel(el) { BUD().saved = (BUD().saved || []).filter(x => x.id !== el.dataset.id); save(); render(); },
  goStrat() { state.ui.tab = 'more'; state.ui.sub = 'strat'; save(); render(); scrollTo(0, 0); },
});
