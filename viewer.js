// The same dialog handles event photos and full-size handbook pages.
(() => {
  const viewer = document.querySelector("#viewer");
  const stage = viewer.querySelector(".viewer-stage");
  const photo = stage.querySelector("img");
  const zoom = viewer.querySelector(".viewer-zoom");
  const previous = viewer.querySelector(".prev");
  const next = viewer.querySelector(".next");
  const position = viewer.querySelector(".viewer-position");
  const caption = viewer.querySelector("p");
  let items = [];
  let index = 0;
  let onReturn;

  function setZoom(expanded) {
    stage.classList.toggle("expanded", expanded);
    zoom.setAttribute("aria-label", window.siteI18n.t(expanded ? "common.fit" : "common.zoom"));
    zoom.querySelector(".icon").className = expanded ? "icon icon-shrink" : "icon icon-zoom";
    stage.scrollTo(expanded ? (stage.scrollWidth - stage.clientWidth) / 2 : 0, 0);
  }

  function show(at) {
    if (!items[at]) return;
    index = at;
    const { src, alt, caption: description } = items[at];
    photo.src = src;
    photo.alt = alt;
    caption.textContent = description || alt;
    position.textContent = (at + 1) + " / " + items.length;
    previous.disabled = at === 0;
    next.disabled = at === items.length - 1;
    setZoom(false);
  }

  window.openViewer = (images, at, afterClose) => {
    if (!images[at]) return;
    items = images;
    onReturn = afterClose;
    viewer.showModal();
    show(at);
  };

  viewer.querySelector(".viewer-close").addEventListener("click", () => viewer.close());
  viewer.addEventListener("close", () => {
    photo.removeAttribute("src");
    onReturn?.(index);
    items = [];
    onReturn = null;
  });
  previous.addEventListener("click", () => show(index - 1));
  next.addEventListener("click", () => show(index + 1));
  viewer.addEventListener("keydown", (event) => {
    event.stopPropagation();
    if (stage.classList.contains("expanded")) return;
    if (event.key === "ArrowLeft") show(index - 1);
    if (event.key === "ArrowRight") show(index + 1);
  });
  const toggleZoom = () => setZoom(!stage.classList.contains("expanded"));
  photo.addEventListener("click", toggleZoom);
  zoom.addEventListener("click", toggleZoom);
  stage.addEventListener("click", (event) => {
    if (event.target === stage) viewer.close();
  });
})();
