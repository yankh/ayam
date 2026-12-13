# Site Ayam Films

Site statique, sans dépendance. `node build.mjs` écrit le site dans `dist/`.
Cloudflare Pages : commande de build `node build.mjs`, dossier de sortie `dist`.

## Ajouter un projet
1. Créer `content/projets/NN-slug.md` (copier une fiche existante : titre, section commande|cinema, client, categorie, annee, duree, realisation, roles, video youtube:ID ou lien:URL, festivals séparés par ·, puis `---` et le texte).
2. Déposer les photogrammes en webp (1400 px de large max) : `static/img/p/slug-1.webp`, `slug-2.webp`…
3. `node build.mjs`.

## Ordre de l'accueil et miniatures
`content/choix.json` : `accueil` (slugs dans l'ordre, le premier est en grand) et `miniature` (slug → nom d'image).
La planche (`node outils/planche.mjs` → `dist-planche/`) permet de les choisir visuellement.
