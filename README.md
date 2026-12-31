# Fives League

Fives League est une application web légère pour organiser des matchs de five entre amis : joueurs, ligues, saisons, compositions, statistiques, classement et suivi en direct.

Le projet est un site statique HTML/CSS/JavaScript, hébergé sur Vercel, avec Supabase pour les données, l’authentification des administrateurs et le stockage des médias.

## Accès

| Environnement | URL | Branche Git |
| --- | --- | --- |
| Production | https://fives-score.vercel.app | `main` |
| Test | https://fives-score-test.vercel.app | `test` |

> Travaillez et validez les évolutions sur **test** avant de les reporter vers la production.

## Fonctionnalités

- Gestion de plusieurs ligues, saisons et effectifs ;
- Création de matchs à venir ou terminés ;
- Composition d’équipes avec pronostic d’équilibre ;
- Mode Match : score en direct, chronomètre, buts, passes, fautes et pénalty MLS ;
- Statistiques joueurs, classement, homme du match et historique ;
- Fiches joueurs, avatars, postes et cartes FUT ;
- Accès public en lecture et actions réservées aux administrateurs autorisés.

## Démarrage rapide

1. Clonez le dépôt concerné.
2. Vérifiez que `supabase-config.js` contient l’URL et la **publishable key** du projet Supabase de l’environnement visé.
3. Servez le dossier avec un serveur web local (ne pas ouvrir `index.html` directement si le navigateur bloque les requêtes réseau).
4. Ouvrez le site, puis utilisez une adresse administratrice autorisée pour les modifications.

Aucune étape de compilation n’est nécessaire : Vercel publie directement les fichiers statiques.

## Structure du dépôt

```text
.
├── index.html                 # Point d’entrée de l’application
├── app.js                     # Logique front-end
├── *.css                      # Styles par fonctionnalité
├── supabase-config.js         # Configuration publique de l’environnement
├── admin-emails.js            # Adresses autorisées côté interface
├── cgu.html / rgpd.html       # Pages légales
├── docs/                      # Documentation de maintenance et déploiement
└── supabase/
    ├── schema.sql             # Installation neuve uniquement
    └── migrations/            # Évolutions SQL numérotées
```

Les fichiers chargés par le navigateur restent volontairement à la racine. Les déplacer exigerait de modifier les chemins présents dans `index.html` et dans les pages légales.

## Documentation

- [Architecture et fonctionnement](docs/architecture.md)
- [Déploiement et exploitation](docs/deployment.md)
- [Guide Supabase et migrations](supabase/README.md)

## Règles de sécurité

- Ne mettez jamais une clé `service_role` dans le dépôt ni dans le navigateur.
- La clé publishable est conçue pour le client, mais la protection réelle doit rester assurée par les politiques RLS Supabase.
- Les adresses de `admin-emails.js` améliorent l’expérience d’interface ; les droits sensibles doivent toujours être vérifiés aussi côté Supabase.

## Contribution

1. Faites les modifications dans le dépôt **test** sur la branche `test`.
2. Vérifiez les parcours publics, admin et Mode Match sur https://fives-score-test.vercel.app.
3. Contrôlez la configuration Supabase de test avant toute migration.
4. Reportez uniquement les changements validés dans le dépôt de production, sur `main`.

## Modèle statistique (test)

Le module `stats-predictor.js` combine six variables lissées (résultats, marge relative, buts relatifs, passes relatives, forme et impact collectif ajusté) dans huit variantes logistiques régularisées. Leurs poids évoluent avec les erreurs chronologiques antérieures. Les formules et paramètres sont détaillés dans La Ligue → Algorithmes. `league-rating.js` conserve le précédent modèle uniquement comme référence de comparaison et pour les fonctions de présentation.

`production-reference.js` contient un instantané des matchs déjà publics de production. Il est utilisé uniquement sur le projet Supabase de TEST et la ligue explicitement identifiés dans ce fichier ; jamais sur PROD ou une autre ligue. Aucun appel réseau vers PROD n’est réalisé depuis TEST, aucun résultat de test n’est mélangé à cette référence. Actualiser l’instantané avec les nouveaux matchs validés avant un prochain bilan. Les résultats restent exploratoires sur ce petit historique.

La référence repose sur les données corrigées disponibles aujourd’hui : le bilan chronologique évite les résultats futurs dans chaque étape mais ne constitue pas un jeu de test indépendant du développement. Ne pas annoncer une supériorité prédictive future comme démontrée. Les feuilles individuelles incohérentes ne sont pas interprétées comme des zéros ; les résultats collectifs cohérents restent utilisables.

Vérifications : Node 24.15+ (ou 22.22.2+), `npm ci`, puis `npm test`. Les tests DOM utilisent une base en mémoire et ne modifient jamais Supabase. `node scripts/evaluate-statistics.cjs` reproduit le bilan de l’instantané public, sans accès réseau.

L’impact ajusté est une régression ridge de la marge relative sur les effectifs (+1/k en A, −1/k en B), régularisée à 1. Les joueurs toujours alignés ensemble restent partiellement indissociables. L’équilibrage ajoute à l’écart moyen de probabilités la dispersion pondérée des huit variantes ; Rotation conserve ses priorités avant ce départage.

La saisie et les statistiques individuelles utilisent uniquement les buts et passes des joueurs. La sauvegarde des contributions est indépendante du score final, même lorsque la saisie est déclarée complète. Seuls les entiers positifs ou nuls sont exigés. Les contrôles de cohérence du modèle restent séparés de la sauvegarde ; les feuilles écartées des calculs individuels restent utiles aux résultats collectifs. Un champ CSC global par équipe conserve les buts contre son camp commis, sans modifier automatiquement le score ni les statistiques des joueurs. Les colonnes historiques `own_goals_a/b` désignent les CSC crédités au score de A/B : le champ « commis par A » est donc stocké dans `own_goals_b`, et inversement. Le modèle individuel ne les utilise pas.

Les champs de durée et d’état de saisie ne sont plus affichés dans l’éditeur, et aucun badge de vérification individuelle n’apparaît sur les matchs. Les métadonnées historiques sont préservées à l’édition ; les nouveaux matchs ne reçoivent pas de validation manuelle implicite.

Connexion admin dans Safari : `admin-login.js` complète le lien email par une connexion Supabase email/mot de passe. Un administrateur déjà connecté peut définir son mot de passe dans les paramètres via `auth.updateUser`; la connexion utilise `auth.signInWithPassword`. Aucun mot de passe n’est stocké par le code applicatif. La persistance de session reste gérée par Supabase dans le navigateur, sans transfert des sessions du lecteur email. Les projets test et production ont des comptes et mots de passe indépendants.

La carte « Le duo qui se sublime » remplace les triplés. Elle compare le taux de victoire du binôme à la moyenne des deux taux individuels sans le partenaire. Cinq matchs ensemble et cinq séparément chacun sont requis ; seuls les bonus positifs au dixième de point entrent dans le podium (trois rangs distincts, tous les ex æquo). Les matchs comme adversaires sont séparés ; les invités et matchs à venir sont exclus. Chaque membre d’un duo premier reçoit une carte de record de cette catégorie, au plus une fois même avec plusieurs partenaires ex æquo.
