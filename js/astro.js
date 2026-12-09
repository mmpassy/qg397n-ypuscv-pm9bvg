'use strict';
/* =========================================================
   Astrologie : ciel du jour calculé localement (précision ~1°)
   + transits sur le thème natal stocké dans le profil local.
   ========================================================= */
const SIGNS = ['Bélier', 'Taureau', 'Gémeaux', 'Cancer', 'Lion', 'Vierge', 'Balance', 'Scorpion', 'Sagittaire', 'Capricorne', 'Verseau', 'Poissons'];
const SIGN_SYM = ['♈', '♉', '♊', '♋', '♌', '♍', '♎', '♏', '♐', '♑', '♒', '♓'];
const signOf = lon => SIGNS[Math.floor(((lon % 360) + 360) % 360 / 30)];
const R = Math.PI / 180;
const norm = x => ((x % 360) + 360) % 360;

/* Éléments orbitaux (JPL, approximation 1800–2050) : a, e, I, L, ϖ, Ω et leurs variations par siècle */
const ORB = {
  Mercure: [0.38709927, 0.00000037, 0.20563593, 0.00001906, 7.00497902, -0.00594749, 252.25032350, 149472.67411175, 77.45779628, 0.16047689, 48.33076593, -0.12534081],
  Vénus: [0.72333566, 0.00000390, 0.00677672, -0.00004107, 3.39467605, -0.00078890, 181.97909950, 58517.81538729, 131.60246718, 0.00268329, 76.67984255, -0.27769418],
  Terre: [1.00000261, 0.00000562, 0.01671123, -0.00004392, -0.00001531, -0.01294668, 100.46457166, 35999.37244981, 102.93768193, 0.32327364, 0, 0],
  Mars: [1.52371034, 0.00001847, 0.09339410, 0.00007882, 1.84969142, -0.00813131, -4.55343205, 19140.30268499, -23.94362959, 0.44441088, 49.55953891, -0.29257343],
  Jupiter: [5.20288700, -0.00011607, 0.04838624, -0.00013253, 1.30439695, -0.00183714, 34.39644051, 3034.74612775, 14.72847983, 0.21252668, 100.47390909, 0.20469106],
  Saturne: [9.53667594, -0.00125060, 0.05386179, -0.00050991, 2.48599187, 0.00193609, 49.95424423, 1222.49362201, 92.59887831, -0.41897216, 113.66242448, -0.28867794],
};
function helio(name, T) {
  const o = ORB[name];
  const a = o[0] + o[1] * T, e = o[2] + o[3] * T, I = (o[4] + o[5] * T) * R, L = o[6] + o[7] * T, w = o[8] + o[9] * T, N = (o[10] + o[11] * T) * R;
  const M = norm(L - w) * R, om = (w * R) - N;
  let E = M + e * Math.sin(M); for (let k = 0; k < 6; k++) E = E - (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
  const xp = a * (Math.cos(E) - e), yp = a * Math.sqrt(1 - e * e) * Math.sin(E);
  const x = (Math.cos(om) * Math.cos(N) - Math.sin(om) * Math.sin(N) * Math.cos(I)) * xp + (-Math.sin(om) * Math.cos(N) - Math.cos(om) * Math.sin(N) * Math.cos(I)) * yp;
  const y = (Math.cos(om) * Math.sin(N) + Math.sin(om) * Math.cos(N) * Math.cos(I)) * xp + (-Math.sin(om) * Math.sin(N) + Math.cos(om) * Math.cos(N) * Math.cos(I)) * yp;
  return [x, y];
}
const jT = date => ((date.getTime() / 86400000 + 2440587.5) - 2451545.0) / 36525;
function geoLon(name, date) {
  const T = jT(date), [ex, ey] = helio('Terre', T);
  if (name === 'Soleil') return norm(Math.atan2(-ey, -ex) / R);
  const [x, y] = helio(name, T);
  return norm(Math.atan2(y - ey, x - ex) / R);
}
function moonLon(date) {
  const n = (date - Date.UTC(2000, 0, 1, 12)) / 86400000;
  const L = 218.316 + 13.176396 * n, M = 134.963 + 13.064993 * n, F = 93.272 + 13.22935 * n, D = 297.850 + 12.190749 * n, Ms = 357.529 + 0.98560028 * n;
  return norm(L + 6.289 * Math.sin(M * R) + 1.274 * Math.sin((2 * D - M) * R) + 0.658 * Math.sin(2 * D * R) - 0.186 * Math.sin(Ms * R) - 0.114 * Math.sin(2 * F * R) + 0.214 * Math.sin(2 * M * R));
}
const isRetro = (name, date) => { const a = geoLon(name, new Date(+date - 43200000)), b = geoLon(name, new Date(+date + 43200000)); return norm(b - a + 180) - 180 < 0; };

const MOON_PHASES = [
  ['Nouvelle lune', '🌑', 'Pose une intention. Une seule, écrite.'],
  ['Premier croissant', '🌒', 'L\'élan monte : premier pas concret.'],
  ['Premier quartier', '🌓', 'Le ciel teste ta décision. Agis malgré le doute.'],
  ['Lune gibbeuse', '🌔', 'Ajuste, peaufine, sans tout recommencer.'],
  ['Pleine lune', '🌕', 'Bilan : regarde ce qui a marché, lâche le reste.'],
  ['Lune disséminatrice', '🌖', 'Partage ce que tu sais : jour idéal pour publier.'],
  ['Dernier quartier', '🌗', 'Fais le tri. Ferme un front.'],
  ['Dernier croissant', '🌘', 'Ralentis, recharge. Le cycle suivant se prépare.'],
];
function moonPhase(date) {
  const elong = norm(moonLon(date) - geoLon('Soleil', date));
  return MOON_PHASES[Math.floor(elong / 45 + 0.5) % 8];
}
const MOON_IN = {
  'Bélier': 'énergie d\'action, idéal pour lancer', 'Taureau': 'journée concrète, prends soin du corps', 'Gémeaux': 'journée de mots : écris, échange, publie',
  'Cancer': 'journée cocon, écoute tes émotions', 'Lion': 'journée de scène : montre-toi, crée', 'Vierge': 'journée pratique : range, optimise',
  'Balance': 'journée d\'image et de liens', 'Scorpion': 'journée intense : va à l\'essentiel', 'Sagittaire': 'journée d\'élan : apprends, vois grand',
  'Capricorne': 'journée de construction long terme', 'Verseau': 'journée d\'idées neuves', 'Poissons': 'journée intuitive : ralentis, imagine',
};
/* sens des points natals et conseil associé (génériques ; les nuances personnelles viennent du profil) */
const POINT = {
  Soleil: ['ton identité et ta visibilité', 'Montre-toi : filme ou publie.'], Lune: ['tes besoins émotionnels', 'Protège ton énergie, simplifie.'],
  Mercure: ['ta pensée et tes décisions', 'Tranche vite, n\'écris pas 3 versions.'], Vénus: ['ta valeur, ta beauté, l\'argent', 'Parle prix, soigne ton image.'],
  Mars: ['ton énergie d\'action', 'Bouge ton corps, puis attaque le plus dur.'], Jupiter: ['ton expansion', 'Vise plus grand que prévu.'],
  Saturne: ['ton exigence et ta peur de ne pas être prête', 'Une petite action répétée bat la perfection.'],
  Ascendant: ['ta façon d\'apparaître', 'Soigne ta présence, puis montre-toi.'], MC: ['ta carrière et ta place publique', 'Un geste pour ta carrière aujourd\'hui.'],
};
const ASPECTS = [[0, 'conjonction', 'active'], [60, 'sextile', 'ouvre une porte vers'], [90, 'carré', 'met sous tension'], [120, 'trigone', 'soutient'], [180, 'opposition', 'met face à face avec']];

/* Ciel du jour + transits sur le thème (s'il est renseigné) */
function skyOf(dateStr) {
  const d = parseD(dateStr); d.setHours(12);
  const moon = moonLon(d), sun = geoLon('Soleil', d), phase = moonPhase(d);
  const retro = ['Mercure', 'Vénus', 'Mars'].filter(p => isRetro(p, d));
  const natal = state?.profile?.natal || null;
  const transits = [];
  if (natal) {
    const movers = [['Lune', moon, 5], ['Soleil', sun, 2], ['Mercure', geoLon('Mercure', d), 2], ['Vénus', geoLon('Vénus', d), 2], ['Mars', geoLon('Mars', d), 2]];
    for (const [tp, tl, orb] of movers) for (const [np, nl] of Object.entries(natal)) {
      if (!POINT[np]) continue;
      const diff = Math.abs(norm(tl - nl + 180) - 180);
      for (const [ang, name, verb] of ASPECTS) if (Math.abs(diff - ang) <= orb) transits.push({ tp, np, name, verb, exact: Math.abs(diff - ang), slow: tp !== 'Lune' });
    }
    transits.sort((a, b) => (b.slow - a.slow) || (a.exact - b.exact));
  }
  return { moonSign: signOf(moon), sunSign: signOf(sun), phase, retro, transits };
}
function astroLine(dateStr) {
  const s = skyOf(dateStr), t = s.transits[0];
  if (t) return `${t.tp} en ${t.name} à ton ${t.np} natal : le ciel ${t.verb} ${POINT[t.np][0]}. ${POINT[t.np][1]}`;
  if (s.retro.includes('Mercure')) return 'Mercure rétrograde : relis, finis, publie ce qui est prêt plutôt que d\'en recommencer.';
  return `Lune en ${s.moonSign} : ${MOON_IN[s.moonSign]}. ${s.phase[2]}`;
}
