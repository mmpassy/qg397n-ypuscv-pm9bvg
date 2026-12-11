'use strict';
/* =========================================================
   Données : piliers, objectifs, état, migration, profil perso
   Rien de personnel ici : le profil arrive par le lien perso
   et reste dans le stockage local de l'appareil.
   ========================================================= */
const KEY = 'maJournee.v2', KEY_V1 = 'maJournee.v1';

const PILLARS = [
  { id: 'p1', name: 'Mindset', short: 'Mindset', emoji: '🧠', color: 'var(--p1)' },
  { id: 'p2', name: 'Business', short: 'Business', emoji: '💼', color: 'var(--p2)' },
  { id: 'p3', name: 'Emploi & Finances', short: 'Emploi', emoji: '💰', color: 'var(--p3)' },
  { id: 'p4', name: 'Santé & forme', short: 'Santé', emoji: '💪', color: 'var(--p4)' },
  { id: 'p5', name: 'Élévation', short: 'Élévation', emoji: '✨', color: 'var(--p5)' },
];
const pillar = id => PILLARS.find(p => p.id === id) || { id: 'pm', name: 'Perso & maison', short: 'Maison', emoji: '🏠', color: 'var(--pm)' };

const DEFAULT_GOALS = [
  { id: 'zen', pillar: 'p1', name: 'Méditation', emoji: '🧘‍♀️', target: 7 },
  { id: 'journal', pillar: 'p1', name: 'Journal', emoji: '✍️', target: 5 },
  { id: 'devperso', pillar: 'p1', name: 'Développement personnel', emoji: '🌱', target: 3 },
  { id: 'ebook', pillar: 'p2', name: 'Mon ebook', emoji: '📘', target: 3 },
  { id: 'rituel', pillar: 'p2', name: 'Mon 2e projet', emoji: '📗', target: 3 },
  { id: 'promo', pillar: 'p2', name: 'Promotion réseaux', emoji: '📱', target: 7 },
  { id: 'marque', pillar: 'p2', name: 'Ma marque', emoji: '🌿', target: 2 },
  { id: 'emploi', pillar: 'p3', name: 'Candidatures', emoji: '💼', target: 5 },
  { id: 'annexe', pillar: 'p3', name: 'Projet annexe', emoji: '🧩', target: 2 },
  { id: 'budget', pillar: 'p3', name: 'Budget', emoji: '💶', target: 2 },
  { id: 'immo', pillar: 'p3', name: 'Immobilier', emoji: '🏡', target: 1 },
  { id: 'sport', pillar: 'p4', name: 'Sport', emoji: '🏃‍♀️', target: 7 },
  { id: 'forme', pillar: 'p4', name: 'Perte de poids', emoji: '🥗', target: 5 },
  { id: 'sante', pillar: 'p4', name: 'Santé', emoji: '🩺', target: 0 },
  { id: 'lecture', pillar: 'p5', name: 'Lecture', emoji: '📚', target: 5 },
  { id: 'ia', pillar: 'p5', name: 'IA', emoji: '🤖', target: 3 },
  { id: 'beaute', pillar: 'p5', name: 'Beauty maxing', emoji: '💆‍♀️', target: 7 },
  { id: 'culture', pillar: 'p5', name: 'Culture', emoji: '🎨', target: 1 },
  { id: 'sorties', pillar: 'p5', name: 'Sorties', emoji: '🎈', target: 1 },
  { id: 'soin', pillar: 'p5', name: 'Soin de soi', emoji: '🛁', target: 2 },
  { id: 'general', pillar: null, name: 'To-do générale', emoji: '📥', target: 0 },
  { id: 'perso', pillar: null, name: 'Perso & maison', emoji: '🏠', target: 0 },
];
/* Durées par défaut (minutes), modifiables par objectif (✎) et par tâche. */
const DEFAULT_EST = { zen: 10, journal: 15, devperso: 20, ebook: 45, rituel: 45, promo: 30, marque: 30, emploi: 45, annexe: 30, budget: 30, immo: 30, sport: 30, forme: 20, sante: 15, lecture: 30, ia: 30, beaute: 15, culture: 30, sorties: 60, soin: 20, perso: 15, general: 15 };
const estFor = gid => (state?.goals?.find(g => g.id === gid)?.est) || DEFAULT_EST[gid] || 25;
const EST_OPTS = [5, 10, 15, 20, 25, 30, 45, 60, 90, 120, 180];
const SUGGEST = {
  zen: ['Méditer 5 min', 'Respirer 2 min, yeux fermés', 'Marcher 5 min sans téléphone'],
  journal: ['Écrire 3 lignes sur ma journée', 'Écrire 3 gratitudes', 'Noter ce qui m\'a fait peur aujourd\'hui'],
  devperso: ['Lire 1 fiche framework', 'Écouter 10 min de podcast inspirant', 'Relire ma vision'],
  ebook: ['Noter 1 amélioration (max 10 min)', 'Relire 1 page de vente', 'Répondre à 1 cliente'],
  rituel: ['Avancer 1 petite tâche (10 min)', 'Noter 3 idées'],
  promo: ['Filmer 30 secondes', 'Écrire 1 script court', 'Publier la vidéo prête', 'Répondre aux commentaires'],
  marque: ['Noter 3 idées pour ma marque', 'Regarder 2 marques inspirantes', 'Avancer 1 petite tâche'],
  emploi: ['Envoyer 1 candidature', 'Lire 3 offres', 'Adapter 1 section du CV', 'Écrire à 1 contact LinkedIn'],
  annexe: ['Avancer 1 étape (10 min)'],
  budget: ['Noter mes dépenses du jour', 'Vérifier mon compte (5 min)', 'Virer 20 € sur l\'épargne'],
  immo: ['Regarder 3 annonces', 'Simuler 1 prêt', 'Lire 1 article sur l\'achat'],
  sport: ['Séance de 35 min', '15 min de marche', '10 min d\'étirements', 'Préparer ma tenue de sport'],
  forme: ['Boire 1,5 L d\'eau', 'Déjeuner équilibré', 'Peser / mesurer (1 min)'],
  sante: ['Prendre un RDV', 'Préparer mes questions pour le médecin'],
  lecture: ['Lire 10 pages', 'Lire 20 minutes', 'Noter 1 idée retenue'],
  ia: ['Regarder 1 tuto IA (15 min)', 'Tester 1 outil IA', 'Faire 1 leçon'],
  beaute: ['Massage du visage 5 min', 'Routine soin du soir', 'Masque visage', 'Gommage doux', 'Soin des ongles'],
  culture: ['Choisir 1 expo ou film', 'Écouter 1 album en entier'],
  sorties: ['Proposer une sortie', 'Balade dehors 20 min'],
  soin: ['Bain cocooning', 'Coucher 30 min plus tôt'],
  perso: ['Ranger 1 tiroir', 'Lancer une machine', 'Appeler quelqu\'un que j\'aime'],
};

let state;
const goal = id => state.goals.find(g => g.id === id) || DEFAULT_GOALS.find(g => g.id === 'perso');
const goalPillar = id => goal(id).pillar;

function defaults() {
  const t = today();
  return {
    v: 2, created: t,
    ui: { tab: 'today', sub: null, goalsOpen: {}, contentSeg: 'pipeline', planningDate: t },
    profile: { name: '', chart: { soleil: '', lune: '', asc: '' }, natal: null, astroNotes: [], anchor: '', accounts: [], priorityOrder: ['emploi', 'ebook', 'rituel', 'marque'], lifePath: null },
    settings: {
      wake: { wk: '06:30', we: '07:00' }, bed: '23:00',
      work: { on: true, label: 'Travail', days: [1, 2, 3, 4, 5], start: '09:00', end: '18:00', lunchStart: '12:15', lunchEnd: '13:15' },
      theme: 'auto', showBible: true, showNeuro: true, showCulture: true, liveNews: false, notif: false, taskRemind: true, backupReminder: true, welcomed: false,
    },
    goals: DEFAULT_GOALS.map(g => ({ ...g })),
    tasks: [
      { id: uid(), title: 'Méditer 5 minutes', goal: 'zen', date: t, time: null, est: 10, steps: [], done: false, created: t },
      { id: uid(), title: 'Envoyer 1 candidature', goal: 'emploi', date: t, time: null, est: 45, created: t, done: false,
        steps: [{ t: 'Choisir 1 offre', d: false }, { t: 'Adapter 2 lignes du CV', d: false }, { t: 'Cliquer sur Envoyer', d: false }] },
      { id: uid(), title: 'Filmer 30 secondes', goal: 'promo', date: t, time: null, est: 30, steps: [], done: false, created: t },
    ],
    reminders: [
      { id: uid(), title: 'Boire un grand verre d\'eau 💧', date: t, time: '10:00', repeat: 'daily', goal: 'forme', active: true },
    ],
    health: [],
    days: {},
    content: { videos: [], ideas: [], improvements: [], stats: [] },
    logs: [],
    fired: {}, seen: {},
  };
}

/* ---------- Migration v1 → v2 (l'ancienne sauvegarde v1 est conservée intacte) ---------- */
function migrateV1(o) {
  const s = defaults();
  const st = o.settings || {};
  s.profile.name = st.name || '';
  if (st.chart) s.profile.chart = { ...s.profile.chart, ...st.chart };
  Object.assign(s.settings, { showBible: st.showBible !== false, showNeuro: st.showNeuro !== false, notif: !!st.notif, taskRemind: st.taskRemind !== false, welcomed: !!st.welcomed });
  // objectifs : on garde les noms personnalisés et les objectifs créés par l'utilisatrice
  // anciens identifiants d'objectifs : on retrouve le bon par le nom d'origine (« Ma marque ») sans rien coder en dur
  const ID = {}; for (const g0 of o.goals || []) if (!s.goals.some(x => x.id === g0.id)) { const m = s.goals.find(x => x.name === g0.name); if (m) ID[g0.id] = m.id; }
  const rid = id => ID[id] || id;
  for (const g0 of o.goals || []) {
    const g = { ...g0, id: rid(g0.id) };
    const mine = s.goals.find(x => x.id === g.id);
    const defaultV1Names = ['Nouvel emploi', 'Sport quotidien', 'Perte de poids', 'Ebook & TikTok', 'Lecture', 'Apprendre l\'IA', 'Ma marque', 'Budget', 'Achat immobilier 2027', 'Méditation', 'Beauty maxing', 'Soin de soi', 'Sorties', 'Santé', 'Perso'];
    if (mine) { if (!defaultV1Names.includes(g.name)) mine.name = g.name; if (g.target) mine.target = g.target; }
    else s.goals.push({ id: g.id, pillar: null, name: g.name, emoji: g.emoji || '⭐', target: g.target || 0 });
  }
  s.tasks = (o.tasks || []).map(t => ({ id: t.id, title: t.title, goal: rid(t.goal || 'perso'), date: t.date || null, time: t.time || null, est: t.dur || 15,
    steps: t.steps || [], done: !!t.done, doneAt: t.doneAt || null, remind: t.remind !== false, created: t.doneAt || today(), postponed: 0, edits: 0 }));
  s.reminders = (o.reminders || []).map(r => ({ ...r, goal: rid(r.goal) }));
  s.health = (o.health || []).map(h => ({ ...h }));
  const e = o.ebook || {};
  const stage = { idee: 'idee', prete: 'montee', publiee: 'publiee' };
  s.content.videos = (e.posts || []).map(p => ({ id: p.id, title: p.idea, account: null, family: '', stage: stage[p.status] || 'idee', date: p.date, time: p.time, platform: p.platform, notes: p.notes || '', created: p.date }));
  s.content.ideas = (e.ideas || []).map(i => ({ id: i.id, t: i.t, family: '' }));
  s.content.improvements = e.improvements || [];
  s.fired = o.fired || {};
  return s;
}

function load() {
  let raw = null;
  try { raw = JSON.parse(localStorage.getItem(KEY)); } catch { }
  if (!raw) { let v1 = null; try { v1 = JSON.parse(localStorage.getItem(KEY_V1)); } catch { } raw = v1 ? migrateV1(v1) : defaults(); }
  state = upgrade(raw);
  if (!state.migEst) { state.migEst = 1; for (const t of state.tasks) if (!t.done && !t.estUser) t.est = Math.max(t.est || 0, estFor(t.goal)); }
  snapshot('auto');
  state.ui.planningDate = today(); state.ui.gdate = today();
  // les tâches non faites des jours passés reviennent doucement dans les objectifs (jamais « en retard »)
  let back = 0;
  for (const t of state.tasks) if (t.date && t.date < today() && !t.done && t.goal !== 'general') { t.date = null; t.time = null; t.postponed = (t.postponed || 0) + 1; back++; }
  for (const t of state.tasks) if (t.goal === 'general' && !t.done && t.due) { const ws = weekStart(today()), ym = today().slice(0, 7); if ((t.due.k === 'week' && t.due.v < ws) || (t.due.k === 'month' && t.due.v < ym)) t.due = null; }
  save();
  return back;
}
/* complète un état existant avec les nouveaux champs, sans rien perdre */
function upgrade(s) {
  const d = defaults();
  for (const k of Object.keys(d)) if (s[k] === undefined) s[k] = d[k];
  s.ui = { ...d.ui, ...s.ui }; s.settings = { ...d.settings, ...s.settings, work: { ...d.settings.work, ...(s.settings || {}).work }, wake: { ...d.settings.wake, ...(s.settings || {}).wake } };
  s.profile = { ...d.profile, ...s.profile }; s.content = { ...d.content, ...s.content };
  for (const g of DEFAULT_GOALS) if (!s.goals.find(x => x.id === g.id)) s.goals.push({ ...g });
  return s;
}
/* Instantanés automatiques : une copie par jour, les 10 derniers jours, sur l'appareil. */
const SNAP_KEY = 'maJournee.v2.snaps';
function snapshots() { try { return JSON.parse(localStorage.getItem(SNAP_KEY)) || []; } catch { return []; } }
function snapshot(reason = 'auto', force = false) {
  if (!state) return;
  const list = snapshots(), d = today();
  if (!force && list.some(x => x.d === d && x.r === 'auto')) return;
  list.push({ d, at: nowHM(), r: reason, data: JSON.stringify(state) });
  while (list.length > 10) list.shift();
  try { localStorage.setItem(SNAP_KEY, JSON.stringify(list)); } catch { list.splice(0, 5); try { localStorage.setItem(SNAP_KEY, JSON.stringify(list)); } catch { } }
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { console.warn('Sauvegarde impossible', e); } }

/* ---------- Profil personnel via le lien (#q= compressé, #p= ancien format) ---------- */
async function readProfileFromHash() {
  const m = location.hash.match(/^#([pq])=([A-Za-z0-9_-]+)/); if (!m) return null;
  history.replaceState(null, '', location.pathname + location.search);
  try {
    const bin = Uint8Array.from(atob(m[2].replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
    let text;
    if (m[1] === 'q' && 'DecompressionStream' in window) {
      const stream = new Blob([bin]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
      text = await new Response(stream).text();
    } else text = new TextDecoder().decode(bin);
    const cfg = JSON.parse(text);
    let h = 5381; for (const c of m[2]) h = ((h * 33) ^ c.charCodeAt(0)) >>> 0;
    cfg._sig = m[1] + h.toString(36) + m[2].length;
    return cfg;
  } catch (e) { console.warn('Lien de profil illisible', e); return null; }
}
function applyProfile(cfg) {
  const p = state.profile, st = state.settings;
  if (cfg.n) p.name = cfg.n;
  if (cfg.c) p.chart = { ...p.chart, ...cfg.c };
  for (const k of ['natal', 'astroNotes', 'anchor', 'accounts', 'priorityOrder', 'lifePath', 'birth', 'families']) if (cfg[k] !== undefined) p[k] = cfg[k];
  for (const [id, v] of Object.entries(cfg.g || {})) { const g = state.goals.find(x => x.id === id); if (g) Object.assign(g, typeof v === 'string' ? { name: v } : v); }
  if (cfg.wake) st.wake = { ...st.wake, ...cfg.wake };
  if (cfg.bed) st.bed = cfg.bed;
  if (cfg.work) st.work = { ...st.work, ...cfg.work };
  if (cfg.b) state.budget = { goal: 10000, year: 2027, saved: [], ...(state.budget || {}), ...cfg.b };
  if (cfg.templates) state.templates = cfg.templates;
  for (const [title, date, time, goalId] of cfg.r || []) if (!state.reminders.some(r => r.title === title))
    state.reminders.push({ id: uid(), title, date, time, repeat: 'none', goal: goalId || 'perso', active: true });
  // vidéos (titre, compte, famille, étape, notes) : ajoutées une seule fois
  for (const [title, account, family, stage, notes] of cfg.v || []) if (!state.content.videos.some(v => v.title === title))
    state.content.videos.push({ id: uid(), title, account: account || null, family: family || '', stage: stage || 'script', date: null, time: null, notes: notes || '', created: today(), updated: today() });
  st.welcomed = true;
  save();
}
