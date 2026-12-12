# Flashly – Flashcards intelligentes

Application de flashcards pour réviser efficacement, en ligne sur GitHub Pages :
**https://lesotaries521-spec.github.io/flashcards/**

## Fonctions

- **Tableau de bord** : cartes à réviser aujourd'hui, objectif quotidien, série de jours, temps de révision, progression de la semaine, derniers paquets consultés.
- **Bibliothèque** : matières (dossiers) avec couleurs, catégories, favoris, recherche (paquets, cartes, tags) et filtres.
- **Création** : recto, verso, image, tags ; import de plusieurs cartes d'un coup (`question | réponse`, ou copier-coller depuis un tableur).
- **Révision** : retournement 3D, « À revoir » ou « Je connais » (Difficile / Moyen / Facile), barre de progression, cartes restantes, mélange, mode chrono, résumé de fin de séance, revoir les cartes ratées.
- **Répétition espacée** : chaque carte revient selon ton niveau de maîtrise (Difficile = bientôt, Facile = beaucoup plus tard).
- **Statistiques** : cartes apprises, réussite, temps, évolution, calendrier, matières les mieux maîtrisées, historique des séances.
- **Profil** : prénom, thème clair / sombre / auto, objectif, rappels, export / import de sauvegarde.
- Fonctionne hors ligne et s'installe sur l'écran d'accueil.

## Où sont mes données ?

Dans le navigateur de l'appareil (sauvegarde automatique). Pour changer d'appareil : Profil → Exporter, puis Importer sur l'autre appareil.

## Recevoir des cartes préparées par Claude

Le fichier `decks.json` peut contenir des paquets. À chaque ouverture (avec internet), l'app les ajoute automatiquement, sans toucher à ta progression. Format :

```json
{ "decks": [ { "id": "ch1", "name": "Chapitre 1", "subject": "Criminologie", "category": "Théories",
  "cards": [ { "id": "ch1-1", "q": "Question", "a": "Réponse", "tags": ["auteur"] } ] } ] }
```

## Code

- Code source : dossier `app-src/` (React, TypeScript, Tailwind CSS, Vite).
- Publication : `app-src/publish.sh` construit l'app et copie le résultat (`index.html`, `assets/`) à la racine du dépôt, servie par GitHub Pages.
