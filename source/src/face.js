// The drawn face in the name, and again at the bottom of the page, looks at the cursor.
// Each layer moves a different distance, which makes the flat drawing feel like it has depth.
import gsap from "gsap";

export function setupFace() {
  const faces = [...document.querySelectorAll(".face")];
  const layers = [
    { target: ".face-head", distance: 4 },
    { target: ".face-features", distance: 7 },
    { target: ".face-eyes", distance: 3 },
  ].map(({ target, distance }) => ({
    distance,
    x: gsap.quickTo(target, "x", { duration: 0.6, ease: "power3" }),
    y: gsap.quickTo(target, "y", { duration: 0.6, ease: "power3" }),
  }));
  const clamp = gsap.utils.clamp(-1, 1);

  window.addEventListener("pointermove", (event) => {
    // Look from whichever of the two is on the page right now
    const box = faces.map((face) => face.getBoundingClientRect()).find((b) => b.bottom > 0 && b.top < window.innerHeight);
    if (!box) return;
    const x = (event.clientX - (box.left + box.width / 2)) / window.innerWidth;
    const y = (event.clientY - (box.top + box.height / 2)) / window.innerHeight;
    for (const layer of layers) {
      layer.x(clamp(x * 2) * layer.distance);
      layer.y(clamp(y * 2) * layer.distance);
    }
  });

  const blink = () => {
    gsap.to(".face-eyes", { scaleY: 0.1, transformOrigin: "50% 50%", duration: 0.07, repeat: 1, yoyo: true });
    gsap.delayedCall(gsap.utils.random(2, 6), blink);
  };
  gsap.delayedCall(2, blink);
}
