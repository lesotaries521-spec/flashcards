# Flashcards – Révisions

Petite application de flashcards pour réviser, hébergée gratuitement sur GitHub Pages.

- Plusieurs paquets (un par chapitre, par exemple)
- Ajout et modification des cartes directement dans l'app, ou import de plusieurs cartes d'un coup
- Révision : touche la carte pour la retourner, puis « Je savais » ou « À revoir ». Les cartes ratées reviennent plus loin dans la même séance, et tu peux ensuite ne réviser que celles-là.
- Fonctionne hors ligne et s'installe sur l'écran d'accueil du téléphone

## Mettre l'app en ligne avec GitHub Pages

1. Crée un compte sur github.com si tu n'en as pas.
2. Clique sur **New repository**, donne-lui un nom (ex. `flashcards`), laisse-le **Public**, puis **Create repository**.
3. Clique sur **uploading an existing file** (ou **Add file → Upload files**) et ajoute les 6 fichiers :
   `index.html`, `sw.js`, `manifest.json`, `icon.svg`, `icon-512.png`, `README.md`.
   Clique sur **Commit changes**.
4. Va dans **Settings → Pages**. Sous « Build and deployment », choisis **Deploy from a branch**, branche **main**, dossier **/ (root)**, puis **Save**.
5. Après une minute environ, ton app est en ligne à l'adresse :
   `https://TON-PSEUDO.github.io/flashcards/`

## L'installer sur ton téléphone

- **iPhone (Safari)** : ouvre l'adresse → bouton Partager → « Sur l'écran d'accueil ».
- **Android (Chrome)** : ouvre l'adresse → menu ⋮ → « Installer l'application » ou « Ajouter à l'écran d'accueil ».

Ouvre l'app une fois avec internet ; elle marchera ensuite hors ligne.

## Où sont mes cartes ?

Tes cartes sont enregistrées **dans le navigateur de l'appareil**, pas sur GitHub. Donc :

- Elles ne passent pas automatiquement de ton téléphone à ton ordinateur.
- Si tu effaces les données du navigateur, elles disparaissent.

Pense à utiliser **⋯ → Exporter** sur l'écran d'accueil de l'app pour garder une sauvegarde (.json), et **Importer** pour la récupérer sur un autre appareil.

## Ajouter beaucoup de cartes d'un coup

Dans un paquet : **⋯ → Importer du texte**, puis une carte par ligne :

```
Qui a écrit Outsiders ? | Howard Becker (1963)
Les 4 éléments du lien social (Hirschi) ? | Attachement, engagement, implication, croyance
```

Tu peux aussi copier deux colonnes depuis Excel ou Google Sheets (question / réponse) et les coller directement.

## Modifier l'app

Tout le code est dans `index.html`. Après une modification sur GitHub, le site se met à jour en une minute environ.

## Recevoir des cartes préparées par Claude

Le fichier `decks.json` contient des paquets publiés dans le dépôt. À chaque ouverture (avec internet), l'app les ajoute automatiquement : nouvelles cartes ajoutées, textes mis à jour, progression conservée.
