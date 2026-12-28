import { sceneLabel } from "./i18n";
import { compose, type Composition } from "./pages";
import { activeSceneIds } from "./story";
import type { SceneId, Timeline, TimelineScene, WrappedDraft, WrappedTheme } from "./types";

function readingTime(id: SceneId, frame: Composition, rtl: boolean) {
  const words = frame.rows
    .flatMap((r) => r.parts)
    .reduce((n, p) => n + Math.max(p.text.split(/\s+/).length, p.text.length / 8), 0);
  const floor = {
    opening: 4.7,
    closing: 4.6,
    journey: 3.6,
    projects: 5,
    skills: 4,
    experience: 4.3,
    achievements: 3.8,
    certifications: 3.8,
    ahead: 4.2,
  };
  const delay = id === "opening" ? 2.2 : id === "projects" ? 1.65 : 1.25;
  return Math.ceil(Math.max(floor[id], delay + words / (rtl ? 2.8 : 3.3)) * 30) / 30;
}
function orderedScenes(draft: WrappedDraft, theme: WrappedTheme): SceneId[] {
  const active = new Set(activeSceneIds(draft));
  const order = [...theme.sceneOrder];
  if (!order.includes("experience")) {
    const journeyIndex = Math.max(0, order.indexOf("journey"));
    order.splice(journeyIndex + 1, 0, "experience");
  }
  const filtered = order.filter((id) => active.has(id));
  for (const id of active) {
    if (!filtered.includes(id)) filtered.push(id);
  }
  return filtered;
}

export function buildTimeline(draft: WrappedDraft, theme: WrappedTheme): Timeline {
  const scenes: TimelineScene[] = [];
  let start = 0;
  const lang = draft.videoLang === "ar" ? "ar" : "en";

  const pages = compose(draft, theme);
  for (const id of orderedScenes(draft, theme)) {
    const group = pages.get(id) ?? [];
    const pageCount = group.length;
    group.forEach((composition, page) => {
      const duration = readingTime(id, composition, lang === "ar");
      scenes.push({
        composition,
        id,
        start,
        duration,
        page,
        pageCount,
        label: sceneLabel(lang, id) + (pageCount > 1 ? " " + (page + 1) + "/" + pageCount : ""),
      });
      start += duration;
    });
  }
  return { scenes, duration: start };
}

export function sceneAt(timeline: Timeline, time: number): TimelineScene {
  const clamped = Math.min(Math.max(time, 0), Math.max(timeline.duration - 0.001, 0));
  return (
    timeline.scenes.find((scene) => clamped >= scene.start && clamped < scene.start + scene.duration) ??
    timeline.scenes[timeline.scenes.length - 1]
  );
}
