import { splitSkills, type FlowCursor } from "./draft";
import type { CopyKey } from "./i18n";
import type { WorkPath, WrappedDraft } from "./types";

export type CategoryId =
  | "profile"
  | "background"
  | "achievements"
  | "projects"
  | "skills"
  | "credentials"
  | "experience"
  | "ahead";

export type QuestionInput =
  | "text"
  | "textarea"
  | "year"
  | "photo"
  | "choice"
  | "achievement"
  | "achievementReview"
  | "projectGate"
  | "projectReview"
  | "skills"
  | "credentialGate"
  | "credentialReview"
  | "jobReview"
  | "checks";

export type Question = {
  id: string;
  category: CategoryId;
  input: QuestionInput;
  optional: boolean;
  titleKey: CopyKey;
  helpKey?: CopyKey;
  exampleKey?: CopyKey;
  placeholderKey?: CopyKey;
  field?: string;
  entryId?: string;
};

export const CATEGORIES: CategoryId[] = [
  "profile",
  "background",
  "achievements",
  "projects",
  "skills",
  "credentials",
  "experience",
  "ahead",
];

export const BACKGROUND_CHOICES = [
  { id: "working", workPath: "employed", label: "pathWorking" },
  { id: "freelance", workPath: "freelance", label: "pathFreelance" },
  { id: "studying", workPath: "student", label: "pathStudying" },
  { id: "preparing", workPath: "skip", label: "pathPreparing" },
  { id: "learning", workPath: "skip", label: "pathLearning" },
  { id: "skip", workPath: "skip", label: "pathSkip" },
] as const satisfies readonly { id: string; workPath: WorkPath; label: CopyKey }[];

export const categoryKeys: Record<CategoryId, CopyKey> = {
  profile: "categoryProfile", background: "categoryBackground", achievements: "categoryAchievements",
  projects: "categoryProjects", skills: "categorySkills", credentials: "categoryCredentials",
  experience: "categoryWork", ahead: "categoryGoals",
};

export function firstName(name: string) {
  return name.trim().split(/\s+/).filter(Boolean)[0] ?? "";
}

export function namedAchievements(draft: WrappedDraft) {
  return draft.achievementEntries.filter((entry) => entry.text.trim());
}

export function namedProjectEntries(draft: WrappedDraft) {
  return draft.projects.filter((project) => project.name.trim());
}

export function namedJobEntries(draft: WrappedDraft) {
  return draft.jobs.filter((job) => job.company.trim() || job.title.trim());
}

export function skillTags(draft: WrappedDraft) {
  const seen = new Set<string>();
  const items: string[] = [];
  for (const value of [...splitSkills(draft.skillsLearned), ...splitSkills(draft.technicalSkills), ...splitSkills(draft.softSkills)]) {
    const key = normalizeTag(value);
    if (seen.has(key)) continue;
    seen.add(key);
    items.push(value);
  }
  return items;
}

export function normalizeTag(value: string) {
  return value.trim().replace(/\s+/g, " ").toLocaleLowerCase();
}

export function credentialList(value: string) {
  const seen = new Set<string>();
  return splitSkills(value).filter((item) => {
    const key = normalizeTag(item);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function question(
  id: string,
  category: CategoryId,
  input: QuestionInput,
  titleKey: CopyKey,
  optional = true,
  extra: Partial<Question> = {},
): Question {
  return { id, category, input, titleKey, optional, ...extra };
}

export function inferBackgroundChoice(draft: WrappedDraft, cursor: FlowCursor) {
  if (BACKGROUND_CHOICES.some((item) => item.id === cursor.backgroundChoice && item.workPath === draft.workPath)) return cursor.backgroundChoice;
  if (!draft.workPath && namedJobEntries(draft).length) return "working";
  if (draft.workPath === "employed") return "working";
  if (draft.workPath === "freelance") return "freelance";
  if (draft.workPath === "student") return "studying";
  if (draft.workPath === "skip") return "skip";
  return "";
}

// Only project the selected path into the summary, translation and video. Never
// remove the other paths from the editable session draft.
export function activeAnswers(draft: WrappedDraft, cursor: FlowCursor): WrappedDraft {
  const choice = inferBackgroundChoice(draft, cursor);
  const freelance = choice === "freelance";
  const student = choice === "studying";
  const exploring = choice === "preparing" || choice === "learning";
  const legacy = !cursor.backgroundChoice && !draft.workPath;
  const active: WrappedDraft = {
    ...draft,
    projects: namedProjectEntries(draft),
    jobs: choice === "working" ? namedJobEntries(draft) : [],
    freelanceProjects: freelance || legacy ? draft.freelanceProjects : "",
    freelanceClients: freelance || legacy ? draft.freelanceClients : "",
    freelanceAchievements: freelance || legacy ? draft.freelanceAchievements : "",
    graduation: student || legacy ? draft.graduation : "",
    educationMilestones: student || legacy ? draft.educationMilestones : "",
    careerPrep: student || legacy ? draft.careerPrep : exploring ? draft.learningNotes ?? "" : "",
    experiences: exploring || legacy ? draft.experiences : "",
    careerMoments: draft.careerMoments.filter((moment) => {
      if (legacy) return true;
      if (moment === "freelance") return freelance;
      if (moment === "startedJourney" || moment === "seekingFirstJob") return exploring || student;
      if (moment === "internship") return student || choice === "working";
      return choice === "working";
    }),
  };
  // In Stage 1 a work path alone enables an experience scene. A skipped
  // section must not produce an empty scene or a made-up role.
  if ((student || freelance) && ![active.graduation, active.educationMilestones, active.careerPrep,
    active.freelanceClients, active.freelanceProjects, active.freelanceAchievements].some((value) => value.trim())
    && !active.careerMoments.length && !(student && active.courses.trim())) {
    active.workPath = "skip";
  }
  return active;
}

export function buildQuestions(draft: WrappedDraft, cursor: FlowCursor): Question[] {
  const questions: Question[] = [
    question("name", "profile", "text", "qName", false, { helpKey: "qNameHelp", placeholderKey: "qNamePlaceholder", field: "name" }),
    question("year", "profile", "year", "qYear", false, { helpKey: "qYearHelp", field: "year" }),
    question("title", "profile", "text", "qTitle", true, { helpKey: "qTitleHelp", exampleKey: "qTitleExamples", placeholderKey: "qTitlePlaceholder", field: "title" }),
    question("photo", "profile", "photo", "qPhoto", true, { helpKey: "qPhotoHelp" }),
    question("background", "background", "choice", "qBackground", true, { helpKey: "qBackgroundHelp" }),
  ];

  const achievements = namedAchievements(draft);
  if (cursor.editor.kind === "achievement" || achievements.length === 0) {
    questions.push(
      question("achievement.ask", "achievements", "achievement", "qAchievement", true, {
        helpKey: "qAchievementHelp",
        exampleKey: "qAchievementExamples",
        placeholderKey: "qAchievementPlaceholder",
        entryId: cursor.editor.kind === "achievement" ? cursor.editor.id : achievements[0]?.id,
      }),
    );
  }
  if (achievements.length > 0 && cursor.editor.kind !== "achievement") {
    questions.push(question("achievement.review", "achievements", "achievementReview", "qAchievementReview", true, { helpKey: "qAchievementReviewHelp" }));
  }

  const projects = namedProjectEntries(draft);
  if (cursor.editor.kind === "project") {
    const id = cursor.editor.id;
    questions.push(
      question(`project.name:${id}`, "projects", "text", "qProjectName", false, { placeholderKey: "qProjectNamePlaceholder", field: "name", entryId: id }),
      question(`project.description:${id}`, "projects", "textarea", "qProjectDescription", true, { helpKey: "qProjectDescriptionHelp", placeholderKey: "qProjectDescriptionPlaceholder", field: "description", entryId: id }),
      question(`project.tools:${id}`, "projects", "text", "qProjectTools", true, { helpKey: "qProjectToolsHelp", exampleKey: "qProjectToolsExamples", placeholderKey: "qProjectToolsPlaceholder", field: "technologies", entryId: id }),
      question(`project.url:${id}`, "projects", "text", "qProjectLink", true, { placeholderKey: "projectUrl", field: "url", entryId: id }),
      question(`project.media:${id}`, "projects", "photo", "qProjectMedia", true, { helpKey: "qProjectMediaHelp", entryId: id }),
    );
  } else if (projects.length === 0) {
    questions.push(question("projects.ask", "projects", "projectGate", "qProjects", true, { helpKey: "qProjectsHelp" }));
  } else {
    questions.push(question("projects.review", "projects", "projectReview", "qProjectsReview", true));
  }

  questions.push(
    question("skills", "skills", "skills", "qSkills", true, { helpKey: "qSkillsHelp", placeholderKey: "qSkillsPlaceholder" }),
  );

  const certs = credentialList(draft.certifications);
  const courses = credentialList(draft.courses);
  if (cursor.editor.kind === "cert") {
    questions.push(question("cert.add", "credentials", "text", "qCertName", false, { placeholderKey: "qCertPlaceholder", entryId: cursor.editor.id }));
  } else if (cursor.editor.kind === "course") {
    questions.push(question("course.add", "credentials", "text", "qCourseName", false, { placeholderKey: "qCoursePlaceholder", entryId: cursor.editor.id }));
  } else if (certs.length === 0 && courses.length === 0) {
    questions.push(question("credentials.ask", "credentials", "credentialGate", "qCredentials", true, { helpKey: "qCredentialsHelp" }));
  } else {
    questions.push(question("credentials.review", "credentials", "credentialReview", "qCredentialsReview", true));
  }

  const choice = inferBackgroundChoice(draft, cursor);
  if (draft.workPath === "employed" || choice === "working") {
    const jobs = namedJobEntries(draft);
    if (cursor.editor.kind === "job") {
      const id = cursor.editor.id;
      questions.push(
        question(`job.company:${id}`, "experience", "text", "qJobCompany", true, { placeholderKey: "qJobCompanyPlaceholder", field: "company", entryId: id }),
        question(`job.title:${id}`, "experience", "text", "qJobTitle", true, { placeholderKey: "qJobTitlePlaceholder", field: "title", entryId: id }),
        question(`job.achievements:${id}`, "experience", "textarea", "qJobProud", true, { field: "achievements", entryId: id }),
        question(`job.responsibilities:${id}`, "experience", "textarea", "qJobResponsibilities", true, { field: "responsibilities", entryId: id }),
        question(`job.start:${id}`, "experience", "text", "qJobStart", true, { field: "startDate", entryId: id }),
        question(`job.flags:${id}`, "experience", "checks", "qJobFlags", true, { entryId: id }),
        question(`job.skills:${id}`, "experience", "text", "qJobSkills", true, { field: "skillsGained", entryId: id }),
        question(`job.milestones:${id}`, "experience", "textarea", "qJobMilestones", true, { field: "milestones", entryId: id }),
      );
    } else if (jobs.length === 0) {
      questions.push(question("jobs.start", "experience", "jobReview", "qJobsStart", true, { helpKey: "qJobsStartHelp" }));
    } else {
      questions.push(question("jobs.review", "experience", "jobReview", "qJobsReview", true));
    }
  } else if (draft.workPath === "freelance" || choice === "freelance") {
    questions.push(
      question("freelance.work", "experience", "textarea", "qFreelanceWork", true, { field: "freelanceProjects" }),
      question("freelance.clients", "experience", "text", "qFreelanceClients", true, { field: "freelanceClients" }),
      question("freelance.proud", "experience", "textarea", "qFreelanceProud", true, { field: "freelanceAchievements" }),
    );
  } else if (draft.workPath === "student" || choice === "studying") {
    questions.push(
      question("student.study", "experience", "text", "qStudentStudy", true, { field: "graduation" }),
      question("student.milestones", "experience", "textarea", "qStudentMilestones", true, { field: "educationMilestones" }),
      question("student.growth", "experience", "textarea", "qStudentGrowth", true, { field: "careerPrep" }),
    );
  } else if (choice === "preparing" || choice === "learning") {
    questions.push(
      question("preparing.working", "experience", "textarea", "qPreparingWork", true, { field: "experiences" }),
      question("preparing.learning", "experience", "textarea", "qPreparingLearning", true, { field: "learningNotes" }),
    );
  }

  questions.push(
    question("ahead.goals", "ahead", "textarea", "qAheadGoals", true, { helpKey: "qAheadHelp", field: "goals" }),
    question("ahead.learn", "ahead", "textarea", "qAheadLearn", true, { field: "skillsToDevelop" }),
    question("ahead.create", "ahead", "textarea", "qAheadCreate", true, { field: "projectsToBuild" }),
  );
  questions.push(question("ahead.ambitions", "ahead", "textarea", choice === "preparing" || choice === "learning" ? "qPreparingNext" : "qAheadAmbitions", true, { field: "ambitions" }));
  questions.push(question("ahead.message", "ahead", "textarea", "qAheadMessage", true, { field: "futureMessage" }));

  return questions;
}

export function findQuestion(questions: Question[], id: string) {
  return questions.find((question) => question.id === id) ?? questions[0];
}

export function nextQuestionId(questions: Question[], currentId: string) {
  const index = questions.findIndex((question) => question.id === currentId);
  return questions[Math.min(questions.length - 1, Math.max(0, index) + 1)]?.id ?? currentId;
}

export function previousQuestionId(questions: Question[], currentId: string) {
  const index = questions.findIndex((question) => question.id === currentId);
  return questions[Math.max(0, index - 1)]?.id ?? currentId;
}

export function nextCategoryId(questions: Question[], current: CategoryId) {
  const index = CATEGORIES.indexOf(current);
  for (let next = index + 1; next < CATEGORIES.length; next += 1) {
    if (questions.some((question) => question.category === CATEGORIES[next])) return CATEGORIES[next];
  }
  return null;
}

export function firstQuestionInCategory(questions: Question[], category: CategoryId) {
  const match = questions.find((question) => question.category === category);
  if (match) return match.id;
  const next = nextCategoryId(questions, category);
  if (next) return questions.find((question) => question.category === next)?.id ?? "name";
  return questions[questions.length - 1]?.id ?? "name";
}

export function categoryProgress(cursor: FlowCursor, current: CategoryId, categories = CATEGORIES) {
  const done = new Set([...cursor.completed, ...cursor.skipped]);
  const completedCount = categories.filter((category) => done.has(category)).length;
  const currentIndex = Math.max(0, categories.indexOf(current));
  return {
    currentIndex,
    total: categories.length,
    completedCount,
    ratio: completedCount / categories.length,
  };
}

export function yearOptions(currentYear: string) {
  const year = Number(currentYear) || new Date().getFullYear();
  const now = new Date().getFullYear();
  const years = new Set<number>([year, now]);
  for (let value = now; value >= now - 12; value -= 1) years.add(value);
  return [...years].sort((a, b) => b - a).map(String);
}
