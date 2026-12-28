export type Lang = "en" | "ar";

export type WrappedStyleId = "spotify" | "futuristic" | "minimal" | "cinematic" | "playful";

export type VideoFormat = "9:16" | "16:9";

export type AnimationStyle = "rise" | "fade" | "slide" | "kinetic";

export type BackgroundVisual = "gradient" | "grid" | "particles" | "glow" | "grain";

export type SceneId =
  | "opening"
  | "journey"
  | "experience"
  | "projects"
  | "achievements"
  | "skills"
  | "certifications"
  | "ahead"
  | "closing";

export type CareerMomentId =
  | "startedJob"
  | "changedCompany"
  | "promotion"
  | "newResponsibilities"
  | "workMilestones"
  | "internship"
  | "freelance"
  | "startedJourney"
  | "seekingFirstJob";

export type WorkPath = "employed" | "freelance" | "student" | "skip" | "";

export type AchievementEntry = {
  id: string;
  text: string;
};

export type WrappedProject = {
  id: string;
  name: string;
  description: string;
  technologies: string;
  url: string;
  mediaUrl: string;
  mediaKind: "image" | "video" | "";
};

export type EmploymentExperience = {
  id: string;
  company: string;
  title: string;
  startDate: string;
  startedThisYear: boolean;
  current: boolean;
  achievements: string;
  responsibilities: string;
  skillsGained: string;
  milestones: string;
};

export type WrappedDraft = {
  uiLang: Lang;
  inputLang: Lang;
  videoLang: Lang;
  name: string;
  title: string;
  year: string;
  photoUrl: string;
  careerMoments: CareerMomentId[];
  workPath: WorkPath;
  graduation: string;
  jobs: EmploymentExperience[];
  projects: WrappedProject[];
  achievementEntries: AchievementEntry[];
  freelanceProjects: string;
  freelanceClients: string;
  freelanceAchievements: string;
  educationMilestones: string;
  careerPrep: string;
  learningNotes?: string;
  milestones: string;
  accomplishments: string;
  experiences: string;
  highlights: string;
  skillsLearned: string;
  technicalSkills: string;
  softSkills: string;
  certifications: string;
  courses: string;
  goals: string;
  skillsToDevelop: string;
  projectsToBuild: string;
  ambitions: string;
  futureMessage: string;
};

export type WrappedTheme = {
  styleId: WrappedStyleId;
  accent: string;
  secondary: string;
  background: string;
  text: string;
  muted: string;
  fontDisplay: string;
  fontBody: string;
  format: VideoFormat;
  animation: AnimationStyle;
  backgroundVisual: BackgroundVisual;
  sceneOrder: SceneId[];
  sceneText: Partial<Record<SceneId, string>>;
};

export type SoundtrackChoice = {
  kind: "library" | "upload" | "none";
  trackId: string;
  uploadName: string;
  volume: number;
};

export type TimelineScene = {
  composition: import("./pages").Composition;
  id: SceneId;
  label: string;
  start: number;
  duration: number;
  page: number;
  pageCount: number;
};

export type Timeline = {
  scenes: TimelineScene[];
  duration: number;
};

export const SCENE_LABELS: Record<SceneId, string> = {
  opening: "Opening",
  journey: "The journey",
  experience: "Experience",
  projects: "Projects",
  achievements: "Achievements",
  skills: "Skills",
  certifications: "Certifications",
  ahead: "Looking ahead",
  closing: "Closing",
};

export const DEFAULT_SCENE_ORDER: SceneId[] = [
  "opening",
  "journey",
  "experience",
  "projects",
  "achievements",
  "skills",
  "certifications",
  "ahead",
  "closing",
];

export const CAREER_MOMENTS: { id: CareerMomentId; label: string }[] = [
  { id: "startedJob", label: "Started a new job" },
  { id: "changedCompany", label: "Changed companies" },
  { id: "promotion", label: "Received a promotion" },
  { id: "newResponsibilities", label: "Took on new responsibilities" },
  { id: "workMilestones", label: "Achieved milestones while working" },
  { id: "internship", label: "Completed an internship or traineeship" },
  { id: "freelance", label: "Worked as a freelancer" },
  { id: "startedJourney", label: "Started my professional journey" },
  { id: "seekingFirstJob", label: "Seeking my first job" },
];
