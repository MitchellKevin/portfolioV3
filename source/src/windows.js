// The windows with project footage: clips only play while you can see them,
// and with a mouse you can drag the windows around by their bar.
export function setupWindows({ still }) {
  const clips = document.querySelectorAll(".window video");
  if (still) {
    clips.forEach((clip) => { clip.controls = true; });
  } else {
    const observer = new IntersectionObserver((entries) => {
      for (const { target, isIntersecting } of entries) {
        if (isIntersecting) target.play().catch(() => {}); // the poster stays when a browser blocks autoplay
        else target.pause();
      }
    }, { rootMargin: "20% 0px" });
    clips.forEach((clip) => observer.observe(clip));
  }

  let top = 1;
  for (const pane of document.querySelectorAll(".window")) {
    const bar = pane.querySelector(".window__bar");
    const at = { x: 0, y: 0 };
    let from = null;
    bar.addEventListener("pointerdown", (event) => {
      if (event.pointerType !== "mouse" || event.button) return;
      from = { x: event.clientX - at.x, y: event.clientY - at.y };
      bar.setPointerCapture(event.pointerId);
      pane.style.zIndex = ++top;
      pane.classList.add("is-held");
    });
    bar.addEventListener("pointermove", (event) => {
      if (!from) return;
      at.x = event.clientX - from.x;
      at.y = event.clientY - from.y;
      pane.style.translate = `${at.x}px ${at.y}px`;
    });
    bar.addEventListener("lostpointercapture", () => {
      from = null;
      pane.classList.remove("is-held");
    });
  }
}
