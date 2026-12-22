// Everything printed, woven or grown in the room is drawn here on small canvases.
import * as THREE from "three";
import { C } from "./palette.js";
import { seeded } from "./kit.js";

export function draw(w, h, paintOn, { repeat, linear } = {}) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  paintOn(canvas.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(canvas);
  t.anisotropy = 8;
  if (!linear) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(...repeat);
  }
  return t;
}

export async function photo(url) {
  const t = await new THREE.TextureLoader().loadAsync(url);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

// Wood grain. Runs along the u direction, tiles once per metre.
export function wood(base, dark, seed = 3) {
  return draw(1024, 512, (c, w, h) => {
    const random = seeded(seed);
    c.fillStyle = base;
    c.fillRect(0, 0, w, h);
    c.strokeStyle = dark;
    for (let i = 0; i < 150; i++) {
      const y = random() * h, wave = 2 + random() * 5, phase = random() * 6;
      c.globalAlpha = 0.04 + random() * 0.13;
      c.lineWidth = 0.6 + random() * 2.4;
      c.beginPath();
      for (let x = 0; x <= w; x += 16) {
        // Whole waves only, so the left and right edges meet
        const dy = Math.sin((x / w) * Math.PI * 2 + phase) * wave + Math.sin((x / w) * Math.PI * 6 + phase) * wave * 0.3;
        c.lineTo(x, y + dy);
      }
      c.stroke();
    }
  }, { repeat: [1, 2] });
}

// Fine bumps for plaster, fabric and plastic.
export const grain = (size = 256, repeat = 3) =>
  draw(size, size, (c) => {
    const image = c.createImageData(size, size), random = seeded(11);
    for (let i = 0; i < image.data.length; i += 4) {
      image.data[i] = image.data[i + 1] = image.data[i + 2] = 110 + random() * 60;
      image.data[i + 3] = 255;
    }
    c.putImageData(image, 0, 0);
  }, { repeat: [repeat, repeat], linear: true });

export function stickyNote(color, lines) {
  return draw(256, 256, (c) => {
    c.fillStyle = color;
    c.fillRect(0, 0, 256, 256);
    const shade = c.createLinearGradient(0, 0, 0, 256);
    shade.addColorStop(0, "rgba(0,0,0,.10)");
    shade.addColorStop(0.2, "rgba(0,0,0,0)");
    c.fillStyle = shade;
    c.fillRect(0, 0, 256, 256);
    c.fillStyle = "#26302c";
    c.font = "600 44px 'Bradley Hand', 'Segoe Print', 'Comic Sans MS', cursive";
    c.textAlign = "center";
    c.translate(128, 128);
    c.rotate(-0.04);
    lines.forEach((line, i) => c.fillText(line, 0, (i - (lines.length - 1) / 2) * 52 + 14));
  });
}

export function gameBox() {
  return draw(1024, 512, (c, w, h) => {
    c.fillStyle = C.white;
    c.fillRect(0, 0, w, h);
    const colors = [C.black, C.mid, C.light, C.dark, C.black, C.mid, C.light, C.dark];
    colors.forEach((color, i) => {
      c.fillStyle = color;
      c.fillRect((i * w) / 8, 0, w / 8 - 6, 64);
      c.fillRect((i * w) / 8, h - 64, w / 8 - 6, 64);
    });
    c.fillStyle = C.accent;
    c.fillRect(70, 150, w - 140, 212);
    c.fillStyle = "#fff";
    c.font = "900 142px Archivo, sans-serif";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText("MITCHOPOLY", w / 2, 264, w - 180);
  });
}

export function rug() {
  return draw(1024, 1024, (c) => {
    c.translate(512, 512);
    const bands = [
      [512, C.white], [478, C.black], [420, C.white], [404, C.mid],
      [352, C.white], [336, C.dark], [232, C.white], [216, C.black], [120, C.white],
    ];
    for (const [r, color] of bands) {
      c.fillStyle = color;
      c.beginPath();
      c.arc(0, 0, r, 0, Math.PI * 2);
      c.fill();
    }
    // Woven look: thin rings, broken up by short stitches
    for (let r = 6; r < 512; r += 7) {
      c.strokeStyle = "rgba(20,30,25,.13)";
      c.lineWidth = 2.4;
      c.setLineDash([9, 3]);
      c.lineDashOffset = r * 5;
      c.beginPath();
      c.arc(0, 0, r, 0, Math.PI * 2);
      c.stroke();
    }
  });
}

// Globe map from real country outlines (Natural Earth, public domain).
export function earth(land) {
  return draw(2048, 1024, (c, w, h) => {
    c.fillStyle = "#1d6f8a";
    c.fillRect(0, 0, w, h);
    c.strokeStyle = "rgba(255,255,255,.16)";
    c.lineWidth = 2;
    c.beginPath();
    for (let x = 0; x <= 24; x++) c.moveTo((x * w) / 24, 0), c.lineTo((x * w) / 24, h);
    for (let y = 1; y < 12; y++) c.moveTo(0, (y * h) / 12), c.lineTo(w, (y * h) / 12);
    c.stroke();
    c.beginPath();
    for (const outline of land) {
      outline.forEach(([lon, lat], i) => {
        const x = ((lon + 180) / 360) * w, y = ((90 - lat) / 180) * h;
        if (i) c.lineTo(x, y);
        else c.moveTo(x, y);
      });
      c.closePath();
    }
    c.strokeStyle = "rgba(190,232,230,.45)";
    c.lineWidth = 12;
    c.lineJoin = "round";
    c.stroke();
    c.fillStyle = "#f0dcae";
    c.fill();
    c.strokeStyle = "#a9793f";
    c.lineWidth = 2.5;
    c.stroke();
  });
}

// Mitchell's face, drawn in the same coordinates as the reference picture.
export function faceTexture(blink) {
  return draw(1060, 1312, (c) => {
    c.scale(4, 4);
    c.translate(-45, 0);
    c.lineCap = "butt";
    c.lineJoin = "round";
    const stroke = (width, color, path) => {
      c.lineWidth = width;
      c.strokeStyle = color;
      c.beginPath();
      path();
      c.stroke();
    };
    c.fillStyle = "#2b180d";
    for (const flip of [1, -1]) {
      c.save();
      c.translate(177, 0);
      c.scale(flip, 1);
      c.beginPath();
      c.moveTo(-76, 116);
      c.lineTo(-9, 142);
      c.lineTo(-16, 156);
      c.lineTo(-80, 134);
      c.fill();
      if (blink) {
        stroke(6, "#0b0d0c", () => { c.moveTo(-84, 180); c.quadraticCurveTo(-50, 194, -18, 180); });
      } else {
        stroke(6, "#0b0d0c", () => { c.moveTo(-85, 181); c.quadraticCurveTo(-52, 138, -17, 178); });
        c.fillStyle = "#0b0d0c";
        c.beginPath();
        c.arc(-50, 178, 17, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = "#fff";
        c.beginPath();
        c.arc(-50 + 6 * flip, 171, 4, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = "#2b180d";
      }
      c.restore();
    }
    stroke(6, "#0b0d0c", () => {
      c.moveTo(173, 196);
      c.bezierCurveTo(176, 216, 156, 218, 160, 234);
      c.quadraticCurveTo(163, 244, 180, 242);
    });
    stroke(8, "#0b0d0c", () => { c.moveTo(143, 268); c.lineTo(210, 268); });
  });
}

// Facade of a canal house, seen through the window.
export function facade(wall, seed, night = false) {
  return draw(256, 512, (c, w, h) => {
    const random = seeded(seed);
    c.fillStyle = wall;
    c.fillRect(0, 0, w, h);
    c.fillStyle = "rgba(0,0,0,.07)";
    for (let y = 0; y < h; y += 8) c.fillRect(0, y, w, 1.5);
    if (night) {
      c.fillStyle = "rgba(13,18,38,.74)";
      c.fillRect(0, 0, w, h);
    }
    const sill = night ? "#6d6a72" : "#f2ece2";
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 3; col++) {
        const x = 26 + col * 74, y = 120 + row * 96, chance = random();
        if (night && chance > 0.4) {
          // Light from inside falls on the wall around the window
          const s = c.createRadialGradient(x + 28, y + 32, 20, x + 28, y + 32, 78);
          s.addColorStop(0, "rgba(255,190,96,.5)");
          s.addColorStop(1, "rgba(255,190,96,0)");
          c.fillStyle = s;
          c.fillRect(x - 50, y - 46, 156, 156);
        }
        c.fillStyle = sill;
        c.fillRect(x - 6, y - 6, 68, 76);
        if (night) c.fillStyle = chance > 0.7 ? "#ffd88c" : chance > 0.4 ? "#ffbe62" : "#1b2234";
        else c.fillStyle = chance > 0.55 ? "#ffe2ab" : "#4b5054";
        c.fillRect(x, y, 56, 64);
        c.fillStyle = sill;
        c.fillRect(x + 26, y, 4, 64);
        c.fillRect(x, y + 24, 56, 4);
      }
    }
  });
}

// One picture that fades between its day and its night version
export function dayAndNight(day, night) {
  const { width, height } = day.image;
  const both = draw(width, height, () => {});
  const c = both.image.getContext("2d");
  both.show = (dark) => {
    c.globalAlpha = 1;
    c.drawImage(day.image, 0, 0, width, height);
    c.globalAlpha = dark;
    c.drawImage(night.image, 0, 0, width, height);
    both.needsUpdate = true;
  };
  both.show(0);
  return both;
}
