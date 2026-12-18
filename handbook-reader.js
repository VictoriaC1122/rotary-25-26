(() => {
  const reader = document.querySelector("[data-handbook-reader]");
  const chapters = [...document.querySelectorAll(".toc a")];
  const select = document.querySelector("#pageSelect");
  const prev = document.querySelector("#prevPage");
  const next = document.querySelector("#nextPage");
  const { t, subscribe } = window.siteI18n;
  const total = 41;
  let current = 0;
  const bar = document.querySelector(".reader-bar");
  const sheet = document.querySelector("#contentsSheet");
  const aside = document.querySelector(".reader-layout .toc");
  const nav = aside.querySelector("nav");
  const resume = document.querySelector("#resumePage");
  const key = "rotary-handbook-2025-26-page";
  const initial = location.hash.match(/^#page-(\d+)$/);
  let saved;
  try { saved = Number(localStorage.getItem(key)); } catch { /* private browsing */ }
  const offerResume = !initial && Number.isInteger(saved) && saved > 1 && saved <= total;
  resume.hidden = !offerResume;
  resume.addEventListener("click", () => jump(saved));

  // A phone Back gesture should dismiss the reader panel before leaving the book.
  let activePanel;
  function openPanel(panel) {
    panel.showModal();
    try {
      history.pushState({ readerPanel: panel.id }, "", location.href);
      activePanel = panel;
    } catch { activePanel = null; }
  }
  function closePanel(panel) {
    if (activePanel === panel && history.state?.readerPanel === panel.id) history.back();
    else panel.close();
  }
  window.addEventListener("popstate", () => {
    if (activePanel?.open) {
      activePanel.close();
      activePanel = null;
    }
  });
  for (const panel of [sheet, document.querySelector("#textView")]) {
    panel.addEventListener("cancel", event => {
      event.preventDefault();
      closePanel(panel);
    });
  }
  let chosenChapter;
  // Use the same chapter links in the desktop sidebar and phone sheet.
  document.querySelector("#openContents").addEventListener("click", () => {
    sheet.querySelector(".toc").append(nav);
    openPanel(sheet);
    nav.querySelector("[aria-current]")?.scrollIntoView({ block: "nearest" });
  });
  sheet.querySelector("button").addEventListener("click", () => closePanel(sheet));
  sheet.addEventListener("close", () => {
    aside.append(nav);
    if (chosenChapter) {
      const number = chosenChapter;
      chosenChapter = null;
      jump(number);
    }
  });
  sheet.addEventListener("click", event => {
    if (event.target === sheet && event.clientY < sheet.getBoundingClientRect().top) closePanel(sheet);
  });
  matchMedia("(min-width: 811px)").addEventListener("change", event => {
    if (event.matches && sheet.open) closePanel(sheet);
  });

  function chapterFor(number) {
    return chapters.filter(link => Number(link.dataset.page) <= number).at(-1);
  }


  // Reading view keeps the printed page number, with a separate list for
  // pages that have reflowable text. Blank leaves and plates remain in the scan.
  const textView = document.querySelector("#textView");
  const pageMenu = textView.querySelector("select");
  const prose = textView.querySelector("article");
  const table = textView.querySelector(".text-index");
  const smaller = textView.querySelector(".smaller");
  const larger = textView.querySelector(".larger");
  const original = textView.querySelector(".show-original");
  const openPage = textView.querySelector(".open-scan");
  const past = textView.querySelector(".prev");
  const forward = textView.querySelector(".next");
  const sections = Object.keys(window.HANDBOOK_TEXT["zh-TW"]).map(Number);
  let reading, fontSize = 19, scanOnClose = false;
  try {
    const stored = Number(localStorage.getItem(key + "-type"));
    if (stored >= 16 && stored <= 30) fontSize = stored;
  } catch { /* private browsing */ }

  function setFont(size) {
    fontSize = Math.max(16, Math.min(size, 30));
    prose.style.fontSize = fontSize + "px";
    smaller.disabled = fontSize === 16;
    larger.disabled = fontSize === 30;
    try { localStorage.setItem(key + "-type", String(fontSize)); } catch { /* in memory */ }
  }

  function textContents() {
    const articles = window.HANDBOOK_TEXT[window.siteI18n.getLanguage()];
    table.replaceChildren();
    pageMenu.replaceChildren(new Option(t("handbook.titleContents"), 0));
    for (const n of sections) {
      const label = String(n).padStart(2, "0") + "　" + articles[n].title;
      const chapter = document.createElement("button");
      chapter.textContent = label;
      chapter.addEventListener("click", () => read(n));
      table.append(chapter);
      pageMenu.add(new Option(label, n));
    }
  }

  function read(number, source = false) {
    const language = window.siteI18n.getLanguage();
    const lang = source ? "zh-TW" : language;
    const entry = window.HANDBOOK_TEXT[lang][number];
    const i = sections.indexOf(number);
    reading = entry ? number : 0;
    pageMenu.value = String(reading);
    original.hidden = !entry || language === "zh-TW";
    original.setAttribute("aria-pressed", String(source));
    textView.querySelector("footer").hidden = !entry;
    textView.querySelector(".type-controls").hidden = !entry;
    table.hidden = Boolean(entry);
    prose.hidden = !entry;
    table.scrollTop = 0;
    if (!entry) return;
    past.disabled = i === 0;
    forward.disabled = i === sections.length - 1;
    openPage.querySelector("bdi").textContent = " · " + number;
    prose.lang = lang === "zh-TW" ? "zh-Hant" : lang;
    prose.dir = ["ar", "ur"].includes(lang) ? "rtl" : "ltr";
    const title = document.createElement("h2");
    title.textContent = entry.title;
    const note = document.createElement("small");
    note.textContent = entry.guide ? t("handbook.text.digest") : "";
    note.hidden = !entry.guide;
    prose.replaceChildren(note, title);
    for (const line of entry.lines) {
      const p = document.createElement("p");
      if (line.includes("　")) {
        const [date, ...words] = line.split("　");
        const time = document.createElement("bdi");
        time.dir = "ltr";
        time.textContent = date;
        p.append(time, words.join(" "));
      } else p.textContent = line;
      prose.append(p);
    }
    prose.scrollTop = 0;
  }
  function showText(number) {
    textContents();
    setFont(fontSize);
    read(number);
    scanOnClose = false;
    openPanel(textView);
  }

  document.querySelector("#textMode").addEventListener("click", () => showText(current));
  document.querySelector("#textIndex").addEventListener("click", () => showText(0));
  textView.querySelector(".close-text").addEventListener("click", () => closePanel(textView));
  smaller.addEventListener("click", () => setFont(fontSize - 2));
  larger.addEventListener("click", () => setFont(fontSize + 2));
  original.addEventListener("click", () => read(reading, original.getAttribute("aria-pressed") !== "true"));
  pageMenu.addEventListener("change", () => read(Number(pageMenu.value)));
  past.addEventListener("click", () => read(sections[sections.indexOf(reading) - 1]));
  forward.addEventListener("click", () => read(sections[sections.indexOf(reading) + 1]));
  openPage.addEventListener("click", () => {
    scanOnClose = true;
    closePanel(textView);
  });
  textView.addEventListener("close", () => {
    if (reading && (scanOnClose || reading !== current)) jump(reading);
  });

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
    const items = pages.map(({ src, image, number: n }) => ({
      src, alt: image.alt, caption: chapterFor(n).firstElementChild.textContent
    }));
    window.openViewer(items, number - 1, (index) => {
      if (index !== number - 1) jump(index + 1);
    });
  }

  function updateLabels() {
    resume.lastElementChild.textContent = t("handbook.resume", { page: saved });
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
    bar.style.setProperty("--read", (number / total) * 100 + "%");
    if (number > 1) {
      try { localStorage.setItem(key, String(number)); } catch { /* storage disabled */ }
    }
    const active = chapterFor(number);
    chapters.forEach((link) => {
      if (link === active) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    });
  }

  function jump(number) {
    const page = pages[number - 1];
    if (!page) return;
    if (sheet.open) {
      chosenChapter = number;
      closePanel(sheet);
      return;
    }
    resume.hidden = true;
    mark(number);
    page.image.loading = "eager";
    page.button.scrollIntoView({ block: "start" });
    history.replaceState(null, "", location.pathname + location.search + "#" + page.button.id);
    page.button.focus({ preventScroll: true, focusVisible: false });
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
      if (document.querySelector("#viewer[open]")) return;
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
  window.addEventListener("hashchange", () => {
    const link = location.hash.match(/^#page-(\d+)$/);
    if (link) jump(Number(link[1]));
  });
  if (initial) jump(Number(initial[1]));
})();
