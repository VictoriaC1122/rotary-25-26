// Event photos and handbook pages share gestures, focus and Back behaviour.
(() => {
  const viewer = document.querySelector("#viewer");
  const stage = viewer.querySelector(".viewer-stage");
  const photo = stage.querySelector("img");
  const zoom = viewer.querySelector(".viewer-zoom");
  const previous = viewer.querySelector(".prev");
  const next = viewer.querySelector(".next");
  const position = viewer.querySelector(".viewer-position");
  const strip = viewer.querySelector(".viewer-strip");
  const caption = viewer.querySelector("p");
  const pointers = new Map();
  let items = [], index = 0, onReturn, loadId = 0;
  let scale = 1, x = 0, y = 0, start, pinch, tap;
  let pushed = false;
  const direction = () => document.documentElement.dir === "rtl" ? -1 : 1;
  const clamp = (n, limit) => Math.max(-limit, Math.min(limit, n));

  function transform(factor = 1, dx = 0, dy = 0) {
    scale = Math.max(1, Math.min(factor, 5));
    x = clamp(dx, Math.max(0, (photo.offsetWidth * scale - stage.clientWidth) / 2));
    y = clamp(dy, Math.max(0, (photo.offsetHeight * scale - stage.clientHeight) / 2));
    photo.style.transform = "translate3d(" + x + "px," + y + "px,0) scale(" + scale + ")";
    const expanded = scale > 1;
    if (stage.classList.contains("expanded") !== expanded || !start) {
      stage.classList.toggle("expanded", expanded);
      zoom.setAttribute("aria-label", window.siteI18n.t(expanded ? "common.fit" : "common.zoom"));
      zoom.querySelector(".icon").className = expanded ? "icon icon-shrink" : "icon icon-zoom";
    }
  }

  function toggleZoom(point) {
    if (scale > 1) return transform();
    const factor = 2.4;
    transform(factor, (1 - factor) * (point?.x || 0), (1 - factor) * (point?.y || 0));
  }

  function show(at) {
    if (!items[at]) return;
    const id = ++loadId;
    index = at;
    const item = items[at];
    tap = start = pinch = null;
    pointers.clear();
    photo.alt = item.alt;
    caption.textContent = item.caption || item.alt;
    caption.scrollTop = 0;
    position.textContent = (at + 1) + " / " + items.length;
    previous.disabled = at === 0;
    next.disabled = at === items.length - 1;
    for (const button of strip.children) {
      const active = Number(button.dataset.index) === index;
      button.setAttribute("aria-current", String(active));
      if (active) button.scrollIntoView({ inline: "center", block: "nearest" });
    }
    photo.src = item.thumb || item.src;
    transform();
    if (item.thumb) {
      const original = new Image();
      original.onload = () => {
        if (id === loadId) photo.src = item.src;
      };
      original.src = item.src;
    }
    if (!navigator.connection?.saveData) {
      for (const neighbor of [items[at + 1], items[at - 1]]) {
        if (!neighbor) continue;
        const image = new Image();
        image.fetchPriority = "low";
        image.src = neighbor.src;
      }
    }
  }

  window.openViewer = (images, at, afterClose) => {
    if (!images[at] || viewer.open) return;
    items = images;
    onReturn = afterClose;
    strip.hidden = !images[0].thumb || images.length < 2;
    if (!strip.hidden) {
      images.forEach(({ thumb, alt }, i) => {
        const button = document.createElement("button");
        const mini = new Image();
        button.type = "button";
        button.dataset.index = i;
        mini.loading = "lazy";
        mini.src = thumb;
        mini.alt = alt;
        button.append(mini);
        button.addEventListener("click", () => show(i));
        strip.append(button);
      });
    }
    viewer.showModal();
    try {
      history.pushState({ ...history.state, imageViewer: true }, "", location.href);
      pushed = true;
    } catch { pushed = false; }
    show(at);
  };

  function dismiss() {
    if (pushed && history.state?.imageViewer) history.back();
    else viewer.close();
  }

  window.addEventListener("popstate", () => {
    if (viewer.open) {
      pushed = false;
      viewer.close();
    } else if (history.state?.imageViewer) {
      const { imageViewer, ...state } = history.state;
      history.replaceState(state, "", location.href);
    }
  });
  viewer.querySelector(".viewer-close").addEventListener("click", dismiss);
  viewer.addEventListener("cancel", event => { event.preventDefault(); dismiss(); });
  viewer.addEventListener("close", () => {
    ++loadId;
    pushed = false;
    photo.removeAttribute("src");
    strip.replaceChildren();
    onReturn?.(index);
    items = [];
    onReturn = null;
  });
  previous.addEventListener("click", () => show(index - 1));
  next.addEventListener("click", () => show(index + 1));
  zoom.addEventListener("click", () => toggleZoom());
  viewer.addEventListener("keydown", event => {
    event.stopPropagation();
    if (event.key === "ArrowLeft") show(index - direction());
    if (event.key === "ArrowRight") show(index + direction());
    if (event.key === "+" || event.key === "=") transform(scale + .5, x, y);
    if (event.key === "-") transform(scale - .5, x, y);
  });

  // Coordinates are measured from the centre of the fitted image. Keep the
  // point under the fingers stationary when their distance changes.
  function point(event) {
    const rect = stage.getBoundingClientRect();
    return { x: event.clientX - rect.left - rect.width / 2, y: event.clientY - rect.top - rect.height / 2 };
  }
  function pair() {
    const [a, b] = pointers.values();
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, distance: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)) };
  }
  photo.draggable = false;
  stage.addEventListener("pointerdown", event => {
    if (event.button !== 0 || pointers.size >= 2) return;
    const p = point(event);
    pointers.set(event.pointerId, p);
    stage.setPointerCapture(event.pointerId);
    if (pointers.size === 1) {
      start = { ...p, dx: x, dy: y, moved: false, time: performance.now(), backdrop: event.target === stage };
    } else {
      pinch = { ...pair(), scale, dx: x, dy: y };
      tap = null;
    }
  });
  stage.addEventListener("pointermove", event => {
    if (!pointers.has(event.pointerId)) return;
    const p = point(event);
    pointers.set(event.pointerId, p);
    if (pinch) {
      const mid = pair();
      const ratio = Math.min(5, Math.max(1, pinch.scale * mid.distance / pinch.distance)) / pinch.scale;
      transform(pinch.scale * ratio, mid.x - (pinch.x - pinch.dx) * ratio, mid.y - (pinch.y - pinch.dy) * ratio);
    } else if (start) {
      const dx = p.x - start.x, dy = p.y - start.y;
      if (Math.hypot(dx, dy) > 8) start.moved = true;
      if (scale > 1) transform(scale, start.dx + dx, start.dy + dy);
      else if (!start.panned && Math.abs(dx) > Math.abs(dy)) photo.style.transform = "translateX(" + clamp(dx * .4, 90) + "px)";
    }
  });
  stage.addEventListener("pointerup", event => {
    if (!pointers.delete(event.pointerId)) return;
    if (pinch) {
      pinch = null;
      start = { ...pointers.values().next().value, dx: x, dy: y, moved: true, panned: true };
      return;
    }
    if (!start) return;
    const p = point(event);
    const dx = p.x - start.x, dy = p.y - start.y;
    const time = performance.now();
    if (scale === 1) transform();
    if (!start.panned && scale === 1 && Math.abs(dx) > Math.max(38, Math.abs(dy) * 1.25)) {
      show(index + Math.sign(-dx) * direction());
    } else if (!start.moved && Math.hypot(dx, dy) < 9 && time - start.time < 450) {
      if (event.pointerType === "mouse") {
        if (start.backdrop && scale === 1) dismiss();
        else toggleZoom(p);
      } else if (tap && time - tap.time < 330 && Math.hypot(tap.x - p.x, tap.y - p.y) < 40) {
        tap = null;
        toggleZoom(p);
      } else {
        tap = { ...p, time };
      }
    }
    start = null;
  });
  stage.addEventListener("pointercancel", () => {
    pointers.clear();
    start = pinch = tap = null;
    transform(scale, x, y);
  });
  new ResizeObserver(() => {
    if (viewer.open) transform(scale, x, y);
  }).observe(stage);
})();
