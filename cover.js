(() => {
  const cover = document.querySelector(".showcase");
  const slides = [...cover.querySelectorAll(".slide")];
  const controls = cover.querySelector(".slide-controls");
  let current = 0;
  const direction = () => document.documentElement.dir === "rtl" ? -1 : 1;

  function move(step) {
    const focused = slides[current].matches(":focus");
    slides[current].hidden = true;
    current = (current + step + slides.length) % slides.length;
    slides[current].hidden = false;
    if (focused) slides[current].focus({ preventScroll: true });
    controls.querySelector("#slideNumber").textContent = String(current + 1).padStart(2, "0");
    cover.style.setProperty("--position", ((current + 1) / slides.length) * 100 + "%");
  }

  controls.hidden = false;
  controls.querySelectorAll("button").forEach((button) => {
    button.addEventListener("click", () => move(Number(button.dataset.move)));
  });
  cover.addEventListener("keydown", (event) => {
    if (!["ArrowLeft", "ArrowRight"].includes(event.key)) return;
    event.preventDefault();
    move(event.key === "ArrowLeft" ? -direction() : direction());
  });

  let start;
  cover.addEventListener("touchstart", (event) => {
    start = event.touches.length === 1 ? event.touches[0] : null;
  }, { passive: true });
  cover.addEventListener("touchcancel", () => { start = null; });
  cover.addEventListener("touchend", (event) => {
    if (!start) return;
    const end = event.changedTouches[0];
    const dx = end.clientX - start.clientX;
    const dy = end.clientY - start.clientY;
    if (Math.abs(dx) > Math.max(45, Math.abs(dy) * 1.4)) move(dx < 0 ? direction() : -direction());
    start = null;
  }, { passive: true });
})();
