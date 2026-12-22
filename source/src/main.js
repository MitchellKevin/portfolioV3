import gsap from "gsap";
import { setupFace } from "./face.js";
import { createScene } from "./scene/index.js";
import { setupScroll } from "./scroll.js";
import { setupWindows } from "./windows.js";

const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const root = document.documentElement;
if (still) root.classList.add("is-static");

// Visitors who ask their device for less motion get a still face and a page without camera moves.
if (!still) setupFace();
setupWindows({ still });
const { goTo } = setupScroll({ still });

// Labels above the objects are real buttons, so they also work with the keyboard.
const canvas = document.querySelector(".scene");
const tags = [...document.querySelectorAll(".tag")];

function showTag(id) {
  for (const tag of tags) tag.classList.toggle("is-on", tag.dataset.id === id);
}

createScene({
  canvas,
  hero: document.querySelector(".hero"),
  stage: document.querySelector(".stage"),
  dive: document.querySelector(".dive"),
  out: document.querySelector(".out"),
  frame: document.querySelector(".out__frame"),
  stages: [...document.querySelectorAll(".case__stage")],
  still,
  onHover: showTag,
  onSelect: goTo,
})
  .then((room) => {
    const placeTags = () => {
      for (const tag of tags) {
        const { x, y } = room.labelPosition(tag.dataset.id);
        const left = gsap.utils.clamp(8, canvas.clientWidth - tag.offsetWidth - 8, x - tag.offsetWidth / 2);
        tag.style.transform = `translate(${left}px, ${y - tag.offsetHeight}px)`;
      }
    };
    placeTags();
    room.onFrame(placeTags);
    for (const tag of tags) {
      tag.addEventListener("focus", () => room.hover(tag.dataset.id));
      tag.addEventListener("blur", () => room.hover(null));
      tag.addEventListener("click", () => goTo(tag.dataset.id));
    }
    if (import.meta.env.DEV) window.room = room;
    canvas.classList.add("is-ready");
  })
  .catch((error) => {
    // No 3D support: show still pictures instead
    console.error("The 3D room could not start:", error);
    root.classList.add("no-3d");
    document.querySelector(".stage").classList.add("is-picture");
  });
