# Cartes du profil

Le `README.md` à la racine est généré. Pour changer le contenu, modifiez
`profile/config.json` (textes, stack, projets, liens, couleurs) puis poussez :
l'action **Profile cards** redessine tout. Elle tourne aussi chaque jour pour
rafraîchir les stats, les langages et la heatmap.

- `npm run render` : redessine en local (données d'exemple sans `profile/data/github.json`).
- `GITHUB_TOKEN=... npm run fetch` : récupère les vraies données.
- Icônes de la stack : noms `si...` de [simple-icons](https://simpleicons.org).
- Projet privé : `"private": true` affiche le badge « privé · client » et retire le lien.

Pour compter les contributions privées, créez un token classique (scopes
`read:user` et `repo`) et ajoutez-le en secret `PROFILE_TOKEN` du dépôt.
Sans lui, l'action utilise `GITHUB_TOKEN` et ne voit que le public.
