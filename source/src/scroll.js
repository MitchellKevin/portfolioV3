// Smooth scrolling, and everything on the page that moves with it.
// The camera moves are in scene/index.js; both read the same scroll position.
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import Lenis from "lenis";

gsap.registerPlugin(ScrollTrigger, SplitText);

export function setupScroll({ still }) {
  // Lines up the bottom of a hero that is taller than the window
  const view = document.querySelector(".dive__view");
  const fitHero = () => view.style.setProperty("--hero-top", `${Math.min(0, window.innerHeight - view.offsetHeight)}px`);
  new ResizeObserver(fitHero).observe(view);
  window.addEventListener("resize", fitHero);

  // Where a link should end up. Two of the sections only exist at the end of a camera move.
  const place = (id) => {
    const track = { work: ".dive", about: ".out" }[id];
    if (track && !still) {
      const box = document.querySelector(track).getBoundingClientRect();
      return Math.round(window.scrollY + box.bottom - window.innerHeight);
    }
    return id === "top" ? 0 : Math.round(window.scrollY + document.getElementById(id).getBoundingClientRect().top);
  };

  let lenis = null;
  const goTo = (id) => {
    const y = place(id), far = Math.abs(y - window.scrollY) / window.innerHeight;
    if (lenis) lenis.scrollTo(y, { duration: Math.min(3.2, 1.2 + far * 0.35), easing: (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2) });
    else window.scrollTo(0, y);
  };
  document.addEventListener("click", (event) => {
    const link = event.target.closest('a[href^="#"]');
    if (!link || event.metaKey || event.ctrlKey) return;
    event.preventDefault();
    const id = link.hash.slice(1);
    goTo(id);
    history.replaceState(null, "", id === "top" ? location.pathname : link.hash);
    // Keyboard users continue from the place they jumped to
    const target = document.getElementById(id);
    target?.setAttribute("tabindex", "-1");
    target?.focus({ preventScroll: true });
  });
  if (still) return { goTo };

  lenis = new Lenis({ lerp: 0.11 });
  lenis.on("scroll", ScrollTrigger.update);
  gsap.ticker.add((time) => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);

  const along = (trigger) => ({ defaults: { ease: "none" }, scrollTrigger: { trigger, start: "top top", end: "bottom bottom", scrub: true } });

  // Into the computer: the page makes room, then the screen takes over
  gsap.timeline(along(".dive"))
    .to(".name__mask:first-child", { x: "-62vw", duration: 0.34, ease: "power2.in" }, 0.02)
    .to(".name__mask:last-child", { x: "62vw", duration: 0.34, ease: "power2.in" }, 0.02)
    .to(".hero .face", { yPercent: -180, duration: 0.3, ease: "power2.in" }, 0.03)
    .to(".nav, .intro", { yPercent: -40, autoAlpha: 0, duration: 0.16 }, 0.02)
    .to(".shelf", { yPercent: 60, autoAlpha: 0, duration: 0.16 }, 0.02)
    .to(".listing", { autoAlpha: 1, duration: 0.05 }, 0.8)
    .from(".listing .mask > span", { yPercent: 105, duration: 0.1, stagger: 0.02, ease: "power3.out" }, 0.86)
    .from(".listing li", { borderColor: "rgb(255 255 255 / 0)", duration: 0.05 }, 0.85)
    .from(".listing small, .listing .prompt", { autoAlpha: 0, duration: 0.05, stagger: 0.012 }, 0.88)
    .set({}, {}, 1);

  // And back out
  const sizes = gsap.matchMedia();
  sizes.add({ isPhone: "(max-width: 700px)", isWide: "(min-width: 701px)" }, ({ conditions: { isPhone } }) => {
    const text = isPhone ? 0.27 : 0.6;
    gsap.timeline(along(".out"))
      .to(".out__cover", { autoAlpha: 0, duration: 0.1 }, 0.01)
      .from(".out__text .mask > span", { yPercent: 105, duration: 0.16, stagger: 0.05, ease: "power3.out" }, text)
      .from(".out__text > p", { y: 40, autoAlpha: 0, duration: 0.12, stagger: 0.05, ease: "power2.out" }, text + 0.12)
      .set({}, {}, 1);
  });

  // The two companies slide together like doors. On a phone they are below each other.
  sizes.add("(min-width: 701px)", () => {
    gsap.from(".firm", { xPercent: (i) => (i ? 60 : -60), ease: "none", scrollTrigger: { trigger: ".firms__pair", start: "top bottom", end: "top 50%", scrub: true } });
  });

  // Reveals that play once
  const reveal = (targets, from, trigger, start = "top 82%") => gsap.from(targets, { duration: 1.1, ease: "expo.out", ...from, scrollTrigger: { trigger, start, once: true } });
  for (const title of document.querySelectorAll(".case__title")) reveal(title.querySelectorAll(".mask > span"), { yPercent: 105, stagger: 0.09 }, title);
  for (const pane of document.querySelectorAll(".window")) reveal(pane, { clipPath: "inset(0% -5% 100% -5%)", y: 60, clearProps: "clipPath,transform" }, pane, "top 92%");
  for (const lead of document.querySelectorAll(".case__lead, .years h2")) {
    SplitText.create(lead, {
      type: "lines", mask: "lines", linesClass: "line", autoSplit: true,
      onSplit: (split) => reveal(split.lines, { yPercent: 130, stagger: 0.08 }, lead),
    });
  }
  for (const year of document.querySelectorAll(".year")) {
    reveal(year.querySelector("h3"), { yPercent: 30, autoAlpha: 0 }, year);
    reveal(year.querySelectorAll("li"), { y: 24, autoAlpha: 0, stagger: 0.06 }, year);
  }
  gsap.from(".contact__title > *", { yPercent: 60, stagger: 0.06, ease: "none", scrollTrigger: { trigger: ".contact", start: "top bottom", end: "bottom bottom", scrub: true } });

  // All positions above are measured once. Measure again when something changes the height of the page.
  let tall = document.body.offsetHeight;
  const measure = gsap.delayedCall(0.2, () => ScrollTrigger.refresh()).pause();
  new ResizeObserver(() => {
    if (Math.abs(document.body.offsetHeight - tall) < 2) return;
    tall = document.body.offsetHeight;
    measure.restart(true);
  }).observe(document.body);
  document.fonts.ready.then(() => ScrollTrigger.refresh());

  return { goTo };
}
