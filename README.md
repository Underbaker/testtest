# Garage DJ

Jeu tactile de création musicale, d’abord pensé pour un enfant de 5 ans.

## Version actuelle

- Quatre gros pads colorés : gros tambour, claquement, cymbale et basse.
- Chaque pression joue un son avec une animation.
- Un bouton de démo automatique fait jouer le beat avec les pads.
- Interface mobile très simple, sans BPM ni mixage à comprendre.

## Vision long terme

- Créer de la musique sans contrainte de genre.
- Ajouter ses propres sons et créer des sets DJ.
- Évoluer du garage vers de grands événements.

## Essayer sur Android

Le fichier `garage-dj.html` est autonome : il contient tout le jeu, sans Git, npm ni serveur. Télécharge-le depuis GitHub puis ouvre-le avec Firefox sur Android.

Pour le régénérer après une modification :

```bash
npm run build:standalone
```

Pour lancer la version avec serveur local sur un ordinateur :

```bash
npm start
```

Puis ouvrir [http://127.0.0.1:8080](http://127.0.0.1:8080).

## Vérifications

```bash
npm test
npm run check
```

## Limites

- La version actuelle est web et mobile ; ce n’est pas encore une APK Android native.
- Les fonctions avancées de mixage et de sets ne sont pas exposées dans l’interface enfant.
