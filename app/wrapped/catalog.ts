import type {
  AnimationStyle,
  BackgroundVisual,
  WrappedStyleId,
  WrappedTheme,
} from "./types";
import { backgroundFromAccent, secondaryFromAccent } from "./color";
import { DEFAULT_SCENE_ORDER } from "./types";

export type StylePreset = {
  id: WrappedStyleId;
  name: string;
  blurb: string;
  accent: string;
  secondary: string;
  background: string;
  text: string;
  muted: string;
  fontDisplay: string;
  fontBody: string;
  animation: AnimationStyle;
  backgroundVisual: BackgroundVisual;
};

export const STYLE_PRESETS: StylePreset[] = [
  {
    id: "spotify",
    name: "Colorful energy",
    blurb: "Bold color, fast type, and a Wrapped-like pulse.",
    accent: "#1ed760",
    secondary: "#ff4d8d",
    background: "#101014",
    text: "#ffffff",
    muted: "#c8c8d0",
    fontDisplay: "Outfit",
    fontBody: "DM Sans",
    animation: "kinetic",
    backgroundVisual: "glow",
  },
  {
    id: "futuristic",
    name: "Futuristic tech",
    blurb: "Cyan light, sharp grids, and a clean technical tone.",
    accent: "#3ee0ff",
    secondary: "#8b7cff",
    background: "#050814",
    text: "#eef7ff",
    muted: "#9bb0c7",
    fontDisplay: "Outfit",
    fontBody: "DM Sans",
    animation: "slide",
    backgroundVisual: "grid",
  },
  {
    id: "minimal",
    name: "Minimal professional",
    blurb: "Quiet contrast, generous space, and precise type.",
    accent: "#8FAE9F",
    secondary: "#83E4BD",
    background: "#101615",
    text: "#F4F1E8",
    muted: "#C5D0C8",
    fontDisplay: "Playfair Display",
    fontBody: "DM Sans",
    animation: "fade",
    backgroundVisual: "gradient",
  },
  {
    id: "cinematic",
    name: "Cinematic elegant",
    blurb: "Warm gold, deep shadow, and slower dramatic reveals.",
    accent: "#d4b483",
    secondary: "#8c3a3a",
    background: "#0a0908",
    text: "#f6efe4",
    muted: "#cbbba6",
    fontDisplay: "Cinzel",
    fontBody: "Playfair Display",
    animation: "rise",
    backgroundVisual: "grain",
  },
  {
    id: "playful",
    name: "Creative playful",
    blurb: "Bright shapes, lively color, and a lighter rhythm.",
    accent: "#ff7a59",
    secondary: "#ffd166",
    background: "#1a1030",
    text: "#fff7ef",
    muted: "#e4d4ff",
    fontDisplay: "Outfit",
    fontBody: "DM Sans",
    animation: "kinetic",
    backgroundVisual: "particles",
  },
];

export const FONT_OPTIONS = [
  "Playfair Display",
  "DM Sans",
  "Outfit",
  "Cinzel",
  "Cairo",
  "Noto Naskh Arabic",
] as const;

export const LIBRARY_TRACKS = [
  { id: "happyness", name: "Happyness", en: "Gentle guitar and warm strings", ar: "غيتار هادئ ووتريات دافئة" },
  { id: "superman", name: "Superman · Your Choices, Your Actions", en: "David Fleming · A slow orchestral build", ar: "ديفيد فليمنغ · تصاعد أوركسترالي هادئ" },
  { id: "winner", name: "The Winner Is", en: "Bright guitar, piano and strings", ar: "غيتار وبيانو ووتريات مبهجة" },
  { id: "communicate", name: "Learning to Communicate", en: "Daniel Pemberton · Short rhythmic edit", ar: "دانيال بيمبرتون · مقطع إيقاعي قصير" },
] as const;

export function libraryTrackUrl(id: string) {
  const track = LIBRARY_TRACKS.find(item => item.id === id) ?? LIBRARY_TRACKS[0];
  return `${import.meta.env.BASE_URL}wrapped-audio/${track.id}.mp3`;
}
export function themeFromStyle(styleId: WrappedStyleId): WrappedTheme {
  const preset = STYLE_PRESETS.find((style) => style.id === styleId) ?? STYLE_PRESETS[2];
  return applyAccent(
    {
      styleId: preset.id,
      accent: preset.accent,
      secondary: preset.secondary,
      background: preset.background,
      text: preset.text,
      muted: preset.muted,
      fontDisplay: preset.fontDisplay,
      fontBody: preset.fontBody,
      format: "9:16",
      animation: preset.animation,
      backgroundVisual: preset.backgroundVisual,
      sceneOrder: [...DEFAULT_SCENE_ORDER],
      sceneText: {},
    },
    preset.accent,
  );
}

export function applyAccent(theme: WrappedTheme, accent: string): WrappedTheme {
  return {
    ...theme,
    accent,
    secondary: secondaryFromAccent(accent),
    background: backgroundFromAccent(accent),
  };
}
