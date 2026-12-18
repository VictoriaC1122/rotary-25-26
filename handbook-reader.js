(() => {
  const reader = document.querySelector("[data-handbook-reader]");
  const chapters = [...document.querySelectorAll(".toc a")];
  const select = document.querySelector("#pageSelect");
  const prev = document.querySelector("#prevPage");
  const next = document.querySelector("#nextPage");
  const { t, subscribe } = window.siteI18n;
  const total = 41;
  let current = 0;

  // Reserve the original page dimensions so deep links work before images load.
  const pages = Array.from({ length: total }, (_, index) => {
    const number = index + 1;
    const file = String(number).padStart(2, "0");
    const button = document.createElement("button");
    const image = new Image(993, 1404);
    const src = "assets/handbook-pages/handover-manual-" + file + ".jpg";
    select.add(new Option(file, number));
    button.type = "button";
    button.className = "manual-reader-page";
    button.id = "page-" + number;
    button.setAttribute("aria-haspopup", "dialog");
    image.loading = "lazy";
    image.decoding = "async";
    image.addEventListener("error", () => {
      button.classList.add("failed");
      image.alt = t("handbook.reader.fail");
    });
    image.addEventListener("load", () => {
      button.classList.remove("failed");
      image.alt = t("handbook.reader.pageAlt", { page: number });
    });
    image.src = src;
    button.append(image);
    button.addEventListener("click", () => {
      if (button.classList.contains("failed")) {
        image.src = src;
      } else {
        enlarge(number);
      }
    });
    reader.append(button);
    return { button, image, number, src };
  });

  function enlarge(number) {
    const items = pages.map(({ src, image }) => ({ src, alt: image.alt }));
    window.openViewer(items, number - 1, (index) => {
      if (index !== number - 1) jump(index + 1);
    });
  }

  function updateLabels() {
    pages.forEach(({ image, number, button }) => {
      image.alt = button.classList.contains("failed")
        ? t("handbook.reader.fail") : t("handbook.reader.pageAlt", { page: number });
    });
  }

  function mark(number) {
    if (number === current) return;
    current = number;
    select.value = String(number);
    prev.disabled = number === 1;
    next.disabled = number === total;
    const active = chapters.filter((link) => Number(link.dataset.page) <= number).at(-1);
    chapters.forEach((link) => {
      if (link === active) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    });
  }

  function jump(number) {
    const page = pages[number - 1];
    if (!page) return;
    mark(number);
    page.image.loading = "eager";
    page.button.scrollIntoView({ block: "start" });
    history.replaceState(null, "", location.pathname + location.search + "#" + page.button.id);
  }

  chapters.forEach((link) => {
    link.addEventListener("click", (event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      jump(Number(link.dataset.page));
    });
  });
  select.addEventListener("change", () => jump(Number(select.value)));
  prev.addEventListener("click", () => jump(current - 1));
  next.addEventListener("click", () => jump(current + 1));
  document.querySelector("#pageZoom").addEventListener("click", () => enlarge(current));

  // Check the two page boundaries around the reading line once per frame.
  let frame;
  function followScroll() {
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = null;
      const line = Math.min(innerHeight * .42, 410);
      let left = 0;
      let right = pages.length - 1;
      while (left < right) {
        const middle = Math.floor((left + right) / 2);
        if (pages[middle].button.getBoundingClientRect().bottom > line) right = middle;
        else left = middle + 1;
      }
      mark(left + 1);
    });
  }
  window.addEventListener("scroll", followScroll, { passive: true });
  window.addEventListener("resize", followScroll);
  updateLabels();
  subscribe(updateLabels);
  mark(1);
  const initial = location.hash.match(/^#page-(\d+)$/);
  if (initial) jump(Number(initial[1]));
})();
