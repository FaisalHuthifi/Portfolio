import { splitSkills, splitLines } from "./draft";
import { t } from "./i18n";
import {
  canvasSize,
  createMeasureContext,
  fontStack,
  safeArea,
  setCanvasFont,
  videoLang,
  wrapText,
} from "./layout";
import {
  aheadItems,
  classifiedAchievements,
  credentialItems,
  experienceCards,
  namedProjects,
  projectKind,
  skillItems,
  storyStats,
} from "./story";
import type { SceneId, WrappedDraft, WrappedTheme } from "./types";

export type Art =
  | "portrait"
  | "folder"
  | "book"
  | "seal"
  | "medal"
  | "spark"
  | "path"
  | "desk"
  | "nodes"
  | "sun"
  | "calendar";
type Role = "title" | "body" | "badge" | "year" | "label";
type Row = { role: Role; size: number; height: number; parts: { text: string; width: number }[] };
export type Composition = {
  art: Art;
  rows: Row[];
  label: string;
  projectId?: string;
  symbol?: string;
  index: number;
  stats?: ReturnType<typeof storyStats>;
};
export const rowWeight = (role: Role) => (role === "body" ? 500 : 700);
export const rowFont = (role: Role) => (role === "title" || role === "year" ? "display" : "body");

function milestone(text: string, kind: string): Art {
  if (/marathon|ماراثون/i.test(text) || kind === "award") return "medal";
  if (/bootcamp|معسكر/i.test(text) || kind === "certification") return "seal";
  if (/stud(y|ies)|دراس|تعلم/i.test(text) || kind === "academic") return "book";
  return "spark";
}
function goal(text: string, kind: string): Art {
  if (/monthly|each month|every month|شهري|كل شهر/i.test(text)) return "calendar";
  if (kind === "learn" || /study|learn|educat|تعلم|دراس/i.test(text)) return "book";
  if (kind === "build" || /project|مشروع/i.test(text)) return "folder";
  if (/career|business|مهني|عمل/i.test(text)) return "path";
  return "sun";
}

// Wrap once at the same logical resolution used for both preview and encoding.
export function compose(d: WrappedDraft, theme: WrappedTheme) {
  const lang = videoLang(d),
    rtl = lang === "ar",
    size = canvasSize(theme.format);
  const area = safeArea(size.width, size.height, rtl),
    ctx = createMeasureContext(size.width, size.height);
  const width = area.portrait ? area.contentWidth : 900;
  const limit = area.portrait ? 850 : 745;
  const pages = new Map<SceneId, Composition[]>();
  const next = String(Number(d.year) + 1);
  function add(
    id: SceneId,
    art: Art,
    label: string,
    blocks: [Role, string | string[], number][],
    extra: Partial<Composition> = {}
  ) {
    const group = pages.get(id) ?? [];
    pages.set(id, group);
    const custom = theme.sceneText[id]?.trim();
    const rows: Row[] = [];
    if (custom && !["opening", "closing", "journey", "ahead"].includes(id)) blocks.unshift(["label", custom, 42]);
    for (const [role, value, max] of blocks) {
      let fontSize = max;
      const font = fontStack(theme, d, rowFont(role));
      const measure = (text: string) => ctx?.measureText(text).width ?? text.length * fontSize * 0.55;
      const wrap = (text: string) =>
        ctx ? wrapText(ctx, text, width - (role === "badge" ? 92 : 12)) : [text];
      const set = () => ctx && setCanvasFont(ctx, rowWeight(role), fontSize, font);
      set();
      if (typeof value === "string") {
        if (!value.trim()) continue;
        while (fontSize > 56 && wrap(value).length > (role === "year" ? 1 : 3)) {
          fontSize -= 4;
          set();
        }
        const lines = splitLines(value).flatMap(wrap);
        for (const text of lines)
          rows.push({
            role,
            size: fontSize,
            height: fontSize * (rtl ? 1.56 : 1.24) + 8,
            parts: [{ text, width: measure(text) }],
          });
      } else {
        let row: Row | undefined;
        for (const item of value)
          for (const text of wrap(item)) {
            const w = measure(text) + 76;
            if (!row || row.parts.reduce((a, b) => a + b.width + 18, 0) + w > width) {
              row = { role, size: fontSize, height: fontSize * (rtl ? 1.6 : 1.35) + 56, parts: [] };
              rows.push(row);
            }
            row.parts.push({ text, width: w });
          }
      }
    }
    let used = 0,
      page: Composition | undefined;
    for (const row of rows) {
      if (!page || used + row.height > limit) {
        page = { art, label: custom ? "" : label, index: group.length, rows: [], ...extra };
        group.push(page);
        used = 0;
      }
      page.rows.push(row);
      used += row.height;
    }
  }
  const name = d.name.trim() || t(lang, "yourStory");
  add("opening", "portrait", "", [
    ["title", name, 106],
    ["body", d.title, 48],
    ["year", [d.year, theme.sceneText.opening?.trim() || t(lang, "openingKicker")].join("  "), 76],
  ]);
  const stats = storyStats(d);
  const headline = theme.sceneText.journey?.trim();
  const summary = rtl ? "عامي بالأرقام" : "My year in numbers";
  if (ctx) setCanvasFont(ctx, 700, 76, fontStack(theme, d, "display"));
  const separate =
    headline && ctx && (ctx.measureText(headline).width > width - 12 || headline.includes("\n"));
  if (separate && stats.length) add("journey", "nodes", "", [["title", headline, 84]]);
  for (let i = 0; i < stats.length; i += 2)
    add("journey", "nodes", "", [["title", separate ? summary : headline || summary, 76]], {
      stats: stats.slice(i, i + 2),
    });
  for (const card of experienceCards(d))
    add(
      "experience",
      d.workPath === "student"
        ? "book"
        : d.workPath === "freelance"
        ? "folder"
        : d.workPath === "employed"
        ? "desk"
        : "path",
      t(lang, "experienceKicker"),
      [
        ["title", card.title, 88],
        ["body", card.lines.join("\n"), 44],
      ]
    );
  namedProjects(d).forEach((p, index) => {
    const text = p.name + " " + p.description;
    const symbol = /photo|تصوير/i.test(text)
      ? "photo"
      : /design|artwork|تصميم/i.test(text)
      ? "design"
      : /campaign|marketing|تسويق/i.test(text)
      ? "campaign"
      : projectKind(p);
    add(
      "projects",
      "folder",
      t(lang, "projectKicker", { n: String(index + 1).padStart(2, "0") }),
      [
        ["title", p.name, 92],
        ["body", p.description, 44],
        ["badge", splitSkills(p.technologies), 34],
      ],
      { symbol, projectId: p.id, index }
    );
  });
  for (const a of classifiedAchievements(d))
    add("achievements", milestone(a.text, a.kind), t(lang, "achievementsKicker"), [["title", a.text, 92]]);
  for (const c of credentialItems(d))
    add(
      "certifications",
      c.kind === "academic" ? "book" : "seal",
      t(lang, c.kind === "academic" ? "kindCourse" : "kindCert"),
      [["title", c.text, 84]]
    );
  const skills = skillItems(d);
  for (let i = 0; i < skills.length; i += 8) {
    const chunk = skills.slice(i, i + 8);
    add("skills", "nodes", t(lang, "skillsKicker"), [["badge", chunk, chunk.length <= 3 ? 64 : 46]]);
  }
  const goals = aheadItems(d).flatMap(item =>
    splitLines(item.answer).map(answer => ({ ...item, answer }))
  );
  const yearInCopy = goals.some(({answer}) => answer.replace(/[٠-٩]/g, n => String("٠١٢٣٤٥٦٧٨٩".indexOf(n))).includes(next));
  goals.forEach(({answer, category, kind}, index) => {
    const first = index === 0;
    const heading = first && theme.sceneText.ahead?.trim()
      ? theme.sceneText.ahead.trim()
      : first && !yearInCopy
        ? t(lang, "aheadKicker") + "  " + next
        : goals[index - 1]?.kind === kind ? "" : category;
    add("ahead", goal(answer, kind), "", [
      ["year", heading, 72],
      ["title", answer, 82],
    ]);
  });
  add("closing", "portrait", "", [
    ["year", next, 144],
    ["title", name, 88],
    [
      "body",
      theme.sceneText.closing?.trim() ||
        d.futureMessage.trim() ||
        (rtl ? "إلى لقاء قريب." : "Until next year."),
      48,
    ],
  ]);
  return pages;
}
