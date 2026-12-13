// Lecteur YouTube chargé seulement au clic (pas de cookie avant).
document.querySelectorAll(".player").forEach((el) => {
  el.querySelector(".play").addEventListener("click", () => {
    const f = document.createElement("iframe");
    f.src = `https://www.youtube-nocookie.com/embed/${el.dataset.yt}?autoplay=1&rel=0`;
    f.allow = "autoplay; fullscreen; picture-in-picture";
    f.allowFullscreen = true;
    f.title = "Lecteur vidéo";
    el.replaceChildren(f);
  });
});
// Filtres de la page Projets.
const buttons = document.querySelectorAll(".filters button");
buttons.forEach((b) =>
  b.addEventListener("click", () => {
    buttons.forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    document.querySelectorAll(".grid .card").forEach((c) => {
      c.hidden = !!b.dataset.filter && c.dataset.tag !== b.dataset.filter;
    });
  })
);
