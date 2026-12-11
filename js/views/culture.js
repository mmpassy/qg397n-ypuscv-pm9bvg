'use strict';
/* Point culture du jour : contenu intégré (hors ligne) + actu optionnelle (Wikipédia, sans clé, sans donnée perso) */
const CULT_G = [
  'La tour Eiffel peut grandir de 15 cm en été : le fer se dilate avec la chaleur.',
  'Le Louvre est le musée le plus visité au monde, avec près de 9 millions de visiteurs certaines années.',
  'Cléopâtre a vécu plus près de nous (iPhone) que de la construction de la grande pyramide de Gizeh.',
  'Le mot « bougie » vient de Béjaïa, ville d\'Algérie d\'où l\'on exportait la cire.',
  'Léonard de Vinci a travaillé sur la Joconde pendant plusieurs années, jusqu\'à la fin de sa vie.',
  'Le français est parlé sur les cinq continents et compte plus de 300 millions de locuteurs.',
  'Un jour sur Vénus dure plus longtemps qu\'une année vénusienne.',
  'Les impressionnistes doivent leur nom à « Impression, soleil levant » de Claude Monet (1872).',
  'Le jazz est né à La Nouvelle-Orléans à la fin du XIXᵉ siècle, du mélange du blues et du ragtime.',
  'Marie Curie est la première personne à avoir reçu deux prix Nobel, en physique puis en chimie.',
  'Le Château de Versailles compte 2 300 pièces et sa galerie des Glaces, 357 miroirs.',
  'Les premiers lecteurs de livres imprimés ont connu Gutenberg vers 1450, à Mayence.',
  'Frida Kahlo a peint plus de la moitié de ses œuvres en autoportrait.',
  'Le Petit Prince est l\'un des livres les plus traduits au monde, dans plus de 500 langues et dialectes.',
  'Le chiffre zéro, tel que nous l\'utilisons, vient des mathématiciens indiens.',
  'La Pléiade, groupe de poètes du XVIᵉ siècle, a enrichi la langue française de nombreux mots.',
  'Le Mont-Saint-Michel est entouré par l\'une des plus fortes marées d\'Europe continentale.',
  'Les Égyptiens anciens écrivaient avec près de 700 hiéroglyphes d\'usage courant.',
  'Nina Simone était pianiste classique avant de devenir l\'une des plus grandes voix du jazz et de la soul.',
  'Le Mali de Mansa Moussa, au XIVᵉ siècle, est souvent cité parmi les empires les plus riches de l\'histoire.',
  'Le mot « robot » vient du tchèque robota, « travail forcé », popularisé par une pièce de 1920.',
  'Le Sahara était verdoyant il y a environ 6 000 ans, avec lacs et savanes.',
  'Notre-Dame de Paris a été commencée en 1163 et achevée au XIVᵉ siècle.',
  'La Joconde est exposée derrière une vitre blindée depuis les années 1950 après deux incidents.',
  'Toni Morrison a reçu le prix Nobel de littérature en 1993, première femme noire à l\'obtenir.',
  'La Bibliothèque nationale de France conserve des manuscrits datant du Moyen Âge.',
  'Le calendrier grégorien, que nous utilisons, date de 1582.',
  'Le mot « salaire » vient du latin salarium, lié au sel donné aux soldats romains.',
  'Le Musée d\'Orsay est installé dans une ancienne gare construite pour l\'Exposition universelle de 1900.',
  'Beethoven a continué à composer alors qu\'il était presque complètement sourd.'
];
const CULT_FIN = [
  ['Intérêts composés', 'Tes intérêts rapportent eux-mêmes des intérêts. Plus tu commences tôt, plus le temps travaille pour toi.'],
  ['Fonds d\'urgence', 'Beaucoup de spécialistes conseillent 3 à 6 mois de dépenses de côté, sur un support disponible, avant d\'investir.'],
  ['Inflation', 'Les prix montent en moyenne chaque année : l\'argent qui dort perd un peu de pouvoir d\'achat.'],
  ['Diversification', 'Ne pas mettre tous ses œufs dans le même panier : répartir réduit le risque lié à un seul actif.'],
  ['Action', 'Une action est une petite part d\'une entreprise. Son prix varie selon les résultats et les attentes des investisseurs.'],
  ['ETF', 'Un ETF (ou tracker) suit un indice, comme le CAC 40, et regroupe de nombreuses entreprises en un seul produit, souvent à frais réduits.'],
  ['CAC 40', 'Indice des 40 plus grandes valeurs cotées à Paris. Il ne représente pas toute l\'économie française.'],
  ['Frais', 'Un petit pourcentage de frais annuels, répété pendant des années, peut coûter très cher. Compare toujours.'],
  ['Livret A', 'Épargne disponible, sans risque, au taux fixé par l\'État. Pratique pour la sécurité, pas pour faire croître un capital.'],
  ['Taux d\'effort', 'Pour un prêt immobilier, les banques regardent souvent un taux d\'endettement autour de 35 % maximum de tes revenus.'],
  ['Apport', 'Pour un achat immobilier, l\'apport couvre souvent les frais de notaire et une partie du prix : il rassure la banque.'],
  ['Frais de notaire', 'Dans l\'ancien, ils représentent environ 7 à 8 % du prix, en grande partie des taxes reversées à l\'État.'],
  ['Budget 50/30/20', 'Repère simple : 50 % besoins, 30 % envies, 20 % épargne ou dettes. À adapter à ta situation.'],
  ['Payer en premier', 'Programme un virement d\'épargne le jour du salaire : ce que tu ne vois pas, tu ne le dépenses pas.'],
  ['Volatilité', 'Un cours qui baisse n\'est une perte que si tu vends. Sur le long terme, les marchés fluctuent beaucoup.'],
  ['Dividende', 'Part des bénéfices qu\'une entreprise reverse à ses actionnaires, sans garantie d\'une année sur l\'autre.'],
  ['Auto-entrepreneur', 'Les cotisations sont proportionnelles au chiffre d\'affaires, et il y a des plafonds à surveiller chaque année.'],
  ['Rendement et risque', 'Un rendement élevé s\'accompagne presque toujours d\'un risque élevé. Méfie-toi du « sans risque, très rentable ».'],
  ['Coût d\'une voiture', 'Au prix d\'achat s\'ajoutent assurance, carburant, entretien, parking : compte-les dans ton budget mensuel.'],
  ['Crédit', 'Regarde le TAEG, pas seulement la mensualité : il inclut tous les frais du crédit.']
];
const CULT_ELEV = [
  'Lis dix pages aujourd\'hui. Pas un chapitre, dix pages.',
  'Apprends un mot nouveau et utilise-le dans une phrase avant ce soir.',
  'Marche 15 minutes sans téléphone, juste avec tes pensées.',
  'Écris trois choses qui se sont bien passées, même minuscules.',
  'Pose-toi cette question : qu\'est-ce que la femme que je veux devenir ferait maintenant ?',
  'Remercie une personne, sincèrement, en une phrase.',
  'Range un seul tiroir. Une petite victoire visible vaut mieux qu\'un grand plan.',
  'Regarde un documentaire ou écoute un podcast pendant que tu prépares le repas.',
  'Offre-toi un moment beau : une bougie, un thé, un morceau que tu aimes.',
  'Prends dix respirations lentes avant ta tâche la plus difficile.',
  'Apprends quelque chose sur une personne que tu admires : son parcours, ses échecs aussi.',
  'Note une peur, puis écris le plus petit pas possible pour l\'affronter.'
];
const CULT_SORTIES = [
  ['Musée', 'Choisis un musée près de chez toi et regarde un seul tableau pendant cinq minutes.'],
  ['Exposition', 'Cherche une exposition en cours à Paris et note-la pour ce week-end.'],
  ['Librairie', 'Passe en librairie et repars avec un livre que tu n\'aurais pas choisi en ligne.'],
  ['Balade', 'Explore un quartier que tu ne connais pas, avec un café et un carnet.'],
  ['Concert', 'Regarde le programme d\'un petit concert ou d\'un jazz club près de toi.'],
  ['Cinéma', 'Une séance en journée, seule : c\'est aussi un rendez-vous avec toi.'],
  ['Jardin', 'Un jardin ou un parc : cinq minutes assise, sans écran.']
];
const CULT_LINKS = [
  ['📈 Actu finance', 'https://www.boursorama.com/actualite-economique/'],
  ['🏛️ Expos à Paris', 'https://www.paris.fr/pages/exposition-paris'],
  ['🎭 Que faire aujourd\'hui', 'https://quefaire.paris.fr/']
];

/* Actu optionnelle : API publique Wikipédia (sans clé, aucune donnée perso envoyée) */
const NEWS_KEY = 'maJournee.news';
function newsCache() { try { return JSON.parse(localStorage.getItem(NEWS_KEY) || 'null'); } catch (e) { return null; } }
async function loadNews(ds) {
  const [y, m, d] = ds.split('-');
  const r = await fetch(`https://fr.wikipedia.org/api/rest_v1/feed/featured/${y}/${m}/${d}`, { headers: { Accept: 'application/json' } });
  if (!r.ok) throw new Error('http ' + r.status);
  const j = await r.json();
  const news = (j.news || []).slice(0, 4).map(n => ({ t: (n.story || '').replace(/<[^>]+>/g, '').trim() })).filter(n => n.t);
  const otd = (j.onthisday || []).slice(0, 3).map(e => ({ y: e.year, t: (e.text || '').replace(/<[^>]+>/g, '') }));
  const tfa = j.tfa ? { t: j.tfa.titles?.normalized || '', x: (j.tfa.extract || '').slice(0, 220) } : null;
  const out = { ds, news, otd, tfa };
  localStorage.setItem(NEWS_KEY, JSON.stringify(out));
  return out;
}
function newsBlock(ds) {
  const c = newsCache();
  if (!c || c.ds !== ds) return '<p class="small muted">Chargement des actus…</p>';
  let h = '';
  if (c.news.length) h += `<div class="card-kicker" style="margin-top:12px">📰 À la une</div>${c.news.map(n => `<p style="margin:6px 0">${esc(n.t)}</p>`).join('')}`;
  if (c.otd.length) h += `<div class="card-kicker" style="margin-top:12px">📜 Ce jour-là</div>${c.otd.map(n => `<p style="margin:6px 0"><b class="num">${esc(n.y)}</b> · ${esc(n.t)}</p>`).join('')}`;
  if (c.tfa && c.tfa.t) h += `<div class="card-kicker" style="margin-top:12px">⭐ Article à découvrir</div><p style="margin:6px 0"><b>${esc(c.tfa.t)}</b> — ${esc(c.tfa.x)}…</p>`;
  return h + '<p class="small muted" style="margin-top:10px">Source : Wikipédia.</p>';
}

function cultureCard(ds) {
  const st = state.settings;
  if (st.showCulture === false) return '';
  const g = rotate(CULT_G, ds, 3), f = rotate(CULT_FIN, ds, 5), e = rotate(CULT_ELEV, ds, 7), s = rotate(CULT_SORTIES, ds, 2);
  let body = `<div class="carousel">
    <div><div class="card-kicker">🎨 Culture G</div><p class="quote">${esc(g)}</p></div>
    <div><div class="card-kicker">💶 Finance · ${esc(f[0])}</div><p>${esc(f[1])}</p><p class="small muted">Pour apprendre, pas un conseil d'investissement.</p></div>
    <div><div class="card-kicker">🌱 Élévation</div><p class="quote">${esc(e)}</p></div>
    <div><div class="card-kicker">🏛️ Sortie · ${esc(s[0])}</div><p>${esc(s[1])}</p></div>
  </div>`;
  body += `<div class="row" style="gap:8px; flex-wrap:wrap; margin-top:12px">${CULT_LINKS.map(([l, u]) => `<a class="chip" href="${u}" target="_blank" rel="noopener noreferrer">${l}</a>`).join('')}</div>`;
  if (st.liveNews) body += newsBlock(ds);
  else body += `<p class="small muted" style="margin-top:10px">Actus du jour en ligne : à activer dans Plus (facultatif).</p>`;
  if (st.liveNews && navigator.onLine) { const c = newsCache(); if (!c || c.ds !== ds) loadNewsOnce(ds); }
  return UI.fold({ id: 'culture', open: foldOpen('culture', false), title: 'Point culture du jour', body });
}
let _newsBusy = false;
function loadNewsOnce(ds) {
  if (_newsBusy) return; _newsBusy = true;
  loadNews(ds).then(() => { _newsBusy = false; if (state.ui.tab === 'today') render(); }).catch(() => { _newsBusy = false; localStorage.setItem(NEWS_KEY, JSON.stringify({ ds, news: [], otd: [], tfa: null })); });
}
