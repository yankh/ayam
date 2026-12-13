// Génère le site Ayam Films dans dist/ à partir de content/ et static/.
// Aucune dépendance : `node build.mjs`.
import fs from "node:fs";
import path from "node:path";

const ROOT = path.dirname(new URL(import.meta.url).pathname);
const OUT = path.join(ROOT, "dist");
const read = (p) => fs.readFileSync(path.join(ROOT, p), "utf8");

// ---------- Lecture du contenu ----------
function parseFields(text) {
  const data = {};
  for (const line of text.split("\n")) {
    const m = line.match(/^([a-z_]+):\s*(.*)$/);
    if (m) data[m[1]] = m[2].trim();
  }
  return data;
}
const esc = (s = "") =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
function inline(s) {
  return esc(s)
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/\*(.+?)\*/g, "<em>$1</em>")
    .replace(/\[(.+?)\]\((https?:\/\/[^)]+)\)/g, '<a href="$2">$1</a>');
}
const paragraphs = (body) =>
  body.trim().split(/\n\s*\n/).filter(Boolean).map((p) => `<p>${inline(p.trim())}</p>`).join("\n");
const list = (s) => (s || "").split(",").map((x) => x.trim()).filter(Boolean);
const slugify = (s) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

const site = parseFields(read("content/site.txt"));
const projets = fs
  .readdirSync(path.join(ROOT, "content/projets"))
  .filter((f) => f.endsWith(".md"))
  .sort()
  .map((f) => {
    const [head, ...rest] = read(`content/projets/${f}`).split(/\n---\n/);
    const p = parseFields(head);
    p.slug = f.replace(/^\d+-/, "").replace(/\.md$/, "");
    p.body = paragraphs(rest.join("\n---\n"));
    p.images = list(p.images);
    return p;
  });
const films = read("content/cinema.txt")
  .split("\n")
  .filter((l) => l.trim() && !l.startsWith("#"))
  .map((l) => {
    const [titre, annee, realisation, role, festivals] = l.split("|").map((x) => x.trim());
    return { titre, annee, realisation, role, festivals: (festivals || "").split("·").map((x) => x.trim()).filter(Boolean) };
  });

// ---------- Morceaux de page ----------
const img = (name, alt = "", sizes = "100vw", cls = "", eager = false) =>
  `<img class="${cls}" src="/img/${name}-800.webp" srcset="/img/${name}-800.webp 800w, /img/${name}-1600.webp 1600w" sizes="${sizes}" alt="${esc(alt)}" loading="${eager ? "eager" : "lazy"}" decoding="async">`;
const thumb = (p) =>
  p.images[0]
    ? img(p.images[0], p.titre, "(min-width: 900px) 33vw, 100vw")
    : p.youtube
    ? `<img src="https://i.ytimg.com/vi/${p.youtube}/hqdefault.jpg" alt="${esc(p.titre)}" loading="lazy">`
    : "";

function player(p, poster) {
  if (!p.youtube) return "";
  const cover = poster || thumb(p);
  return `<div class="player" data-yt="${p.youtube}">
  ${cover}
  <button class="play" aria-label="Lire le film ${esc(p.titre)}"><span>Lire le film</span></button>
</div>`;
}

const card = (p) => `<a class="card${p.format === "vertical" ? " card--vertical" : ""}" href="/projets/${p.slug}/" data-tag="${slugify(p.etiquette)}">
  <div class="card__img">${thumb(p)}</div>
  <div class="card__meta"><span class="tag">${esc(p.etiquette)}</span><span>${esc(p.annee)}</span></div>
  <h3>${esc(p.titre)}</h3>
  <p class="card__client">${esc(p.client)}</p>
</a>`;

const NAV = [
  ["/projets/", "Projets"],
  ["/cinema/", "Cinéma"],
  ["/studio/", "Studio"],
  ["/contact/", "Contact"],
];

function layout({ title, description, current = "", body }) {
  const fullTitle = title ? `${title} · ${site.nom}` : `${site.nom} · ${site.villes}`;
  return `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(fullTitle)}</title>
<meta name="description" content="${esc(description || site.accroche)}">
<meta property="og:title" content="${esc(fullTitle)}">
<meta property="og:description" content="${esc(description || site.accroche)}">
<link rel="icon" href="/logo.svg">
<link rel="stylesheet" href="/css/site.css">
<script type="application/ld+json">${JSON.stringify({
    "@context": "https://schema.org",
    "@type": "Organization",
    name: site.nom,
    email: site.email,
    founder: [{ "@type": "Person", name: "Amira Louadah" }, { "@type": "Person", name: "Yanis Kheloufi" }],
    areaServed: ["Marseille", "Paris", "Algérie"],
  })}</script>
</head>
<body>
<header class="site-header">
  <a class="logo" href="/" aria-label="${esc(site.nom)}, accueil"><img src="/logo.svg" alt="${esc(site.nom)}"></a>
  <span class="cities">${esc(site.villes)}</span>
  <nav>${NAV.map(([href, label]) => `<a href="${href}"${current === href ? ' aria-current="page"' : ""}>${label}</a>`).join("")}</nav>
</header>
<main>
${body}
</main>
<footer class="site-footer">
  <p>${esc(site.nom)} · ${esc(site.villes)} · <a href="mailto:${site.email}">${site.email}</a></p>
  <p><a href="/mentions-legales/">Mentions légales</a></p>
</footer>
<script src="/js/site.js" defer></script>
</body>
</html>`;
}

// ---------- Pages ----------
const pages = {};
const vedette = projets.find((p) => p.slug === site.film_vedette) || projets[0];

pages["index.html"] = layout({
  body: `<section class="hero">
  <h1>${esc(site.accroche)}</h1>
  ${player(vedette, vedette.images[0] ? img(vedette.images[0], vedette.titre, "100vw", "", true) : "")}
  <p class="hero__caption"><a href="/projets/${vedette.slug}/">${esc(vedette.titre)}</a> · ${esc(vedette.client)} · ${esc(vedette.annee)}</p>
</section>
<section class="intro">
  <p>Ayam Films est un studio fondé par Amira Louadah et Yanis Kheloufi. Nous réalisons des films pour les entreprises, les institutions et les acteurs culturels : portraits, films institutionnels, séries documentaires, contenus pour les réseaux sociaux.</p>
  <p><a class="button" href="/contact/">Parler d'un projet</a></p>
</section>
<section class="grid-section">
  <h2>Projets</h2>
  <div class="grid">${projets.map(card).join("\n")}</div>
  <p><a href="/projets/">Tous les projets</a></p>
</section>
<section class="clients">
  <h2>Ils nous ont fait confiance</h2>
  <p>${list(site.clients).map(esc).join(" · ")}</p>
</section>`,
});

const tags = [...new Set(projets.map((p) => p.etiquette))];
pages["projets/index.html"] = layout({
  title: "Projets",
  current: "/projets/",
  description: "Films de commande réalisés par Ayam Films : portraits, films institutionnels, documentaires, réseaux sociaux.",
  body: `<section class="grid-section">
  <h1>Projets</h1>
  <div class="filters" role="group" aria-label="Filtrer par type">
    <button aria-pressed="true" data-filter="">Tout</button>
    ${tags.map((t) => `<button aria-pressed="false" data-filter="${slugify(t)}">${esc(t)}</button>`).join("")}
  </div>
  <div class="grid">${projets.map(card).join("\n")}</div>
</section>`,
});

for (const p of projets) {
  const galleryImages = p.youtube ? p.images.slice(1) : p.images;
  const gallery = galleryImages.length
    ? `<div class="stills${p.format === "vertical" ? " stills--vertical" : ""}">${galleryImages
        .map((n, i) => img(n, `${p.titre}, photogramme ${i + 1}`, "(min-width: 900px) 50vw, 100vw"))
        .join("")}</div>`
    : "";
  pages[`projets/${p.slug}/index.html`] = layout({
    title: p.titre,
    current: "/projets/",
    description: p.resume,
    body: `<article class="project">
  <p class="project__meta"><span class="tag">${esc(p.etiquette)}</span> ${esc(p.client)} · ${esc(p.annee)}</p>
  <h1>${esc(p.titre)}</h1>
  ${p.youtube ? player(p, p.images[0] ? img(p.images[0], p.titre, "100vw", "", true) : "") : ""}
  <div class="project__text">${p.body}
    <dl>
      <dt>Ayam</dt><dd>${esc(p.role)}</dd>
      ${p.diffusion ? `<dt>Diffusion</dt><dd>${esc(p.diffusion)}</dd>` : ""}
    </dl>
  </div>
  ${gallery}
  <p class="back"><a href="/projets/">Tous les projets</a> · <a href="/contact/">Parler d'un projet</a></p>
</article>`,
  });
}

pages["cinema/index.html"] = layout({
  title: "Cinéma",
  current: "/cinema/",
  description: "Les films d'auteur réalisés, montés ou filmés par Amira Louadah et Yanis Kheloufi.",
  body: `<section class="cinema">
  <h1>Cinéma</h1>
  <p class="lead">Nous venons du documentaire de création. Voici les films d'auteur que nous avons réalisés, montés ou filmés, avec le nom de leurs réalisateurs.</p>
  <ol class="credits">
  ${films
    .map(
      (f) => `<li>
      <h2>${esc(f.titre)} <span>${esc(f.annee)}</span></h2>
      <p class="credits__who">Réalisation : ${esc(f.realisation)} · Ayam : ${esc(f.role)}</p>
      ${f.festivals.length ? `<p class="credits__fest">${f.festivals.map(esc).join(" · ")}</p>` : ""}
    </li>`
    )
    .join("\n")}
  </ol>
</section>`,
});

pages["studio/index.html"] = layout({
  title: "Studio",
  current: "/studio/",
  description: "Ayam Films, studio fondé par Amira Louadah et Yanis Kheloufi, entre Marseille, Paris et l'Algérie.",
  body: `<section class="studio">
  <h1>Studio</h1>
  <p>Ayam Films est un studio fondé par Amira Louadah et Yanis Kheloufi. Nous réalisons des films pour les entreprises, les institutions et les acteurs culturels : portraits, films institutionnels, séries documentaires, contenus pour les réseaux sociaux.</p>
  <p>Nous venons du documentaire de création. Les films que nous avons réalisés ou montés ont été montrés à Clermont-Ferrand, à Visions du Réel, au FIDMarseille et primés au Fespaco. Nous en gardons une méthode : prendre le temps d'écouter, filmer juste, ne rien promettre que l'image ne puisse tenir.</p>
  <p>Basés à Marseille et à Paris, nous tournons aussi en Algérie depuis près de dix ans, en français, en arabe et en anglais.</p>
  <div class="people">
    <div><h2>Amira Louadah</h2><p class="todo">Bio à venir.</p></div>
    <div><h2>Yanis Kheloufi</h2><p>Réalisateur, monteur et chef opérateur, né à Alger. Ses documentaires ont été montrés à Clermont-Ferrand et Premiers Plans ; il a monté <em>Le Dernier Camarade</em> et <em>Khamsinette</em>, Poulain d'or au Fespaco 2025.</p></div>
  </div>
</section>`,
});

pages["contact/index.html"] = layout({
  title: "Contact",
  current: "/contact/",
  description: "Parler d'un projet de film avec Ayam Films.",
  body: `<section class="contact">
  <h1>Contact</h1>
  <p class="lead">Vous avez un projet de film ? Écrivez-nous${site.rdv ? ", ou prenez directement un créneau de 20 minutes pour en parler" : ""}.</p>
  <p class="contact__mail"><a href="mailto:${site.email}">${site.email}</a></p>
  ${site.rdv ? `<p><a class="button" href="${esc(site.rdv)}">Prendre rendez-vous</a></p>` : ""}
  <p>France ${esc(site.tel_fr)} · Algérie ${esc(site.tel_dz)}</p>
</section>`,
});

pages["mentions-legales/index.html"] = layout({
  title: "Mentions légales",
  body: `<section class="legal">
  <h1>Mentions légales</h1>
  <p class="todo">Éditeur du site : à compléter (entreprise individuelle, SIREN, adresse).</p>
  <p>Hébergement : Cloudflare, Inc., 101 Townsend St, San Francisco, CA 94107, États-Unis.</p>
  <p>Ce site ne dépose aucun cookie. Les vidéos YouTube ne se chargent que si vous cliquez sur « Lire le film ».</p>
</section>`,
});

// ---------- Écriture ----------
fs.rmSync(OUT, { recursive: true, force: true });
fs.cpSync(path.join(ROOT, "static"), OUT, { recursive: true });
for (const [file, html] of Object.entries(pages)) {
  const dest = path.join(OUT, file);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, html);
}
console.log(`${Object.keys(pages).length} pages écrites dans dist/`);
