import { mixHex, withAlpha } from "./color";
import { drawContainImage, drawCoverImage } from "./illustrations";
import { easeOut, progressIn, spring, fillRoundRect } from "./layout";
import type { Art } from "./pages";

export const ink = "#14251f",
  paper = "#fff9ea",
  gold = "#ebbd64",
  mint = "#72e2b1",
  peach = "#ffae88",
  blue = "#94c9f5",
  violet = "#bbb5fa";
type C = CanvasRenderingContext2D;
export function disk(c: C, x: number, y: number, r: number, color: string) {
  c.fillStyle = color;
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fill();
}
function path(c: C, d: string, color: string, stroke = 0) {
  const p = new Path2D(d);
  if (stroke) {
    c.lineWidth = stroke;
    c.strokeStyle = color;
    c.stroke(p);
  } else {
    c.fillStyle = color;
    c.fill(p);
  }
}
export function glint(c: C, x: number, y: number, r: number, color: string) {
  c.save();
  c.translate(x, y);
  c.scale(r / 30, r / 30);
  path(c, "M0 -34 Q3 -3 28 0 Q3 3 0 34 Q-3 3 -28 0 Q-3 -3 0 -34", color);
  c.restore();
}
function box(c: C, x: number, y: number, w: number, h: number, r: number, color: string) {
  c.fillStyle = color;
  fillRoundRect(c, x, y, w, h, r);
}
function folder(
  c: C,
  a: string,
  time: number,
  image: HTMLImageElement | null,
  symbol: string,
  index: number
) {
  const dark = mixHex(a, ink, 0.45),
    open = easeOut(progressIn(time, 0.34, 0.85));
  path(c, "M-248 172V-113Q-248 -145 -216 -145H-90L-48 -106H220Q248 -106 248 -78V172Z", dark);
  c.save();
  c.translate(0, 49 - 141 * open);
  c.save();
  c.rotate(-0.12 * open);
  box(c, -204, -135, 411, 275, 16, mixHex(a, paper, 0.68));
  c.restore();
  box(c, -221, -128, 442, 277, 15, paper);
  if (image) drawContainImage(c, image, -212, -119, 424, 235, 0);
  else if (["automation", "cloud", "ai"].includes(symbol)) network(c, a, open, 0.61);
  else if (symbol === "mobile") {
    for (const x of [-70, 70]) {
      box(c, x - 59, -112, 118, 219, 22, ink);
      box(c, x - 51, -103, 102, 203, 15, a);
      box(c, x - 20, -98, 40, 8, 4, ink);
      glint(c, x, -6, 38, paper);
    }
  } else if (symbol === "photo" || symbol === "design") {
    box(c, -198, -107, 396, 206, 8, ink);
    disk(c, 75, -42, 46, gold);
    path(c, "M-198 60L-80 -64L-4 18L50 -10L198 80V99H-198Z", a);
    if (symbol === "design") glint(c, 0, -22, 74, peach);
  } else if (symbol === "campaign") {
    path(c, "M-104 -36L78 -94V58L-104 14Z", dark);
    box(c, -90, 7, 27, 66, 6, a);
    path(c, "M117 -42L154 -63M117 -12H165M117 18L154 39", gold, 12);
  } else {
    if (symbol === "web") {
      box(c, -220, -128, 440, 44, 12, dark);
      for (let i = 0; i < 3; i++) disk(c, -191 + 25 * i, -106, 7, paper);
    }
    disk(c, -132, -12, 54, a);
    glint(c, -132, -12, 37, ink);
    for (let i = 0; i < 3; i++) box(c, -42, -48 + i * 32, (205 - i * 29) * open, 12, 6, dark);
  }
  c.restore();
  c.save();
  c.translate(0, 204);
  c.scale(1, 1 - 0.52 * open);
  path(
    c,
    "M-247 -21L-270 -245Q-272 -278 -241 -278H-59L-21 -243H244Q274 -243 270 -209L247 -21Q245 6 217 6H-217Q-245 6 -247 -21Z",
    a
  );
  c.restore();
  glint(c, -184, 152, 24, ink);
  c.fillStyle = ink;
  c.font = "bold 32px sans-serif";
  c.fillText(String(index + 1).padStart(2, "0"), 180, 155);
}
function network(c: C, a: string, p: number, scale = 1) {
  c.save();
  c.scale(scale, scale);
  for (let i = 0; i < 6; i++) {
    c.rotate(Math.PI / 3);
    const x = (i % 2 ? 159 : 218) * easeOut(progressIn(p, i * 0.07, 0.58));
    box(c, 0, -3, x, 6, 3, mixHex(a, ink, 0.25));
    disk(c, x, 0, 34, [a, gold, peach][i % 3]);
    disk(c, x, 0, 14, ink);
  }
  disk(c, 0, 0, 77, a);
  glint(c, 0, 0, 53, ink);
  c.restore();
}
function seal(c: C, p: number) {
  c.save();
  c.scale(p, p);
  path(c, "M-46 12L-67 126L-21 101L4 131L18 27L45 124L65 95L98 106L53 5Z", "#a75338");
  for (let i = 0; i < 24; i++) {
    c.rotate(Math.PI / 12);
    disk(c, 0, 60, 13, gold);
  }
  disk(c, 0, 0, 62, gold);
  disk(c, 0, 0, 54, "#9a6028");
  disk(c, 0, 0, 49, "#f9d987");
  path(c, "M-24 1L-7 19L27 -20", ink, 11);
  c.restore();
}
export function artwork(
  c: C,
  art: Art,
  a: string,
  time: number,
  image: HTMLImageElement | null = null,
  symbol = "",
  index = 0
) {
  const p = easeOut(progressIn(time, 0.18, 0.82)),
    q = spring(progressIn(time, 0.65, 0.58)),
    dark = mixHex(a, ink, 0.51);
  c.save();
  c.lineJoin = c.lineCap = "round";
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.translate(0, 55 * (1 - p) + 5 * Math.sin(time * 2));
  const scale = 0.82 + 0.18 * spring(progressIn(time, 0, 0.72));
  c.scale(scale, scale);
  disk(c, 0, 0, 246, withAlpha(a, 0.18));
  // Soft contact shadow, scaled in logical coordinates for preview parity.
  if (["folder", "book", "seal", "desk"].includes(art)) {
    c.save();
    c.translate(0, 239);
    c.scale(1, 0.095);
    const shadow = c.createRadialGradient(0, 0, 0, 0, 0, 236);
    shadow.addColorStop(0, withAlpha("#000000", 0.23));
    shadow.addColorStop(1, "transparent");
    c.fillStyle = shadow;
    c.fillRect(-236, -236, 472, 472);
    c.restore();
  }
  switch (art) {
    case "portrait":
      for (let i = 0; i < 3; i++) {
        c.save();
        c.rotate(i * 1.04 + time * 0.1);
        c.beginPath();
        c.ellipse(0, 0, 279, 208, 0, 0, Math.PI * 2);
        c.lineWidth = 2;
        c.strokeStyle = withAlpha(a, 0.65);
        c.stroke();
        disk(c, 279, 0, 9 + i * 2, [a, gold, peach][i]);
        c.restore();
      }
      c.save();
      c.beginPath();
      c.arc(0, 0, 193 * easeOut(progressIn(time, 0.24, 0.84)), 0, Math.PI * 2);
      c.clip();
      disk(c, 0, 0, 193, a);
      if (image) drawCoverImage(c, image, -193, -193, 386, 386, 0);
      else {
        path(c, "M-200 8Q-40 255 152 74L220 206H-200Z", withAlpha(ink, 0.14));
        c.font = "bold 151px Georgia, serif";
        c.fillStyle = ink;
        c.fillText(symbol, 0, 10, 318);
      }
      c.restore();
      break;
    case "folder":
      folder(c, a, time, image, symbol, index);
      break;
    case "nodes":
      network(c, a, progressIn(time, 0, 1.15));
      break;
    case "book":
      for (const side of [-1, 1]) {
        c.save();
        c.scale(side * (0.16 + 0.84 * p), 1);
        path(c, "M0 -89L243 -145V164L0 201Z", dark);
        for (let j = 0; j < 3; j++) {
          c.save();
          c.translate(0, -j * 17);
          path(c, "M0 -88Q86 -156 215 -135V141Q100 121 0 190Z", [a, "#eadac0", paper][j]);
          c.restore();
        }
        for (let j = 0; j < 5; j++) {
          c.translate(0, 37);
          path(c, "M38 -116Q102 -145 177 -136", withAlpha(dark, 0.54), 7);
        }
        c.restore();
      }
      glint(c, 0, -185, 51 * q, gold);
      break;
    case "seal":
      c.save();
      c.rotate(-0.08);
      box(c, -228, -159, 456, 331, 16, dark);
      c.restore();
      box(c, -228, -164, 456, 328, 14, paper);
      path(c, "M-207 -143H207V143H-207Z", gold, 4);
      glint(c, 0, -93, 27, dark);
      for (let i = 0; i < 4; i++) {
        const w = [275, 191, 326, 229][i] * easeOut(progressIn(time, 0.27 + i * 0.09, 0.49));
        box(c, -w / 2, -47 + i * 36, w, 11, 5, i ? mixHex(dark, paper, 0.54) : dark);
      }
      c.translate(128, 103);
      seal(c, q);
      break;
    case "medal":
      c.save();
      c.scale(1, p);
      path(c, "M-192 -214H-76L60 27H-60Z", dark);
      path(c, "M192 -214H76L-60 27H60Z", a);
      c.restore();
      disk(c, 0, 69, 152, "#b47b33");
      disk(c, 0, 59, 151, gold);
      disk(c, 0, 59, 129, "#ffe5a7");
      disk(c, 0, 59, 119, gold);
      glint(c, 0, 59, 88 * q, ink);
      break;
    case "desk":
      box(c, -207, -165, 414, 276, 25, ink);
      box(c, -190, -148, 380, 239, 11, a);
      path(c, "M-190 57L-58 -74L23 2L78 -36L190 61V91H-190Z", dark);
      disk(c, 92, -83, 31, paper);
      box(c, -251, 111, 502, 25, 12, paper);
      box(c, -54, 111, 108, 10, 5, dark);
      c.translate(0, 190);
      c.scale(0.86, 0.86);
    // fall through to the milestone line
    case "path":
      if (art === "path") {
        disk(c, 102, -113, 95, gold);
        path(c, "M-218 205L-38 14H26L159 -105H211L55 75H4L-86 205Z", a);
      }
      c.setLineDash([600 * p, 610]);
      path(
        c,
        art === "desk" ? "M-225 0H225" : "M-214 136L-32 -36H32L175 -175",
        art === "desk" ? dark : ink,
        7
      );
      c.setLineDash([]);
      for (let i = 0; i < 3; i++)
        disk(
          c,
          (i - 1) * (art === "desk" ? 210 : 160),
          art === "desk" ? 0 : [85, -36, -158][i],
          18 * easeOut(progressIn(time, i * 0.21, 0.44)),
          [peach, a, gold][i]
        );
      break;
    case "calendar":
      box(c, -195, -172, 390, 352, 28, paper);
      box(c, -195, -172, 390, 85, 18, dark);
      for (let j = 0; j < 15; j++)
        disk(
          c,
          -133 + (j % 5) * 66,
          -31 + Math.floor(j / 5) * 72,
          19 * easeOut(progressIn(time, j * 0.04, 0.4)),
          j === 8 ? gold : a
        );
      break;
    case "sun":
      disk(c, 0, 52 - 120 * p, 145, gold);
      for (let i = 0; i < 3; i++) {
        c.translate(0, 47);
        path(c, "M-259 40Q-165 -55 0 5T259 40Q0 171 -259 40", [a, dark, ink][i]);
      }
      break;
    case "spark":
      for (let i = 0; i < 12; i++) {
        c.rotate(Math.PI / 6);
        box(c, -24, -219 * p, 48, 141 * p, 24, i % 3 === 0 ? gold : a);
      }
      disk(c, 0, 0, 102, ink);
      glint(c, 0, 0, 77 * q, paper);
  }
  c.restore();
}
