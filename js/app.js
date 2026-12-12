'use strict';
/* =========================================================
   Coque de l'appli : navigation, rendu, actions, notifications
   ========================================================= */
const TABS = [
  { id: 'today', label: 'Aujourd\'hui', ico: '☀︎' },
  { id: 'planning', label: 'Planning', ico: '◷' },
  { id: 'todo', label: 'To-do', ico: '☑︎' },
  { id: 'goals', label: 'Objectifs', ico: '◎' },
  { id: 'content', label: 'Contenu', ico: '▶︎' },
  { id: 'more', label: 'Plus', ico: '⋯' },
];
const APP_VERSION = '22';  // à augmenter à chaque mise à jour, comme version.txt
const VIEWS = {};      // chaque fichier de vue s'enregistre ici : VIEWS.today = () => html
const ACTIONS = {};    // data-act="nom" → ACTIONS.nom(el, event)

function render() {
  const ui = state.ui;
  document.documentElement.dataset.theme = state.settings.theme === 'auto' ? '' : state.settings.theme;
  $('#nav').innerHTML = `<div class="nav-brand">Ma Journée</div>` + TABS.map(t =>
    `<button class="nav-item ${ui.tab === t.id ? 'on' : ''}" data-act="tab" data-id="${t.id}" aria-label="${t.label}"><span class="ico">${t.ico}</span><span>${t.label}</span></button>`).join('');
  const view = VIEWS[ui.tab] || VIEWS.today;
  navSync();
  let html = view();
  // bouton retour : partout où l'on peut revenir en arrière (sauf si la page a déjà le sien)
  if (navDepth > 0 && !html.includes('data-act="back"')) html = `<button class="btn btn-quiet back-btn" data-act="back" style="margin-left:-12px">‹ Retour</button>` + html;
  $('#main').innerHTML = (ui.tab !== 'today' ? nowBar() : '') + html;
  $('#fab').classList.toggle('hidden', !!ui.hideFab);
  if (Timer.run) Timer.loop();
}

/* ---------- Historique : retour arrière (bouton, geste, touche Retour du navigateur) ----------
   Chaque « page » (onglet + sous-page + segment + jour affiché) devient une entrée d'historique. */
const NAV_KEYS = ['tab', 'sub', 'planSeg', 'contentSeg', 'gtab'];
let navDepth = 0, navRestoring = false, navCurrent = null;
const navSnap = () => Object.fromEntries(NAV_KEYS.map(k => [k, state.ui[k] ?? null]));
const navKey = o => JSON.stringify(NAV_KEYS.map(k => o[k] ?? null));
function navSync() {
  if (navRestoring) return;
  const cur = history.state;
  if (!cur || !cur.nav) { navCurrent = { nav: navSnap(), depth: 0 }; history.replaceState(navCurrent, ''); navDepth = 0; return; }
  navDepth = cur.depth || 0;
  if (navKey(cur.nav) === navKey(navSnap())) return;
  navDepth++; navCurrent = { nav: navSnap(), depth: navDepth };
  history.pushState(navCurrent, '');
}
window.addEventListener('popstate', e => {
  // un retour avec une fiche ouverte ferme d'abord la fiche
  if (!$('#sheetWrap').classList.contains('hidden')) { closeSheet(); if (navCurrent) history.pushState(navCurrent, ''); return; }
  const st = e.state; if (!st || !st.nav) return;
  navRestoring = true; navDepth = st.depth || 0; navCurrent = st;
  Object.assign(state.ui, st.nav); save(); render(); scrollTo(0, 0);
  navRestoring = false;
});
// geste : glisser depuis le bord gauche vers la droite = retour
(() => {
  let x0 = null, y0 = 0;
  document.addEventListener('touchstart', e => { const t = e.touches[0]; x0 = t.clientX < 28 ? t.clientX : null; y0 = t.clientY; }, { passive: true });
  document.addEventListener('touchend', e => {
    if (x0 === null) return; const t = e.changedTouches[0];
    if (t.clientX - x0 > 70 && Math.abs(t.clientY - y0) < 60) { if (!$('#sheetWrap').classList.contains('hidden')) closeSheet(); else if (navDepth > 0) history.back(); }
    x0 = null;
  }, { passive: true });
})();

/* Mini-bandeau « Maintenant » (toutes les pages sauf Aujourd'hui) */
function nowBar() {
  const b = currentBlock(); if (!b) return '';
  const left = b.e - nowMin(), lbl = blockLabel(b);
  return `<button class="nowbar" data-act="tab" data-id="today"><span class="pill" style="--c:${pillar(b.p).color}"></span><b>${esc(lbl || b.t)}</b><span class="num muted">encore ${fmtDur(left)}</span></button>`;
}

/* ---------- Actions ---------- */
Object.assign(ACTIONS, {
  tab(el) { state.ui.tab = el.dataset.id; state.ui.sub = null; save(); render(); scrollTo(0, 0); },
  sub(el) { state.ui.sub = el.dataset.id || null; save(); render(); scrollTo(0, 0); },
  back() { if (navDepth > 0) history.back(); else { state.ui.sub = null; save(); render(); scrollTo(0, 0); } },
  close() { closeSheet(); },
  breathe() { openBreath(); },
});

document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]');
  if (!el) { if (e.target.classList.contains('sheet-bg')) closeSheet(); return; }
  const fn = ACTIONS[el.dataset.act];
  if (fn) { if (el.tagName !== 'INPUT') e.preventDefault(); e.stopPropagation(); fn(el, e); }
});
document.addEventListener('toggle', e => {
  const f = e.target.closest?.('[data-fold]'); if (f) { state.ui.folds = state.ui.folds || {}; state.ui.folds[f.dataset.fold] = f.open; save(); }
}, true);
const foldOpen = (id, dflt) => (state.ui.folds && id in state.ui.folds) ? state.ui.folds[id] : dflt;

/* ---------- Notifications (fiables seulement appli ouverte sur iPhone : le Calendrier reste le canal principal) ---------- */
async function notify(title, body) {
  toast(`${title}${body ? ' · ' + body : ''}`, 5000);
  if (!('Notification' in window) || Notification.permission !== 'granted' || !state.settings.notif) return;
  try { const reg = await navigator.serviceWorker?.getRegistration(); if (reg) return reg.showNotification(title, { body, icon: 'icons/icon-192.png', tag: title }); } catch { }
  try { new Notification(title, { body, icon: 'icons/icon-192.png' }); } catch { }
}
const atTime = (ds, hm) => { const x = parseD(ds); const [h, m] = (hm || '09:00').split(':').map(Number); x.setHours(h, m, 0, 0); return x; };
function occursOn(r, d) {
  if (!r.active || !r.date || d < r.date) return false;
  const wd = parseD(d).getDay();
  return r.repeat === 'none' ? d === r.date : r.repeat === 'daily' ? true : r.repeat === 'weekdays' ? wd >= 1 && wd <= 5 : r.repeat === 'weekly' ? wd === parseD(r.date).getDay() : false;
}
function checkDue() {
  if (!state.settings.welcomed) return;
  const now = new Date(), t = today(), fired = state.fired; let changed = false;
  const fire = (key, when, title, body) => {
    if (fired[key]) return; const diff = now - when;
    if (diff >= 0 && diff < 30 * 60000) { fired[key] = 1; changed = true; notify(title, body); }
    else if (diff >= 30 * 60000) { fired[key] = 1; changed = true; }
  };
  for (const r of state.reminders) if (occursOn(r, t)) fire(`r:${r.id}:${t}`, atTime(t, r.time), r.title, '');
  for (const h of state.health) for (const m of h.before || []) fire(`h:${h.id}:${m}`, new Date(atTime(h.date, h.time) - m * 60000), `🩺 ${h.type}`, `${relDay(h.date)}${h.time ? ' à ' + h.time : ''}${h.place ? ' · ' + h.place : ''}`);
  // ordres de mission : 5 min avant et au début de chaque bloc
  if (state.settings.blockAlerts !== false) for (const b of day(t).blocks) {
    if (b.done || ['buffer', 'work'].includes(b.k)) continue;
    const lbl = blockLabel(b) || b.t;
    fire(`b5:${b.id}`, atTime(t, m2hm(b.s - 5)), `Dans 5 min : ${b.t}`, lbl !== b.t ? lbl : `${fmtDur(b.e - b.s)}.`);
    fire(`b0:${b.id}`, atTime(t, m2hm(b.s)), `${m2hm(b.s)}. ${b.t}.`, `${fmtDur(b.e - b.s)}. Go.`);
  }
  const bed = hm2m(state.settings.bed) || 1380;
  fire(`eve1:${t}`, atTime(t, m2hm(bed - 90)), 'Prépare ta tenue de sport', 'Demain commence ce soir.');
  fire(`eve2:${t}`, atTime(t, m2hm(bed - 60)), 'Coucher dans 1 h', 'Routine du soir.');
  fire(`eve3:${t}`, atTime(t, m2hm(bed - 30)), 'Écrans off', 'Ton cerveau range ta journée cette nuit.');
  if (changed) { const ks = Object.keys(fired); if (ks.length > 3000) ks.slice(0, 1500).forEach(k => delete fired[k]); save(); }
}
async function enableNotif() {
  if (!('Notification' in window)) return toast('Installe d\'abord l\'appli sur l\'écran d\'accueil.');
  const p = await Notification.requestPermission();
  state.settings.notif = p === 'granted'; save(); render();
  toast(p === 'granted' ? 'Notifications activées.' : 'Refusées. Modifiable dans Réglages iPhone > Notifications.');
}
ACTIONS.enableNotif = enableNotif;

/* ---------- Export Calendrier (.ics) ---------- */
const icsEsc = s => String(s || '').replace(/[\\;,]/g, m => '\\' + m).replace(/\n/g, '\\n');
const icsDT = (ds, m) => ds.replace(/-/g, '') + 'T' + m2hm(m).replace(':', '') + '00';
function icsEvent({ id, ds, s, e, title, desc = '', alarms = [0], rrule = '' }) {
  const L = ['BEGIN:VEVENT', `UID:${id}@ma-journee`, `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').slice(0, 15)}Z`,
    `DTSTART:${icsDT(ds, s)}`, `DTEND:${icsDT(e >= 1440 ? addDays(ds, 1) : ds, e % 1440)}`, `SUMMARY:${icsEsc(title)}`];
  if (desc) L.push(`DESCRIPTION:${icsEsc(desc)}`); if (rrule) L.push(`RRULE:${rrule}`);
  for (const a of alarms) L.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${icsEsc(title)}`, `TRIGGER:-PT${a}M`, 'END:VALARM');
  L.push('END:VEVENT'); return L.join('\r\n');
}
function buildICS(kind) {
  const ev = [], t = today();
  if (kind === 'week' || kind === 'all') for (let k = 0; k < 7; k++) {
    const ds = addDays(t, k);
    for (const b of day(ds).blocks) if (!['buffer', 'work'].includes(b.k)) ev.push(icsEvent({ id: `${ds}-${b.i}`, ds, s: b.s, e: b.e, title: b.t, desc: (b.slot && day(ds).prio[b.p]) ? day(ds).prio[b.p].title : '', alarms: [5, 0] }));
  }
  if (kind === 'reminders' || kind === 'all') for (const r of state.reminders) if (r.active && (r.repeat !== 'none' || r.date >= t)) {
    const wd = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];
    const rr = { none: '', daily: 'FREQ=DAILY', weekdays: 'FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR', weekly: `FREQ=WEEKLY;BYDAY=${wd[parseD(r.date).getDay()]}` }[r.repeat];
    const s = hm2m(r.time); ev.push(icsEvent({ id: r.id, ds: r.date, s, e: s + 15, title: r.title, rrule: rr }));
  }
  if (kind === 'health' || kind === 'all') for (const h of state.health) if (h.date >= t && h.time) {
    const s = hm2m(h.time); ev.push(icsEvent({ id: h.id, ds: h.date, s, e: s + 60, title: `🩺 ${h.type}${h.who ? ' · ' + h.who : ''}`, desc: [h.place, h.phone, h.notes].filter(Boolean).join('\n'), alarms: h.before?.length ? h.before : [60] }));
  }
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Ma Journee//FR', 'CALSCALE:GREGORIAN', ...ev, 'END:VCALENDAR'].join('\r\n');
}
async function exportICS(kind) {
  const text = buildICS(kind);
  if (!text.includes('BEGIN:VEVENT')) return toast('Rien à exporter pour le moment.');
  const name = { week: 'ma-semaine', reminders: 'mes-rappels', health: 'mes-rdv', all: 'ma-journee' }[kind] + '.ics';
  const file = new File([text], name, { type: 'text/calendar' });
  state.settings.lastExport = today(); state.settings.templatesDirty = false; save();
  if (navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file], title: name }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  downloadBlob(file, name);
}
function downloadBlob(blob, name) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000); }
ACTIONS.ics = el => exportICS(el.dataset.id);

/* ---------- Bienvenue (première ouverture sans lien perso) ---------- */
function welcome() {
  openSheet(`<form><h2>Bienvenue</h2><p class="muted">Une chose à la fois. Des vérités utiles. Jamais de culpabilité.</p>
    <label class="field"><span>Ton prénom</span><input name="name" required autocomplete="given-name"></label>
    ${sheetActions('', 'Commencer')}</form>`, fd => { state.profile.name = fd.get('name').trim(); state.settings.welcomed = true; save(); render(); });
}

/* ---------- Démarrage ---------- */
async function boot() {
  const back = load();
  const prof = await readProfileFromHash();
  // Le lien perso ne s'applique qu'une fois : rouvrir l'appli depuis ce lien ne change plus rien.
  if (prof && prof._sig !== state.profileSig) {
    snapshot('avant-lien', true);
    applyProfile(prof); state.profileSig = prof._sig;
    if (state.days[today()]) rebuildDay(today());   // garde tes coches, notes et priorités
    save(); setTimeout(() => toast(`Bienvenue ${state.profile.name} ✨ Ton profil est installé.`), 400);
  }
  if (state.timer) { Timer.run = state.timer; }
  render(); checkDue();
  { const last = localStorage.getItem('maJournee.lastVer'); localStorage.setItem('maJournee.lastVer', APP_VERSION);
    if (last && last !== APP_VERSION && sessionStorage.getItem('majDone') !== APP_VERSION) setTimeout(() => toast('Appli mise à jour ✨ Tes données sont intactes.'), 700); }
  if (sessionStorage.getItem('majDone') === APP_VERSION) { sessionStorage.removeItem('majDone'); setTimeout(() => toast('Appli mise à jour ✨ Tes données sont intactes.'), 700); }
  if (!state.settings.welcomed) setTimeout(welcome, 300);
  else if (back) setTimeout(() => toast(`${plural(back, 'tâche')} ${back > 1 ? 'reviennent' : 'revient'} tranquillement dans tes objectifs.`), 800);
  setInterval(() => { checkDue(); if ($('#sheetWrap').classList.contains('hidden') && !document.activeElement?.matches('input,textarea,select')) render(); }, 30000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { checkUpdate(); checkDue(); if ($('#sheetWrap').classList.contains('hidden')) render(); } });
  if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => { });
  navigator.storage?.persist?.();
  checkUpdate();
}
/* Mises à jour automatiques : à chaque ouverture ou retour dans l'appli, on regarde s'il y a une nouvelle version.
   Si oui, l'appli se recharge toute seule. Tes données ne bougent pas (elles sont sur ton appareil). */
async function checkUpdate() {
  try {
    const r = await fetch('version.txt?t=' + Date.now(), { cache: 'no-store' }); if (!r.ok) return;
    const v = (await r.text()).trim(); if (!/^\d+$/.test(v) || v === APP_VERSION) { sessionStorage.removeItem('majTry'); return; }
    const tries = +(sessionStorage.getItem('majTry') || 0); if (tries >= 2) return;   // jamais de boucle
    const reg = await navigator.serviceWorker?.getRegistration(); await reg?.update().catch(() => { });
    const busy = !$('#sheetWrap').classList.contains('hidden') || document.activeElement?.matches('input,textarea,select');
    if (busy) return;
    sessionStorage.setItem('majTry', tries + 1); save();
    sessionStorage.setItem('majDone', v);
    location.reload();
  } catch { }
}
document.addEventListener('DOMContentLoaded', boot);
