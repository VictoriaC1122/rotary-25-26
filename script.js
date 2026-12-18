const HTML_ESCAPES = Object.freeze({
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
});

const refs = {
  archive: document.getElementById("archive"),
  grid: document.getElementById("eventGrid"),
  filter: document.getElementById("filterChips"),
  resultsNote: document.getElementById("resultsNote"),
  pageShell: document.querySelector(".page-shell"),
  skipLink: document.querySelector(".skip-link"),
  detailModal: document.getElementById("detailModal"),
  detailPanel: document.querySelector(".detail-panel"),
  detailClose: document.getElementById("detailClose"),
  detailScroll: document.querySelector(".detail-scroll"),
  detailHero: document.getElementById("detailHero"),
  detailKicker: document.getElementById("detailKicker"),
  detailTitle: document.getElementById("detailTitle"),
  detailSummary: document.getElementById("detailSummary"),
  detailActivities: document.getElementById("detailActivities"),
  detailActivityBlocks: document.getElementById("detailActivityBlocks"),
  detailInfo: document.getElementById("detailInfo"),
  detailLinks: document.getElementById("detailLinks"),
  jumpStory: document.querySelector(".jump-story"),
  jumpGallery: document.querySelector(".jump-gallery"),
  detailGallerySection: document.getElementById("detailGallerySection"),
  detailGallery: document.getElementById("detailGallery"),
};

const state = {
  activeFilter: "all",
  lastTrigger: null,
  activeEventId: null,
  cardRenderFrame: 0,
};

const hasArchiveView = Boolean(refs.archive && refs.grid && refs.filter && refs.resultsNote);
const hasDetailView = Boolean(
  refs.detailModal &&
    refs.detailPanel &&
    refs.detailClose &&
    refs.detailScroll &&
    refs.detailHero &&
    refs.detailKicker &&
    refs.detailTitle &&
    refs.detailSummary &&
    refs.detailInfo &&
    refs.detailLinks &&
    refs.detailGallery,
);

function t(path, params) {
  return window.siteI18n?.t?.(path, params) ?? path;
}

function getArchive() {
  return window.ACTIVITY_ARCHIVE_DATA.getArchiveData(
    window.siteI18n?.getLanguage?.() || window.ACTIVITY_ARCHIVE_DATA.defaultLanguage || "zh-TW",
  );
}

function getEventById(eventId) {
  return getArchive().eventById.get(eventId);
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => HTML_ESCAPES[character]);
}

function renderList(items, renderItem) {
  return items.map((item, index) => renderItem(item, index)).join("");
}

function getActiveFilter() {
  const { filterById } = getArchive();
  return filterById.get(state.activeFilter) || filterById.get("all");
}

function getVisibleEvents() {
  return getActiveFilter().apply(getArchive().orderedEvents);
}

function getResultsMessage(count) {
  const filterLabel = getActiveFilter().label;

  if (state.activeFilter === "all") {
    return t("common.archive.results.all", {
      count,
    });
  }

  return t(count === 1 ? "common.archive.results.single" : "common.archive.results.filtered", {
    count,
    label: filterLabel,
  });
}

function getDetailInfoItems(event) {
  return [
    {
      id: "date",
      label: t("common.archive.info.date"),
      value: event.dateLabel,
    },
    {
      id: "location",
      label: t("common.archive.info.location"),
      value: event.showLocation === false ? "" : event.location,
    },
  ].filter((item) => item.value);
}

function preview(src) {
  return src.replace("assets/photos/", "assets/mobile/").replace(/\.(jpg|png)$/, ".webp");
}

function renderVisual(cover, title, options = {}) {
  const { lazy = true } = options;

  if (cover.kind === "image") {
    const className = cover.className ? ` class="${escapeHtml(cover.className)}"` : "";

    return `
      <img
        ${className}
        src="${escapeHtml(options.large ? cover.src : preview(cover.src))}"
        alt="${escapeHtml(cover.alt || title)}"
        loading="${lazy ? "lazy" : "eager"}"
        decoding="async"
      />
    `;
  }

  return `
    <div class="generated-cover theme-${escapeHtml(cover.theme)}">
      <span class="plate-month">${escapeHtml(cover.month)}</span>
      <span class="plate-badge">${escapeHtml(cover.badge)}</span>
      <strong class="plate-title">${escapeHtml(cover.title)}</strong>
    </div>
  `;
}

function renderFilterButton(filter) {
  const isActive = filter.id === state.activeFilter;

  return `
    <button
      class="filter-chip ${isActive ? "is-active" : ""}"
      type="button"
      data-filter="${escapeHtml(filter.id)}"
      aria-pressed="${isActive ? "true" : "false"}"
      aria-controls="eventGrid"
    >
      ${escapeHtml(filter.label)}
    </button>
  `;
}

function renderFilters() {
  if (!refs.filter) {
    return;
  }

  const { filters } = getArchive();
  refs.filter.innerHTML = renderList(filters, renderFilterButton);
}

function syncFilterState() {
  refs.filter?.querySelectorAll("[data-filter]").forEach((button) => {
    const isActive = button.dataset.filter === state.activeFilter;
    button.classList.toggle("is-active", isActive);
    button.setAttribute("aria-pressed", String(isActive));
  });
}

function eventDate(event) {
  const date = event.dateLabel.split(" ")[0];
  return (event.dateRange || date).replace(/\/(\d+)/g, (_, n) => "." + n.padStart(2, "0")).replace("-", "–");
}

function renderEventCard(event, index) {
  const category = getArchive().filterById.get(event.categories[0]);
  const date = eventDate(event);
  const href = escapeHtml(location.pathname + location.search + "#" + event.id);
  return `
    <article class="event-card">
      <div class="card-cover">
        ${renderVisual(event.cover, event.title, { lazy: index > 2 })}
        <a href="${href}/album" class="card-frames" data-event-id="${escapeHtml(event.id)}" data-album
           aria-haspopup="dialog" aria-label="${escapeHtml(t("common.detail.photosTitle") + " · " + event.title + " · " + event.frameCountLabel)}">
          <span class="icon icon-photo" aria-hidden="true"></span>
          <span>${escapeHtml(event.frameCountLabel)}</span>
        </a>
      </div>
      <a class="story-link" href="${href}"
        aria-label="${escapeHtml(t("common.archive.card.openAria", { label: event.label, title: event.title }))}"
        aria-haspopup="dialog" data-event-id="${escapeHtml(event.id)}">
        <div class="card-body">
          <p class="card-date"><bdi dir="ltr">${escapeHtml(date)}</bdi><span>${escapeHtml(category.label)}</span></p>
          <h2>${escapeHtml(event.title)}<span class="icon icon-diagonal" aria-hidden="true"></span></h2>
          <p class="card-excerpt">${escapeHtml(event.subtitle)}</p>
        </div>
      </a>
    </article>`;
}

function renderCards() {
  if (!hasArchiveView) {
    return;
  }

  const visibleEvents = getVisibleEvents();
  refs.resultsNote.textContent = getResultsMessage(visibleEvents.length);
  refs.grid.setAttribute("aria-busy", "true");

  if (state.cardRenderFrame) {
    cancelAnimationFrame(state.cardRenderFrame);
  }

  state.cardRenderFrame = window.requestAnimationFrame(() => {
    refs.grid.innerHTML = renderList(visibleEvents, renderEventCard);
    refs.grid.setAttribute("aria-busy", "false");
    state.cardRenderFrame = 0;
  });
}

function renderInfoCard(item) {
  return `
    <article class="info-card info-card--${escapeHtml(item.id)}">
      <span>${escapeHtml(item.label)}</span>
      <p>${escapeHtml(item.value)}</p>
    </article>
  `;
}

function renderOptionalRegion(element, markup) {
  if (!element) {
    return;
  }

  element.innerHTML = markup;
  element.hidden = !markup;
}

function renderDetailInfo(event) {
  if (!refs.detailInfo) {
    return;
  }

  refs.detailInfo.innerHTML = renderList(getDetailInfoItems(event), renderInfoCard);
}

function renderActivityBlock(block) {
  const details = Array.isArray(block.details) && block.details.length ? block.details : [];
  const hasVisual = Boolean(block.imageSrc);
  const visual = hasVisual
    ? `
        <figure class="activity-block-visual">
          <img
            src="${escapeHtml(block.imageSrc)}"
            alt="${escapeHtml(block.imageAlt || block.title)}"
            loading="lazy"
            decoding="async"
          />
          ${
            block.imageCaption
              ? `<figcaption>${escapeHtml(block.imageCaption)}</figcaption>`
              : ""
          }
        </figure>
      `
    : "";
  const detailList = details.length
    ? `
        <ul class="activity-block-list">
          ${renderList(details, (item) => `<li>${escapeHtml(item)}</li>`)}
        </ul>
      `
    : "";

  return `
    <article class="activity-block${hasVisual ? " activity-block--with-visual" : ""}">
      ${visual}
      <div class="activity-block-content">
        ${block.date ? `<p class="activity-block-date">${escapeHtml(block.date)}</p>` : ""}
        <h4>${escapeHtml(block.title)}</h4>
        ${block.summary ? `<p>${escapeHtml(block.summary)}</p>` : ""}
        ${detailList}
      </div>
    </article>
  `;
}

function renderDetailActivities(event) {
  if (!refs.detailActivities || !refs.detailActivityBlocks) {
    return;
  }

  const activityBlocks = Array.isArray(event.activityBlocks) ? event.activityBlocks : [];

  refs.detailActivities.hidden = activityBlocks.length === 0;
  refs.detailActivityBlocks.innerHTML = activityBlocks.length
    ? renderList(activityBlocks, renderActivityBlock)
    : "";
}

function renderLink(link) {
  return `
      <a
        class="${link.download ? "is-download" : ""}"
        href="${escapeHtml(link.url)}"
        ${link.download ? "download" : 'target="_blank" rel="noreferrer"'}
      >
        ${escapeHtml(link.label)}
      </a>
    `;
}

function renderDetailLinks(event) {
  const reader = location.protocol === "file:" ? "handbook/index.html" : "handbook/";
  const source = { url: reader + "#page-" + event.handbookPage, label: event.availability };
  return renderList([source, ...event.links], renderLink);
}

function renderGalleryItem(item, index) {
  if (item.kind === "image") {
    return `
      <figure class="gallery-item">
        <button type="button" data-photo="${index}" aria-haspopup="dialog">
        <img
          src="${escapeHtml(preview(item.src))}"
          alt="${escapeHtml(item.alt)}"
          loading="lazy"
          decoding="async"
        />
        </button>
        ${item.caption ? `<figcaption>${escapeHtml(item.caption)}</figcaption>` : ""}
      </figure>
    `;
  }

  if (item.kind === "video") {
    return `
      <figure class="gallery-item gallery-item--video">
        <video
          controls
          playsinline
          preload="none"
          ${item.poster ? `poster="${escapeHtml(preview(item.poster))}"` : ""}
         aria-label="${escapeHtml(item.alt || item.caption || "")}"
        >
          <source src="${escapeHtml(item.src)}" type="video/mp4" />
        </video>
        ${item.caption ? `<figcaption>${escapeHtml(item.caption)}</figcaption>` : ""}
      </figure>
    `;
  }

  return `
    <article class="generated-plate">
      <div class="generated-cover theme-${escapeHtml(item.theme)}">
        <span class="plate-month">${escapeHtml(item.month)}</span>
        <span class="plate-badge">${escapeHtml(item.badge)}</span>
        <strong class="plate-title">${escapeHtml(item.title)}</strong>
      </div>
      <div class="plate-caption">${escapeHtml(item.caption)}</div>
    </article>
  `;
}

function setModalOpen(isOpen) {
  if (!hasDetailView) {
    return;
  }

  refs.detailModal.hidden = !isOpen;
  refs.detailModal.setAttribute("aria-hidden", isOpen ? "false" : "true");
  document.body.classList.toggle("modal-open", isOpen);

  [refs.pageShell, refs.skipLink].forEach((element) => {
    if (!element) {
      return;
    }

    element.inert = isOpen;

    if (isOpen) {
      element.setAttribute("aria-hidden", "true");
    } else {
      element.removeAttribute("aria-hidden");
    }
  });
}

function renderDetailHero(event) {
  return `<button type="button" aria-haspopup="dialog" data-hero>
    ${renderVisual(event.cover, event.title, { lazy: false })}
  </button>`;
}

function populateDetail(event) {
  if (!hasDetailView) {
    return;
  }

  refs.detailHero.innerHTML = renderDetailHero(event);
  refs.detailKicker.textContent = eventDate(event) + "　/　" + getArchive().filterById.get(event.categories[0]).label;
  refs.detailTitle.textContent = event.title;
  refs.detailSummary.textContent = event.summary;
  renderDetailActivities(event);
  renderOptionalRegion(refs.detailLinks, renderDetailLinks(event));
  renderOptionalRegion(refs.detailGallery, renderList(event.gallery, renderGalleryItem));
  refs.jumpGallery.hidden = !event.gallery.length;
  document.querySelector("#albumCount").textContent = event.gallery.length;
  if (refs.detailGallerySection) {
    refs.detailGallerySection.hidden = !event.gallery.length;
  }
  renderDetailInfo(event);
}

function setSection(album, updateUrl = true) {
  const wasAlbum = refs.detailPanel.classList.contains("is-gallery");
  if (updateUrl) {
    if (wasAlbum === album) return;
    state.offsets[Number(wasAlbum)] = refs.detailScroll.scrollTop;
    const hash = "#" + state.activeEventId + (album ? "/album" : "");
    history.replaceState(history.state, "", location.pathname + location.search + hash);
  }
  refs.detailGallery.querySelectorAll("video").forEach(video => video.pause());
  refs.detailPanel.classList.toggle("is-gallery", album);
  refs.jumpGallery.setAttribute("aria-pressed", String(album));
  refs.jumpStory.setAttribute("aria-pressed", String(!album));
  refs.detailGallerySection.hidden = !album;
  refs.detailScroll.scrollTop = state.offsets[Number(album)];
}

function openDetail(eventId, triggerElement = document.activeElement, album = false) {
  if (!hasDetailView) {
    return;
  }

  const event = getEventById(eventId);

  if (!event) {
    return;
  }

  state.activeEventId = event.id;
  state.lastTrigger = triggerElement;
  populateDetail(event);

  setModalOpen(true);
  state.offsets = [0, 0];
  setSection(album, false);
  refs.detailClose.focus({ preventScroll: true });
}

function getActiveCardElement() {
  if (!refs.grid || !state.activeEventId) {
    return null;
  }

  return refs.grid.querySelector(`.story-link[data-event-id="${state.activeEventId}"]`);
}

function dismissDetail() {
  if (!hasDetailView || refs.detailModal.hidden) {
    return;
  }

  const focusTarget = state.lastTrigger?.isConnected ? state.lastTrigger : getActiveCardElement();
  document.querySelector("#viewer[open]")?.close();

  refs.detailGallery?.querySelectorAll("video").forEach((video) => video.pause());

  setModalOpen(false);
  state.activeEventId = null;
  state.lastTrigger = null;
  (focusTarget || refs.archive)?.focus?.({ preventScroll: true });
}

function closeDetail() {
  if (history.state?.fromArchive) {
    history.back();
  } else {
    history.replaceState(null, "", location.pathname + location.search);
    dismissDetail();
  }
}

function syncDetailFromUrl() {
  const [id, section] = location.hash.slice(1).split("/");
  if (state.activeEventId === id && !refs.detailModal.hidden) {
    setSection(section === "album");
    return;
  }
  if (getEventById(id)) {
    const album = section === "album";
    openDetail(id, refs.grid.querySelector(`${album ? ".card-frames" : ".story-link"}[data-event-id="${id}"]`), album);
  } else {
    dismissDetail();
  }
}

function setActiveFilter(filterId) {
  if (!getArchive().filterById.has(filterId) || filterId === state.activeFilter) return;
  state.activeFilter = filterId;
  syncFilterState();
  renderCards();
}

function handleFilterClick(event) {
  const button = event.target.closest("[data-filter]");

  if (!button) {
    return;
  }

  setActiveFilter(button.dataset.filter);
}

function handleCardClick(event) {
  const card = event.target.closest("[data-event-id]");
  if (!card || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
  event.preventDefault();
  history.pushState({ fromArchive: true }, "", card.href);
  openDetail(card.dataset.eventId, card, card.hasAttribute("data-album"));
}

function handleModalClick(event) {
  if (event.target.closest("[data-close-modal]")) {
    closeDetail();
    return;
  }
  const trigger = event.target.closest("[data-photo], [data-hero]");
  if (!trigger) return;
  const { cover, gallery } = getEventById(state.activeEventId);
  const photos = gallery.filter((item) => item.kind === "image");
  const selected = gallery[trigger.dataset.photo] || cover;
  if (!photos.some((photo) => photo.src === selected.src)) photos.unshift(selected);
  refs.detailGallery.querySelectorAll("video").forEach((video) => video.pause());
  const first = photos.findIndex((photo) => photo.src === selected.src);
  window.openViewer(photos.map(photo => ({ ...photo, thumb: preview(photo.src) })), first, (last) => {
    if (last === first || !trigger.hasAttribute("data-photo") || refs.detailModal.hidden) return;
    const position = gallery.findIndex(item => item.src === photos[last].src);
    const target = refs.detailGallery.querySelector(`[data-photo="${position}"]`);
    target?.focus({ preventScroll: true });
    target?.scrollIntoView({ block: "nearest" });
  });
}

function getModalFocusableElements() {
  return Array.from(
    refs.detailPanel.querySelectorAll(
      'a[href], button:not([disabled]), video[controls], [tabindex]:not([tabindex="-1"])',
    ),
  ).filter((element) => element.getClientRects().length && !element.hidden && element.getAttribute("aria-hidden") !== "true");
}

function trapModalFocus(event) {
  if (event.key !== "Tab") {
    return;
  }

  const focusableElements = getModalFocusableElements();

  if (!focusableElements.length) {
    event.preventDefault();
    refs.detailPanel.focus();
    return;
  }

  const firstElement = focusableElements[0];
  const lastElement = focusableElements.at(-1);
  const activeElement = document.activeElement;

  if (event.shiftKey && (activeElement === firstElement || !refs.detailPanel.contains(activeElement))) {
    event.preventDefault();
    lastElement.focus();
  } else if (!event.shiftKey && activeElement === lastElement) {
    event.preventDefault();
    firstElement.focus();
  }
}

function handleWindowKeydown(event) {
  if (!hasDetailView || refs.detailModal.hidden) {
    return;
  }

  if (event.key === "Escape") {
    closeDetail();
    return;
  }

  trapModalFocus(event);
}

function rerenderLocalizedContent() {
  if (hasArchiveView) {
    renderFilters();
    renderCards();
  }

  if (hasDetailView && state.activeEventId) {
    const event = getEventById(state.activeEventId);

    if (event) {
      populateDetail(event);
      setSection(refs.detailPanel.classList.contains("is-gallery"), false);
    }
  }
}

function bindEvents() {
  if (hasArchiveView) {
    refs.filter.addEventListener("click", handleFilterClick);
    refs.grid.addEventListener("click", handleCardClick);
  }

  if (hasDetailView) {
    window.addEventListener("popstate", syncDetailFromUrl);
    refs.detailModal.addEventListener("click", handleModalClick);
    refs.detailClose.addEventListener("click", closeDetail);
    refs.jumpGallery.addEventListener("click", () => setSection(true));
    refs.jumpStory.addEventListener("click", () => setSection(false));
    refs.detailGallery.addEventListener("load", ({ target }) => {
      if (target.matches("img") && target.naturalHeight > target.naturalWidth) {
        target.closest("figure").classList.add("tall");
      }
    }, true);
    refs.detailGallery.addEventListener("play", ({ target }) => {
      refs.detailGallery.querySelectorAll("video").forEach(video => {
        if (target !== video) video.pause();
      });
    }, true);
  }

  window.addEventListener("keydown", handleWindowKeydown);
  window.siteI18n?.subscribe?.(rerenderLocalizedContent);
}

function init() {
  if (hasDetailView) {
    setModalOpen(false);
  }

  rerenderLocalizedContent();
  bindEvents();
  if (hasArchiveView && hasDetailView) syncDetailFromUrl();
}

init();
