import type { AchievementEntry, EmploymentExperience, WorkPath, WrappedDraft, WrappedProject } from "./types";

export function createProject(): WrappedProject {
  return {
    id: crypto.randomUUID(),
    name: "",
    description: "",
    technologies: "",
    url: "",
    mediaUrl: "",
    mediaKind: "",
  };
}

export function createJob(): EmploymentExperience {
  return {
    id: crypto.randomUUID(),
    company: "",
    title: "",
    startDate: "",
    startedThisYear: false,
    current: true,
    achievements: "",
    responsibilities: "",
    skillsGained: "",
    milestones: "",
  };
}

export function createAchievement(text = ""): AchievementEntry {
  return {
    id: crypto.randomUUID(),
    text,
  };
}

export function createDraft(): WrappedDraft {
  return {
    uiLang: "en",
    inputLang: "en",
    videoLang: "en",
    name: "",
    title: "",
    year: String(new Date().getFullYear()),
    photoUrl: "",
    careerMoments: [],
    workPath: "",
    graduation: "",
    jobs: [],
    projects: [],
    achievementEntries: [],
    freelanceProjects: "",
    freelanceClients: "",
    freelanceAchievements: "",
    educationMilestones: "",
    careerPrep: "",
    milestones: "",
    accomplishments: "",
    experiences: "",
    highlights: "",
    skillsLearned: "",
    technicalSkills: "",
    softSkills: "",
    certifications: "",
    courses: "",
    goals: "",
    skillsToDevelop: "",
    projectsToBuild: "",
    ambitions: "",
    futureMessage: "",
  };
}

export function splitLines(value: string): string[] {
  return value
    .split(/\n/)
    .map((item) => item.trim())
    .filter(Boolean);
}

export function splitSkills(value: string): string[] {
  return value
    .split(/\n|,|،/)
    .map((item) => item.trim())
    .filter(Boolean);
}

export function achievementTexts(draft: Pick<WrappedDraft, "achievementEntries" | "highlights">) {
  const fromEntries = (draft.achievementEntries ?? []).map((entry) => entry.text.trim()).filter(Boolean);
  return fromEntries.length ? fromEntries : splitLines(draft.highlights);
}

export function syncHighlights(entries: AchievementEntry[]) {
  return entries
    .map((entry) => entry.text.trim())
    .filter(Boolean)
    .join("\n");
}

const TEXT_KEY = "career-wrapped-draft";

function restoreJobs(jobs: EmploymentExperience[] | undefined) {
  const source = jobs ?? [];
  return source.map((job) => ({
    ...createJob(),
    ...job,
    startedThisYear: Boolean(job.startedThisYear),
    skillsGained: job.skillsGained ?? "",
  }));
}

function restoreAchievements(parsed: Partial<WrappedDraft>) {
  if (parsed.achievementEntries?.some((entry) => entry.text?.trim())) {
    return parsed.achievementEntries.map((entry) => ({
      ...createAchievement(),
      ...entry,
      text: entry.text ?? "",
    }));
  }
  const fromHighlights = splitLines(parsed.highlights ?? "");
  return fromHighlights.map((text) => createAchievement(text));
}

function restoreWorkPath(value: unknown): WorkPath {
  return value === "employed" || value === "freelance" || value === "student" || value === "skip" ? value : "";
}

export function loadDraft(): WrappedDraft {
  try {
    const raw = sessionStorage.getItem(TEXT_KEY);
    if (!raw) return createDraft();
    const parsed = JSON.parse(raw) as Partial<WrappedDraft>;
    const achievementEntries = restoreAchievements(parsed);
    return {
      ...createDraft(),
      ...parsed,
      uiLang: parsed.uiLang === "ar" ? "ar" : "en",
      inputLang: parsed.inputLang === "ar" ? "ar" : "en",
      videoLang: parsed.videoLang === "ar" ? "ar" : "en",
      careerMoments: parsed.careerMoments ?? [],
      workPath: restoreWorkPath(parsed.workPath),
      jobs: restoreJobs(parsed.jobs),
      projects: (parsed.projects ?? []).map((project) => ({ ...createProject(), ...project })),
      achievementEntries,
      highlights: parsed.highlights?.trim() ? parsed.highlights : syncHighlights(achievementEntries),
      freelanceProjects: parsed.freelanceProjects ?? "",
      freelanceClients: parsed.freelanceClients ?? "",
      freelanceAchievements: parsed.freelanceAchievements ?? "",
      educationMilestones: parsed.educationMilestones ?? "",
      careerPrep: parsed.careerPrep ?? "",
    };
  } catch {
    return createDraft();
  }
}

export function saveDraft(draft: WrappedDraft) {
  try {
    const serializable: WrappedDraft = {
      ...draft,
      photoUrl: draft.photoUrl.startsWith("blob:") ? "" : draft.photoUrl,
      projects: draft.projects.map((project) => ({
        ...project,
        mediaUrl: project.mediaUrl.startsWith("blob:") ? "" : project.mediaUrl,
        mediaKind: project.mediaUrl.startsWith("blob:") ? "" : project.mediaKind,
      })),
    };
    sessionStorage.setItem(TEXT_KEY, JSON.stringify(serializable));
    return true;
  } catch {
    return false;
  }
}

export function clearDraft() {
  try {
    sessionStorage.removeItem(TEXT_KEY);
    sessionStorage.removeItem(FLOW_KEY);
  } catch {
    // Ignore private-mode failures.
  }
}

export function hasMeaningfulDraft(draft: WrappedDraft) {
  return Boolean(
    draft.name.trim() ||
      draft.title.trim() ||
      draft.photoUrl ||
      draft.workPath ||
      draft.technicalSkills.trim() ||
      draft.softSkills.trim() ||
      draft.certifications.trim() ||
      draft.courses.trim() ||
      draft.goals.trim() ||
      draft.projects.some((project) => project.name.trim()) ||
      draft.jobs.some((job) => job.company.trim() || job.title.trim()) ||
      draft.achievementEntries.some((entry) => entry.text.trim()) ||
      draft.freelanceProjects.trim() ||
      draft.educationMilestones.trim() ||
      draft.careerPrep.trim() ||
      draft.careerMoments.length ||
      [draft.graduation, draft.freelanceClients, draft.freelanceAchievements, draft.experiences,
        draft.skillsLearned, draft.skillsToDevelop, draft.projectsToBuild, draft.ambitions,
        draft.futureMessage, draft.milestones, draft.accomplishments].some((text) => text.trim()),
  );
}

const FLOW_KEY = "career-wrapped-flow";

export type FlowPhase = "welcome" | "form" | "summary" | "translate" | "style" | "sound" | "studio";

export type FlowCursor = {
  questionId: string;
  completed: string[];
  skipped: string[];
  returnToSummary: boolean;
  backgroundChoice: string;
  phase: FlowPhase;
  pendingAchievement?: string;
  pendingSkill?: string;
  skillGroup?: "technicalSkills" | "softSkills" | "skillsLearned";
  translations?: Record<string, { original: string; text: string }>;
  translationKey?: string;
  editor: {
    kind: "" | "achievement" | "project" | "job" | "cert" | "course";
    id: string;
    isNew: boolean;
    text?: string;
    original?: WrappedProject | EmploymentExperience;
  };
};

export function createFlowCursor(): FlowCursor {
  return {
    questionId: "name",
    completed: [],
    skipped: [],
    returnToSummary: false,
    backgroundChoice: "",
    phase: "welcome",
    editor: { kind: "", id: "", isNew: false },
  };
}

export function loadFlowCursor(): FlowCursor {
  try {
    const raw = sessionStorage.getItem(FLOW_KEY);
    if (!raw) return createFlowCursor();
    const parsed = JSON.parse(raw) as Partial<FlowCursor>;
    return {
      ...createFlowCursor(),
      ...parsed,
      completed: parsed.completed ?? [],
      skipped: parsed.skipped ?? [],
      editor: { ...createFlowCursor().editor, ...(parsed.editor ?? {}) },
      phase:
        parsed.phase === "form" ||
        parsed.phase === "summary" ||
        parsed.phase === "translate" ||
        parsed.phase === "style" ||
        parsed.phase === "sound" ||
        parsed.phase === "studio"
          ? parsed.phase
          : "welcome",
    };
  } catch {
    return createFlowCursor();
  }
}

export function saveFlowCursor(cursor: FlowCursor) {
  try {
    sessionStorage.setItem(FLOW_KEY, JSON.stringify(cursor));
    return true;
  } catch {
    return false;
  }
}
