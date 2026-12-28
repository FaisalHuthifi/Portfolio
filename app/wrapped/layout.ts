import { containsArabic } from "./i18n";
import type { Lang, WrappedDraft, WrappedTheme } from "./types";

export type SafeArea = {
  width: number;
  height: number;
  portrait: boolean;
  scale: number;
  padX: number;
  padTop: number;
  padBottom: number;
  contentWidth: number;
  contentTop: number;
  contentBottom: number;
  startX: number;
  rtl: boolean;
};

export function clamp(value: number, min = 0, max = 1) {
  return Math.min(max, Math.max(min, value));
}

export function easeOut(value: number) {
  return 1 - (1 - clamp(value)) ** 3;
}

export function easeInOut(value: number) {
  const t = clamp(value);
  return t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
}

export function spring(value: number) {
  const t = clamp(value);
  return 1 - Math.exp(-6.2 * t) * Math.cos(3.4 * t);
}

export function progressIn(time: number, start: number, duration: number) {
  return clamp((time - start) / Math.max(duration, 0.001));
}

export function videoLang(draft: WrappedDraft): Lang {
  return draft.videoLang === "ar" ? "ar" : "en";
}

export function fontStack(theme: WrappedTheme, draft: WrappedDraft, role: "display" | "body") {
  const preferred = role === "display" ? theme.fontDisplay : theme.fontBody;
  if (videoLang(draft) === "ar") {
    return `"${preferred}", "Cairo", "Noto Naskh Arabic", sans-serif`;
  }
  if (role === "display" && /Playfair|Cinzel/.test(preferred)) return `"${preferred}", Georgia, serif`;
  return `"${preferred}", "Cairo", sans-serif`;
}

export function safeArea(width: number, height: number, rtl: boolean): SafeArea {
  const portrait = height > width;
  const scale = portrait ? width / 1080 : height / 1080;
  const padX = (portrait ? 90 : 84) * scale;
  const padTop = (portrait ? 128 : 70) * scale;
  const padBottom = (portrait ? 168 : 86) * scale;
  return {
    width,
    height,
    portrait,
    scale,
    padX,
    padTop,
    padBottom,
    contentWidth: width - padX * 2,
    contentTop: padTop,
    contentBottom: height - padBottom,
    startX: rtl ? width - padX : padX,
    rtl,
  };
}

export function prepareText(ctx: CanvasRenderingContext2D, text: string, rtl: boolean) {
  const arabic = rtl || containsArabic(text);
  ctx.direction = arabic ? "rtl" : "ltr";
  return arabic;
}

export function createMeasureContext(width: number, height: number): CanvasRenderingContext2D | null {
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return canvas.getContext("2d");
}

export function canvasSize(format: "9:16" | "16:9") {
  return format === "9:16" ? { width: 1080, height: 1920 } : { width: 1920, height: 1080 };
}

export function lineHeightFor(size: number, rtl: boolean) {
  return size * (rtl ? 1.28 : 1.16);
}

export function setCanvasFont(ctx: CanvasRenderingContext2D, weight: number, size: number, family: string) {
  ctx.font = `${weight} ${Math.max(1, size)}px ${family}`;
}

export function measureTextWidth(ctx: CanvasRenderingContext2D, text: string) {
  return ctx.measureText(text).width;
}

export function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = "";

  const pushWord = (word: string) => {
    if (ctx.measureText(word).width <= maxWidth) {
      current = word;
      return;
    }
    let chunk = "";
    for (const char of word) {
      const next = chunk + char;
      if (ctx.measureText(next).width <= maxWidth) chunk = next;
      else {
        if (chunk) lines.push(chunk);
        chunk = char;
      }
    }
    current = chunk;
  };

  for (const word of words) {
    const next = current ? `${current} ${word}` : word;
    if (ctx.measureText(next).width <= maxWidth) current = next;
    else {
      if (current) lines.push(current);
      pushWord(word);
    }
  }
  if (current) lines.push(current);
  return lines.length ? lines : [""];
}

export function fitFontSize(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxSize: number,
  minSize: number,
  weight: number,
  family: string
) {
  let size = maxSize;
  while (size > minSize) {
    ctx.font = `${weight} ${Math.max(1, size)}px ${family}`;
    if (ctx.measureText(text).width <= maxWidth) return size;
    size -= 1;
  }
  return minSize;
}

export function drawWrapped(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  maxLines: number,
  rtl: boolean
) {
  prepareText(ctx, text, rtl);
  const lines = wrapText(ctx, text, maxWidth).slice(0, Math.max(1, maxLines));
  lines.forEach((line, index) => ctx.fillText(line, x, y + index * lineHeight));
  return lines.length * lineHeight;
}

export function drawLines(
  ctx: CanvasRenderingContext2D,
  lines: string[],
  x: number,
  y: number,
  lineHeight: number,
  rtl: boolean
) {
  lines.forEach((line, index) => {
    prepareText(ctx, line, rtl);
    ctx.fillText(line, x, y + index * lineHeight);
  });
  return lines.length * lineHeight;
}

export function fitWrappedSize(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxHeight: number,
  maxSize: number,
  minSize: number,
  weight: number,
  family: string,
  rtl: boolean
) {
  let size = maxSize;
  while (size > minSize) {
    setCanvasFont(ctx, weight, size, family);
    const lines = wrapText(ctx, text, maxWidth);
    if (lines.length * lineHeightFor(size, rtl) <= maxHeight) return size;
    size -= 1;
  }
  return minSize;
}

export function fillRoundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number
) {
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, radius);
  ctx.fill();
}

export function strokeRoundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number
) {
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, radius);
  ctx.stroke();
}
