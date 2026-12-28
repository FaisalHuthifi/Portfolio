import { mixHex, readableTint, withAlpha } from "./color";
import {
  canvasSize,
  safeArea,
  easeOut,
  easeInOut,
  progressIn,
  fillRoundRect,
  fontStack,
  setCanvasFont,
  videoLang,
} from "./layout";
import { artwork, disk, glint, blue, gold, ink, mint, peach, violet } from "./motionArt";
import { rowFont, rowWeight, type Composition, type Art } from "./pages";
import { STYLE_PRESETS } from "./catalog";
import { sceneAt } from "./timeline";
import type { Timeline, TimelineScene, WrappedDraft, WrappedTheme } from "./types";
type C = CanvasRenderingContext2D;
export type DrawAssets = {
  photo: HTMLImageElement | null;
  projectImages: Record<string, HTMLImageElement | null>;
};
function palette(scene: TimelineScene, theme: WrappedTheme) {
  const light = ["achievements", "experience", "ahead"].includes(scene.id);
  const tint = {
    opening: mint,
    closing: mint,
    journey: theme.secondary,
    experience: "#89b7a2",
    projects: [violet, peach, mint, blue][scene.composition.index % 4],
    achievements: peach,
    certifications: gold,
    skills: blue,
    ahead: mint,
  }[scene.id];
  const preset = STYLE_PRESETS.find(style => style.id === theme.styleId);
  const custom = theme.accent.toLowerCase() !== preset?.accent.toLowerCase();
  if (custom) {
    return {
      custom, light,
      accent: mixHex(readableTint(theme.accent), tint, 0.14),
      text: light ? ink : theme.text,
      highlight: readableTint(theme.accent, light),
      bg: mixHex(light ? "#fffaf7" : "#090a12", theme.accent, light ? 0.18 : 0.23),
    };
  }
  const accent = mixHex(tint, theme.accent, 0.23);
  return {
    accent,
    text: light ? ink : theme.text,
    custom,
    highlight: light ? mixHex(ink, accent, 0.24) : accent,
    bg: light ? mixHex("#f7f3e8", accent, 0.17) : mixHex(theme.background, accent, 0.035),
    light,
  };
}
type Colors = ReturnType<typeof palette>;
function backdrop(
  c: C,
  w: number,
  h: number,
  x: number,
  y: number,
  p: Colors,
  theme: WrappedTheme,
  time: number
) {
  const g = c.createRadialGradient(x, y, 30, x, y, 1080);
  const glow = theme.backgroundVisual === "glow" ? 0.44 : 0.29;
  g.addColorStop(0, p.custom
    ? mixHex(p.bg, theme.accent, p.light ? 0.16 : glow * 0.78)
    : mixHex(p.bg, p.accent, glow));
  g.addColorStop(1, p.bg);
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  c.strokeStyle = withAlpha(p.highlight, 0.17);
  c.lineWidth = 2;
  for (let i = 0; i < 5; i++) {
    c.beginPath();
    c.arc(-w * 0.09, h * 1.29, 650 + i * 29 + 14 * Math.sin(time), 0, 7);
    c.stroke();
    c.beginPath();
    c.arc(w * 1.1, -h * 0.18, 510 + i * 28 + 15 * Math.cos(time), 0, 7);
    c.stroke();
  }
  if (theme.backgroundVisual === "grid") {
    c.fillStyle = withAlpha(p.highlight, 0.08);
    for (let i = 0; i < w; i += 68) c.fillRect(i, 0, 2, h);
    for (let i = 0; i < h; i += 68) c.fillRect(0, i, w, 2);
  }
  const dots = theme.backgroundVisual === "particles",
    r = dots ? 4 : 2;
  c.fillStyle = withAlpha(p.text, dots ? 0.2 : 0.075);
  for (let i = 1; i < (dots ? 76 : theme.backgroundVisual === "grain" ? 4200 : 780); i++) {
    const n = (i * 48271) % 65537;
    c.fillRect((n / 65537) * w, (((n * n) % 65537) / 65537) * h + (dots ? 10 * Math.sin(i + time) : 0), r, r);
  }
}
function statistics(
  c: C,
  stats: NonNullable<Composition["stats"]>,
  portrait: boolean,
  rtl: boolean,
  time: number,
  p: Colors,
  body: string
) {
  const art: Record<(typeof stats)[number]["kind"], Art> = {
    projects: "folder",
    roles: "desk",
    skills: "nodes",
    certs: "seal",
    courses: "book",
  };
  stats.forEach((stat, i) => {
    const local = time + 0.11 - i * 0.55,
      enter = easeOut(progressIn(local, 0, 0.64));
    c.save();
    c.globalAlpha *= enter;
    const offset = i - (stats.length - 1) / 2;
    c.translate(
      portrait ? 540 : 960 + offset * (rtl ? -860 : 860),
      (portrait ? 1070 + offset * 637 : 619) + 45 * (1 - enter)
    );
    if (stats.length === 1) {
      const zoom = portrait ? (stat.value === 6 ? 1.21 : 1.43) : 1.22;
      c.scale(zoom, zoom);
    }
    const count = stat.value > 6 ? 1 : stat.value;
    const category = [violet, mint, blue, gold, peach][
      ["projects", "roles", "skills", "certs", "courses"].indexOf(stat.kind)
    ];
    const a = p.custom ? mixHex(p.accent, category, i ? 0.35 : 0.12) : category;
    for (let j = 0; j < count; j++) {
      c.save();
      c.globalAlpha *= easeOut(progressIn(local, j * 0.12, 0.48));
      c.translate((j - (count - 1) / 2) * (count > 3 ? 122 : 178), -155);
      if (stat.kind === "skills" && count > 1) {
        disk(c, 0, 0, 55, a);
        glint(c, 0, 0, 34, ink);
        c.restore();
        continue;
      }
      const s = count > 1 ? Math.min(0.44, 1.41 / count) : 0.57;
      c.scale(s, s);
      artwork(c, art[stat.kind], a, local - j * 0.12, null, "", j);
      c.restore();
    }
    c.fillStyle = a;
    setCanvasFont(c, 700, 188, body);
    c.fillText(
      String(Math.max(1, Math.round(stat.value * easeOut(progressIn(local, 0, 0.92))))).padStart(2, "0"),
      0,
      92
    );
    c.fillStyle = p.text;
    setCanvasFont(c, 600, 50, body);
    c.fillText(stat.label, 0, 236, 784);
    c.restore();
  });
}
function sceneLayer(
  c: C,
  scene: TimelineScene,
  time: number,
  d: WrappedDraft,
  theme: WrappedTheme,
  assets: DrawAssets
) {
  const { width: w, height: h } = canvasSize(theme.format),
    rtl = videoLang(d) === "ar";
  const { portrait, padX } = safeArea(w, h, rtl);
  const f = scene.composition,
    p = palette(scene, theme),
    body = fontStack(theme, d, "body");
  const total = f.rows.reduce((n, r) => n + r.height, 0) + (f.label ? 84 : 0);
  const artSize = portrait ? Math.min(850, 1510 - total) : 765;
  const x = portrait ? w / 2 : rtl ? 450 : 1470;
  const y = portrait ? (h - total - 112) / 2 : h / 2;
  c.save();
  c.direction = rtl ? "rtl" : "ltr";
  c.textBaseline = "middle";
  c.textAlign = "center";
  backdrop(c, w, h, x, y, p, theme, time);
  if (f.stats) statistics(c, f.stats, portrait, rtl, time, p, body);
  else {
    c.save();
    c.translate(x, y);
    c.scale(artSize / 600, artSize / 600);
    const initials = d.name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((v) => Array.from(v)[0])
      .join("")
      .toUpperCase();
    const image = f.projectId
      ? assets.projectImages[f.projectId]
      : f.art === "portrait"
      ? assets.photo
      : null;
    artwork(c, f.art, p.accent, time, image, f.art === "portrait" ? initials : f.symbol, f.index);
    for (let i = 0; i < 3; i++)
      glint(
        c,
        [-231, 213, 250][i],
        [-156, -209, 122][i],
        (18 + 7 * Math.sin(time * 2 + i)) * easeOut(progressIn(time, 0.32 + i * 0.15, 0.64)),
        i === 1 ? p.highlight : gold
      );
    c.restore();
  }
  const centered = portrait || !!f.stats;
  const tx = centered ? w / 2 : rtl ? w - padX : padX;
  c.textAlign = centered ? "center" : rtl ? "right" : "left";
  let top = f.stats ? (portrait ? 244 : 138) - total / 2 : portrait ? y + artSize / 2 + 100 : (h - total) / 2;
  if (f.label) {
    setCanvasFont(c, 700, 34, body);
    c.fillStyle = p.highlight;
    c.fillText(f.label.toLocaleUpperCase(), tx, top + 24);
    top += 84;
  }
  let badge = 0;
  f.rows.forEach((row, i) => {
    const { role, size, parts, height } = row;
    const isBadge = role === "badge";
    const delay =
      scene.id === "opening"
        ? role === "year"
          ? 1.85
          : role === "body"
          ? 1.28
          : 0.74
        : scene.id === "closing"
        ? role === "year"
          ? 0.05
          : role === "title"
          ? 0.88
          : 1.28
        : f.stats
        ? 0
        : scene.id === "projects"
        ? 0.81
        : 0.32;
    const span = parts.reduce((n, b) => n + b.width + 18, -18);
    let left = centered ? tx - span / 2 : rtl ? tx - span : tx;
    for (const part of rtl ? [...parts].reverse() : parts) {
      const enter = easeOut(
        progressIn(time, delay + Math.min(0.76, isBadge ? badge++ * 0.115 : i * 0.085), 0.59)
      );
      c.save();
      c.globalAlpha *= enter;
      c.translate(
        theme.animation === "slide" ? (rtl ? -60 : 60) * (1 - enter) : 0,
        top +
          height / 2 +
          (theme.animation === "fade" ? 18 : theme.animation === "kinetic" ? 78 : 44) * (1 - enter)
      );
      setCanvasFont(c, rowWeight(role), size, fontStack(theme, d, rowFont(role)));
      c.fillStyle = role === "year" || role === "label" ? p.highlight : p.text;
      if (isBadge) {
        const fill = [p.accent, mint, violet, peach][badge % 4];
        c.fillStyle = p.custom ? mixHex(p.accent, fill, 0.32) : fill;
        fillRoundRect(c, left, -height / 2 + 9, part.width, height - 18, height / 2);
        c.textAlign = "center";
        c.fillStyle = ink;
        c.fillText(part.text, left + part.width / 2, 0, part.width - 56);
        left += part.width + 18;
      } else if (scene.id === "closing" && role === "year") {
        const shift = easeInOut(progressIn(time, 0.66, 0.69));
        c.save();
        c.globalAlpha *= 1 - shift;
        c.fillText(d.year, tx, -shift * 76);
        c.restore();
        c.globalAlpha *= shift;
        c.fillText(part.text, tx, (1 - shift) * 76);
      } else c.fillText(part.text, tx, 0, 900);
      c.restore();
    }
    top += height;
  });
  c.restore();
}
function transition(c: C, next: TimelineScene, w: number, h: number, progress: number, rtl: boolean) {
  const v = easeInOut(progress);
  c.beginPath();
  if (next.id === "projects" || next.id === "certifications" || next.id === "experience") {
    const x = (w + 200) * v;
    if (rtl) {
      c.translate(w, 0);
      c.scale(-1, 1);
    }
    c.moveTo(0, 0);
    c.lineTo(x, 0);
    c.lineTo(x - 200, h);
    c.lineTo(0, h);
    if (rtl) {
      c.scale(-1, 1);
      c.translate(-w, 0);
    }
  } else c.arc(w / 2, h * 0.44, (Math.hypot(w * 0.5, h * 0.56) + 1) * v, 0, 7);
  c.clip();
}
export function drawFrame(
  c: C,
  width: number,
  height: number,
  time: number,
  d: WrappedDraft,
  theme: WrappedTheme,
  timeline: Timeline,
  assets: DrawAssets
) {
  const { width: w, height: h } = canvasSize(theme.format);
  const scene = sceneAt(timeline, time),
    next = timeline.scenes[timeline.scenes.indexOf(scene) + 1];
  // Start the incoming artwork during the wipe, then continue on the same clock.
  const lead = 0.22;
  const local = time - scene.start;
  c.save();
  c.setTransform(width / w, 0, 0, height / h, 0, 0);
  sceneLayer(c, scene, local + (scene.start ? lead : 0), d, theme, assets);
  if (next && local > scene.duration - 0.54) {
    transition(c, next, w, h, progressIn(local, scene.duration - 0.54, 0.54), videoLang(d) === "ar");
    sceneLayer(c, next, lead * progressIn(local, scene.duration - 0.54, 0.54), d, theme, assets);
  }
  c.restore();
}
export async function loadWrappedFonts(theme: WrappedTheme) {
  const fonts = [
    theme.fontDisplay,
    theme.fontBody,
    "Playfair Display",
    "DM Sans",
    "Outfit",
    "Cinzel",
    "Cairo",
    "Noto Naskh Arabic",
  ];
  // Explicitly request both Unicode subsets before measuring mixed-language text.
  // Offline rendering can still use the local fallback fonts.
  const sample = "Aa 0123 مرحبا";
  await Promise.allSettled(
    fonts.flatMap((font) => [
      document.fonts.load(`500 48px "${font}"`, sample),
      document.fonts.load(`600 48px "${font}"`, sample),
      document.fonts.load(`700 64px "${font}"`, sample),
    ])
  );
  await document.fonts.ready;
}
