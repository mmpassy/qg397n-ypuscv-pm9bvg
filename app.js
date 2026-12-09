'use strict';
/* =========================================================
   Ma Journée — appli personnelle, hors ligne, données sur l'appareil
   ========================================================= */

// ---------- Outils ----------
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const pad = n => String(n).padStart(2, '0');
const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parseD = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const today = () => iso(new Date());
const addDays = (s, n) => { const d = parseD(s); d.setDate(d.getDate() + n); return iso(d); };
const nowHM = () => { const d = new Date(); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const MOIS_C = ['janv', 'févr', 'mars', 'avr', 'mai', 'juin', 'juil', 'août', 'sept', 'oct', 'nov', 'déc'];
const fmtDate = s => { const d = parseD(s); return `${JOURS[d.getDay()]} ${d.getDate()} ${MOIS[d.getMonth()]}`; };
const daysBetween = (a, b) => Math.round((parseD(b) - parseD(a)) / 86400000);
const relDay = s => {
  const n = daysBetween(today(), s);
  if (n === 0) return "aujourd'hui"; if (n === 1) return 'demain'; if (n === -1) return 'hier';
  if (n > 1 && n < 7) return `dans ${n} jours`; if (n < 0) return `il y a ${-n} jours`;
  return fmtDate(s);
};
const dayHash = (s, salt = 0) => { let h = 7 + salt; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
const pick = (arr, s, salt) => arr[dayHash(s, salt) % arr.length];

// ---------- Contenus ----------
const DEFAULT_GOALS = [
  { id: 'emploi', name: 'Nouvel emploi', emoji: '💼', color: '#7C6BA8', target: 5 },
  { id: 'sport', name: 'Sport quotidien', emoji: '🏃‍♀️', color: '#D98E73', target: 7 },
  { id: 'forme', name: 'Perte de poids', emoji: '🥗', color: '#8BA888' },
  { id: 'ebook', name: 'Ebook & TikTok', emoji: '📱', color: '#C9A45C', target: 3 },
  { id: 'lecture', name: 'Lecture', emoji: '📚', color: '#9C7B5C', target: 5 },
  { id: 'ia', name: 'Apprendre l\'IA', emoji: '🤖', color: '#5C8DA8', target: 3 },
  { id: 'zurii', name: 'Ma marque', emoji: '🌿', color: '#6E9E7E' },
  { id: 'budget', name: 'Budget', emoji: '💶', color: '#B5895A' },
  { id: 'immo', name: 'Achat immobilier 2027', emoji: '🏡', color: '#A0708C' },
  { id: 'zen', name: 'Méditation', emoji: '🧘‍♀️', color: '#9A8BC4', target: 7 },
  { id: 'beaute', name: 'Beauty maxing', emoji: '💆‍♀️', color: '#E09AAE', target: 7 },
  { id: 'soin', name: 'Soin de soi', emoji: '🛁', color: '#D7A1A8' },
  { id: 'sorties', name: 'Sorties', emoji: '🎈', color: '#E0A458' },
  { id: 'sante', name: 'Santé', emoji: '🩺', color: '#7FA6A0' },
  { id: 'perso', name: 'Perso', emoji: '🏠', color: '#A89F95' },
];
const SUGGEST = {
  emploi: ['Lire 3 offres d\'emploi', 'Mettre à jour 1 section du CV', 'Envoyer 1 candidature', 'Écrire à 1 contact LinkedIn', 'Préparer 1 réponse d\'entretien'],
  sport: ['10 min de marche', '15 min de yoga', 'Séance courte de 20 min', 'Étirements 5 min', 'Préparer mes affaires de sport'],
  forme: ['Boire 1,5 L d\'eau', 'Préparer un déjeuner équilibré', 'Ajouter des légumes au dîner', 'Faire la liste de courses saine'],
  ebook: ['Filmer 1 TikTok', 'Écrire 3 idées de posts', 'Répondre aux commentaires', 'Relire 1 chapitre'],
  lecture: ['Lire 10 pages', 'Lire 20 minutes', 'Noter 1 idée retenue'],
  ia: ['Regarder 1 tuto IA (15 min)', 'Tester 1 nouvel outil IA', 'Faire 1 leçon de formation'],
  zurii: ['Noter 3 idées pour ma marque', 'Regarder 2 marques inspirantes', 'Avancer 1 petite tâche pour ma marque'],
  budget: ['Noter mes dépenses du jour', 'Vérifier mon compte (5 min)', 'Préparer mon budget du mois'],
  immo: ['Regarder 3 annonces', 'Simuler 1 prêt immobilier', 'Mettre de côté ce mois-ci'],
  zen: ['Méditer 5 min', 'Respirer 1 min', 'Écrire 3 gratitudes'],
  beaute: ['Massage du visage 5 min (gua sha ou rouleau)', 'Routine soin du matin + SPF', 'Routine soin du soir', 'Masque visage', 'Gommage doux', 'Hydrater tout le corps', 'Masque capillaire', 'Soin des ongles', 'Drainage lymphatique du visage', 'Dormir 8 h (sommeil beauté)', 'Boire 1,5 L d\'eau'],
  soin: ['Masque capillaire', 'Bain ou douche cocooning', 'Se coucher 30 min plus tôt'],
  sorties: ['Proposer une sortie à une amie', 'Chercher 1 expo ou resto', 'Balade dehors 20 min'],
  sante: ['Prendre RDV', 'Préparer mes questions pour le médecin', 'Ranger mes ordonnances'],
  perso: ['Ranger 1 tiroir', 'Lancer une machine', 'Appeler quelqu\'un que j\'aime'],
};
const QUOTES = [
  'Une seule chose à la fois. C\'est comme ça qu\'on avance loin.',
  'Tu n\'as pas besoin d\'être parfaite, juste de commencer.',
  'Chaque petite victoire compte. Même celle-ci.',
  'Tu deviens la meilleure version de toi un petit pas après l\'autre.',
  'Ralentir n\'est pas reculer.',
  'Ce que tu fais aujourd\'hui construit la femme que tu seras en 2027.',
  'Ta valeur ne dépend pas de ta to-do list.',
  'Commence petit. Commence maintenant. Commence imparfaite.',
  'Tu as déjà traversé des jours plus difficiles. Celui-ci, tu peux le vivre doucement.',
  'Respire. Tu es exactement là où tu dois être.',
  'La discipline, c\'est se souvenir de ce que l\'on veut vraiment.',
  'Le progrès, pas la perfection.',
  'Sois aussi douce avec toi que tu l\'es avec les autres.',
  'Ton ebook est fini. Tu sais aller au bout des choses.',
  'Les grandes choses sont faites d\'une série de petites choses réunies.',
  'Aujourd\'hui, choisis une chose qui te rapproche de tes rêves.',
  'Reporter n\'est pas échouer. C\'est choisir le bon moment.',
  'Tu es la créatrice de ta vie, pas la spectatrice.',
  'Prends soin de toi : c\'est la base de tout le reste.',
  'Ce qui est fait aujourd\'hui n\'est plus à faire demain.',
  'Tu mérites la vie que tu es en train de construire.',
  'Une graine plantée aujourd\'hui est un arbre en 2027.',
  'Ton calme est ton super-pouvoir.',
  'Fais-le pour la toi de demain. Elle te remerciera.',
  'Il n\'y a pas de retard dans ta vie, seulement ton propre rythme.',
  'Petit pas + régularité = grands résultats.',
  'Tu attires ce que tu es prête à recevoir.',
  'Célèbre ce que tu as fait, pas seulement ce qu\'il reste.',
];
const DONE_MSG = ['Bravo ✨', 'Une victoire de plus 🌟', 'Fière de toi 💛', 'Et une de faite ! 🌙', 'Tu avances, c\'est beau 🌿', 'Le futur toi te dit merci ✨', 'Yes ! 🎉'];
const POSTPONE_MSG = ['Reporté à demain, sans culpabilité 🌙', 'C\'est noté pour demain. Tu as le droit 💛', 'Demain sera parfait pour ça 🌿'];
const SIGNS = [ // [nom, symbole, élément, jour début (MMDD)]
  ['Capricorne', '♑', 'terre', 1222], ['Verseau', '♒', 'air', 120], ['Poissons', '♓', 'eau', 219], ['Bélier', '♈', 'feu', 321],
  ['Taureau', '♉', 'terre', 420], ['Gémeaux', '♊', 'air', 521], ['Cancer', '♋', 'eau', 621], ['Lion', '♌', 'feu', 723],
  ['Vierge', '♍', 'terre', 823], ['Balance', '♎', 'air', 923], ['Scorpion', '♏', 'eau', 1023], ['Sagittaire', '♐', 'feu', 1122],
];
const SEASON_TIP = {
  'Capricorne': 'Saison de la structure : idéale pour poser tes objectifs et ton budget.',
  'Verseau': 'Saison des idées neuves : ose une approche différente.',
  'Poissons': 'Saison de l\'intuition : écoute ce que ton corps et ton cœur te disent.',
  'Bélier': 'Saison des départs : lance ce que tu repousses depuis longtemps.',
  'Taureau': 'Saison de la stabilité : construis lentement, solidement.',
  'Gémeaux': 'Saison de la communication : parfaite pour tes posts et ton réseau.',
  'Cancer': 'Saison du cocon : prends soin de ton foyer et de toi.',
  'Lion': 'Saison de la lumière : montre-toi, partage ton ebook avec fierté.',
  'Vierge': 'Saison de l\'organisation : range, trie, simplifie.',
  'Balance': 'Saison de l\'équilibre : entre travail, repos et plaisir.',
  'Scorpion': 'Saison de la transformation : laisse partir ce qui ne te sert plus.',
  'Sagittaire': 'Saison de l\'expansion : vise loin, apprends, ouvre-toi.',
};
const ELEMENT_TIP = {
  feu: ['Ton feu intérieur est là : canalise-le sur UNE chose.', 'Bouge ton corps, ton énergie suivra.', 'Ose demander ce que tu veux aujourd\'hui.'],
  terre: ['Ancre-toi : un pas concret vaut mieux que dix plans.', 'Ton corps a besoin de régularité : eau, marche, sommeil.', 'Construis tranquillement, tu es solide.'],
  air: ['Écris tes idées avant qu\'elles ne s\'envolent.', 'Une conversation peut t\'ouvrir une porte aujourd\'hui.', 'Allège ta liste : garde l\'essentiel.'],
  eau: ['Accueille tes émotions sans les juger.', 'Ton intuition est un guide fiable aujourd\'hui.', 'Un moment de douceur rechargera ton énergie.'],
};
const MOON = [ // phase, emoji, conseil
  ['Nouvelle lune', '🌑', 'Moment idéal pour poser une intention. Écris ce que tu veux attirer.'],
  ['Premier croissant', '🌒', 'L\'énergie monte : fais le premier petit pas vers ton intention.'],
  ['Premier quartier', '🌓', 'Passe à l\'action, même imparfaitement. Les obstacles sont des tests.'],
  ['Lune gibbeuse', '🌔', 'Ajuste et peaufine. Tu y es presque.'],
  ['Pleine lune', '🌕', 'Célèbre ce que tu as accompli. Lâche ce qui te pèse.'],
  ['Lune disséminatrice', '🌖', 'Partage ce que tu sais : parfait pour publier du contenu.'],
  ['Dernier quartier', '🌗', 'Fais le tri : qu\'est-ce que tu peux simplifier ?'],
  ['Dernier croissant', '🌘', 'Repose-toi, ralentis. Tu prépares le prochain cycle.'],
];
const PLATFORMS = ['TikTok', 'Instagram', 'Facebook', 'YouTube', 'Pinterest', 'LinkedIn', 'Autre'];
const HEALTH_TYPES = ['Médecin généraliste', 'Gynécologue', 'Dentiste', 'Dermatologue', 'Ophtalmologue', 'Kiné', 'Prise de sang', 'Radiologie / échographie', 'Psy', 'Nutritionniste', 'Autre spécialiste'];
const BEFORE_OPTS = [[10080, '1 semaine'], [1440, '1 jour'], [180, '3 h'], [60, '1 h'], [30, '30 min']];

// Thème natal (modifiable dans Réglages)
const DEFAULT_CHART = { soleil: '', lune: '', asc: '' };
const CHART_MSG = {
  soleil: { // ton essence
    Scorpion: ['Ton Soleil en Scorpion te donne une force immense : quand tu t\'engages, tu vas au fond des choses.', 'Scorpion, tu sais te transformer. Chaque petit pas d\'aujourd\'hui fait partie de ta renaissance.', 'Ton intensité est un cadeau : dirige-la vers UNE seule chose aujourd\'hui.', 'Tu ressens tout profondément. Prends soin de ton énergie avant de la donner.'],
  },
  lune: { // tes besoins émotionnels
    Lion: ['Ta Lune en Lion a besoin de briller : célèbre chaque victoire, même minuscule.', 'Ton cœur de Lion aime créer : un TikTok, une idée, un moment joyeux, tout compte.', 'Tu as besoin de te sentir fière de toi. Coche une chose, et savoure.', 'Lune en Lion : un peu de jeu et de plaisir rechargent ta motivation.'],
  },
  asc: { // ta façon d'avancer
    Capricorne: ['Ton Ascendant Capricorne construit sur le long terme : 2027 se prépare aujourd\'hui.', 'Capricorne, tu avances comme une montagne : lentement, sûrement, sans t\'arrêter.', 'Une petite structure t\'apaise : ta priorité du jour est ton point d\'ancrage.', 'Tu es plus solide que tu ne le crois. Un pas concret, et c\'est déjà une réussite.'],
  },
};
const SIGN_TRAIT = { // pour les signes non détaillés
  'Bélier': 'élan et courage', 'Taureau': 'patience et ancrage', 'Gémeaux': 'curiosité et légèreté', 'Cancer': 'douceur et intuition', 'Lion': 'rayonnement et créativité', 'Vierge': 'précision et soin', 'Balance': 'harmonie et équilibre', 'Scorpion': 'profondeur et transformation', 'Sagittaire': 'optimisme et liberté', 'Capricorne': 'persévérance et ambition', 'Verseau': 'originalité et vision', 'Poissons': 'sensibilité et imagination',
};
const MOON_IN = { // la Lune du jour traverse…
  'Bélier': 'énergie d\'action : idéal pour commencer quelque chose', 'Taureau': 'journée douce et concrète : prends soin de ton corps', 'Gémeaux': 'journée bavarde : écris, échange, publie', 'Cancer': 'journée cocon : écoute tes émotions', 'Lion': 'journée lumineuse : montre-toi, crée, ose', 'Vierge': 'journée pratique : range, trie, organise', 'Balance': 'journée d\'équilibre : relations et beauté', 'Scorpion': 'journée intense : va à l\'essentiel', 'Sagittaire': 'journée d\'élan : apprends, bouge, vois grand', 'Capricorne': 'journée de construction : avance sur tes projets de long terme', 'Verseau': 'journée d\'idées : sors du cadre', 'Poissons': 'journée rêveuse : médite, ralentis, imagine',
};
function chartLine(kind, sign, d) {
  const list = CHART_MSG[kind]?.[sign];
  if (list) return pick(list, d, kind.length);
  const lbl = { soleil: 'Ton Soleil', lune: 'Ta Lune', asc: 'Ton Ascendant' }[kind];
  return `${lbl} en ${sign} t'apporte ${SIGN_TRAIT[sign]}. Appuie-toi dessus aujourd'hui.`;
}
function moonSign(d = new Date()) { // position approximative de la Lune (précision ~1-2°)
  const n = (d - Date.UTC(2000, 0, 1, 12)) / 86400000, r = Math.PI / 180;
  const L = 218.316 + 13.176396 * n, M = 134.963 + 13.064993 * n, F = 93.272 + 13.22935 * n, D = 297.850 + 12.190749 * n;
  const lon = L + 6.289 * Math.sin(M * r) + 1.274 * Math.sin((2 * D - M) * r) + 0.658 * Math.sin(2 * D * r) - 0.186 * Math.sin((357.529 + 0.98560028 * n) * r) - 0.114 * Math.sin(2 * F * r);
  const order = ['Bélier', 'Taureau', 'Gémeaux', 'Cancer', 'Lion', 'Vierge', 'Balance', 'Scorpion', 'Sagittaire', 'Capricorne', 'Verseau', 'Poissons'];
  return order[Math.floor((((lon % 360) + 360) % 360) / 30)];
}
const signSym = n => SIGNS.find(s => s[0] === n)?.[1] || '✧';

// ---------- Astrologie ----------
function sunSign(d = new Date()) {
  const md = (d.getMonth() + 1) * 100 + d.getDate();
  let s = SIGNS[0];
  for (const x of SIGNS.slice(1)) if (md >= x[3]) s = x;
  if (md >= 1222) s = SIGNS[0];
  return s;
}
function moonPhase(d = new Date()) {
  const syn = 29.530588853, ref = Date.UTC(2000, 0, 6, 18, 14);
  const age = (((d - ref) / 86400000) % syn + syn) % syn;
  return MOON[Math.floor((age / syn) * 8 + 0.5) % 8];
}

// ---------- État ----------
const KEY = 'maJournee.v1';
let state;
function seed() {
  const t = today();
  return {
    v: 1, tab: 'today', viewDate: t, todoGoal: 'all', todoSeg: 'listes', ebookSeg: 'avant', focusId: null, fired: {},
    settings: { name: '', welcomed: false, chart: { ...DEFAULT_CHART }, start: 7, end: 23, notif: false, taskRemind: true, calm: true },
    goals: DEFAULT_GOALS.map(g => ({ ...g })),
    tasks: [
      { id: uid(), title: 'Méditer 5 minutes', goal: 'zen', date: t, time: '08:00', dur: 5, steps: [], done: false, remind: true },
      { id: uid(), title: 'Envoyer 1 candidature', goal: 'emploi', date: t, time: '19:00', dur: 30, remind: true, done: false,
        steps: [{ t: 'Choisir 1 offre', d: false }, { t: 'Adapter 2 lignes du CV', d: false }, { t: 'Cliquer sur Envoyer', d: false }] },
      { id: uid(), title: '20 min de marche', goal: 'sport', date: t, time: '12:30', dur: 20, steps: [], done: false, remind: true },
      { id: uid(), title: 'Lire 10 pages', goal: 'lecture', date: null, time: null, dur: 15, steps: [], done: false },
      { id: uid(), title: 'Préparer mon budget du mois', goal: 'budget', date: null, time: null, dur: 30, steps: [], done: false },
      { id: uid(), title: 'Noter 3 idées pour ma marque', goal: 'zurii', date: null, time: null, dur: 15, steps: [], done: false },
    ],
    reminders: [
      { id: uid(), title: 'Boire un grand verre d\'eau 💧', date: t, time: '10:00', repeat: 'daily', goal: 'forme', active: true },
      { id: uid(), title: 'Mon moment sport 🏃‍♀️', date: t, time: '18:00', repeat: 'daily', goal: 'sport', active: true },
      { id: uid(), title: 'Pause respiration 🫧', date: t, time: '15:00', repeat: 'weekdays', goal: 'zen', active: true },
    ],
    health: [],
    ebook: {
      improvements: [
        { id: uid(), t: 'Relire la couverture et le titre', done: false },
        { id: uid(), t: 'Vérifier la page de vente', done: false },
      ],
      posts: [{ id: uid(), date: addDays(t, 2), time: '19:00', platform: 'TikTok', idea: 'Présenter l\'ebook en 3 phrases', status: 'idee' }],
      ideas: [{ id: uid(), t: 'Coulisses : comment j\'ai écrit mon ebook' }],
    },
  };
}
function load() {
  try { state = JSON.parse(localStorage.getItem(KEY)); } catch { state = null; }
  if (!state) state = seed();
  state.viewDate = today();
  if (!state.settings.chart) state.settings.chart = { ...DEFAULT_CHART };
  for (const g of DEFAULT_GOALS) { const mine = state.goals.find(x => x.id === g.id);
    if (!mine) state.goals.splice(DEFAULT_GOALS.indexOf(g), 0, { ...g }); else if (mine.target === undefined && g.target) mine.target = g.target; }
  if (!state.migBeaute) { state.migBeaute = 1;
    if (!state.reminders.some(r => r.goal === 'beaute')) state.reminders.push(
      { id: uid(), title: 'Ma routine beauté du matin ☀️ (soin + SPF)', date: today(), time: '07:45', repeat: 'daily', goal: 'beaute', active: true },
      { id: uid(), title: 'Ma routine beauté du soir 🌙 (démaquillage, soin, massage visage)', date: today(), time: '21:45', repeat: 'daily', goal: 'beaute', active: true }); }
  // Les tâches non faites des jours passés retournent doucement dans la to-do (jamais de "retard")
  let back = 0;
  for (const t of state.tasks) if (t.date && t.date < today() && !t.done) { t.date = null; t.time = null; back++; }
  save();
  if (back) setTimeout(() => toast(`${back} tâche${back > 1 ? 's sont retournées' : ' est retournée'} dans ta to-do, sans souci 🌿`), 900);
}
function save() { localStorage.setItem(KEY, JSON.stringify(state)); }
const goal = id => state.goals.find(g => g.id === id) || { id: 'perso', name: 'Perso', emoji: '🏠', color: '#A89F95' };

// ---------- Rendu général ----------
function render() {
  const h = new Date().getHours();
  const hello = h < 5 ? 'Douce nuit' : h < 12 ? 'Bonjour' : h < 18 ? 'Bel après-midi' : 'Bonsoir';
  $('#hello').textContent = `${hello} ${state.settings.name || ''} ✨`.replace('  ', ' ');
  $('#topdate').textContent = fmtDate(today());
  $$('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === state.tab));
  const v = { today: viewToday, todo: viewTodo, reminders: viewReminders, health: viewHealth, ebook: viewEbook }[state.tab];
  $('#view').innerHTML = v();
  bindView();
  $('.scroll-x .chip.on')?.scrollIntoView({ inline: 'center', block: 'nearest' });
}

// ---------- Aujourd'hui ----------
const tasksOn = d => state.tasks.filter(t => t.date === d);
const byTime = (a, b) => (a.time || '99').localeCompare(b.time || '99');
function focusTask(d) {
  const open = tasksOn(d).filter(t => !t.done).sort(byTime);
  if (!open.length) return null;
  const f = open.find(t => t.id === state.focusId); if (f) return f;
  if (d === today()) {
    const n = nowHM(), timed = open.filter(t => t.time);
    const current = [...timed].reverse().find(t => t.time <= n);
    return current || timed[0] || open[0];
  }
  return open[0];
}
function itemHTML(t, opts = {}) {
  const g = goal(t.goal);
  const steps = t.steps?.length ? ` · ${t.steps.filter(s => s.d).length}/${t.steps.length} étapes` : '';
  const when = opts.showDate && t.date ? ` · ${relDay(t.date)}${t.time ? ' ' + t.time : ''}` : (opts.showTime && t.time ? ` · ${t.time}` : '');
  return `<div class="item ${t.done ? 'done' : ''}" style="--c:${g.color}" data-edit-task="${t.id}">
    <button class="check ${t.done ? 'on' : ''}" data-toggle-task="${t.id}" aria-label="Fait">${t.done ? '✓' : ''}</button>
    <div class="t"><b>${esc(t.title)}</b><small>${g.emoji} ${esc(g.name)}${t.dur ? ' · ' + t.dur + ' min' : ''}${when}${steps}</small></div>
    ${opts.action || ''}
  </div>`;
}
function viewToday() {
  const d = state.viewDate, isToday = d === today();
  const date = parseD(d), sign = sunSign(date), moon = moonPhase(date);
  const ch = state.settings.chart || {};
  const kinds = ['soleil', 'lune', 'asc'].filter(k => ch[k]);
  const kind = kinds.length ? kinds[dayHash(d, 5) % kinds.length] : null;
  const tip = kind ? `${signSym(ch[kind])} ${chartLine(kind, ch[kind], d)}` : `${moon[1]} ${moon[2]}`;
  const ms = moonSign(new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12));
  const echo = ms === ch.soleil ? ' La Lune passe sur ton Soleil : belle énergie pour toi ✨' : ms === ch.lune ? ' La Lune revient dans ton signe lunaire : écoute ton cœur 💛' : ms === ch.asc ? ' La Lune passe sur ton Ascendant : bon moment pour prendre soin de ton image et de ton corps.' : '';
  const moonTip = `${moon[1]} ${moon[2]} Lune en ${ms} : ${MOON_IN[ms]}.${echo}`;
  const all = tasksOn(d), done = all.filter(t => t.done).length;
  const f = focusTask(d);
  let html = `
  <div class="daynav"><button data-day="-1" aria-label="Jour précédent">‹</button>
    <b style="text-transform:capitalize">${isToday ? 'Aujourd\'hui' : fmtDate(d)}</b>
    <button data-day="1" aria-label="Jour suivant">›</button></div>
  <section class="card sky">
    <div class="astro"><span>${moon[1]} ${moon[0]}</span><span>${sign[1]} Soleil en ${sign[0]}</span></div>
    <div class="quote">« ${esc(pick(QUOTES, d))} »</div>
    <div class="tip">${esc(tip)}</div>
    ${kind ? `<div class="tip">${esc(moonTip)}</div>` : `<div class="tip small">✧ ${esc(SEASON_TIP[sign[0]])}</div>`}
  </section>`;
  if (f) {
    const st = f.steps || [], g = goal(f.goal);
    html += `<section class="card focus">
      <div class="label">Ma seule priorité ${isToday ? 'maintenant' : 'ce jour-là'}</div>
      <h3>${esc(f.title)}</h3>
      <div class="meta">${g.emoji} ${esc(g.name)}${f.time ? ' · ' + f.time : ''}${f.dur ? ' · ' + f.dur + ' min' : ''}</div>
      ${st.length ? `<ul class="steps">${st.map((s, i) => `<li class="${s.d ? 'done' : ''}"><button class="check ${s.d ? 'on' : ''}" data-step="${f.id}:${i}">${s.d ? '✓' : ''}</button><span>${esc(s.t)}</span></li>`).join('')}</ul>` : ''}
      <form class="add-step" data-add-step="${f.id}"><input name="s" placeholder="${st.length ? 'Ajouter une petite étape…' : 'Trop gros ? Découpe en une petite étape…'}" autocomplete="off"><button class="btn small soft">+</button></form>
      <div id="timerBox"></div>
      <div class="row-btns">
        <button class="btn rose" data-toggle-task="${f.id}">✓ C'est fait</button>
        <button class="btn soft" data-timer="${f.id}">⏱ 10 min</button>
        <button class="btn ghost" data-postpone="${f.id}">Demain</button>
        <button class="btn ghost" data-next-focus>Autre</button>
      </div>
    </section>`;
  } else if (all.length) {
    html += `<section class="card focus" style="text-align:center"><div class="label">Journée accomplie</div><h3>Tout est fait 🌙</h3><div class="meta">Profite, repose-toi. Tu l'as bien mérité.</div></section>`;
  } else {
    html += `<section class="card empty"><span class="big">🌱</span>Rien de prévu ${isToday ? 'aujourd\'hui' : 'ce jour-là'}.<br>Choisis une petite chose dans ta to-do.<div class="row-btns" style="justify-content:center"><button class="btn" data-goto="todo">Ouvrir ma to-do</button></div></section>`;
  }
  if (all.length) {
    html += `<section class="card"><div class="wins"><span>🌟</span><div class="bar"><i style="width:${Math.round(done / all.length * 100)}%"></i></div><b>${done}/${all.length}</b></div>
      <div class="small muted" style="margin-top:6px">${done === 0 ? 'Chaque petite chose compte. Commence par la plus facile.' : done === all.length ? 'Tout est fait. Wow ✨' : `${done} petite${done > 1 ? 's' : ''} victoire${done > 1 ? 's' : ''} aujourd'hui. Continue doucement.`}</div></section>`;
  }
  // Verset et neurosciences du jour (rotation sans répétition rapide)
  const st0 = state.settings, dn = Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000);
  if ((st0.showBible !== false && typeof BIBLE !== 'undefined') || (st0.showNeuro !== false && typeof NEURO !== 'undefined')) {
    html += `<section class="card daily">`;
    if (st0.showBible !== false) { const [v, ref] = BIBLE[dn % BIBLE.length];
      html += `<div class="label">📖 Verset du jour</div><div class="verse">« ${esc(v)} »</div><div class="small muted">${esc(ref)} · Louis Segond</div>`; }
    if (st0.showBible !== false && st0.showNeuro !== false) html += `<hr>`;
    if (st0.showNeuro !== false) { const [n, src] = NEURO[(dn * 7) % NEURO.length];
      html += `<div class="label">🧠 Le savais-tu ?</div><div>${esc(n)}</div><div class="small muted" style="margin-top:4px">Source : ${esc(src)}</div>`; }
    html += `</section>`;
  }
  // Planning heure par heure (mode calme : replié par défaut)
  const open = state.showDay || !state.settings.calm;
  html += `<div class="section-title"><h2>Ma journée heure par heure</h2><button class="link" data-toggle-day>${open ? 'Replier' : 'Afficher'}</button></div>`;
  if (open) {
    const { start, end } = state.settings, curH = new Date().getHours();
    let rows = '';
    for (let h = start; h <= end; h++) {
      const ts = all.filter(t => t.time && +t.time.slice(0, 2) === h).sort(byTime);
      const early = h === start ? all.filter(t => t.time && +t.time.slice(0, 2) < start) : [];
      const late = h === end ? all.filter(t => t.time && +t.time.slice(0, 2) > end) : [];
      const list = [...early, ...ts, ...late];
      rows += `<div class="hour ${isToday && h === curH ? 'now' : ''}"><div class="h">${pad(h)}:00</div><div class="slot">
        ${list.map(t => itemHTML(t, { showTime: true })).join('')}
        ${list.length ? '' : `<button class="plus" data-add-at="${pad(h)}:00" aria-label="Ajouter à ${h}h">+</button>`}</div></div>`;
    }
    html += `<section class="card timeline">${rows}</section>`;
    const free = all.filter(t => !t.time);
    if (free.length) html += `<div class="section-title"><h2>Quand je peux</h2></div><div class="list">${free.map(t => itemHTML(t)).join('')}</div>`;
  } else {
    const next = all.filter(t => !t.done && t.time && (!isToday || t.time >= nowHM().slice(0, 2) + ':00') && t !== f).sort(byTime).slice(0, 2);
    if (next.length) html += `<div class="small muted" style="margin:0 6px 8px">Ensuite :</div><div class="list">${next.map(t => itemHTML(t, { showTime: true })).join('')}</div>`;
    else html += `<div class="small muted" style="margin:0 6px">Le reste de ta journée est caché pour que tu restes concentrée.</div>`;
  }
  html += `<button class="fab" data-new-task="${d}" aria-label="Ajouter">+</button>`;
  return html;
}

// ---------- To-do par thème + progression ----------
const bar = (pct, color) => `<div class="bar"><i style="width:${Math.min(100, Math.round(pct))}%; ${color ? `background:${color}` : ''}"></i></div>`;
function goalStats(gid) {
  const ws = weekStart(today()), we = addDays(ws, 7);
  const ts = state.tasks.filter(t => gid === 'all' || t.goal === gid);
  const done = ts.filter(t => t.done).length, open = ts.filter(t => !t.done).length;
  const week = ts.filter(t => t.done && t.doneAt >= ws && t.doneAt < we).length;
  return { done, open, week, total: done + open };
}
const cheer = pct => pct >= 100 ? 'Objectif atteint, bravo 🎉' : pct >= 60 ? 'Tu y es presque ✨' : pct > 0 ? 'Ça avance, continue doucement 🌿' : 'Le premier pas est le plus beau 🌱';
function weekStart(s) { const d = parseD(s); const k = (d.getDay() + 6) % 7; d.setDate(d.getDate() - k); return iso(d); }
function viewTodo() {
  const seg = state.todoSeg;
  let html = `<div class="seg"><button data-seg="listes" class="${seg === 'listes' ? 'on' : ''}">Mes listes</button><button data-seg="progres" class="${seg === 'progres' ? 'on' : ''}">Mes objectifs</button></div>`;
  if (seg === 'progres') return html + viewProgress();
  const gsel = state.todoGoal;
  html += `<div class="scroll-x"><button class="chip ${gsel === 'all' ? 'on' : ''}" data-goal="all">Tout</button>${state.goals.map(g => {
    const n = state.tasks.filter(t => t.goal === g.id && !t.done && !t.date).length;
    return `<button class="chip ${gsel === g.id ? 'on' : ''}" data-goal="${g.id}">${g.emoji} ${esc(g.name)}${n ? ` · ${n}` : ''}</button>`;
  }).join('')}</div>`;
  const inGoal = t => gsel === 'all' || t.goal === gsel;
  const backlog = state.tasks.filter(t => inGoal(t) && !t.done && !t.date);
  const planned = state.tasks.filter(t => inGoal(t) && !t.done && t.date && t.date >= today()).sort((a, b) => (a.date + (a.time || '')).localeCompare(b.date + (b.time || '')));
  const doneRecent = state.tasks.filter(t => inGoal(t) && t.done && t.doneAt && daysBetween(t.doneAt, today()) <= 7);
  const toToday = id => `<button class="go" data-to-today="${id}">→ Aujourd'hui</button>`;
  { const st = goalStats(gsel), g = gsel === 'all' ? null : goal(gsel), pct = st.total ? st.done / st.total * 100 : 0;
    html += `<section class="card"><div class="small muted" style="margin-bottom:6px">${g ? `${g.emoji} ${esc(g.name)}` : 'Toutes mes listes'} : ${st.done} faite${st.done > 1 ? 's' : ''} sur ${st.total}</div>
      <div class="wins">${bar(pct, g?.color)}<b>${Math.round(pct)}%</b></div>`;
    if (g?.target) { const wp = st.week / g.target * 100;
      html += `<div class="small muted" style="margin:10px 0 6px">Cette semaine : ${st.week}/${g.target}</div><div class="wins">${bar(wp, g.color)}<b>${Math.min(100, Math.round(wp))}%</b></div>`; }
    html += `<div class="small" style="margin-top:8px">${cheer(g?.target ? st.week / g.target * 100 : pct)}</div></section>`; }
  html += `<div class="section-title"><h2>À faire, quand je veux</h2><button class="link" data-new-task="">+ Ajouter</button></div>`;
  html += backlog.length ? `<div class="list">${backlog.map(t => itemHTML(t, { action: toToday(t.id) })).join('')}</div>`
    : `<div class="card empty"><span class="big">🍃</span>Liste vide. Profite de cette légèreté.</div>`;
  if (gsel !== 'all' && SUGGEST[gsel]) {
    html += `<div class="section-title"><h2>Idées de petits pas</h2></div><div class="chips">${SUGGEST[gsel].map(s => `<button class="chip" data-suggest="${esc(s)}">+ ${esc(s)}</button>`).join('')}</div>`;
  }
  if (planned.length) html += `<div class="section-title"><h2>Déjà planifié</h2></div><div class="list">${planned.slice(0, 8).map(t => itemHTML(t, { showDate: true })).join('')}</div>`;
  if (doneRecent.length) html += `<div class="section-title"><h2>Fait cette semaine 🌟</h2></div><div class="list">${doneRecent.slice(0, 10).map(t => itemHTML(t)).join('')}</div>`;
  html += `<button class="fab" data-new-task="" aria-label="Ajouter">+</button>`;
  return html;
}
function viewProgress() {
  const ws = weekStart(today());
  const weeks = [3, 2, 1, 0].map(k => addDays(ws, -7 * k));
  const doneIn = (g, from, to) => state.tasks.filter(t => t.done && t.doneAt && (g ? t.goal === g : true) && t.doneAt >= from && t.doneAt < to).length;
  const totalWeek = doneIn(null, ws, addDays(ws, 7));
  // jours consécutifs avec au moins une victoire
  const has = d => state.tasks.some(t => t.done && t.doneAt === d);
  let streak = 0, sd = today(); if (!has(sd)) sd = addDays(sd, -1);
  while (has(sd) && streak < 1000) { streak++; sd = addDays(sd, -1); }
  let html = `<section class="card sky"><div class="quote">${totalWeek} petite${totalWeek > 1 ? 's' : ''} victoire${totalWeek > 1 ? 's' : ''} cette semaine</div>
    <div class="tip">${streak > 1 ? `🔥 ${streak} jours d'affilée avec au moins une victoire.` : 'Chaque action te rapproche de la meilleure version de toi.'}</div></section>`;
  html += `<div class="list">`;
  for (const g of state.goals) {
    const counts = weeks.map(w => doneIn(g.id, w, addDays(w, 7)));
    const max = Math.max(3, ...counts);
    const open = state.tasks.filter(t => t.goal === g.id && !t.done).length;
    html += `<div class="card" style="margin:0; padding:14px 16px" data-goal-open="${g.id}">
      <div style="display:flex; align-items:center; gap:12px">
        <span style="font-size:1.5rem">${g.emoji}</span>
        <div style="flex:1"><b>${esc(g.name)}</b><div class="small muted">${g.target ? `${counts[3]}/${g.target} cette semaine` : `${counts[3]} cette semaine`} · ${open} à faire</div></div>
        <div style="display:flex; gap:4px; align-items:flex-end; height:34px" title="4 dernières semaines">
          ${counts.map((c, i) => `<i style="display:block; width:8px; border-radius:4px; background:${g.color}; opacity:${i === 3 ? 1 : .45}; height:${Math.max(3, c / max * 34)}px"></i>`).join('')}
        </div><button class="go" data-edit-goal="${g.id}" aria-label="Modifier">✎</button></div>
      <div class="wins" style="margin-top:10px">${bar(g.target ? counts[3] / g.target * 100 : (goalStats(g.id).total ? goalStats(g.id).done / goalStats(g.id).total * 100 : 0), g.color)}</div>
      <div class="small muted" style="margin-top:4px">${g.target ? cheer(counts[3] / g.target * 100) : goalStats(g.id).total ? `${goalStats(g.id).done}/${goalStats(g.id).total} tâches faites` : 'Pas encore de tâche : ajoute un petit pas 🌱'}</div></div>`;
  }
  html += `</div><button class="btn ghost block" style="margin-top:14px" data-new-goal>+ Nouvel objectif</button>`;
  return html;
}

// ---------- Rappels ----------
const REPEAT_LBL = { none: 'Une fois', daily: 'Tous les jours', weekdays: 'Du lundi au vendredi', weekly: 'Chaque semaine' };
function occursOn(r, d) {
  if (!r.active || !r.date || d < r.date) return false;
  const wd = parseD(d).getDay();
  return r.repeat === 'none' ? d === r.date : r.repeat === 'daily' ? true : r.repeat === 'weekdays' ? wd >= 1 && wd <= 5 : r.repeat === 'weekly' ? wd === parseD(r.date).getDay() : false;
}
function notifBanner() {
  const supported = 'Notification' in window;
  const perm = supported ? Notification.permission : 'unsupported';
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  if (perm === 'granted' && state.settings.notif) return `<div class="note sage small">🔔 Notifications activées. <b>Important :</b> sur iPhone, elles arrivent de façon fiable quand l'appli est ouverte ou vient d'être utilisée. Pour les rappels à ne surtout pas manquer (RDV, voiture), ajoute-les aussi à ton Calendrier avec le bouton en bas.</div>`;
  if (!supported || (!standalone && /iPhone|iPad/.test(navigator.userAgent))) return `<div class="note small">📲 Pour recevoir des notifications sur iPhone, installe d'abord l'appli sur ton écran d'accueil (Partager → « Sur l'écran d'accueil »), puis reviens ici. En attendant, tu peux exporter tes rappels vers ton Calendrier.</div>`;
  return `<div class="note small">🔔 Active les notifications pour recevoir des rappels doux.<div class="row-btns"><button class="btn small" data-enable-notif>Activer les notifications</button></div></div>`;
}
function viewReminders() {
  const t = today();
  const todays = state.reminders.filter(r => occursOn(r, t)).sort((a, b) => a.time.localeCompare(b.time));
  const others = state.reminders.filter(r => !todays.includes(r)).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  const row = r => { const g = goal(r.goal); const past = r.repeat === 'none' && r.date < t;
    return `<div class="item" style="--c:${g.color}; ${past ? 'opacity:.55' : ''}" data-edit-rem="${r.id}">
    <div style="font-variant-numeric:tabular-nums; font-weight:700; width:48px">${r.time}</div>
    <div class="t"><b>${esc(r.title)}</b><small>${r.repeat === 'none' ? relDay(r.date) : REPEAT_LBL[r.repeat]} · ${g.emoji}</small></div>
    <input type="checkbox" class="toggle" data-rem-active="${r.id}" ${r.active ? 'checked' : ''} aria-label="Actif"></div>`; };
  let html = notifBanner();
  html += `<div class="section-title"><h2>Aujourd'hui</h2><button class="link" data-new-rem>+ Ajouter</button></div>`;
  html += todays.length ? `<div class="list">${todays.map(row).join('')}</div>` : `<div class="card empty">Aucun rappel aujourd'hui 🌿</div>`;
  html += `<div class="section-title"><h2>Rappels rapides</h2></div><div class="chips">${[
    ['Boire de l\'eau 💧', '11:00', 'forme'], ['Méditer 5 min 🧘‍♀️', '07:30', 'zen'], ['Sport 🏃‍♀️', '18:30', 'sport'], ['Postuler à 1 offre 💼', '19:30', 'emploi'],
    ['Lire 20 pages 📚', '21:30', 'lecture'], ['Massage visage 💆‍♀️', '21:30', 'beaute'], ['Écran off, au lit 🌙', '22:45', 'soin'], ['Noter mes dépenses 💶', '20:30', 'budget']]
    .map(([n, h, g]) => `<button class="chip" data-quick-rem="${esc(n)}|${h}|${g}">+ ${esc(n)} · ${h}</button>`).join('')}</div>`;
  if (others.length) html += `<div class="section-title"><h2>Tous mes rappels</h2></div><div class="list">${others.map(row).join('')}</div>`;
  html += `<div class="section-title"><h2>Calendrier Apple</h2></div><div class="card small">Pour une alerte garantie même appli fermée, ajoute tes rappels, RDV et publications à ton Calendrier iPhone (avec alertes).
    <div class="row-btns"><button class="btn small" data-ics="all">📅 Tout ajouter au Calendrier</button><button class="btn small soft" data-ics="reminders">Rappels seulement</button></div></div>`;
  html += `<button class="fab" data-new-rem aria-label="Ajouter">+</button>`;
  return html;
}

// ---------- Santé ----------
function viewHealth() {
  const t = today();
  const up = state.health.filter(h => h.date >= t).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  const past = state.health.filter(h => h.date < t).sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time));
  const card = h => { const d = parseD(h.date);
    return `<div class="card rdv" style="margin:0" data-edit-health="${h.id}">
      <div class="d"><b>${d.getDate()}</b><small>${MOIS_C[d.getMonth()]}</small></div>
      <div class="info"><b>${esc(h.type)}</b>${h.who ? ` · ${esc(h.who)}` : ''}
        <div class="small muted">${h.date >= t ? relDay(h.date) : fmtDate(h.date)}${h.time ? ' à ' + h.time : ''}${h.place ? ' · ' + esc(h.place) : ''}</div>
        ${h.followup ? `<div class="small" style="margin-top:4px">📝 ${esc(h.followup.slice(0, 80))}${h.followup.length > 80 ? '…' : ''}</div>` : (h.date < t ? '<div class="small" style="color:var(--rose); margin-top:4px">+ Ajouter mes notes de suivi</div>' : '')}
      </div></div>`; };
  let html = `<section class="card sky"><div class="quote">Prendre soin de ta santé, c'est le plus bel acte d'amour envers toi.</div>
    <div class="tip">${up.length ? `Prochain RDV ${relDay(up[0].date)}. Tu gères 💛` : 'Aucun RDV à venir pour le moment.'}</div></section>`;
  html += `<div class="section-title"><h2>À venir</h2><button class="link" data-new-health>+ Ajouter</button></div>`;
  html += up.length ? `<div class="list">${up.map(card).join('')}</div>` : `<div class="card empty"><span class="big">🩺</span>Ajoute tes prochains rendez-vous :<br>je te les rappellerai avant.</div>`;
  if (past.length) html += `<div class="section-title"><h2>Historique & suivi</h2></div><div class="list">${past.map(card).join('')}</div>`;
  if (up.length) html += `<button class="btn ghost block" style="margin-top:16px" data-ics="health">📅 Ajouter mes RDV au Calendrier</button>`;
  html += `<button class="fab" data-new-health aria-label="Ajouter">+</button>`;
  return html;
}

// ---------- Ebook ----------
const STATUS = { idee: ['Idée', '💭'], prete: ['Prête', '🎬'], publiee: ['Publiée', '✅'] };
function viewEbook() {
  const seg = state.ebookSeg, e = state.ebook, t = today();
  const doneN = e.improvements.filter(i => i.done).length;
  const next = e.posts.filter(p => p.date >= t && p.status !== 'publiee').sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))[0];
  let html = `<section class="card sky"><div class="astro"><span>📖 Mon ebook</span><span>${doneN}/${e.improvements.length} améliorations</span></div>
    <div class="quote">${next ? `Prochaine publication ${relDay(next.date)} sur ${esc(next.platform)}` : 'Ton ebook est prêt à briller ✨'}</div>
    ${next ? `<div class="tip">${esc(next.idea)}</div>` : '<div class="tip">Planifie ta prochaine publication dans le calendrier.</div>'}</section>`;
  html += `<div class="seg">${[['avant', 'Avant lancement'], ['cal', 'Calendrier'], ['idees', 'Idées']].map(([k, l]) => `<button data-eseg="${k}" class="${seg === k ? 'on' : ''}">${l}</button>`).join('')}</div>`;
  if (seg === 'avant') {
    html += `<form class="add-step" data-add-impr><input name="s" placeholder="Ajouter une amélioration…" autocomplete="off"><button class="btn small">+</button></form><div class="list" style="margin-top:12px">`;
    html += e.improvements.map(i => `<div class="item ${i.done ? 'done' : ''}" style="--c:var(--gold)"><button class="check ${i.done ? 'on' : ''}" data-impr="${i.id}">${i.done ? '✓' : ''}</button><div class="t"><b>${esc(i.t)}</b></div><button class="go" data-del-impr="${i.id}" aria-label="Supprimer">✕</button></div>`).join('') || '<div class="empty">Rien à améliorer ? Alors lance-toi ✨</div>';
    html += `</div>`;
  } else if (seg === 'cal') {
    const days = [...Array(7)].map((_, k) => addDays(t, k));
    html += `<div class="card"><div class="strip">${days.map(d => { const dd = parseD(d); const has = e.posts.some(p => p.date === d);
      return `<div class="${has ? 'has' : ''} ${d === t ? 'today' : ''}">${JOURS[dd.getDay()].slice(0, 3)}<b>${dd.getDate()}</b>${has ? '•' : ''}</div>`; }).join('')}</div></div>`;
    const posts = [...e.posts].sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
    const upcoming = posts.filter(p => p.date >= t), old = posts.filter(p => p.date < t).reverse();
    const pRow = p => `<div class="item" style="--c:${p.status === 'publiee' ? 'var(--sage)' : 'var(--rose)'}" data-edit-post="${p.id}">
      <div class="t"><b>${esc(p.idea)}</b><small>${relDay(p.date)} ${p.time || ''} · ${esc(p.platform)} · ${STATUS[p.status][1]} ${STATUS[p.status][0]}</small></div></div>`;
    html += `<div class="section-title"><h2>À venir</h2><button class="link" data-new-post>+ Planifier</button></div>`;
    html += upcoming.length ? `<div class="list">${upcoming.map(pRow).join('')}</div>` : `<div class="card empty">Aucune publication prévue. Une par semaine, c'est déjà super.</div>`;
    if (old.length) html += `<div class="section-title"><h2>Passées</h2></div><div class="list">${old.slice(0, 10).map(pRow).join('')}</div>`;
    html += `<button class="btn ghost block" style="margin-top:16px" data-ics="posts">📅 Ajouter les publications au Calendrier</button>`;
  } else {
    html += `<form class="add-step" data-add-idea><input name="s" placeholder="Une idée de post…" autocomplete="off"><button class="btn small">+</button></form><div class="list" style="margin-top:12px">`;
    html += e.ideas.map(i => `<div class="item" style="--c:var(--lav)"><div class="t"><b>${esc(i.t)}</b></div><button class="go" data-plan-idea="${i.id}">Planifier</button><button class="go" data-del-idea="${i.id}" aria-label="Supprimer">✕</button></div>`).join('') || '<div class="empty">Note ici toutes tes idées, même les plus folles 💭</div>';
    html += `</div><div class="section-title"><h2>Besoin d'inspiration ?</h2></div><div class="chips">${['Pourquoi j\'ai écrit ce livre', '3 conseils tirés du chapitre 1', 'Avant / après', 'Une question de lectrice', 'Ma routine d\'écriture', 'Ce que j\'aurais aimé savoir'].map(s => `<button class="chip" data-idea-sugg="${esc(s)}">+ ${esc(s)}</button>`).join('')}</div>`;
  }
  return html;
}

// ---------- Feuilles (formulaires) ----------
let sheetSave = null;
function openSheet(html, onSave) {
  $('#sheet').innerHTML = html; sheetSave = onSave; $('#sheetWrap').hidden = false;
  const f = $('#sheet form'); if (f) f.addEventListener('submit', ev => { ev.preventDefault(); if (sheetSave && sheetSave(new FormData(f), f) !== false) closeSheet(); });
}
function closeSheet() { $('#sheetWrap').hidden = true; $('#sheet').innerHTML = ''; sheetSave = null; stopBreath(); }
const goalOptions = sel => state.goals.map(g => `<option value="${g.id}" ${g.id === sel ? 'selected' : ''}>${g.emoji} ${esc(g.name)}</option>`).join('');
const actions = (del) => `<div class="sheet-actions"><button type="button" class="btn ghost" data-close>Annuler</button><button class="btn">Enregistrer</button></div>${del ? `<button type="button" class="danger" data-del="${del}">Supprimer</button>` : ''}`;

function taskSheet(t, preset = {}) {
  const isNew = !t; t = t || { title: '', goal: preset.goal || (state.todoGoal !== 'all' ? state.todoGoal : 'perso'), date: preset.date ?? null, time: preset.time || '', dur: 30, steps: [], remind: true };
  openSheet(`<form><h2>${isNew ? 'Nouvelle petite action' : 'Modifier'}</h2>
    <label class="field"><span>Quoi ?</span><input name="title" required value="${esc(t.title)}" placeholder="Ex : envoyer 1 candidature"></label>
    <label class="field"><span>Objectif / liste</span><select name="goal">${goalOptions(t.goal)}</select></label>
    <div class="two"><label class="field"><span>Jour (vide = to-do)</span><input type="date" name="date" value="${t.date || ''}"></label>
    <label class="field"><span>Heure (facultatif)</span><input type="time" name="time" value="${t.time || ''}"></label></div>
    <label class="field"><span>Durée</span><select name="dur">${[5, 10, 15, 20, 30, 45, 60, 90, 120].map(m => `<option value="${m}" ${m === t.dur ? 'selected' : ''}>${m} min</option>`).join('')}</select></label>
    <label class="field"><span>Petites étapes (une par ligne)</span><textarea name="steps" placeholder="Ex :&#10;Ouvrir le site&#10;Choisir 1 offre">${esc((t.steps || []).map(s => s.t).join('\n'))}</textarea></label>
    <label class="field" style="display:flex; gap:10px; align-items:center"><input type="checkbox" class="toggle" name="remind" ${t.remind ? 'checked' : ''}><span style="margin:0">Me le rappeler à l'heure prévue</span></label>
    ${!isNew && !t.done ? `<button type="button" class="btn soft block" data-make-focus="${t.id}">🎯 En faire ma priorité</button>` : ''}
    ${actions(isNew ? '' : 'task:' + t.id)}</form>`, fd => {
    const old = t.steps || [];
    const steps = fd.get('steps').split('\n').map(s => s.trim()).filter(Boolean).map(s => ({ t: s, d: old.find(o => o.t === s)?.d || false }));
    const data = { title: fd.get('title').trim(), goal: fd.get('goal'), date: fd.get('date') || null, time: fd.get('time') || null, dur: +fd.get('dur'), steps, remind: !!fd.get('remind') };
    if (data.time && !data.date) data.date = today();
    if (isNew) state.tasks.push({ id: uid(), done: false, ...data }); else Object.assign(t, data);
    save(); render(); toast(isNew ? 'Ajouté 🌿' : 'Enregistré');
  });
}
function remSheet(r) {
  const isNew = !r; r = r || { title: '', date: today(), time: '09:00', repeat: 'none', goal: 'perso', active: true };
  openSheet(`<form><h2>${isNew ? 'Nouveau rappel' : 'Modifier le rappel'}</h2>
    <label class="field"><span>Me rappeler de…</span><input name="title" required value="${esc(r.title)}"></label>
    <div class="two"><label class="field"><span>À partir du</span><input type="date" name="date" required value="${r.date}"></label>
    <label class="field"><span>Heure</span><input type="time" name="time" required value="${r.time}"></label></div>
    <label class="field"><span>Répéter</span><select name="repeat">${Object.entries(REPEAT_LBL).map(([k, l]) => `<option value="${k}" ${k === r.repeat ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
    <label class="field"><span>Objectif</span><select name="goal">${goalOptions(r.goal)}</select></label>
    ${actions(isNew ? '' : 'rem:' + r.id)}</form>`, fd => {
    const data = { title: fd.get('title').trim(), date: fd.get('date'), time: fd.get('time'), repeat: fd.get('repeat'), goal: fd.get('goal') };
    if (isNew) state.reminders.push({ id: uid(), active: true, ...data }); else Object.assign(r, data);
    save(); render(); toast('Rappel enregistré 🔔');
  });
}
function healthSheet(h) {
  const isNew = !h; h = h || { type: '', who: '', date: today(), time: '', place: '', phone: '', notes: '', followup: '', before: [1440, 120] };
  openSheet(`<form><h2>${isNew ? 'Nouveau rendez-vous' : 'Rendez-vous'}</h2>
    <label class="field"><span>Type</span><input name="type" list="htypes" required value="${esc(h.type)}" placeholder="Ex : Dentiste"><datalist id="htypes">${HEALTH_TYPES.map(x => `<option value="${x}">`).join('')}</datalist></label>
    <label class="field"><span>Praticien·ne</span><input name="who" value="${esc(h.who)}" placeholder="Dr …"></label>
    <div class="two"><label class="field"><span>Date</span><input type="date" name="date" required value="${h.date}"></label>
    <label class="field"><span>Heure</span><input type="time" name="time" value="${h.time}"></label></div>
    <label class="field"><span>Lieu</span><input name="place" value="${esc(h.place)}"></label>
    <label class="field"><span>Téléphone</span><input name="phone" type="tel" value="${esc(h.phone || '')}"></label>
    <label class="field"><span>Me prévenir avant</span><div class="checks">${BEFORE_OPTS.map(([m, l]) => `<label><input type="checkbox" name="before" value="${m}" ${h.before.includes(m) ? 'checked' : ''}>${l}</label>`).join('')}</div></label>
    <label class="field"><span>À apporter / questions à poser</span><textarea name="notes" placeholder="Carte vitale, ordonnance, mes questions…">${esc(h.notes)}</textarea></label>
    <label class="field"><span>Notes de suivi (après le RDV)</span><textarea name="followup" placeholder="Ce que le médecin a dit, prochain contrôle…">${esc(h.followup)}</textarea></label>
    ${!isNew ? `<button type="button" class="btn soft block" data-ics-one="${h.id}">📅 Ajouter ce RDV au Calendrier</button>` : ''}
    ${actions(isNew ? '' : 'health:' + h.id)}</form>`, fd => {
    const data = { type: fd.get('type').trim(), who: fd.get('who').trim(), date: fd.get('date'), time: fd.get('time'), place: fd.get('place').trim(), phone: fd.get('phone').trim(), notes: fd.get('notes'), followup: fd.get('followup'), before: fd.getAll('before').map(Number) };
    if (isNew) state.health.push({ id: uid(), ...data }); else Object.assign(h, data);
    save(); render(); toast('Rendez-vous enregistré 🩺');
  });
}
function postSheet(p, preset = {}) {
  const isNew = !p; p = p || { date: addDays(today(), 1), time: '19:00', platform: 'TikTok', idea: preset.idea || '', status: 'idee', notes: '' };
  openSheet(`<form><h2>${isNew ? 'Planifier une publication' : 'Publication'}</h2>
    <label class="field"><span>Idée / sujet</span><input name="idea" required value="${esc(p.idea)}"></label>
    <div class="two"><label class="field"><span>Date</span><input type="date" name="date" required value="${p.date}"></label>
    <label class="field"><span>Heure</span><input type="time" name="time" value="${p.time}"></label></div>
    <div class="two"><label class="field"><span>Réseau</span><select name="platform">${PLATFORMS.map(x => `<option ${x === p.platform ? 'selected' : ''}>${x}</option>`).join('')}</select></label>
    <label class="field"><span>Statut</span><select name="status">${Object.entries(STATUS).map(([k, [l, e]]) => `<option value="${k}" ${k === p.status ? 'selected' : ''}>${e} ${l}</option>`).join('')}</select></label></div>
    <label class="field"><span>Texte, hashtags, notes</span><textarea name="notes">${esc(p.notes || '')}</textarea></label>
    ${actions(isNew ? '' : 'post:' + p.id)}</form>`, fd => {
    const data = { idea: fd.get('idea').trim(), date: fd.get('date'), time: fd.get('time'), platform: fd.get('platform'), status: fd.get('status'), notes: fd.get('notes') };
    if (isNew) state.ebook.posts.push({ id: uid(), ...data }); else Object.assign(p, data);
    if (preset.ideaId) state.ebook.ideas = state.ebook.ideas.filter(i => i.id !== preset.ideaId);
    save(); render(); toast('Publication planifiée 📱');
  });
}
function goalSheet(g) {
  const isNew = !g; g = g || { name: '', emoji: '⭐', color: '#C9A45C' };
  openSheet(`<form><h2>${isNew ? 'Nouvel objectif' : 'Objectif'}</h2>
    <div class="two"><label class="field"><span>Emoji</span><input name="emoji" value="${esc(g.emoji)}" maxlength="4"></label>
    <label class="field"><span>Couleur</span><input type="color" name="color" value="${g.color}" style="height:46px"></label></div>
    <label class="field"><span>Nom</span><input name="name" required value="${esc(g.name)}"></label>
    <label class="field"><span>Mon rythme idéal (petites actions par semaine, facultatif)</span><input type="number" min="0" max="50" name="target" value="${g.target || ''}" placeholder="Ex : 5"></label>
    ${actions(isNew ? '' : 'goal:' + g.id)}</form>`, fd => {
    const data = { name: fd.get('name').trim(), emoji: fd.get('emoji').trim() || '⭐', color: fd.get('color'), target: +fd.get('target') || 0 };
    if (isNew) state.goals.push({ id: uid(), ...data }); else Object.assign(g, data);
    save(); render();
  });
}
function settingsSheet() {
  const s = state.settings;
  openSheet(`<form><h2>Réglages</h2>
    <label class="field"><span>Mon prénom</span><input name="name" value="${esc(s.name)}"></label>
    <div class="field"><span>Mon thème astral (pour des messages personnalisés)</span><div class="two" style="grid-template-columns:1fr 1fr 1fr">
      <label class="field" style="margin:0"><span>☉ Soleil</span><select name="soleil"><option value="">—</option>${SIGNS.map(x => `<option ${x[0] === (s.chart||{}).soleil ? 'selected' : ''}>${x[0]}</option>`).join('')}</select></label>
      <label class="field" style="margin:0"><span>☽ Lune</span><select name="lune"><option value="">—</option>${SIGNS.map(x => `<option ${x[0] === (s.chart||{}).lune ? 'selected' : ''}>${x[0]}</option>`).join('')}</select></label>
      <label class="field" style="margin:0"><span>↑ Ascendant</span><select name="asc"><option value="">—</option>${SIGNS.map(x => `<option ${x[0] === (s.chart||{}).asc ? 'selected' : ''}>${x[0]}</option>`).join('')}</select></label></div></div>
    <div class="two"><label class="field"><span>Ma journée commence à</span><select name="start">${[5, 6, 7, 8, 9].map(h => `<option value="${h}" ${h === s.start ? 'selected' : ''}>${h} h</option>`).join('')}</select></label>
    <label class="field"><span>et finit à</span><select name="end">${[20, 21, 22, 23].map(h => `<option value="${h}" ${h === s.end ? 'selected' : ''}>${h} h</option>`).join('')}</select></label></div>
    <label class="field" style="display:flex; gap:10px; align-items:center"><input type="checkbox" class="toggle" name="calm" ${s.calm ? 'checked' : ''}><span style="margin:0">Mode calme : cacher le planning complet, montrer seulement la priorité</span></label>
    <label class="field" style="display:flex; gap:10px; align-items:center"><input type="checkbox" class="toggle" name="showBible" ${s.showBible !== false ? 'checked' : ''}><span style="margin:0">Afficher le verset du jour</span></label>
    <label class="field" style="display:flex; gap:10px; align-items:center"><input type="checkbox" class="toggle" name="showNeuro" ${s.showNeuro !== false ? 'checked' : ''}><span style="margin:0">Afficher l'anecdote neurosciences du jour</span></label>
    <label class="field" style="display:flex; gap:10px; align-items:center"><input type="checkbox" class="toggle" name="taskRemind" ${s.taskRemind ? 'checked' : ''}><span style="margin:0">Notifications pour les tâches à l'heure prévue</span></label>
    <div class="note small" style="margin-top:14px">💾 Tes données restent sur cet appareil uniquement. Fais une sauvegarde de temps en temps (et pour passer de l'iPhone au Mac).
      <div class="row-btns"><button type="button" class="btn small" data-backup>Sauvegarder</button><label class="btn small soft">Restaurer<input type="file" accept=".json,application/json" data-restore hidden></label></div></div>
    ${actions('')}
    <button type="button" class="danger" data-reset>Tout effacer et recommencer</button></form>`, fd => {
    Object.assign(s, { name: fd.get('name').trim(), chart: { soleil: fd.get('soleil'), lune: fd.get('lune'), asc: fd.get('asc') }, start: +fd.get('start'), end: +fd.get('end'), calm: !!fd.get('calm'), showBible: !!fd.get('showBible'), showNeuro: !!fd.get('showNeuro'), taskRemind: !!fd.get('taskRemind') });
    save(); render();
  });
}

function welcomeSheet() {
  openSheet(`<form><h2>Bienvenue ✨</h2>
    <p class="muted">Ici, une seule chose à la fois. Pas de retard, pas de culpabilité : juste des petits pas vers la meilleure version de toi.</p>
    <label class="field"><span>Ton prénom</span><input name="name" required autocomplete="given-name"></label>
    <div class="field"><span>Ton thème astral (facultatif)</span><div class="two" style="grid-template-columns:1fr 1fr 1fr"><label class="field" style="margin:0"><span>☉ Soleil</span><select name="soleil"><option value="">—</option>${SIGNS.map(x => `<option>${x[0]}</option>`).join('')}</select></label><label class="field" style="margin:0"><span>☽ Lune</span><select name="lune"><option value="">—</option>${SIGNS.map(x => `<option>${x[0]}</option>`).join('')}</select></label><label class="field" style="margin:0"><span>↑ Ascendant</span><select name="asc"><option value="">—</option>${SIGNS.map(x => `<option>${x[0]}</option>`).join('')}</select></label></div></div>
    <div class="note small">J'ai mis quelques exemples (méditation, candidature, rappels) pour que tu voies comment ça marche. Modifie ou supprime-les librement.</div>
    <div class="sheet-actions"><button class="btn">C'est parti 🌙</button></div></form>`, fd => {
    Object.assign(state.settings, { name: fd.get('name').trim(), chart: { soleil: fd.get('soleil'), lune: fd.get('lune'), asc: fd.get('asc') }, welcomed: true }); save(); render();
  });
}

// ---------- Respiration ----------
let breathTimer = null;
function breatheSheet() {
  openSheet(`<h2>Une minute pour respirer</h2><div class="breath"><div class="orb" id="orb"></div><p id="breathTxt">Installe-toi…</p></div>
    <div class="small muted" style="text-align:center">Inspire 4 s · bloque 4 s · expire 4 s · bloque 4 s</div>
    <div class="sheet-actions"><button class="btn soft" data-close>J'ai fini</button></div>`);
  const steps = [['Inspire…', true], ['Garde l\'air…', true], ['Expire doucement…', false], ['Pause…', false]];
  let i = 0, n = 0;
  const tick = () => { const o = $('#orb'); if (!o) return stopBreath(); const [txt, inn] = steps[i % 4]; $('#breathTxt').textContent = txt; o.classList.toggle('in', inn); i++; if (++n > 16) { $('#breathTxt').textContent = 'Bravo. Tu es là, et c\'est assez 💛'; return stopBreath(); } };
  tick(); breathTimer = setInterval(tick, 4000);
}
function stopBreath() { clearInterval(breathTimer); breathTimer = null; }

// ---------- Minuteur de focus ----------
let focusTimer = null;
function startTimer(id) {
  clearInterval(focusTimer); const end = Date.now() + 10 * 60000;
  const draw = () => {
    const box = $('#timerBox'); const left = Math.max(0, end - Date.now());
    if (!box) return clearInterval(focusTimer);
    if (!left) { clearInterval(focusTimer); box.innerHTML = `<div class="timer">🌟 <span>10 minutes ! Tu as commencé, c'est le plus dur. Continue ou fais une pause.</span></div>`; notify('10 minutes, bravo 🌟', 'Tu as commencé, c\'est le plus dur.'); return; }
    box.innerHTML = `<div class="timer">⏱ <b>${pad(Math.floor(left / 60000))}:${pad(Math.floor(left / 1000) % 60)}</b><span class="small">Juste 10 minutes. Rien d'autre n'existe.</span></div>`;
  };
  draw(); focusTimer = setInterval(draw, 1000);
}

// ---------- Notifications ----------
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.hidden = false; clearTimeout(toast._t); toast._t = setTimeout(() => t.hidden = true, 3200); }
async function notify(title, body) {
  toast(`${title}${body ? ' · ' + body : ''}`);
  if (!('Notification' in window) || Notification.permission !== 'granted' || !state.settings.notif) return;
  try { const reg = await navigator.serviceWorker?.getRegistration(); if (reg) return reg.showNotification(title, { body, icon: 'icons/icon-192.png', badge: 'icons/icon-192.png' }); } catch { }
  try { new Notification(title, { body, icon: 'icons/icon-192.png' }); } catch { }
}
const at = (d, hm) => { const x = parseD(d); if (hm) { const [h, m] = hm.split(':').map(Number); x.setHours(h, m, 0, 0); } else x.setHours(9, 0, 0, 0); return x; };
function checkDue() {
  if (!state.settings.welcomed) return;
  const now = new Date(), t = today(), fired = state.fired; let changed = false;
  const fire = (key, when, title, body) => {
    if (fired[key]) return; const diff = now - when;
    if (diff >= 0 && diff < 3 * 3600000) { fired[key] = 1; changed = true; notify(title, body); }
  };
  for (const r of state.reminders) if (occursOn(r, t)) fire(`r:${r.id}:${t}`, at(t, r.time), r.title, pick(['Tu peux le faire 💛', 'Doucement, à ton rythme 🌿', 'Petit pas par petit pas ✨'], t + r.id));
  for (const h of state.health) for (const m of h.before || []) {
    const when = new Date(at(h.date, h.time || '09:00') - m * 60000);
    const lbl = BEFORE_OPTS.find(o => o[0] === m)?.[1] || '';
    fire(`h:${h.id}:${m}`, when, `🩺 ${h.type} dans ${lbl}`, `${relDay(h.date)}${h.time ? ' à ' + h.time : ''}${h.place ? ' · ' + h.place : ''}. Tout va bien se passer.`);
  }
  for (const p of state.ebook.posts) if (p.date === t && p.status !== 'publiee') fire(`p:${p.id}`, at(t, p.time || '09:00'), `📱 Jour de publication ${p.platform}`, p.idea);
  if (state.settings.taskRemind) for (const k of tasksOn(t)) if (k.time && k.remind && !k.done) fire(`t:${k.id}:${t}`, at(t, k.time), `🎯 ${k.title}`, k.steps?.length ? `Première étape : ${k.steps.find(s => !s.d)?.t || k.steps[0].t}` : 'Juste commencer, 10 minutes suffisent.');
  // nettoyage des anciennes clés
  if (changed) { const keys = Object.keys(fired); if (keys.length > 800) keys.slice(0, 300).forEach(k => delete fired[k]); save(); }
}
async function enableNotif() {
  if (!('Notification' in window)) return toast('Installe d\'abord l\'appli sur l\'écran d\'accueil 📲');
  const p = await Notification.requestPermission();
  state.settings.notif = p === 'granted'; save(); render();
  toast(p === 'granted' ? 'Notifications activées 🔔' : 'Notifications refusées. Tu peux changer ça dans Réglages iPhone.');
}

// ---------- Export Calendrier (.ics) ----------
const icsDT = (d, hm) => d.replace(/-/g, '') + (hm ? 'T' + hm.replace(':', '') + '00' : '');
const icsEsc = s => String(s || '').replace(/[\\;,]/g, m => '\\' + m).replace(/\n/g, '\\n');
function icsEvent({ uid: u, date, time, dur = 30, title, desc, rrule, alarms = [0] }) {
  const L = ['BEGIN:VEVENT', `UID:${u}@ma-journee`, `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').slice(0, 15)}Z`];
  if (time) { const s = at(date, time), e = new Date(+s + dur * 60000);
    L.push(`DTSTART:${icsDT(date, time)}`, `DTEND:${icsDT(iso(e), `${pad(e.getHours())}:${pad(e.getMinutes())}`)}`); }
  else L.push(`DTSTART;VALUE=DATE:${icsDT(date)}`, `DTEND;VALUE=DATE:${icsDT(addDays(date, 1))}`);
  L.push(`SUMMARY:${icsEsc(title)}`); if (desc) L.push(`DESCRIPTION:${icsEsc(desc)}`); if (rrule) L.push(`RRULE:${rrule}`);
  for (const m of alarms) L.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${icsEsc(title)}`, `TRIGGER:-PT${m}M`, 'END:VALARM');
  L.push('END:VEVENT'); return L.join('\r\n');
}
function buildICS(kind, oneId) {
  const ev = [], t = today();
  if (kind === 'all' || kind === 'reminders') for (const r of state.reminders) if (r.active && (r.repeat !== 'none' || r.date >= t)) {
    const wd = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];
    const rr = { none: '', daily: 'FREQ=DAILY', weekdays: 'FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR', weekly: `FREQ=WEEKLY;BYDAY=${wd[parseD(r.date).getDay()]}` }[r.repeat];
    ev.push(icsEvent({ uid: r.id, date: r.date, time: r.time, dur: 15, title: r.title, rrule: rr }));
  }
  if (kind === 'all' || kind === 'health' || kind === 'one') for (const h of state.health) if ((kind === 'one' ? h.id === oneId : h.date >= t)) {
    ev.push(icsEvent({ uid: h.id, date: h.date, time: h.time, dur: 60, title: `🩺 ${h.type}${h.who ? ' · ' + h.who : ''}`, desc: [h.place, h.phone, h.notes].filter(Boolean).join('\n'), alarms: h.time ? (h.before.length ? h.before : [60]) : [] }));
  }
  if (kind === 'all' || kind === 'posts') for (const p of state.ebook.posts) if (p.date >= t && p.status !== 'publiee')
    ev.push(icsEvent({ uid: p.id, date: p.date, time: p.time, dur: 30, title: `📱 ${p.platform} : ${p.idea}`, desc: p.notes }));
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Ma Journee//FR', 'CALSCALE:GREGORIAN', ...ev, 'END:VCALENDAR'].join('\r\n');
}
async function exportICS(kind, oneId) {
  const text = buildICS(kind, oneId);
  if (!text.includes('BEGIN:VEVENT')) return toast('Rien à exporter pour le moment');
  const name = { all: 'ma-journee', reminders: 'mes-rappels', health: 'mes-rdv-sante', posts: 'mes-publications', one: 'rdv' }[kind] + '.ics';
  const file = new File([text], name, { type: 'text/calendar' });
  if (navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file], title: name }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  downloadBlob(file, name);
}
function downloadBlob(blob, name) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000); }

// ---------- Interactions ----------
function bindView() {
  $$('[data-add-step]').forEach(f => f.addEventListener('submit', e => { e.preventDefault(); const v = f.s.value.trim(); if (!v) return;
    const t = state.tasks.find(x => x.id === f.dataset.addStep); (t.steps ||= []).push({ t: v, d: false }); save(); render(); $('[data-add-step] input')?.focus(); }));
  const simpleAdd = (sel, fn) => $$(sel).forEach(f => f.addEventListener('submit', e => { e.preventDefault(); const v = f.s.value.trim(); if (!v) return; fn(v); save(); render(); }));
  simpleAdd('[data-add-impr]', v => state.ebook.improvements.push({ id: uid(), t: v, done: false }));
  simpleAdd('[data-add-idea]', v => state.ebook.ideas.unshift({ id: uid(), t: v }));
}
function setDone(t, done) {
  t.done = done; t.doneAt = done ? today() : null;
  if (done && t.steps) t.steps.forEach(s => s.d = true);
  if (done) { if (!t.date) t.date = today(); if (state.focusId === t.id) state.focusId = null; toast(pick(DONE_MSG, t.id + Date.now())); }
  save(); render();
}
document.addEventListener('click', e => {
  const el = e.target.closest('button, [data-edit-task], [data-edit-rem], [data-edit-health], [data-edit-post], [data-goal-open], [data-close], .sheet-bg, input.toggle');
  if (!el) return;
  const d = el.dataset, find = id => state.tasks.find(t => t.id === id);
  if (d.tab) { state.tab = d.tab; save(); render(); scrollTo(0, 0); return; }
  if (d.close !== undefined) return closeSheet();
  if (d.toggleTask) { e.stopPropagation(); const t = find(d.toggleTask); return setDone(t, !t.done); }
  if (d.step) { const [id, i] = d.step.split(':'); const t = find(id); t.steps[i].d = !t.steps[i].d; save();
    if (t.steps.every(s => s.d)) { toast('Toutes les étapes sont faites ✨ Tu peux cocher la tâche !'); } return render(); }
  if (d.postpone) { const t = find(d.postpone); t.date = addDays(state.viewDate, 1); if (state.focusId === t.id) state.focusId = null; save(); render(); return toast(pick(POSTPONE_MSG, t.id)); }
  if (d.nextFocus !== undefined) { const open = tasksOn(state.viewDate).filter(t => !t.done).sort(byTime); const cur = focusTask(state.viewDate);
    const i = open.indexOf(cur); state.focusId = open[(i + 1) % open.length]?.id; save(); return render(); }
  if (d.timer) return startTimer(d.timer);
  if (d.day) { state.viewDate = addDays(state.viewDate, +d.day); state.focusId = null; return render(); }
  if (d.toggleDay !== undefined) { state.showDay = !(state.showDay || !state.settings.calm); if (!state.settings.calm && !state.showDay) { state.settings.calm = true; } save(); return render(); }
  if (d.goto) { state.tab = d.goto; save(); return render(); }
  if (d.newTask !== undefined) return taskSheet(null, { date: d.newTask || null });
  if (d.addAt) return taskSheet(null, { date: state.viewDate, time: d.addAt });
  if (d.makeFocus) { const t = find(d.makeFocus); state.focusId = t.id; if (!t.date) t.date = today(); state.viewDate = t.date; state.tab = 'today'; save(); closeSheet(); return render(); }
  if (d.toToday) { e.stopPropagation(); const t = find(d.toToday); t.date = today(); save(); render(); return toast('Ajouté à aujourd\'hui ☀️'); }
  if (d.goal) { state.todoGoal = d.goal; save(); return render(); }
  if (d.seg) { state.todoSeg = d.seg; save(); return render(); }
  if (d.suggest) { state.tasks.push({ id: uid(), title: d.suggest, goal: state.todoGoal, date: null, time: null, dur: 15, steps: [], done: false, remind: true }); save(); render(); return toast('Ajouté à ta liste 🌿'); }
  if (d.goalOpen) { state.todoGoal = d.goalOpen; state.todoSeg = 'listes'; save(); return render(); }
  if (d.newGoal !== undefined) return goalSheet();
  if (d.editGoal) { e.stopPropagation(); return goalSheet(state.goals.find(x => x.id === d.editGoal)); }
  if (d.editTask) return taskSheet(find(d.editTask));
  // rappels
  if (d.remActive) { e.stopPropagation(); const r = state.reminders.find(x => x.id === d.remActive); r.active = el.checked; save(); return; }
  if (d.editRem) return remSheet(state.reminders.find(x => x.id === d.editRem));
  if (d.newRem !== undefined) return remSheet();
  if (d.quickRem) { const [title, time, g] = d.quickRem.split('|'); state.reminders.push({ id: uid(), title, time, goal: g, date: today(), repeat: 'daily', active: true }); save(); render(); return toast('Rappel quotidien ajouté 🔔 (modifiable)'); }
  if (d.enableNotif !== undefined) return enableNotif();
  if (d.ics) return exportICS(d.ics);
  if (d.icsOne) return exportICS('one', d.icsOne);
  // santé
  if (d.editHealth) return healthSheet(state.health.find(x => x.id === d.editHealth));
  if (d.newHealth !== undefined) return healthSheet();
  // ebook
  if (d.eseg) { state.ebookSeg = d.eseg; save(); return render(); }
  if (d.impr) { const i = state.ebook.improvements.find(x => x.id === d.impr); i.done = !i.done; save(); render(); if (i.done) toast(pick(DONE_MSG, i.id)); return; }
  if (d.delImpr) { state.ebook.improvements = state.ebook.improvements.filter(x => x.id !== d.delImpr); save(); return render(); }
  if (d.delIdea) { state.ebook.ideas = state.ebook.ideas.filter(x => x.id !== d.delIdea); save(); return render(); }
  if (d.ideaSugg) { state.ebook.ideas.unshift({ id: uid(), t: d.ideaSugg }); save(); return render(); }
  if (d.planIdea) { const i = state.ebook.ideas.find(x => x.id === d.planIdea); return postSheet(null, { idea: i.t, ideaId: i.id }); }
  if (d.editPost) return postSheet(state.ebook.posts.find(x => x.id === d.editPost));
  if (d.newPost !== undefined) return postSheet();
  // feuilles
  if (d.del) { const [kind, id] = d.del.split(':');
    if (kind === 'task') state.tasks = state.tasks.filter(x => x.id !== id);
    if (kind === 'rem') state.reminders = state.reminders.filter(x => x.id !== id);
    if (kind === 'health') state.health = state.health.filter(x => x.id !== id);
    if (kind === 'post') state.ebook.posts = state.ebook.posts.filter(x => x.id !== id);
    if (kind === 'goal') state.goals = state.goals.filter(x => x.id !== id);
    save(); closeSheet(); render(); return toast('Supprimé'); }
  if (d.backup !== undefined) return downloadBlob(new Blob([JSON.stringify(state, null, 1)], { type: 'application/json' }), `ma-journee-sauvegarde-${today()}.json`);
  if (d.reset !== undefined) { if (confirm('Effacer toutes tes données de cet appareil ? (Pense à sauvegarder avant)')) { localStorage.removeItem(KEY); load(); closeSheet(); render(); } return; }
});
document.addEventListener('change', e => {
  if (e.target.matches('[data-restore]')) { const f = e.target.files[0]; if (!f) return; f.text().then(txt => { try { const s = JSON.parse(txt); if (!s.tasks) throw 0; state = s; save(); load(); closeSheet(); render(); toast('Sauvegarde restaurée 💾'); } catch { toast('Fichier non reconnu'); } }); }
});
$('#settingsBtn').onclick = settingsSheet;
$('#breatheBtn').onclick = breatheSheet;

// ---------- Démarrage ----------
load();
(function applySetup() {
  const m = location.hash.match(/^#p=([A-Za-z0-9_-]+)/); if (!m) return;
  try {
    const b64 = m[1].replace(/-/g, '+').replace(/_/g, '/');
    const cfg = JSON.parse(decodeURIComponent(escape(atob(b64))));
    const st = state.settings;
    if (cfg.n) st.name = cfg.n;
    if (cfg.c) st.chart = { ...st.chart, ...cfg.c };
    for (const [id, name] of Object.entries(cfg.g || {})) { const g = state.goals.find(x => x.id === id); if (g) g.name = name; }
    for (const [title, date, time, goalId] of cfg.r || []) if (!state.reminders.some(r => r.title === title))
      state.reminders.push({ id: uid(), title, date, time, repeat: 'none', goal: goalId || 'perso', active: true });
    st.welcomed = true; save();
    setTimeout(() => toast(`Bienvenue ${st.name || ''} ✨ Ton profil est installé`), 500);
  } catch { }
  history.replaceState(null, '', location.pathname + location.search);
})();
render(); checkDue();
if (!state.settings.welcomed) setTimeout(welcomeSheet, 400);
setInterval(checkDue, 20000);
let lastDay = today();
setInterval(() => { if (today() !== lastDay) { lastDay = today(); load(); render(); } }, 60000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) { if (today() !== lastDay) { lastDay = today(); load(); } checkDue(); if ($('#sheetWrap').hidden) render(); } });
if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => { });
navigator.storage?.persist?.();
