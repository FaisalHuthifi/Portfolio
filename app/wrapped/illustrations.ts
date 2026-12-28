import { withAlpha } from "./color";
import { fillRoundRect, strokeRoundRect } from "./layout";
import type { ProjectKind } from "./story";
import type { WrappedTheme } from "./types";

type Palette = {
  accent: string;
  secondary: string;
  text: string;
  muted: string;
  gold: string;
  peach: string;
  lavender: string;
  ivory: string;
};

export function paletteFromTheme(theme: WrappedTheme): Palette {
  return {
    accent: theme.accent,
    secondary: theme.secondary,
    text: theme.text,
    muted: theme.muted,
    gold: "#E5CB8B",
    peach: "#F1B69A",
    lavender: "#BBB4E8",
    ivory: "#F4F1E8",
  };
}

function strokeStyle(ctx: CanvasRenderingContext2D, color: string, width: number) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
}

export function drawOrbitalRings(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  time: number,
  color: string,
) {
  ctx.save();
  strokeStyle(ctx, withAlpha(color, 0.45), 1.6);
  ctx.beginPath();
  ctx.ellipse(x, y, radius * 1.18, radius * 0.78, time * 0.18, 0, Math.PI * 2);
  ctx.stroke();
  strokeStyle(ctx, withAlpha(color, 0.28), 1.2);
  ctx.beginPath();
  ctx.ellipse(x, y, radius * 1.38, radius * 0.92, -time * 0.12, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

export function drawDottedGrid(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  gap: number,
  color: string,
) {
  ctx.fillStyle = color;
  for (let px = x; px <= x + width; px += gap) {
    for (let py = y; py <= y + height; py += gap) {
      ctx.beginPath();
      ctx.arc(px, py, 1.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

export function drawFolder(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  color: string,
  open = 0,
) {
  const w = size;
  const h = size * 0.72;
  ctx.save();
  ctx.fillStyle = withAlpha(color, 0.78);
  fillRoundRect(ctx, x, y, w * 0.42, h * 0.28, size * 0.06);
  ctx.fillStyle = withAlpha(color, 0.42);
  fillRoundRect(ctx, x, y + h * 0.16, w, h * 0.84, size * 0.08);
  ctx.fillStyle = withAlpha("#F4F1E8", 0.92);
  const lift = open * size * 0.16;
  fillRoundRect(ctx, x + w * 0.14, y + h * 0.3 - lift, w * 0.72, h * 0.52, size * 0.04);
  ctx.restore();
}

export function drawDocument(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  color: string,
) {
  ctx.save();
  ctx.fillStyle = withAlpha("#F4F1E8", 0.92);
  fillRoundRect(ctx, x, y, width, height, width * 0.08);
  strokeStyle(ctx, withAlpha(color, 0.7), 2);
  strokeRoundRect(ctx, x, y, width, height, width * 0.08);
  ctx.fillStyle = withAlpha(color, 0.55);
  ctx.fillRect(x + width * 0.18, y + height * 0.28, width * 0.64, 3);
  ctx.fillRect(x + width * 0.18, y + height * 0.46, width * 0.5, 3);
  ctx.fillRect(x + width * 0.18, y + height * 0.64, width * 0.58, 3);
  ctx.restore();
}

export function drawSeal(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  color: string,
  progress: number,
) {
  ctx.save();
  strokeStyle(ctx, color, 3);
  ctx.beginPath();
  ctx.arc(x, y, radius, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * progress);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, y, radius * 0.72, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y - radius * 0.28);
  ctx.lineTo(x + radius * 0.18, y + radius * 0.08);
  ctx.lineTo(x - radius * 0.18, y + radius * 0.08);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function drawCheck(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  color: string,
  progress: number,
) {
  ctx.save();
  strokeStyle(ctx, color, Math.max(2.4, size * 0.12));
  ctx.beginPath();
  ctx.moveTo(x, y + size * 0.08);
  const midX = x + size * 0.32;
  const midY = y + size * 0.38;
  const endX = x + size * 0.78;
  const endY = y - size * 0.28;
  if (progress < 0.45) {
    const t = progress / 0.45;
    ctx.lineTo(x + (midX - x) * t, y + size * 0.08 + (midY - (y + size * 0.08)) * t);
  } else {
    ctx.lineTo(midX, midY);
    const t = (progress - 0.45) / 0.55;
    ctx.lineTo(midX + (endX - midX) * t, midY + (endY - midY) * t);
  }
  ctx.stroke();
  ctx.restore();
}

export function drawLaptop(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  color: string,
  time: number,
) {
  const height = width * 0.62;
  ctx.save();
  ctx.fillStyle = withAlpha(color, 0.28);
  fillRoundRect(ctx, x, y, width, height, 16);
  strokeStyle(ctx, withAlpha(color, 0.95), 2.8);
  strokeRoundRect(ctx, x, y, width, height, 16);
  ctx.fillStyle = withAlpha("#F4F1E8", 0.12);
  fillRoundRect(ctx, x + width * 0.08, y + height * 0.12, width * 0.5, height * 0.62, 8);
  fillRoundRect(ctx, x + width * 0.62, y + height * 0.12, width * 0.3, height * 0.28, 8);
  fillRoundRect(ctx, x + width * 0.62, y + height * 0.46, width * 0.3, height * 0.28, 8);
  ctx.fillStyle = withAlpha(color, 0.7);
  fillRoundRect(ctx, x - width * 0.06, y + height, width * 1.12, height * 0.1, 8);
  const pulse = 0.5 + Math.sin(time * 2) * 0.5;
  ctx.fillStyle = withAlpha("#83E4BD", 0.35 + pulse * 0.25);
  ctx.beginPath();
  ctx.arc(x + width * 0.2, y + height * 0.28, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawBrowserFrame(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  color: string,
) {
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.35)";
  ctx.shadowBlur = 28;
  ctx.fillStyle = "#1D302B";
  fillRoundRect(ctx, x, y, width, height, 22);
  ctx.shadowBlur = 0;
  ctx.fillStyle = withAlpha(color, 0.18);
  fillRoundRect(ctx, x, y, width, height * 0.12, 22);
  ctx.fillStyle = "#F1B69A";
  ctx.beginPath();
  ctx.arc(x + 22, y + height * 0.06, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#E5CB8B";
  ctx.beginPath();
  ctx.arc(x + 40, y + height * 0.06, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#83E4BD";
  ctx.beginPath();
  ctx.arc(x + 58, y + height * 0.06, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawPhone(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  color: string,
) {
  const height = width * 1.9;
  ctx.save();
  ctx.fillStyle = "#1D302B";
  fillRoundRect(ctx, x, y, width, height, width * 0.16);
  strokeStyle(ctx, withAlpha(color, 0.8), 2.4);
  strokeRoundRect(ctx, x, y, width, height, width * 0.16);
  ctx.fillStyle = withAlpha("#F4F1E8", 0.1);
  fillRoundRect(ctx, x + width * 0.1, y + height * 0.1, width * 0.8, height * 0.72, 12);
  ctx.fillStyle = withAlpha(color, 0.55);
  fillRoundRect(ctx, x + width * 0.18, y + height * 0.18, width * 0.64, height * 0.12, 8);
  fillRoundRect(ctx, x + width * 0.18, y + height * 0.36, width * 0.4, height * 0.08, 8);
  ctx.restore();
}

export function drawCloudNodes(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  color: string,
  time: number,
) {
  const nodes = [
    [0.2, 0.55],
    [0.5, 0.28],
    [0.8, 0.55],
    [0.5, 0.78],
  ];
  ctx.save();
  strokeStyle(ctx, withAlpha(color, 0.55), 2);
  ctx.beginPath();
  ctx.moveTo(x + width * nodes[0][0], y + width * nodes[0][1]);
  ctx.lineTo(x + width * nodes[1][0], y + width * nodes[1][1]);
  ctx.lineTo(x + width * nodes[2][0], y + width * nodes[2][1]);
  ctx.lineTo(x + width * nodes[3][0], y + width * nodes[3][1]);
  ctx.closePath();
  ctx.stroke();
  nodes.forEach(([nx, ny], index) => {
    const pulse = 1 + Math.sin(time * 2 + index) * 0.08;
    ctx.fillStyle = index % 2 === 0 ? color : "#83E4BD";
    ctx.beginPath();
    ctx.arc(x + width * nx, y + width * ny, 12 * pulse, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.restore();
}

export function drawWorkflow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  color: string,
  time: number,
) {
  ctx.save();
  const boxes = [0.08, 0.4, 0.72];
  boxes.forEach((offset, index) => {
    ctx.fillStyle = withAlpha(index === 1 ? "#83E4BD" : color, 0.28);
    fillRoundRect(ctx, x + width * offset, y, width * 0.2, width * 0.16, 10);
  });
  strokeStyle(ctx, withAlpha(color, 0.8), 2.2);
  const travel = (time * 0.35) % 1;
  ctx.beginPath();
  ctx.moveTo(x + width * 0.28, y + width * 0.08);
  ctx.lineTo(x + width * 0.4, y + width * 0.08);
  ctx.moveTo(x + width * 0.6, y + width * 0.08);
  ctx.lineTo(x + width * 0.72, y + width * 0.08);
  ctx.stroke();
  ctx.fillStyle = "#F4F1E8";
  ctx.beginPath();
  ctx.arc(x + width * (0.28 + travel * 0.44), y + width * 0.08, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawNetwork(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  color: string,
  time: number,
) {
  const points = Array.from({ length: 7 }, (_, index) => {
    const angle = (index / 7) * Math.PI * 2 + time * 0.15;
    const radius = size * (index === 0 ? 0 : 0.34);
    return [x + size * 0.5 + Math.cos(angle) * radius, y + size * 0.5 + Math.sin(angle) * radius] as const;
  });
  ctx.save();
  strokeStyle(ctx, withAlpha(color, 0.45), 1.6);
  points.slice(1).forEach((point) => {
    ctx.beginPath();
    ctx.moveTo(points[0][0], points[0][1]);
    ctx.lineTo(point[0], point[1]);
    ctx.stroke();
  });
  points.forEach((point, index) => {
    ctx.fillStyle = index === 0 ? "#83E4BD" : color;
    ctx.beginPath();
    ctx.arc(point[0], point[1], index === 0 ? 10 : 6, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.restore();
}

export function drawHorizon(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  color: string,
  progress: number,
) {
  ctx.save();
  const glow = ctx.createRadialGradient(x + width * 0.5, y, 8, x + width * 0.5, y, width * 0.42);
  glow.addColorStop(0, withAlpha("#E5CB8B", 0.55 * progress));
  glow.addColorStop(1, withAlpha("#E5CB8B", 0));
  ctx.fillStyle = glow;
  ctx.fillRect(x, y - width * 0.3, width, width * 0.5);
  strokeStyle(ctx, withAlpha(color, 0.7), 2);
  ctx.beginPath();
  ctx.moveTo(x, y + 18);
  ctx.quadraticCurveTo(x + width * 0.5, y - 10, x + width, y + 18);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x + width * 0.18, y + 42);
  ctx.lineTo(x + width * 0.82, y + 42);
  ctx.stroke();
  ctx.restore();
}

export function drawCalendar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  count: number,
  color: string,
  progress: number,
) {
  const cols = 4;
  const gap = size * 0.08;
  const cell = (size - gap * (cols - 1)) / cols;
  ctx.save();
  for (let index = 0; index < count; index += 1) {
    const col = index % cols;
    const row = Math.floor(index / cols);
    const appear = progress > index / count ? 1 : 0.18;
    ctx.globalAlpha = appear;
    ctx.fillStyle = withAlpha(color, 0.2 + appear * 0.25);
    fillRoundRect(ctx, x + col * (cell + gap), y + row * (cell + gap), cell, cell, 10);
    if (appear > 0.5) {
      drawFolder(ctx, x + col * (cell + gap) + cell * 0.16, y + row * (cell + gap) + cell * 0.18, cell * 0.68, color, 1);
    }
  }
  ctx.restore();
}

export function drawProjectFallback(
  ctx: CanvasRenderingContext2D,
  kind: ProjectKind,
  x: number,
  y: number,
  width: number,
  height: number,
  theme: WrappedTheme,
  time: number,
) {
  const colors = paletteFromTheme(theme);
  ctx.save();
  ctx.fillStyle = withAlpha(theme.accent, 0.08);
  fillRoundRect(ctx, x, y, width, height, 28);
  if (kind === "mobile") drawPhone(ctx, x + width * 0.38, y + height * 0.12, width * 0.24, colors.accent);
  else if (kind === "cloud") drawCloudNodes(ctx, x + width * 0.18, y + height * 0.16, width * 0.64, colors.accent, time);
  else if (kind === "automation") drawWorkflow(ctx, x + width * 0.08, y + height * 0.4, width * 0.84, colors.accent, time);
  else if (kind === "ai") drawNetwork(ctx, x + width * 0.22, y + height * 0.12, width * 0.56, colors.lavender, time);
  else if (kind === "web") {
    drawBrowserFrame(ctx, x + width * 0.12, y + height * 0.16, width * 0.76, height * 0.68, colors.accent);
    ctx.fillStyle = withAlpha(colors.ivory, 0.12);
    fillRoundRect(ctx, x + width * 0.18, y + height * 0.34, width * 0.64, height * 0.38, 12);
  } else {
    drawFolder(ctx, x + width * 0.28, y + height * 0.28, width * 0.44, colors.accent, 0.8);
    drawDocument(ctx, x + width * 0.5, y + height * 0.22, width * 0.2, height * 0.34, colors.accent);
  }
  ctx.restore();
}

export function drawContainImage(
  ctx: CanvasRenderingContext2D,
  image: HTMLImageElement,
  x: number,
  y: number,
  width: number,
  height: number,
  radius = 16,
) {
  const scale = Math.min(width / image.width, height / image.height);
  const drawWidth = image.width * scale;
  const drawHeight = image.height * scale;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, radius);
  ctx.clip();
  ctx.drawImage(image, x + (width - drawWidth) / 2, y + (height - drawHeight) / 2, drawWidth, drawHeight);
  ctx.restore();
}

export function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  image: HTMLImageElement,
  x: number,
  y: number,
  width: number,
  height: number,
  radius = 32,
) {
  const scale = Math.max(width / image.width, height / image.height);
  const drawWidth = image.width * scale;
  const drawHeight = image.height * scale;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, radius);
  ctx.clip();
  ctx.drawImage(image, x + (width - drawWidth) / 2, y + (height - drawHeight) / 2, drawWidth, drawHeight);
  ctx.restore();
}
