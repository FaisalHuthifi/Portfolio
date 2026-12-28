export function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const normalized = hex.replace("#", "");
  const value =
    normalized.length === 3
      ? normalized
          .split("")
          .map((char) => char + char)
          .join("")
      : normalized.padEnd(6, "0").slice(0, 6);
  return {
    r: Number.parseInt(value.slice(0, 2), 16) || 0,
    g: Number.parseInt(value.slice(2, 4), 16) || 0,
    b: Number.parseInt(value.slice(4, 6), 16) || 0,
  };
}

export function rgbToHex(r: number, g: number, b: number): string {
  return `#${[r, g, b]
    .map((channel) => Math.max(0, Math.min(255, Math.round(channel))).toString(16).padStart(2, "0"))
    .join("")}`;
}

export function mixHex(from: string, to: string, amount: number): string {
  const a = hexToRgb(from);
  const b = hexToRgb(to);
  return rgbToHex(
    a.r + (b.r - a.r) * amount,
    a.g + (b.g - a.g) * amount,
    a.b + (b.b - a.b) * amount,
  );
}

export function withAlpha(hex: string, alpha: number): string {
  const { r, g, b } = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function backgroundFromAccent(accent: string): string {
  return mixHex("#101615", accent, 0.18);
}

export function secondaryFromAccent(accent: string): string {
  return mixHex(accent, "#ffffff", 0.38);
}

// Keep custom colors legible against both light and dark scenes.
export function readableTint(color: string, lightBackground = false) {
  const { r, g, b } = hexToRgb(color);
  const linear = (v: number) => Math.pow(v / 255, 2.2);
  const luminance = 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
  if (lightBackground) {
    return mixHex(color, "#100f19", Math.max(0.3, 1 - Math.sqrt(0.052 / Math.max(luminance, 0.001))));
  }
  return mixHex(color, "#ffffff", Math.max(0, 0.78 - Math.sqrt(luminance) * 0.9));
}
