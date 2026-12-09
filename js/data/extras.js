'use strict';
/* Frameworks (une idée par fiche) et recettes simples à préparer le dimanche */
const topGoalName = () => goal((state.profile.priorityOrder || ['emploi'])[0]).name;
const FRAMEWORKS = [
  { id: 'pareto', t: 'Pareto 80/20', idea: '20 % de tes actions produisent 80 % de tes résultats. Le reste est du bruit qui rassure.',
    apply: () => `Aujourd'hui, ton 20 % : ${day(today()).prio.p2?.title || 'une vidéo publiée'} et ${day(today()).prio.p3?.title || 'une candidature'}. Fais-les avant tout le reste.` },
  { id: '2min', t: 'Règle des 2 minutes', idea: 'Si ça prend moins de 2 minutes, fais-le maintenant. Si c\'est gros, commence par 2 minutes.',
    apply: () => 'Choisis la tâche que tu repousses le plus et fais-en seulement 2 minutes, minuteur lancé.' },
  { id: 'eisenhower', t: 'Matrice d\'Eisenhower', idea: 'Urgent ≠ important. L\'important non urgent (ta marque, ton patrimoine) se fait en premier, sinon jamais.',
    apply: () => `L'important non urgent pour toi : ${goal('marque').name} et ${goal('immo').name}. Garde-leur ton bloc rotation.` },
  { id: 'onething', t: 'The One Thing', idea: '« Quelle est la seule chose qui, si je la fais, rend tout le reste plus facile ou inutile ? »',
    apply: () => `Ta réponse probable cette semaine : ${topGoalName()}. Une action dessus avant midi.` },
  { id: 'premiers', t: 'Premiers principes', idea: 'Décompose un problème jusqu\'aux faits de base, puis reconstruis sans copier ce que font les autres.',
    apply: () => 'Pour vendre ton ebook : il faut des gens qui le voient × une raison d\'acheter × un lien simple. Lequel des trois manque aujourd\'hui ?' },
  { id: 'inversion', t: 'Inversion', idea: 'Demande-toi ce qui garantirait l\'échec, puis évite-le.',
    apply: () => 'Échec garanti : ne jamais publier, attendre d\'être prête, ouvrir 5 projets. Lequel fais-tu en ce moment ?' },
  { id: '10x', t: '10x plutôt que 2x', idea: 'Viser 10 fois plus oblige à changer de méthode. Viser 2 fois plus pousse juste à travailler plus.',
    apply: () => 'Si tu devais vendre 10 fois plus d\'ebooks ce mois-ci, tu ne peaufinerais pas. Tu filmerais en série et tu publierais tous les jours.' },
  { id: 'leviers', t: 'Les leviers', idea: 'Contenu, code, capital, réseau : des leviers qui travaillent pendant que tu dors.',
    apply: () => 'Ton levier n°1 aujourd\'hui : le contenu. Une vidéo publiée travaille pour toi pendant des semaines.' },
  { id: 'premium', t: 'Marque premium', idea: 'Rareté, cohérence, histoire, prix. Le premium se construit par la constance, pas par le luxe.',
    apply: () => `Pour ${goal('marque').name} : quelle histoire racontes-tu que personne d'autre ne peut raconter ? Note-la en 3 phrases.` },
  { id: 'bodydouble', t: 'Body doubling', idea: 'Travailler en présence de quelqu\'un (même en vidéo) aide beaucoup de cerveaux à démarrer.',
    apply: () => 'Lance une session « travaille avec moi » en vidéo, ou appelle une amie pendant ton bloc Business.' },
  { id: 'dopamine', t: 'Dopamine et envie', idea: 'La dopamine suit l\'envie, la nouveauté, le défi. Une tâche ennuyeuse peut devenir un jeu.',
    apply: () => 'Transforme le bloc courage en défi : combien de vidéos en 60 min ? Bats ton record.' },
  { id: 'sialors', t: 'Si… alors…', idea: 'Un plan « si [moment], alors [action] » augmente nettement les chances de passer à l\'action.',
    apply: () => `Exemple : « Si il est ${state.settings.wake.wk}, alors je bois de l'eau et je respire, sans téléphone. »` },
];
const RECIPES = [
  { t: 'Poulet rôti, patates douces, haricots verts', min: 50, ing: ['Poulet (4 cuisses)', 'Patates douces (3)', 'Haricots verts (500 g)', 'Huile d\'olive', 'Épices'] },
  { t: 'Chili de lentilles', min: 40, ing: ['Lentilles corail (300 g)', 'Tomates concassées (2 boîtes)', 'Oignons (2)', 'Poivron (1)', 'Haricots rouges (1 boîte)', 'Épices chili'] },
  { t: 'Riz sauté aux légumes et œufs', min: 25, ing: ['Riz (300 g)', 'Œufs (4)', 'Légumes surgelés (500 g)', 'Sauce soja', 'Ail'] },
  { t: 'Saumon au four, quinoa, brocoli', min: 30, ing: ['Pavés de saumon (4)', 'Quinoa (300 g)', 'Brocoli (2)', 'Citron'] },
  { t: 'Mafé de poulet allégé', min: 60, ing: ['Poulet (600 g)', 'Beurre de cacahuète (3 c. à s.)', 'Tomates concassées (1 boîte)', 'Carottes (3)', 'Oignons (2)', 'Riz (300 g)'] },
  { t: 'Curry de pois chiches et épinards', min: 30, ing: ['Pois chiches (2 boîtes)', 'Lait de coco (1 boîte)', 'Épinards (300 g)', 'Pâte de curry', 'Riz (300 g)'] },
  { t: 'Boulettes de dinde, sauce tomate, pâtes complètes', min: 45, ing: ['Dinde hachée (500 g)', 'Coulis de tomate (700 g)', 'Pâtes complètes (400 g)', 'Oignon (1)', 'Herbes'] },
  { t: 'Bowl thon, avocat, riz, concombre', min: 20, ing: ['Thon (2 boîtes)', 'Avocats (2)', 'Riz (300 g)', 'Concombre (1)', 'Sésame'] },
];
