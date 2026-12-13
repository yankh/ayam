// Génère la planche de sélection (miniatures + ordre de l'accueil) dans dist-planche/.
// `node outils/planche.mjs`
import fs from "node:fs";
import path from "node:path";
import { loadProjets, loadChoix, ROOT } from "../lib/data.mjs";

const OUT = path.join(ROOT, "dist-planche");
const projets = loadProjets().map((p) => ({
  slug: p.slug,
  titre: p.titre,
  section: p.section,
  info: [p.categorie, p.annee, p.realisation && `réal. ${p.realisation}`].filter(Boolean).join(" · "),
  images: p.images,
}));
const defaults = loadChoix();

const html = `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Planche du site Ayam</title>
<meta name="claude:search" content="Planche de sélection pour le site Ayam Films : pour chaque projet, on clique sur l'image à utiliser en miniature et on compose l'ordre des projets de la page d'accueil. Fond noir, grille de photogrammes, comme une planche contact.">
<style>
@font-face{font-family:GSF;src:url(fonts/google-sans-flex.woff2) format("woff2");font-weight:1 1000;font-stretch:25% 151%}
@font-face{font-family:SM;src:url(fonts/space-mono.woff2) format("woff2")}
:root{color-scheme:dark;--bg:#0e0e0e;--ink:#f2f2f0;--mut:#8a8a86;--line:#262626;--acc:#f2f2f0}
*{box-sizing:border-box;min-width:0}
body{margin:0;background:var(--bg);color:var(--ink);font:15px/1.5 GSF,system-ui,sans-serif;overflow-x:clip}
header{position:sticky;top:0;z-index:5;background:rgba(14,14,14,.96);border-bottom:1px solid var(--line);padding:14px 20px}
h1{font-size:15px;font-weight:700;font-stretch:125%;text-transform:uppercase;letter-spacing:.02em;margin:0 0 2px}
.hint,.mono{font-family:SM,monospace;font-size:11px;color:var(--mut);text-transform:uppercase;letter-spacing:.04em}
.bar{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-top:10px}
button{font:inherit;font-size:13px;color:var(--ink);background:none;border:1px solid #444;padding:8px 12px;cursor:pointer;min-height:36px}
button:hover,button:focus-visible{border-color:var(--ink);outline:none}
button.on{background:var(--ink);color:var(--bg);border-color:var(--ink)}
#status{font-family:SM,monospace;font-size:11px;color:var(--mut)}
#home{display:flex;gap:8px;overflow-x:auto;padding:12px 0 4px;scroll-snap-type:x mandatory}
.slot{flex:none;width:170px;scroll-snap-align:start;border:1px solid var(--line);background:#141414}
.slot img{width:100%;aspect-ratio:16/9;object-fit:cover;display:block}
.slot .t{font-size:12px;padding:6px 8px 0;font-weight:600;text-transform:uppercase;font-stretch:115%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.slot .c{display:flex;justify-content:space-between;padding:4px 4px 6px}
.slot .c button{min-height:30px;padding:2px 8px;font-size:12px;border-color:#333}
.slot .n{font-family:SM,monospace;font-size:11px;color:var(--mut);padding:6px 8px 0}
.empty{color:var(--mut);padding:18px 0}
main{padding:10px 20px 80px}
h2.sec{font-family:SM,monospace;font-size:12px;font-weight:400;color:var(--mut);text-transform:uppercase;letter-spacing:.06em;margin:36px 0 8px;border-top:1px solid var(--line);padding-top:12px}
.proj{padding:18px 0;border-bottom:1px solid var(--line)}
.ph{display:flex;gap:12px;align-items:baseline;flex-wrap:wrap;margin-bottom:10px}
.ph h3{margin:0;font-size:18px;font-weight:700;font-stretch:125%;text-transform:uppercase}
.ph .mono{flex:1}
.stills{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:6px}
.stills button{padding:0;border:2px solid transparent;position:relative;background:#000;min-height:0}
.stills img{width:100%;aspect-ratio:16/9;object-fit:cover;display:block;opacity:.75;transition:opacity .15s}
.stills button:hover img{opacity:1}
.stills button.pick{border-color:var(--ink)}
.stills button.pick img{opacity:1}
.stills button.pick::after{content:"MINIATURE";position:absolute;left:6px;top:6px;background:var(--ink);color:var(--bg);font:10px SM,monospace;padding:2px 5px}
@media (prefers-reduced-motion:reduce){*{transition:none!important}}
</style>
</head>
<body>
<header>
  <h1>Planche du site Ayam</h1>
  <p class="hint">Clique une image pour en faire la miniature · « Accueil » ajoute ou retire un projet · ← → changent l'ordre</p>
  <div id="home" aria-label="Ordre de la page d'accueil"></div>
  <div class="bar"><span id="status">Chargement…</span><button id="copy">Copier mes choix</button></div>
</header>
<main id="list"></main>
<script>
{
const P = ${JSON.stringify(projets).replace(/</g, "\\u003c")};
const DEF = ${JSON.stringify(defaults).replace(/</g, "\\u003c")};
const bySlug = Object.fromEntries(P.map(p => [p.slug, p]));
let state = { accueil: [...DEF.accueil], miniature: { ...DEF.miniature } };
let db = null, saveTimer = null;
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const thumb = p => state.miniature[p.slug] || p.images[0];
const status = t => { $("#status").textContent = t; };

function renderHome() {
  const h = $("#home");
  if (!state.accueil.length) { h.innerHTML = '<p class="empty">Aucun projet à l\\'accueil.</p>'; return; }
  h.innerHTML = state.accueil.filter(s => bySlug[s]).map((s, i) => {
    const p = bySlug[s];
    return '<div class="slot"><img src="img/' + esc(thumb(p)) + '.webp" alt=""><div class="n">' + (i + 1) + '</div><div class="t">' + esc(p.titre) +
      '</div><div class="c"><button data-mv="' + i + '" data-d="-1" aria-label="Avancer">←</button><button data-rm="' + esc(s) + '" aria-label="Retirer">×</button><button data-mv="' + i + '" data-d="1" aria-label="Reculer">→</button></div></div>';
  }).join("");
}
function renderList() {
  const sec = { commande: "Projets de commande", cinema: "Cinéma" };
  let out = "", last = "";
  for (const p of P) {
    if (p.section !== last) { out += '<h2 class="sec">' + esc(sec[p.section] || p.section) + '</h2>'; last = p.section; }
    const on = state.accueil.includes(p.slug);
    out += '<section class="proj" id="' + esc(p.slug) + '"><div class="ph"><h3>' + esc(p.titre) + '</h3><span class="mono">' + esc(p.info) +
      '</span><button data-home="' + esc(p.slug) + '" class="' + (on ? "on" : "") + '">' + (on ? "À l'accueil" : "Ajouter à l'accueil") + '</button></div><div class="stills">' +
      p.images.map(im => '<button data-p="' + esc(p.slug) + '" data-i="' + esc(im) + '" class="' + (thumb(p) === im ? "pick" : "") + '" aria-label="Choisir cette image"><img src="img/' + esc(im) + '.webp" alt="" loading="lazy"></button>').join("") +
      '</div></section>';
  }
  $("#list").innerHTML = out;
}
function render() { renderHome(); renderList(); }
function changed() {
  render();
  if (!db) { status("Non enregistré : utilise « Copier mes choix »"); return; }
  status("Enregistrement…");
  clearTimeout(saveTimer);
  saveTimer = setTimeout(async () => {
    try { await db.doc("choix/site").set({ ...state, updatedAt: new Date().toISOString() }); status("Enregistré " + new Date().toLocaleTimeString("fr-FR", {hour:"2-digit",minute:"2-digit"})); }
    catch (e) { status("Échec de l'enregistrement : utilise « Copier mes choix »"); }
  }, 600);
}
document.addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b) return;
  if (b.dataset.p) { state.miniature[b.dataset.p] = b.dataset.i; changed(); }
  else if (b.dataset.home) { const s = b.dataset.home; state.accueil = state.accueil.includes(s) ? state.accueil.filter(x => x !== s) : [...state.accueil, s]; changed(); }
  else if (b.dataset.rm) { state.accueil = state.accueil.filter(x => x !== b.dataset.rm); changed(); }
  else if (b.dataset.mv) { const i = +b.dataset.mv, j = i + +b.dataset.d; if (j < 0 || j >= state.accueil.length) return; const a = [...state.accueil]; [a[i], a[j]] = [a[j], a[i]]; state.accueil = a; changed(); }
  else if (b.id === "copy") { navigator.clipboard.writeText(JSON.stringify(state, null, 1)).then(() => status("Copié : colle-le à Claude"), () => status("Copie refusée par le navigateur")); }
});
render();
status("Pas encore relié à l'enregistrement");
const timer = setTimeout(() => status("Enregistrement indisponible : utilise « Copier mes choix »"), 10000);
(async () => {
  try {
    for (let k = 0; k < 40 && !window.claude; k++) await new Promise(r => setTimeout(r, 250));
    db = window.claude ? await window.claude.use("db") : null;
    if (!db) { clearTimeout(timer); status("Enregistrement indisponible : utilise « Copier mes choix »"); return; }
    const snap = await db.doc("choix/site").get();
    clearTimeout(timer);
    if (snap.exists) { const d = snap.data(); state = { accueil: [...(d.accueil || [])], miniature: { ...(d.miniature || {}) } }; render(); status("Choix chargés"); }
    else status("Prêt : chaque clic est enregistré");
  } catch (e) { clearTimeout(timer); status("Enregistrement indisponible : utilise « Copier mes choix »"); }
})();
}
</script>
</body>
</html>`;

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(path.join(OUT, "img"), { recursive: true });
fs.cpSync(path.join(ROOT, "static/fonts"), path.join(OUT, "fonts"), { recursive: true });
for (const p of projets) for (const im of p.images) fs.copyFileSync(path.join(ROOT, "static/img/p", im + ".webp"), path.join(OUT, "img", im + ".webp"));
fs.writeFileSync(path.join(OUT, "index.html"), html);
console.log("Planche écrite dans dist-planche/ (" + projets.reduce((n, p) => n + p.images.length, 0) + " images)");
