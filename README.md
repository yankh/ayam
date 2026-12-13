# Site Ayam Films

Site statique, sans dépendance. `node build.mjs` génère le site dans `dist/`.

## Ajouter ou modifier un projet
1. Copier un fichier de `content/projets/` et changer son numéro (l'ordre d'affichage).
2. Remplir les champs : titre, client, etiquette (Portrait, Institutionnel, Réseaux sociaux, Documentaire), annee, youtube (l'identifiant après `v=`), images, role, diffusion, resume.
3. Sous la ligne `---`, écrire « Le besoin » et « Ce que nous avons fait ».
4. Images : déposer dans `static/img/` deux versions WebP, `nom-800.webp` et `nom-1600.webp`, et écrire `nom` dans le champ images.

Les films d'auteur sont dans `content/cinema.txt`, une ligne par film. Les coordonnées et l'accroche sont dans `content/site.txt`.

## Mise en ligne
Cloudflare Pages, commande de build `node build.mjs`, dossier de sortie `dist`.
