import { syncHighlights } from "./draft";
import type { EmploymentExperience, Lang, WrappedDraft, WrappedProject } from "./types";

export function needsVideoTranslation(draft: WrappedDraft) {
  return draft.inputLang !== draft.videoLang;
}

export function cloneDraftForVideo(draft: WrappedDraft): WrappedDraft {
  return {
    ...draft,
    jobs: draft.jobs.map((job) => ({ ...job })),
    projects: draft.projects.map((project) => ({ ...project })),
    achievementEntries: draft.achievementEntries.map((entry) => ({ ...entry })),
    careerMoments: [...draft.careerMoments],
  };
}

export type TranslationField = {
  key: string;
  label: string;
  original: string;
  multiline?: boolean;
};

export function translationFields(draft: WrappedDraft): TranslationField[] {
  const fields: TranslationField[] = [
    { key: "name", label: "name", original: draft.name },
    { key: "title", label: "title", original: draft.title },
    { key: "graduation", label: "graduation", original: draft.graduation },
    {
      key: "highlights",
      label: "highlights",
      original: draft.achievementEntries.some((entry) => entry.text.trim()) ? "" : draft.highlights,
      multiline: true,
    },
    { key: "technicalSkills", label: "skills", original: draft.technicalSkills, multiline: true },
    { key: "skillsLearned", label: "skillsLearned", original: draft.skillsLearned, multiline: true },
    { key: "experiences", label: "experiences", original: draft.experiences, multiline: true },
    { key: "milestones", label: "highlights", original: draft.milestones, multiline: true },
    { key: "accomplishments", label: "highlights", original: draft.accomplishments, multiline: true },
    { key: "softSkills", label: "softSkills", original: draft.softSkills, multiline: true },
    { key: "certifications", label: "certifications", original: draft.certifications, multiline: true },
    { key: "courses", label: "courses", original: draft.courses, multiline: true },
    { key: "freelanceProjects", label: "freelanceProjects", original: draft.freelanceProjects, multiline: true },
    { key: "freelanceClients", label: "freelanceClients", original: draft.freelanceClients },
    { key: "freelanceAchievements", label: "freelanceAchievements", original: draft.freelanceAchievements, multiline: true },
    { key: "educationMilestones", label: "educationMilestones", original: draft.educationMilestones, multiline: true },
    { key: "careerPrep", label: "careerPrep", original: draft.careerPrep, multiline: true },
    { key: "ambitions", label: "ambitions", original: draft.ambitions, multiline: true },
    { key: "goals", label: "goals", original: draft.goals, multiline: true },
    { key: "skillsToDevelop", label: "skillsToDevelop", original: draft.skillsToDevelop, multiline: true },
    { key: "projectsToBuild", label: "projectsToBuild", original: draft.projectsToBuild, multiline: true },
    { key: "futureMessage", label: "future", original: draft.futureMessage, multiline: true },
  ];

  draft.achievementEntries.forEach((entry, index) => {
    fields.push({
      key: `achievement.${entry.id}.text`,
      label: `achievement:${index + 1}`,
      original: entry.text,
      multiline: entry.text.includes("\n"),
    });
  });

  draft.projects.forEach((project, index) => {
    fields.push(
      { key: `project.${project.id}.name`, label: `projectName:${index + 1}`, original: project.name },
      { key: `project.${project.id}.description`, label: `projectDescription:${index + 1}`, original: project.description, multiline: true },
      { key: `project.${project.id}.technologies`, label: `projectTech:${index + 1}`, original: project.technologies },
    );
  });

  draft.jobs.forEach((job, index) => {
    fields.push(
      { key: `job.${job.id}.company`, label: `company:${index + 1}`, original: job.company },
      { key: `job.${job.id}.title`, label: `jobTitle:${index + 1}`, original: job.title },
      { key: `job.${job.id}.startDate`, label: `startDate:${index + 1}`, original: job.startDate },
      { key: `job.${job.id}.achievements`, label: `roleAchievements:${index + 1}`, original: job.achievements, multiline: true },
      { key: `job.${job.id}.responsibilities`, label: `roleResponsibilities:${index + 1}`, original: job.responsibilities, multiline: true },
      { key: `job.${job.id}.skillsGained`, label: `roleSkills:${index + 1}`, original: job.skillsGained, multiline: true },
      { key: `job.${job.id}.milestones`, label: `roleMilestones:${index + 1}`, original: job.milestones, multiline: true },
    );
  });

  return fields.filter((field) => field.original.trim());
}

function setProjectValue(projects: WrappedProject[], id: string, field: keyof WrappedProject, value: string) {
  return projects.map((project) => (project.id === id ? { ...project, [field]: value } : project));
}

function setJobValue(jobs: EmploymentExperience[], id: string, field: keyof EmploymentExperience, value: string) {
  return jobs.map((job) => (job.id === id ? { ...job, [field]: value } : job));
}

export function applyVideoValue(draft: WrappedDraft, key: string, value: string): WrappedDraft {
  if (key.startsWith("project.")) {
    const [, id, field] = key.split(".");
    return { ...draft, projects: setProjectValue(draft.projects, id, field as keyof WrappedProject, value) };
  }
  if (key.startsWith("job.")) {
    const [, id, field] = key.split(".");
    return { ...draft, jobs: setJobValue(draft.jobs, id, field as keyof EmploymentExperience, value) };
  }
  if (key.startsWith("achievement.")) {
    const [, id] = key.split(".");
    return {
      ...draft,
      achievementEntries: draft.achievementEntries.map((entry) => (entry.id === id ? { ...entry, text: value } : entry)),
    };
  }
  return { ...draft, [key]: value };
}

export function readVideoValue(draft: WrappedDraft, key: string) {
  if (key.startsWith("project.")) {
    const [, id, field] = key.split(".");
    const project = draft.projects.find((item) => item.id === id);
    return project ? String(project[field as keyof WrappedProject] ?? "") : "";
  }
  if (key.startsWith("job.")) {
    const [, id, field] = key.split(".");
    const job = draft.jobs.find((item) => item.id === id);
    return job ? String(job[field as keyof EmploymentExperience] ?? "") : "";
  }
  if (key.startsWith("achievement.")) {
    const [, id] = key.split(".");
    return draft.achievementEntries.find((entry) => entry.id === id)?.text ?? "";
  }
  return String(draft[key as keyof WrappedDraft] ?? "");
}

export function syncVideoDraft(
  source: WrappedDraft,
  previousSource: WrappedDraft | null,
  video: WrappedDraft | null,
): WrappedDraft {
  let next = cloneDraftForVideo(source);
  if (!video) return next;
  const previousFields = previousSource ? translationFields(previousSource) : [];
  for (const field of translationFields(source)) {
    const previous = previousFields.find((item) => item.key === field.key);
    const translated = readVideoValue(video, field.key);
    const unchanged = previous?.original === field.original;
    const keep = Boolean(unchanged && translated.trim());
    next = applyVideoValue(next, field.key, keep ? translated : field.original);
  }
  return next;
}

export function videoDraftFrom(source: WrappedDraft, video: WrappedDraft | null): WrappedDraft {
  if (!needsVideoTranslation(source) || !video) {
    return { ...source, videoLang: source.videoLang, inputLang: source.inputLang, uiLang: source.uiLang };
  }
  return {
    ...video,
    uiLang: source.uiLang,
    inputLang: source.inputLang,
    videoLang: source.videoLang,
    photoUrl: source.photoUrl,
    year: source.year,
    careerMoments: source.careerMoments,
    projects: source.projects.map((project) => {
      const translated = video.projects.find((item) => item.id === project.id);
      return {
        ...project,
        name: translated?.name ?? project.name,
        description: translated?.description ?? project.description,
        technologies: translated?.technologies ?? project.technologies,
      };
    }),
    jobs: source.jobs.map((job) => {
      const translated = video.jobs.find((item) => item.id === job.id);
      return {
        ...job,
        company: translated?.company ?? job.company,
        title: translated?.title ?? job.title,
        startDate: translated?.startDate ?? job.startDate,
        achievements: translated?.achievements ?? job.achievements,
        responsibilities: translated?.responsibilities ?? job.responsibilities,
        skillsGained: translated?.skillsGained ?? job.skillsGained,
        milestones: translated?.milestones ?? job.milestones,
      };
    }),
    achievementEntries: source.achievementEntries.map((entry) => {
      const translated = video.achievementEntries.find((item) => item.id === entry.id);
      return { ...entry, text: translated?.text ?? entry.text };
    }),
    highlights: syncHighlights(
      source.achievementEntries.map((entry) => {
        const translated = video.achievementEntries.find((item) => item.id === entry.id);
        return { ...entry, text: translated?.text ?? entry.text };
      }),
    ) || video.highlights || source.highlights,
  };
}

export function languagePairLabel(from: Lang, to: Lang) {
  return `${from} → ${to}`;
}
