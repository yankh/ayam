// Génère le site Ayam Films dans dist/ à partir de content/ et static/.
// Aucune dépendance : `node build.mjs`.
import fs from "node:fs";
import path from "node:path";
import { ROOT, loadSite, loadProjets, loadChoix } from "./lib/data.mjs";

const OUT = path.join(ROOT, "dist");
const site = loadSite();
const tous = loadProjets();
const projets = tous.filter((p) => p.images.length);
for (const p of tous) if (!p.images.length) console.warn(`(sans images, non publié) ${p.slug}`);
const choix = loadChoix();
const bySlug = Object.fromEntries(projets.map((p) => [p.slug, p]));

const esc = (s = "") => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const paras = (t) => t.split(/\n\s*\n/).filter(Boolean).map((p) => `<p>${esc(p.trim())}</p>`).join("");
const img = (name, alt = "", eager = false) =>
  `<img src="/img/p/${name}.webp" alt="${esc(alt)}" loading="${eager ? "eager" : "lazy"}" decoding="async">`;
const meta = (p) => [p.categorie, p.annee, p.duree].filter(Boolean).join(" | ");
const roles = (p) => `<ul class="roles">${p.roles.map((r) => `<li>${esc(r)}</li>`).join("")}</ul>`;

const ordered = (p) => [p.miniature, ...p.images.filter((i) => i !== p.miniature)];
const vert = (p) => p.format === "vertical";
const cover = (p, eager = false) => vert(p)
  ? `<div class="strip">${ordered(p).slice(0, 3).map((n) => img(n, p.titre, eager)).join("")}</div>`
  : img(p.miniature, p.titre, eager);
const by = (p) => p.realisation ? `<p class="by">Réalisé par ${esc(p.realisation)}</p>` : "";
const tile = (p) => `<a class="tile" href="/projets/${p.slug}/">
  <div class="tile__img">${cover(p)}</div>
  <div class="tile__txt">
    ${roles(p)}
    <h3>${esc(p.titre)}</h3>
    <p class="meta">${esc(meta(p))}</p>${by(p)}
  </div>
</a>`;

function player(p, cover) {
  if (!p.youtube) return "";
  return `<div class="player" data-yt="${esc(p.youtube)}">${cover}<button class="play" aria-label="Lire ${esc(p.titre)}"><span>▶ Lire</span></button></div>`;
}

const NAV = [["/projets/", "Projets"], ["/cinema/", "Cinéma"], ["/studio/", "Studio"], ["/contact/", "Contact"]];

function layout({ title, description, current = "", body }) {
  const full = title ? `${title} · ${site.nom}` : `${site.nom} · ${site.villes}`;
  const desc = description || site.accroche;
  return `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(full)}</title>
<meta name="description" content="${esc(desc)}">
<meta property="og:title" content="${esc(full)}">
<meta property="og:description" content="${esc(desc)}">
<meta name="theme-color" content="#0e0e0e">
<link rel="icon" href="/logo.svg">
<link rel="preload" href="/fonts/archivo.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/css/site.css">
<script type="application/ld+json">${JSON.stringify({
    "@context": "https://schema.org",
    "@type": "Organization",
    name: site.nom,
    email: site.email,
    founder: [{ "@type": "Person", name: "Amira Louadah" }, { "@type": "Person", name: "Yanis Kheloufi" }],
    areaServed: ["Marseille", "Paris", "Algérie"],
  }).replace(/</g, "\\u003c")}</script>
</head>
<body>
<header class="hd">
  <a class="logo" href="/" aria-label="${esc(site.nom)}, accueil"><img src="/logo.svg" alt="${esc(site.nom)}"></a>
  <nav>${NAV.map(([h, l]) => `<a href="${h}"${current === h ? ' aria-current="page"' : ""}>${l}</a>`).join("")}</nav>
</header>
<main>
${body}
</main>
<footer class="ft">
  <div class="ft__big" aria-hidden="true"><img src="/logo.svg" alt=""></div>
  <div class="ft__contact">
    <p>DZ ${esc(site.tel_dz)} <small>WhatsApp</small></p>
    <p>FR ${esc(site.tel_fr)} <small>WhatsApp</small></p>
    <p><a href="mailto:${esc(site.email)}">${esc(site.email.toUpperCase())}</a></p>
  </div>
  <p class="ft__small">${esc(site.villes)} · <a href="/mentions-legales/">Mentions légales</a></p>
</footer>
<script src="/js/site.js" defer></script>
</body>
</html>`;
}

const pages = {};
const accueil = (choix.accueil || []).map((s) => bySlug[s]).filter(Boolean);
const [first, ...rest] = accueil.length ? accueil : projets.slice(0, 7);
const SERVICES = ["Film d'entreprise", "Spot publicitaire", "Contenu réseaux sociaux", "Cinéma", "Reportage"];

pages["index.html"] = layout({
  body: `<section class="lead">
  <p class="lead__txt">${esc(site.accroche)}</p>
  <ul class="services">${SERVICES.map((s) => `<li>${esc(s)}</li>`).join("")}</ul>
</section>
<section class="feature">
  ${(!vert(first) && player(first, img(first.miniature, first.titre, true))) || `<a class="feature__img" href="/projets/${first.slug}/">${cover(first, true)}</a>`}
  <div class="feature__txt">${roles(first)}<h2><a href="/projets/${first.slug}/">${esc(first.titre)}</a></h2><p class="meta">${esc(meta(first))}</p>${by(first)}</div>
</section>
<section class="grid">${rest.map((p) => tile(p)).join("")}</section>
<p class="more"><a href="/projets/">Tous les projets</a><a href="/cinema/">Cinéma</a></p>`,
});

for (const [key, sec, titre, desc] of [
  ["projets/index.html", "commande", "Projets", "Films de commande réalisés par Ayam Films : entreprises, institutions, réseaux sociaux, reportage."],
  ["cinema/index.html", "cinema", "Cinéma", "Les films d'auteur réalisés, montés ou filmés par Ayam Films, avec le nom de leurs réalisateurs."],
]) {
  pages[key] = layout({
    title: titre,
    current: "/" + key.split("/")[0] + "/",
    description: desc,
    body: `<h1 class="pt">${esc(titre)}</h1><section class="grid">${projets.filter((p) => p.section === sec).map((p) => tile(p)).join("")}</section>`,
  });
}

for (const p of projets) {
  const six = ordered(p).slice(0, vert(p) ? 5 : 6);
  const back = p.section === "cinema" ? ["/cinema/", "Cinéma"] : ["/projets/", "Tous les projets"];
  pages[`projets/${p.slug}/index.html`] = layout({
    title: p.titre,
    current: back[0],
    description: p.texte.slice(0, 155),
    body: `<article class="pj">
  <div class="mosaic${vert(p) ? " mosaic--v" : ""}">${six.map((n, i) => img(n, `${p.titre}, photogramme ${i + 1}`, i < 3)).join("")}</div>
  <div class="pj__txt">
    <div class="pj__id">${roles(p)}
    <h1>${esc(p.titre)}</h1>
    <p class="meta">${esc(meta(p))}${p.client ? `<br>${esc(p.client)}` : ""}</p>${by(p)}</div>
    <div class="pj__desc">    ${p.texte ? `<h2 class="lbl">${p.section === "cinema" ? "Synopsis" : "Description"}</h2>${paras(p.texte)}` : ""}
    ${p.festivals.length ? `<h2 class="lbl">${p.section === "cinema" ? "Festivals" : "Diffusion"}</h2><ul class="fest">${p.festivals.map((f) => `<li>${esc(f)}</li>`).join("")}</ul>` : ""}
    ${p.lien ? `<h2 class="lbl">Lien de visionnage</h2><p><a href="${esc(p.lien)}">${esc(p.lien)}</a></p>` : ""}
  </div></div>
  ${p.youtube ? `<div class="pj__film">${player(p, img(p.miniature, p.titre))}</div>` : `<p class="pj__ask">Nous contacter pour visionner le film : <a href="mailto:${esc(site.email)}">${esc(site.email)}</a></p>`}
  <p class="pj__nav"><a href="${back[0]}">← ${back[1]}</a></p>
</article>`,
  });
}

pages["studio/index.html"] = layout({
  title: "Studio",
  current: "/studio/",
  description: "Ayam Films, studio fondé par Amira Louadah et Yanis Kheloufi, entre Marseille, Paris et l'Algérie.",
  body: `<section class="txt">
  <h1 class="pt">Studio</h1>
  <p>Ayam Films est un studio fondé par Amira Louadah et Yanis Kheloufi. Nous réalisons des films pour les entreprises, les institutions et les acteurs culturels : portraits, films institutionnels, séries documentaires, contenus pour les réseaux sociaux.</p>
  <p>Nous venons du documentaire de création. Les films que nous avons réalisés ou montés ont été montrés à Clermont-Ferrand, à Visions du Réel, au FIDMarseille et primés au Fespaco. Nous en gardons une méthode : prendre le temps d'écouter, filmer juste, ne rien promettre que l'image ne puisse tenir.</p>
  <p>Basés à Marseille et à Paris, nous tournons aussi en Algérie depuis près de dix ans, en français, en arabe et en anglais.</p>
  <div class="people">
    <div><h2>Amira Louadah</h2><p>Artiste et designer, diplômée de l'ENSCI-Les Ateliers à Paris. Son travail en vidéo, photographie et performance interroge la ville, les corps qui l'habitent et les formes de contrôle et de résistance. Son film L'Arche a reçu le prix Renaud Victor au FIDMarseille 2022. Elle a présenté son travail à la Sharjah Art Foundation, à la London School of Economics et à Pôle Pixel.</p></div>
    <div><h2>Yanis Kheloufi</h2><p>Réalisateur, monteur et chef opérateur, né à Alger. Ses documentaires ont été montrés à Clermont-Ferrand et à Premiers Plans ; il a monté Le Dernier Camarade et Khamsinette, Poulain d'or au Fespaco 2025.</p></div>
  </div>
</section>`,
});

pages["contact/index.html"] = layout({
  title: "Contact",
  current: "/contact/",
  description: "Parler d'un projet de film avec Ayam Films.",
  body: `<section class="txt"><h1 class="pt">Contact</h1><p>Vous avez un projet de film ? Écrivez-nous ou appelez-nous, coordonnées ci-dessous.</p></section>`,
});

pages["mentions-legales/index.html"] = layout({
  title: "Mentions légales",
  body: `<section class="txt"><h1 class="pt">Mentions légales</h1>
  <p>Éditeur et directeur de la publication : Yanis Kheloufi. Contact : <a href="mailto:${esc(site.email)}">${esc(site.email)}</a>.</p>
  <p>Hébergement : Cloudflare, Inc., 101 Townsend St, San Francisco, CA 94107, États-Unis.</p>
  <p>Ce site ne dépose aucun cookie. Les vidéos YouTube ne se chargent que si vous cliquez sur « Lire ».</p></section>`,
});

fs.rmSync(OUT, { recursive: true, force: true });
fs.cpSync(path.join(ROOT, "static"), OUT, { recursive: true });
for (const [file, html] of Object.entries(pages)) {
  const dest = path.join(OUT, file);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, html);
}
console.log(`${Object.keys(pages).length} pages écrites dans dist/`);
