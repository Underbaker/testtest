# Garage DJ

Jeu de création musicale libre, pensé pour commencer dans un garage et évoluer vers de grands événements.

## Vision

- Créer de la musique sans contrainte de genre.
- Mixer des pads, des loops et un séquenceur type loopstation.
- Créer ses propres sons et alimenter une bibliothèque locale extensible.
- Sauvegarder et partager des sets DJ.
- Débloquer des étapes de progression : garage, soirée locale, grand événement.

## MVP jouable

- Séquenceur 16 pas sur 4 pistes avec un beat de démo.
- BPM réglable de 60 à 180.
- Pads pour jouer les sons des pistes en direct.
- Mixage par piste : volume, mute et solo, plus volume master.
- Création de sons synthétiques personnels.
- Sauvegarde locale du set en cours et de sets DJ nommés.
- Export et import de sets au format JSON.
- Progression locale basée sur le nombre de sets sauvegardés.

## Lancer le jeu

Prérequis : Node.js 20 ou supérieur. Aucune dépendance à installer.

```bash
npm start
```

Ouvrir [http://127.0.0.1:8080](http://127.0.0.1:8080) dans un navigateur compatible Web Audio.

## Version unique pour Android

Le fichier `garage-dj.html` est autonome : il contient tout le jeu, sans Git, npm ni serveur. Télécharge-le depuis GitHub puis ouvre-le avec Firefox sur Android.

Pour le régénérer après une modification :

```bash
npm run build:standalone
```

## Vérifications

```bash
npm test
npm run check
```

## Limites du MVP

- Les sons personnalisés sont synthétisés ; l’import de fichiers audio et l’enregistrement micro arrivent dans une prochaine itération.
- Les sets sont stockés dans le navigateur ; il n’y a pas de compte ni de service en ligne.
- La version est web et responsive pour mobile ; l’APK Android natif reste une étape suivante.
