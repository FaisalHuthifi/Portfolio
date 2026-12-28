import { achievementTexts, splitLines, splitSkills } from "./draft";
import { t } from "./i18n";
import type { CareerMomentId, Lang, SceneId, WrappedDraft } from "./types";

function langOf(draft: WrappedDraft): Lang {
  return draft.videoLang === "ar" ? "ar" : "en";
}

export function namedProjects(draft: WrappedDraft) {
  return draft.projects.filter((project) => project.name.trim());
}

export function namedJobs(draft: WrappedDraft) {
  if (draft.workPath && draft.workPath !== "employed") return [];
  return draft.jobs.filter((job) => job.company.trim() || job.title.trim());
}

function normalizeKey(value: string) {
  return value.trim().replace(/\s+/g, " ").toLocaleLowerCase();
}

function uniqueTexts(values: string[]) {
  const seen = new Set<string>();
  const items: string[] = [];
  for (const value of values) {
    const text = value.trim();
    if (!text) continue;
    const key = normalizeKey(text);
    if (seen.has(key)) continue;
    seen.add(key);
    items.push(text);
  }
  return items;
}

export function skillItems(draft: WrappedDraft) {
  return uniqueTexts([
    ...splitSkills(draft.skillsLearned),
    ...splitSkills(draft.technicalSkills),
    ...splitSkills(draft.softSkills),
    ...namedJobs(draft).flatMap((job) => splitSkills(job.skillsGained ?? "")),
  ]);
}

export function certificationItems(draft: WrappedDraft) {
  return uniqueTexts(splitSkills(draft.certifications));
}

export function courseItems(draft: WrappedDraft) {
  return uniqueTexts(splitSkills(draft.courses));
}

// Compare complete titles, allowing completion verbs and a provider acronym.
// Keep the original wording and counts in the draft and summary.
function credentialKey(text: string) {
  return normalizeKey(text.normalize("NFKC"))
    .replace(/[.!،。]+$/u, "")
    .replace(/^(?:(?:i )?(?:finished|completed|earned|graduated from)|أنهيت|أكملت|تخرجت من|حصلت على)\s+/u, "")
    .replace(/^(?:the |a |دورة |شهادة )/u, "")
    .replace(/\s+(?:course|certificate|certification)$/u, "")
    .trim();
}

export function credentialItems(draft: WrappedDraft) {
  const wins = achievementItems(draft);
  const matches = wins.map(win => ({
    key: credentialKey(win),
    course: /\bcourse\b|دورة/i.test(win),
    certificate: /\bcertificat(e|ion)\b|شهادة/i.test(win),
    graduation: /^[Gg]raduated from [A-Z]{2,8} /.test(win)
      ? credentialKey(win.replace(/^graduated from [A-Z]{2,8} /i, ""))
      : "",
  }));
  return [
    ...certificationItems(draft).map((text) => ({ text, kind: "certification" as const })),
    ...courseItems(draft).map((text) => ({ text, kind: "academic" as const })),
  ].filter(({ text, kind }) => {
    const key = credentialKey(text);
    if (!key) return true;
    return !matches.some(win => {
      if (kind === "academic" ? win.certificate && !win.course : win.course) return false;
      return win.key === key || (key.endsWith(" bootcamp") && win.graduation === key);
    });
  });
}

export function achievementItems(draft: WrappedDraft) {
  return uniqueTexts([
    ...splitLines(draft.milestones),
    ...splitLines(draft.accomplishments),
    ...achievementTexts(draft),
    ...splitLines(draft.freelanceAchievements),
    ...splitLines(draft.educationMilestones),
    ...namedJobs(draft).flatMap((job) => [...splitLines(job.achievements), ...splitLines(job.milestones)]),
  ]);
}

export type AheadKind = "goal" | "learn" | "build" | "heading";

export type AheadGoal = {
  category: string;
  answer: string;
  kind: AheadKind;
};

export function aheadItems(draft: WrappedDraft): AheadGoal[] {
  const lang = langOf(draft);
  return [
    { category: t(lang, "catGoal"), answer: draft.goals.trim(), kind: "goal" as const },
    { category: t(lang, "catLearn"), answer: draft.skillsToDevelop.trim(), kind: "learn" as const },
    { category: t(lang, "catBuild"), answer: draft.projectsToBuild.trim(), kind: "build" as const },
    { category: t(lang, "catHeading"), answer: draft.ambitions.trim(), kind: "heading" as const },
  ].filter((item) => item.answer);
}

export function monthlyProjectPlan(text: string) {
  const countMatch = text.match(/(\d+)\s*(projects?|مشاريع|مشروعاً|مشروع)/i);
  const mentionsMonths = /month|months|شهر|أشهر/i.test(text);
  if (!countMatch || !mentionsMonths) return null;
  const count = Number(countMatch[1]);
  return count >= 2 && count <= 12 ? count : null;
}

export type AchievementKind = "certification" | "award" | "academic" | "milestone";

export function classifyAchievement(text: string): AchievementKind {
  const value = text.toLowerCase();
  if (/(award|winner|prize|جائزة|فائز)/i.test(value)) return "award";
  if (/(certif|certified|credential|practitioner|شهادة|معتمد)/i.test(value)) return "certification";
  if (/(graduat|bootcamp|degree|academic|course|تخرج|معسكر|درجة|دورة)/i.test(value)) return "academic";
  return "milestone";
}

export function classifiedAchievements(draft: WrappedDraft) {
  return achievementItems(draft).map((text) => ({ text, kind: classifyAchievement(text) }));
}

export type ProjectKind = "mobile" | "cloud" | "automation" | "web" | "ai" | "general";

export function projectKind(project: {
  name: string;
  description: string;
  technologies: string;
}): ProjectKind {
  const haystack = `${project.name} ${project.description} ${project.technologies}`.toLowerCase();
  if (/(react native|flutter|\bios\b|android|mobile|swift|kotlin|هاتف|جوال)/i.test(haystack)) return "mobile";
  if (/(n8n|zapier|workflow|automat|أتمت)/i.test(haystack)) return "automation";
  if (/(aws|azure|gcp|cloud|docker|kubernetes|devops|server|سحاب)/i.test(haystack)) return "cloud";
  if (/(openai|llm|machine learning|neural|gpt|\bai\b|ذكاء)/i.test(haystack)) return "ai";
  if (/(\breact\b|\bvue\b|next\.js|\bweb\b|website|frontend|موقع|واجهة)/i.test(haystack)) return "web";
  return "general";
}

export function hasMoment(draft: WrappedDraft, id: CareerMomentId) {
  return draft.careerMoments.includes(id);
}

export function isEarlyCareer(draft: WrappedDraft) {
  return (
    namedJobs(draft).length === 0 &&
    (draft.workPath === "student" ||
      hasMoment(draft, "seekingFirstJob") ||
      hasMoment(draft, "startedJourney") ||
      Boolean(draft.graduation.trim()) ||
      Boolean(draft.educationMilestones.trim()) ||
      splitSkills(draft.courses).length > 0)
  );
}

export function storyStats(draft: WrappedDraft) {
  const lang = langOf(draft);
  return [
    { label: t(lang, "projectsCompleted"), value: namedProjects(draft).length, kind: "projects" as const },
    { label: t(lang, "rolesHeld"), value: namedJobs(draft).length, kind: "roles" as const },
    { label: t(lang, "skillsDeveloped"), value: skillItems(draft).length, kind: "skills" as const },
    { label: t(lang, "certsEarned"), value: certificationItems(draft).length, kind: "certs" as const },
    { label: t(lang, "coursesCompleted"), value: courseItems(draft).length, kind: "courses" as const },
  ].filter((stat) => stat.value > 0);
}

export function journeyLines(draft: WrappedDraft): string[] {
  const lang = langOf(draft);
  const jobs = namedJobs(draft);
  const projects = namedProjects(draft);
  const skills = skillItems(draft);
  const credentials = certificationItems(draft);
  const lines: string[] = [];

  if (jobs[0]) {
    const company = jobs[0].company.trim();
    const title = jobs[0].title.trim() || draft.title.trim();
    if (company && title) lines.push(t(lang, "grewAs", { title, company }));
    else if (company) lines.push(company);
    else if (title) lines.push(title);
    if (jobs[0].milestones.trim()) {
      lines.push(splitLines(jobs[0].milestones)[0] ?? jobs[0].milestones.trim());
    }
    if (jobs[0].responsibilities.trim()) {
      lines.push(splitLines(jobs[0].responsibilities)[0] ?? jobs[0].responsibilities.trim());
    }
  } else if (draft.title.trim()) {
    lines.push(draft.title.trim());
  }

  if (draft.graduation.trim()) {
    lines.push(draft.graduation.trim());
  } else if (draft.educationMilestones.trim()) {
    lines.push(splitLines(draft.educationMilestones)[0] ?? draft.educationMilestones.trim());
  }

  if (draft.workPath === "freelance") {
    const freelanceBits = [
      ...splitLines(draft.freelanceProjects),
      draft.freelanceClients.trim(),
      ...splitLines(draft.freelanceAchievements),
    ].filter(Boolean);
    if (freelanceBits[0]) lines.push(freelanceBits[0]);
  }

  if (projects.length) {
    lines.push(
      projects.length === 1
        ? t(lang, "builtProjects", { count: projects.length })
        : t(lang, "builtProjectsPlural", { count: projects.length })
    );
  }

  if (credentials.length) {
    lines.push(
      credentials.length === 1
        ? t(lang, "earnedCerts", { count: credentials.length })
        : t(lang, "earnedCertsPlural", { count: credentials.length })
    );
  }

  if (courseItems(draft).length) {
    lines.push(
      courseItems(draft).length === 1
        ? t(lang, "completedCourses", { count: courseItems(draft).length })
        : t(lang, "completedCoursesPlural", { count: courseItems(draft).length })
    );
  }

  if (skills.length && lines.length < 4) {
    lines.push(t(lang, "strengthened", { skills: skills.slice(0, 3).join(lang === "ar" ? "، " : ", ") }));
  }

  return lines.length ? lines : [draft.name.trim() || t(lang, "yourStory")];
}

export type ExperienceCard = {
  kicker: string;
  title: string;
  lines: string[];
};

export function experienceCards(draft: WrappedDraft): ExperienceCard[] {
  const lang = langOf(draft);
  const jobs = namedJobs(draft);
  if (jobs.length) {
    return jobs.map((job, index) => ({
      kicker:
        jobs.length > 1
          ? t(lang, "roleKicker", { n: String(index + 1).padStart(2, "0") })
          : t(lang, "thisYearRole"),
      title: job.title.trim() || job.company.trim(),
      lines: [
        job.title.trim() ? job.company.trim() : "",
        job.startDate.trim()
          ? t(lang, "started", { date: job.startDate.trim() })
          : job.startedThisYear
          ? t(lang, "startedThisYear")
          : "",

        ...splitLines(job.responsibilities),
      ].filter(Boolean),
    }));
  }

  if (draft.workPath === "freelance") {
    const projects = splitLines(draft.freelanceProjects);

    return [
      ...projects.map((title, index) => ({
        kicker: t(lang, "storyProjects"),
        title,
        lines: index === 0 && draft.freelanceClients.trim() ? [draft.freelanceClients.trim()] : [],
      })),
      ...(draft.freelanceClients.trim() && !projects.length
        ? [{ kicker: t(lang, "freelanceWork"), title: draft.freelanceClients.trim(), lines: [] }]
        : []),
    ].filter((card) => card.title);
  }

  if (draft.workPath === "student") {
    const prep = splitLines(draft.careerPrep);
    return [
      ...(draft.graduation.trim()
        ? [{ kicker: t(lang, "kindAcademic"), title: draft.graduation.trim(), lines: [] }]
        : []),

      ...prep.map((title) => ({ kicker: t(lang, "studyPath"), title, lines: [] })),
    ].filter((card) => card.title);
  }

  return [draft.graduation.trim(), ...splitLines(draft.careerPrep), ...splitLines(draft.experiences)]
    .filter(Boolean)
    .map((line, index) => ({
      kicker: index === 0 ? t(lang, "thisYear") : t(lang, "highlight"),
      title: line,
      lines: [],
    }));
}

export function experienceHeadline(draft: WrappedDraft) {
  const lang = langOf(draft);
  if (namedJobs(draft).length) return t(lang, "storyAtWork");
  if (draft.workPath === "student" || isEarlyCareer(draft)) return t(lang, "storyGrew");
  return t(lang, "storyJourney");
}

export function experienceLines(draft: WrappedDraft): string[] {
  const lang = langOf(draft);
  const jobs = namedJobs(draft);
  if (jobs.length) {
    return jobs.flatMap((job) => {
      const heading = [job.title.trim(), job.company.trim()].filter(Boolean).join(" · ");
      const detail = [
        job.startDate.trim()
          ? t(lang, "started", { date: job.startDate.trim() })
          : job.startedThisYear
          ? t(lang, "startedThisYear")
          : "",
        ...splitLines(job.milestones),
        ...splitLines(job.achievements),
        ...splitLines(job.responsibilities),
        ...splitLines(job.skillsGained ?? ""),
      ].filter(Boolean);
      return [heading, ...detail].filter(Boolean);
    });
  }

  const lines = [
    draft.graduation.trim(),
    ...splitLines(draft.educationMilestones),
    ...courseItems(draft).map((course) => t(lang, "training", { course })),
    ...splitLines(draft.careerPrep),
    ...splitLines(draft.freelanceProjects),
    draft.freelanceClients.trim()
      ? t(lang, "freelanceClientsLine", { clients: draft.freelanceClients.trim() })
      : "",
    ...splitLines(draft.freelanceAchievements),
    ...splitLines(draft.experiences),
  ].filter(Boolean);

  return lines.length ? lines : journeyLines(draft);
}

export function activeSceneIds(draft: WrappedDraft): SceneId[] {
  const scenes: SceneId[] = ["opening"];
  if (storyStats(draft).length) scenes.push("journey");
  if (experienceCards(draft).length) scenes.push("experience");
  if (namedProjects(draft).length) scenes.push("projects");
  if (achievementItems(draft).length) scenes.push("achievements");
  if (skillItems(draft).length) scenes.push("skills");
  if (credentialItems(draft).length) scenes.push("certifications");
  if (aheadItems(draft).length) scenes.push("ahead");
  scenes.push("closing");
  return scenes;
}
