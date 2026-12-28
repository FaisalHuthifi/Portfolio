import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import {
  createAchievement,
  createJob,
  createProject,
  splitSkills,
  syncHighlights,
  type FlowCursor,
} from "./draft";
import { momentLabel, t, type CopyKey } from "./i18n";
import {
  BACKGROUND_CHOICES,
  categoryKeys,
  firstName,
  normalizeTag,
  buildQuestions,
  categoryProgress,
  credentialList,
  findQuestion,
  firstQuestionInCategory,
  inferBackgroundChoice,
  namedAchievements,
  namedJobEntries,
  namedProjectEntries,
  nextCategoryId,
  nextQuestionId,
  previousQuestionId,
  skillTags,
  yearOptions,
  type CategoryId,
} from "./questionFlow";
import {
  achievementItems,
  certificationItems,
  courseItems,
  namedJobs,
  namedProjects,
  skillItems,
} from "./story";
import { CAREER_MOMENTS, type Lang, type WrappedDraft } from "./types";

const SUGGESTIONS: CopyKey[] = [
  "suggestCommunication",
  "suggestLeadership",
  "suggestProblem",
  "suggestTime",
  "suggestData",
  "suggestDesign",
  "suggestWriting",
  "suggestResearch",
  "suggestProjectMgmt",
  "suggestSpeaking",
];

const icons = {
  working: "M3 7h18v13H3zM8 7V4h8v3M3 12l9 2 9-2M12 12v4",
  freelance: "M3 21l5-1L21 7l-4-4L4 16zM14 6l4 4M4 16l4 4",
  studying: "M2 9l10-5 10 5-10 5zM6 12v5q6 5 12 0v-5M22 9v8",
  learning: "M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14",
  preparing: "M12 2a10 10 0 1 0 .1 0M16 8l-2 6-6 2 2-6z",
  skip: "M4 12h15m-6-6 6 6-6 6",
  profile: "M12 3a4 4 0 1 0 .1 0M4 21a8 7 0 0 1 16 0",
  background: "M3 5h18v16H3zM7 3v4m10-4v4M3 10h18",
  projects: "M2 5h7l3 3h10v12H2zM2 11h20",
  achievements: "M5 2h14v20H5zM9 7h6m-6 4h4m-4 5 2 2 4-4",
  skills: "M12 2l3 7 7 3-7 3-3 7-3-7-7-3 7-3z",
  credentials: "M12 17H2V4h20v13h-2M6 8h12M6 12h4m6-1a3 3 0 1 0 .1 0M14 17v5l2-2 2 2v-5",
  ahead: "M5 22V3q4-2 8 0t7 0v11q-3 2-7 0t-8 0",
};

function Icon({ name }: { name: keyof typeof icons | "experience" }) {
  return <svg className="wrapped-icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round">
    <path d={icons[name === "experience" ? "working" : name]} />
  </svg>;
}

function CollectionArt({ items, compact = false }: { items: string[]; compact?: boolean }) {
  const done = new Set(items);
  return (
    <div className={compact ? "wrapped-collection is-compact" : "wrapped-welcome-art"} aria-hidden="true">
      <svg viewBox="0 0 220 140" fill="#19392e" stroke="#7ce4b8" strokeWidth="2" strokeLinejoin="round">
        <path d="M42 116V42q0-7 7-7h42l12 12h68q7 0 7 7v62Z" />
        {done.has("background") && <path className="wrapped-collect-item" d="M62 88V25h90v60" fill="#628b79" />}
        {done.has("profile") && <g className="wrapped-collect-item"><g transform="rotate(-13 84 62)">
          <rect x="48" y="22" width="70" height="82" rx="8" fill="#a8e6c9"/>
          <circle cx="83" cy="43" r="10"/><path d="M65 68a18 13 0 0 1 36 0" />
        </g></g>}
        {done.has("projects") && <path className="wrapped-collect-item" d="M82 79V20h28l9 8h40v56Z" fill="#336b58"/>}
        {done.has("achievements") && <g className="wrapped-collect-item"><g transform="rotate(12 139 53)">
          <rect x="108" y="16" width="63" height="78" rx="6" fill="#f3efdc" stroke="#f3efdc"/>
          <path d="M120 31h37m-37 9h28m-28 9h33" stroke="#598272" strokeWidth="4"/>
        </g></g>}
        {done.has("experience") && <path className="wrapped-collect-item" d="M74 85V59h71v26" fill="#abd3bd"/>}
        <path d="M42 117l-9-44q-1-6 6-6h142q7 0 6 6l-9 44q-1 8-10 8H52q-9 0-10-8Z" fill="#245540"/>
        <path d="M94 84h32" strokeWidth="5" strokeLinecap="round"/>
        {done.has("skills") && <path className="wrapped-collect-item" d="M40 20l4 12 12 4-12 4-4 12-4-12-12-4 12-4Z" fill="#98f8ce"/>}
        {done.has("credentials") && <g className="wrapped-collect-item" stroke="#efd298"><path d="M148 108v23l10-6 10 6v-23" /><circle cx="158" cy="100" r="17" fill="#efd298"/><path d="M150 100l6 6 10-12" fill="none" stroke="#245540" strokeWidth="3"/></g>}
        {done.has("ahead") && <path className="wrapped-collect-item" d="M186 24h16m-8-8v16" strokeWidth="4"/>}
      </svg>
    </div>
  );
}

export function WelcomeScreen({
  lang,
  draft,
  canResume,
  onLang,
  onStart,
  onResume,
  onStartOver,
}: {
  lang: Lang;
  draft: WrappedDraft;
  canResume: boolean;
  onLang: (patch: Partial<WrappedDraft>) => void;
  onStart: () => void;
  onResume: () => void;
  onStartOver: () => void;
}) {
  return (
    <section className="wrapped-panel wrapped-welcome">
      <CollectionArt items={["profile","achievements","skills","credentials","ahead"]} />
      <h1>{t(lang, "welcomeTitle")}</h1>
      <p className="wrapped-lead">{t(lang, "welcomeLead")}</p>
      <div className="wrapped-lang-grid">
        {(["en", "ar"] as const).map((language) => (
          <button key={language} lang={language} type="button" aria-pressed={lang === language}
            className={`wrapped-style ${lang === language ? "is-active" : ""}`}
            onClick={() => onLang(!canResume && draft.inputLang === lang && draft.videoLang === lang
              ? { uiLang: language, inputLang: language, videoLang: language } : { uiLang: language })}>
            {t(lang, language === "ar" ? "arabic" : "english")}
          </button>
        ))}
      </div>
      <div className="wrapped-grid">
        <label className="wrapped-field">
          <span>{t(lang, "inputLanguage")}</span>
          <select value={draft.inputLang} onChange={(event) => onLang({ inputLang: event.target.value as Lang })}>
            <option value="en">{t(lang, "english")}</option>
            <option value="ar">{t(lang, "arabic")}</option>
          </select>
        </label>
        <label className="wrapped-field">
          <span>{t(lang, "videoLanguage")}</span>
          <select value={draft.videoLang} onChange={(event) => onLang({ videoLang: event.target.value as Lang })}>
            <option value="en">{t(lang, "english")}</option>
            <option value="ar">{t(lang, "arabic")}</option>
          </select>
        </label>
      </div>
      <div className="wrapped-actions">
        {canResume ? (
          <>
            <button type="button" className="wrapped-primary" onClick={onResume}>{t(lang, "continueDraft")}</button>
            <button type="button" className="wrapped-secondary" onClick={onStartOver}>{t(lang, "startOver")}</button>
          </>
        ) : (
          <button type="button" className="wrapped-primary" onClick={onStart}>{t(lang, "getStarted")}</button>
        )}
      </div>
    </section>
  );
}

export function SummaryScreen({
  lang,
  draft,
  categories,
  onEdit,
  onCreate,
}: {
  lang: Lang;
  draft: WrappedDraft;
  categories: CategoryId[];
  onEdit: (category: CategoryId) => void;
  onCreate: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const summaryTitle = useRef<HTMLHeadingElement>(null);
  useEffect(() => { summaryTitle.current?.focus(); }, []);
  const cards = [
    { category: "projects" as CategoryId, label: t(lang, "summaryProjects"), value: namedProjects(draft).length },
    { category: "skills" as CategoryId, label: t(lang, "summarySkills"), value: skillItems(draft).length, fromExperience: !skillTags(draft).length && namedJobs(draft).length > 0 },
    { category: "credentials" as CategoryId, label: t(lang, "summaryCerts"), value: certificationItems(draft).length },
    { category: "credentials" as CategoryId, label: t(lang, "summaryCourses"), value: courseItems(draft).length },
    { category: "experience" as CategoryId, label: t(lang, "summaryRoles"), value: namedJobs(draft).length },
    { category: "achievements" as CategoryId, label: t(lang, "summaryAchievements"), value: achievementItems(draft).length, fromExperience: !namedAchievements(draft).length && categories.includes("experience") },
  ].filter((card) => card.value > 0);
  const extra: CategoryId[] = [];
  if ([draft.freelanceProjects, draft.freelanceClients, draft.freelanceAchievements, draft.graduation,
    draft.educationMilestones, draft.careerPrep, draft.experiences].some((value) => value.trim()) && categories.includes("experience")) extra.push("experience");
  if ([draft.goals, draft.skillsToDevelop, draft.projectsToBuild, draft.ambitions, draft.futureMessage].some((value) => value.trim())) extra.push("ahead");

  return (
    <section className="wrapped-panel wrapped-summary">
      <CollectionArt items={["profile", ...cards.map((card) => card.category), ...extra]} />
      <h2 tabIndex={-1} ref={summaryTitle}>
        {t(lang, "summaryHeading", { name: firstName(draft.name), year: draft.year })}
      </h2>
      {editing ? (
        <div className="wrapped-choice-grid">
          {categories.map((category) => <button key={category} className="wrapped-style" type="button" onClick={() => onEdit(category)}>
            <Icon name={category}/>{t(lang, categoryKeys[category])}
          </button>)}
        </div>
      ) : (
        <div className="wrapped-summary-grid">
          {cards.map((card) => (
            <button key={card.label} type="button" className="wrapped-summary-card" onClick={() => onEdit(card.fromExperience ? "experience" : card.category)}>
              <Icon name={card.category} />
              <strong>{String(card.value).padStart(2, "0")}</strong>
              <span>{card.label}</span>
              <em>{t(lang, "edit")}</em>
            </button>
          ))}
          {extra.map((category) => <button key={category} type="button" className="wrapped-summary-card" onClick={() => onEdit(category)}>
            <Icon name={category}/>{t(lang, categoryKeys[category])}<em>{t(lang, "edit")}</em>
          </button>)}
        </div>
      )}
      <div className="wrapped-actions">
        <button type="button" className="wrapped-secondary" aria-expanded={editing} onClick={() => setEditing(!editing)}>{t(lang, editing ? "back" : "editMyAnswers")}</button>
        <button type="button" className="wrapped-primary" onClick={onCreate}>{t(lang, "createWrapped")}</button>
      </div>
    </section>
  );
}

export default function Questionnaire({
  draft,
  cursor,
  lang,
  inputDir,
  error,
  saved,
  readingMedia,
  nextYear,
  onDraft,
  onCursor,
  onPhoto,
  onProjectMedia,
  onBackToWelcome,
  onComplete,
}: {
  draft: WrappedDraft;
  cursor: FlowCursor;
  lang: Lang;
  inputDir: "rtl" | "ltr";
  error: string;
  saved: boolean;
  readingMedia: boolean;
  nextYear: string;
  onDraft: (next: WrappedDraft | ((current: WrappedDraft) => WrappedDraft)) => void;
  onCursor: (next: FlowCursor | ((current: FlowCursor) => FlowCursor)) => void;
  onPhoto: (file: File | undefined) => void;
  onProjectMedia: (id: string, file: File | undefined) => void;
  onBackToWelcome: () => void;
  onComplete: () => void;
}) {
  const questions = useMemo(() => buildQuestions(draft, cursor), [draft, cursor]);
  const categories = [...new Set(questions.map((item) => item.category))];
  const fallback: Record<string, CategoryId> = {
    "achievement.review": "achievements", "projects.review": "projects",
    "credentials.review": "credentials", "jobs.review": "experience",
  };
  const current = questions.find((item) => item.id === cursor.questionId)
    ?? findQuestion(questions, firstQuestionInCategory(questions, fallback[cursor.questionId] ?? "profile"));
  const progress = categoryProgress(cursor, current.category, categories);
  const inputRef = useRef<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement | null>(null);
  const headingRef = useRef<HTMLHeadingElement | null>(null);
  const skillInput = cursor.pendingSkill ?? "";
  const setSkillInput = (pendingSkill: string) => onCursor((value) => ({ ...value, pendingSkill }));
  const pendingText = cursor.editor.kind
    ? cursor.editor.text ?? (cursor.editor.isNew ? "" : cursor.editor.kind === "achievement"
      ? draft.achievementEntries.find((entry) => entry.id === cursor.editor.id)?.text ?? "" : cursor.editor.id)
    : cursor.pendingAchievement ?? "";
  const setPendingText = (text: string) => onCursor((value) => value.editor.kind
    ? { ...value, editor: { ...value.editor, text } } : { ...value, pendingAchievement: text });
  const [justSaved, setJustSaved] = useState(false);
  const [localError, setLocalError] = useState("");

  useEffect(() => {
    if (current.id !== cursor.questionId) {
      onCursor((value) => ({ ...value, questionId: current.id }));
    }
  }, [cursor.questionId, onCursor, current.id]);

  useEffect(() => {
    if (inputRef.current) inputRef.current.focus();
    else headingRef.current?.focus();
    if (!current.input.endsWith("Review")) setJustSaved(false);
    setLocalError("");
  }, [current.id, current.input]);

  const markCategory = (category: CategoryId, skipped = false) => {
    onCursor((value) => ({
      ...value,
      completed: skipped ? value.completed.filter((item) => item !== category) : [...new Set([...value.completed, category])],
      skipped: skipped ? [...new Set([...value.skipped, category])] : value.skipped.filter((item) => item !== category),
    }));
  };

  const goTo = (questionId: string) => onCursor((value) => ({ ...value, questionId }));

  const finishOrAdvance = (skipped = false) => {
    const next = findQuestion(questions, nextQuestionId(questions, current.id));
    if (next.category !== current.category || next.id === current.id) {
      markCategory(current.category, skipped);
      if (cursor.returnToSummary || next.id === current.id) return onComplete();
    }
    goTo(next.id);
  };

  const goBack = () => {
    const previous = findQuestion(questions, previousQuestionId(questions, current.id));
    if (current.category !== previous.category || previous.id === current.id) {
      if (cursor.editor.kind) return cancelEditor();
      if (cursor.returnToSummary && draft.name.trim()) return onComplete();
    }
    if (current.id === questions[0]?.id) {
      onBackToWelcome();
      return;
    }
    goTo(previous.id);
  };

  const skipQuestion = () => {
    finishOrAdvance(true);
  };

  const skipCategory = () => {
    markCategory(current.category, true);
    const nextQuestions = buildQuestions(draft, { ...cursor, editor: { kind: "", id: "", isNew: false } });
    const nextCategory = nextCategoryId(nextQuestions, current.category);
    if (!nextCategory || cursor.returnToSummary) {
      onComplete();
      return;
    }
    goTo(firstQuestionInCategory(nextQuestions, nextCategory));
  };

  const cancelEditor = () => {
    let nextDraft = draft;
    const original = cursor.editor.original;
    if (original && "company" in original) {
      nextDraft = { ...draft, jobs: draft.jobs.map((job) => job.id === original.id ? original : job) };
    } else if (original) {
      nextDraft = { ...draft, projects: draft.projects.map((project) => project.id === original.id ? original : project) };
    } else if (cursor.editor.kind === "project" && cursor.editor.isNew) {
      nextDraft = { ...draft, projects: draft.projects.filter((project) => project.id !== cursor.editor.id) };
    } else if (cursor.editor.kind === "job" && cursor.editor.isNew) {
      nextDraft = { ...draft, jobs: draft.jobs.filter((job) => job.id !== cursor.editor.id) };
    } else if (cursor.editor.kind === "achievement" && cursor.editor.isNew) {
      const achievementEntries = draft.achievementEntries.filter((entry) => entry.id !== cursor.editor.id);
      nextDraft = { ...draft, achievementEntries, highlights: syncHighlights(achievementEntries) };
    }
    onDraft(nextDraft);
    const latest = buildQuestions(nextDraft, { ...cursor, editor: { kind: "", id: "", isNew: false } });
    const reviewId =
      cursor.editor.kind === "project" ? firstQuestionInCategory(latest, "projects") :
      cursor.editor.kind === "job" ? firstQuestionInCategory(latest, "experience") :
      cursor.editor.kind === "achievement" ? firstQuestionInCategory(latest, "achievements") :
      firstQuestionInCategory(latest, "credentials");
    onCursor((value) => ({ ...value, editor: { kind: "", id: "", isNew: false }, questionId: reviewId }));
  };

  const updateField = (value: string) => {
    if (current.entryId && current.id.startsWith("project.")) {
      onDraft((currentDraft) => ({
        ...currentDraft,
        projects: currentDraft.projects.map((project) => project.id === current.entryId ? { ...project, [current.field ?? "name"]: value } : project),
      }));
      return;
    }
    if (current.entryId && current.id.startsWith("job.")) {
      onDraft((currentDraft) => ({
        ...currentDraft,
        jobs: currentDraft.jobs.map((job) => job.id === current.entryId ? { ...job, [current.field ?? "company"]: value } : job),
      }));
      return;
    }
    if (current.field) onDraft((currentDraft) => ({ ...currentDraft, [current.field as keyof WrappedDraft]: value }));
  };

  const fieldValue = () => {
    if (current.entryId && current.id.startsWith("project.")) {
      const project = draft.projects.find((item) => item.id === current.entryId);
      return String(project?.[current.field as keyof typeof project] ?? "");
    }
    if (current.entryId && current.id.startsWith("job.")) {
      const job = draft.jobs.find((item) => item.id === current.entryId);
      return String(job?.[current.field as keyof typeof job] ?? "");
    }
    if (current.field) return String(draft[current.field as keyof WrappedDraft] ?? "");
    return pendingText;
  };

  const skillGroup = cursor.skillGroup ?? "skillsLearned";
  const addSkills = (raw: string, suggestion = false) => {
    const existing = new Set(skillTags(draft).map(normalizeTag));
    const added = credentialList(raw).filter((skill) => !existing.has(normalizeTag(skill)));
    if (added.length) {
      onDraft((currentDraft) => ({
        ...currentDraft,
        [skillGroup]: [...splitSkills(currentDraft[skillGroup]), ...added].join("\n"),
      }));
    }
    if (!suggestion) setSkillInput("");
  };

  const removeSkill = (skill: string) => {
    const without = (text: string) => splitSkills(text).filter((item) => normalizeTag(item) !== normalizeTag(skill)).join("\n");
    onDraft((currentDraft) => ({
      ...currentDraft,
      technicalSkills: without(currentDraft.technicalSkills),
      softSkills: without(currentDraft.softSkills),
      skillsLearned: without(currentDraft.skillsLearned),
    }));
  };

  const saveAchievement = () => {
    const text = pendingText.trim();
    if (!text) {
      if (cursor.editor.kind) return cancelEditor();
      skipQuestion();
      return;
    }
    if (draft.achievementEntries.some((entry) => entry.id !== current.entryId && normalizeTag(entry.text) === normalizeTag(text))) {
      return setLocalError(t(lang, "duplicateEntry"));
    }
    onDraft((currentDraft) => {
      const existing = current.entryId ? currentDraft.achievementEntries.find((entry) => entry.id === current.entryId) : null;
      const achievementEntries = existing
        ? currentDraft.achievementEntries.map((entry) => entry.id === existing.id ? { ...entry, text } : entry)
        : [...currentDraft.achievementEntries.filter((entry) => entry.text.trim()), createAchievement(text)];
      return { ...currentDraft, achievementEntries, highlights: syncHighlights(achievementEntries) };
    });
    setJustSaved(true);
    onCursor((value) => ({ ...value, pendingAchievement: "", editor: { kind: "", id: "", isNew: false }, questionId: "achievement.review" }));
  };

  const startProject = () => {
    const empty = draft.projects.find((project) => !project.name.trim());
    const project = empty ?? createProject();
    if (!empty) onDraft((currentDraft) => ({ ...currentDraft, projects: [...currentDraft.projects, project] }));
    onCursor((value) => ({ ...value, editor: { kind: "project", id: project.id, isNew: !empty || !empty.name.trim() }, questionId: `project.name:${project.id}` }));
  };

  const startJob = () => {
    const empty = draft.jobs.find((job) => !job.company.trim() && !job.title.trim());
    const job = empty ?? createJob();
    if (!empty) onDraft((currentDraft) => ({ ...currentDraft, jobs: [...currentDraft.jobs, job] }));
    onCursor((value) => ({ ...value, editor: { kind: "job", id: job.id, isNew: true }, questionId: `job.company:${job.id}` }));
  };

  const chooseBackground = (id: string) => {
    const choice = BACKGROUND_CHOICES.find((item) => item.id === id);
    if (!choice) return;
    onDraft({ ...draft, workPath: choice.workPath });
    onCursor((value) => ({ ...value, backgroundChoice: id }));
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    if (event.nativeEvent.isComposing) return;
    if (event.key !== "Enter") return;
    if (current.input === "textarea" || current.input === "achievement") return;
    if (current.input === "skills") {
      event.preventDefault();
      addSkills(skillInput);
      return;
    }
    event.preventDefault();
    handleContinue();
  };

  const handleContinue = () => {
    if (current.id === "name" && !draft.name.trim()) {
      setLocalError(t(lang, "qNameRequired"));
      return;
    }
    if (current.input === "skills" && skillInput.trim()) addSkills(skillInput);
    if (current.id.startsWith("project.name:") && !fieldValue().trim()) return setLocalError(t(lang, "requiredEntry"));
    if (current.id.startsWith("job.title:")) {
      const job = draft.jobs.find((item) => item.id === current.entryId);
      if (!job?.company.trim() && !job?.title.trim()) return setLocalError(t(lang, "requiredJob"));
    }
    if (current.input === "achievement") {
      saveAchievement();
      return;
    }
    if (current.id === "cert.add" || current.id === "course.add") {
      const value = pendingText.trim();
      if (!value) return setLocalError(t(lang, "requiredEntry"));
      if (/[,،]/.test(value)) return setLocalError(t(lang, "oneCredential"));
      const key = current.id === "cert.add" ? "certifications" : "courses";
      const previous = cursor.editor.isNew ? "" : cursor.editor.id;
      const list = credentialList(draft[key]);
      if (list.some((item) => item !== previous && normalizeTag(item) === normalizeTag(value))) return setLocalError(t(lang, "duplicateEntry"));
      if (previous) list[list.indexOf(previous)] = value;
      else list.push(value);
      onDraft({ ...draft, [key]: list.join("\n") });
      setJustSaved(true);
      onCursor((value) => ({ ...value, editor: { kind: "", id: "", isNew: false }, questionId: "credentials.review" }));
      return;
    }
    if (current.id.startsWith("project.media:")) {
      setJustSaved(true);
      onCursor((value) => ({ ...value, editor: { kind: "", id: "", isNew: false }, questionId: "projects.review" }));
      return;
    }
    if (current.id.startsWith("job.milestones:")) {
      setJustSaved(true);
      onCursor((value) => ({ ...value, editor: { kind: "", id: "", isNew: false }, questionId: "jobs.review" }));
      return;
    }
    finishOrAdvance();
  };

  const title = current.id === "background" && firstName(draft.name)
    ? t(lang, "qBackgroundNamed", { name: firstName(draft.name), year: draft.year })
    : t(lang, current.titleKey, { year: nextYear });
  const help = current.helpKey ? t(lang, current.helpKey) : "";
  const example = current.exampleKey ? t(lang, current.exampleKey) : "";
  const review = current.input.endsWith("Review");
  const gate = current.input.endsWith("Gate");
  const isCredential = current.id === "cert.add" || current.id === "course.add";
  const noJobName = current.field === "title" && cursor.editor.kind === "job" && !draft.jobs.find((job) => job.id === current.entryId)?.company.trim();
  const canSkip = current.optional && !noJobName && (!review || current.id === "jobs.start") &&
    current.input !== "choice" && !(cursor.editor.kind && current.input === "achievement");
  const following = questions[questions.indexOf(current) + 1];
  const canSkipSection = !cursor.editor.kind && (current.category === "ahead" || current.category === "experience") &&
    following?.category === current.category;
  const canSaveEntry = cursor.editor.kind === "project" ? Boolean(namedProjectEntries(draft).find((p) => p.id === current.entryId))
    : cursor.editor.kind === "job" && Boolean(namedJobEntries(draft).find((job) => job.id === current.entryId));
  const collected = categories.filter((category) => {
    if (category === "profile") return draft.name.trim() && current.category !== "profile";
    if (category === "background") return draft.workPath && draft.workPath !== "skip";
    if (category === "achievements") return namedAchievements(draft).length;
    if (category === "projects") return namedProjectEntries(draft).some((item) => !cursor.editor.isNew || item.id !== cursor.editor.id);
    if (category === "skills") return skillTags(draft).length;
    if (category === "credentials") return draft.courses.trim() || draft.certifications.trim();
    if (category === "experience" && draft.workPath === "employed") return namedJobEntries(draft).some((item) => !cursor.editor.isNew || item.id !== cursor.editor.id);
    return questions.some((item) => item.category === category && item.field && String(draft[item.field as keyof WrappedDraft] ?? "").trim());
  });

  return (
    <section className="wrapped-panel wrapped-question" data-question-id={current.id} data-category={current.category}>
      <div className="wrapped-progress-head">
        <button type="button" className="wrapped-text-button" disabled={readingMedia} onClick={goBack}><span aria-hidden="true" className="wrapped-arrow">←</span> {t(lang, "back")}</button>
        <div>
          <p className="wrapped-kicker">{t(lang, categoryKeys[current.category])}</p>
          <p className="wrapped-help">{t(lang, "stepOf", { current: progress.currentIndex + 1, total: progress.total })}</p>
        </div>
        <CollectionArt items={collected} compact />
      </div>
      <div className="wrapped-progress" role="progressbar" aria-valuemin={0} aria-valuemax={progress.total} aria-valuenow={progress.completedCount} aria-valuetext={t(lang, "sectionProgress", {count: progress.completedCount, total: progress.total})} aria-label={t(lang, "collectionLabel")}>
        <span style={{ width: `${progress.ratio * 100}%` }} />
      </div>
      <p className="wrapped-save-status" role="status">{t(lang, readingMedia ? "readingMedia" : saved ? "progressSaved" : "saveFailed")}</p>

      <div className="wrapped-question-body" key={current.id} onInput={() => setLocalError("")}>
        {current.category === "credentials" && <Icon name="credentials"/>}
        {review && justSaved && <span className="wrapped-saved-mark" aria-hidden="true">✓</span>}
        <h2 ref={headingRef} tabIndex={-1}>{title}</h2>
        {help && <p className="wrapped-help">{help}</p>}
        {example && <p className="wrapped-example">{example}</p>}

        {(current.input === "text" || current.input === "textarea") && (
          <label className="wrapped-field">
            <span className="wrapped-sr">{title}</span>
            {current.input === "textarea" ? (
              <textarea ref={(node) => { inputRef.current = node; }} lang={draft.inputLang} dir={inputDir} value={fieldValue()} placeholder={current.placeholderKey ? t(lang, current.placeholderKey) : ""} onChange={(event) => updateField(event.target.value)} />
            ) : (
              <input ref={(node) => { inputRef.current = node; }} lang={draft.inputLang} dir={current.field === "url" ? "ltr" : inputDir}
                aria-required={!current.optional || noJobName} aria-invalid={Boolean(localError)}
                value={isCredential ? pendingText : fieldValue()} placeholder={current.placeholderKey ? t(lang, current.placeholderKey) : ""}
                onChange={(event) => isCredential ? setPendingText(event.target.value) : updateField(event.target.value)} onKeyDown={onKeyDown} />
            )}
          </label>
        )}

        {current.input === "year" && (
          <label className="wrapped-field">
            <span className="wrapped-sr">{title}</span>
            <select ref={(node) => { inputRef.current = node; }} value={draft.year} onChange={(event) => onDraft({ ...draft, year: event.target.value })}>
              {yearOptions(draft.year).map((year) => <option key={year}>{year}</option>)}
            </select>
          </label>
        )}

        {current.input === "photo" && current.id === "photo" && (
          <div className="wrapped-photo-card">
            {draft.photoUrl ? <img src={draft.photoUrl} alt={t(lang, "photoLabel")} /> : <div className="wrapped-photo-placeholder"><Icon name="profile" /></div>}
            <div className="wrapped-actions">
              <label className="wrapped-secondary wrapped-file">
                {draft.photoUrl ? t(lang, "replacePhoto") : t(lang, "uploadPhoto")}
                <input type="file" disabled={readingMedia} accept="image/*" onChange={(event) => { onPhoto(event.target.files?.[0]); event.target.value = ""; }} />
              </label>
              {draft.photoUrl && <button type="button" disabled={readingMedia} className="wrapped-secondary" onClick={() => onDraft((currentDraft) => ({ ...currentDraft, photoUrl: "" }))}>{t(lang, "removePhoto")}</button>}
            </div>
          </div>
        )}

        {current.input === "photo" && current.entryId && (
          <div className="wrapped-photo-card">
            {draft.projects.find((project) => project.id === current.entryId)?.mediaUrl ? (
              <img src={draft.projects.find((project) => project.id === current.entryId)?.mediaUrl} alt="" />
            ) : <div className="wrapped-photo-placeholder"><Icon name="projects" /></div>}
            <label className="wrapped-secondary wrapped-file">
              {t(lang, "projectMedia")}
              <input type="file" disabled={readingMedia} accept="image/*,video/*" onChange={(event) => { onProjectMedia(current.entryId!, event.target.files?.[0]); event.target.value = ""; }} />
            </label>
            {draft.projects.find((p) => p.id === current.entryId)?.mediaUrl &&
              <button type="button" disabled={readingMedia} className="wrapped-text-button" onClick={() => onDraft({
                ...draft, projects: draft.projects.map((p) => p.id === current.entryId ? { ...p, mediaUrl: "", mediaKind: "" } : p),
              })}>{t(lang, "remove")}</button>}
          </div>
        )}

        {current.input === "choice" && (
          <div className="wrapped-choice-grid" role="group" aria-label={title}>
            {BACKGROUND_CHOICES.map((choice) => (
              <button key={choice.id} type="button" aria-pressed={inferBackgroundChoice(draft, cursor) === choice.id} className={`wrapped-style ${inferBackgroundChoice(draft, cursor) === choice.id ? "is-active" : ""}`} onClick={() => chooseBackground(choice.id)}>
                <Icon name={choice.id} />
                {t(lang, choice.label)}
              </button>
            ))}
            {draft.workPath && inferBackgroundChoice(draft, cursor) !== "skip" && <details>
              <summary>{t(lang, "showMoments")}</summary>
              {CAREER_MOMENTS.filter(({ id }) => {
                if (id === "freelance") return draft.workPath === "freelance";
                if (id === "internship") return draft.workPath === "student" || draft.workPath === "employed";
                if (id === "seekingFirstJob" || id === "startedJourney") return draft.workPath === "skip" || draft.workPath === "student";
                return draft.workPath === "employed";
              }).map(({ id }) => <label key={id} className="wrapped-check">
                <input type="checkbox" checked={draft.careerMoments.includes(id)} onChange={(event) =>
                  onDraft({ ...draft, careerMoments: event.target.checked ? [...draft.careerMoments, id] : draft.careerMoments.filter((item) => item !== id) })}/>
                {momentLabel(lang, id)}
              </label>)}
            </details>}
          </div>
        )}

        {current.input === "achievement" && (
          <label className="wrapped-field">
            <span className="wrapped-sr">{title}</span>
            <textarea ref={(node) => { inputRef.current = node; }} lang={draft.inputLang} dir={inputDir} value={pendingText} placeholder={t(lang, "qAchievementPlaceholder")} onChange={(event) => setPendingText(event.target.value)} />
          </label>
        )}

        {current.input === "achievementReview" && (
          <EntryList
            items={namedAchievements(draft).map((entry, index) => ({ id: entry.id, label: entry.text, index }))}
            lang={lang}
            onEdit={(id) => onCursor((value) => ({ ...value, editor: { kind: "achievement", id, isNew: false }, questionId: "achievement.ask" }))}
            onRemove={(id) => {
              if (!window.confirm(t(lang, "confirmRemove"))) return;
              onDraft((currentDraft) => {
                const achievementEntries = currentDraft.achievementEntries.filter((entry) => entry.id !== id);
                return { ...currentDraft, achievementEntries, highlights: syncHighlights(achievementEntries) };
              });
            }}
            onAdd={() => {
              const entry = createAchievement();
              onCursor((value) => ({ ...value, editor: { kind: "achievement", id: entry.id, isNew: true }, questionId: "achievement.ask" }));
            }}
            addLabel={t(lang, "addAnother")}
          />
        )}

        {current.input === "projectGate" && (
          <div className="wrapped-actions">
            <button type="button" className="wrapped-primary" onClick={startProject}>{t(lang, "addProjectNow")}</button>
            <button type="button" className="wrapped-secondary" onClick={skipQuestion}>{t(lang, "continueWithoutProjects")}</button>
          </div>
        )}

        {current.input === "projectReview" && (
          <EntryList
            items={namedProjectEntries(draft).map((project, index) => ({ id: project.id, label: project.name, index }))}
            lang={lang}
            onEdit={(id) => onCursor((value) => ({ ...value, editor: { kind: "project", id, isNew: false, original: draft.projects.find((p) => p.id === id) }, questionId: `project.name:${id}` }))}
            onRemove={(id) => {
              if (!window.confirm(t(lang, "confirmRemove"))) return;
              onDraft((currentDraft) => ({ ...currentDraft, projects: currentDraft.projects.filter((project) => project.id !== id) }));
            }}
            onAdd={startProject}
            addLabel={t(lang, "addProject")}
          />
        )}

        {current.input === "skills" && (
          <div className="wrapped-stack">
            <div className="wrapped-chip-row">
              {skillTags(draft).map((skill) => (
                <button key={skill} type="button" className="wrapped-chip" onClick={() => removeSkill(skill)} aria-label={`${t(lang, "remove")} ${skill}`}>
                  {skill} ×
                </button>
              ))}
            </div>
            <div className="wrapped-skill-input">
            <label className="wrapped-field">
              <span className="wrapped-sr">{title}</span>
              <input
                ref={(node) => { inputRef.current = node; }}
                lang={draft.inputLang}
                dir={inputDir}
                value={skillInput}
                placeholder={t(lang, "qSkillsPlaceholder")}
                onChange={(event) => {
                  const value = event.target.value;
                  if (!(event.nativeEvent as InputEvent).isComposing && /[,،]$/.test(value)) addSkills(value);
                  else setSkillInput(value);
                }}
                onPaste={(event) => {
                  const text = event.clipboardData.getData("text");
                  if (/[,،\n]/.test(text)) {
                    event.preventDefault();
                    addSkills([skillInput, text].join("\n"));
                  }
                }}
                onKeyDown={(event) => {
                  if (event.nativeEvent.isComposing) return;
                  if (event.key === "Enter") {
                    event.preventDefault();
                    addSkills(skillInput);
                  }
                  if (event.key === "Backspace" && !skillInput) {
                    const tags = skillTags(draft);
                    if (tags.length) removeSkill(tags[tags.length - 1]);
                  }
                }}
              />
            </label>
            <label className="wrapped-field">
              <span className="wrapped-sr">{t(lang, "skillGroup")}</span>
              <select value={skillGroup} onChange={(event) => onCursor({ ...cursor, skillGroup: event.target.value as FlowCursor["skillGroup"] })}>
                <option value="skillsLearned">{t(lang, "categorySkills")}</option>
                <option value="technicalSkills">{t(lang, "skillsLabel")}</option>
                <option value="softSkills">{t(lang, "softSkillsLabel")}</option>
              </select>
            </label>
            </div>
            <p className="wrapped-help">{t(lang, "skillSuggestions")}</p>
            <div className="wrapped-chip-row">
              {SUGGESTIONS.map((key) => (
                <button key={key} type="button" className="wrapped-chip is-suggestion" disabled={skillTags(draft).some((skill) => normalizeTag(skill) === normalizeTag(t(draft.inputLang, key)))} onClick={() => {
                  addSkills(t(draft.inputLang, key), true);
                }}>{t(draft.inputLang, key)}</button>
              ))}
            </div>
          </div>
        )}

        {current.input === "credentialGate" && (
          <div className="wrapped-actions">
            <button type="button" className="wrapped-primary" onClick={() => onCursor((value) => ({ ...value, editor: { kind: "cert", id: "new", isNew: true }, questionId: "cert.add" }))}>{t(lang, "addCertification")}</button>
            <button type="button" className="wrapped-secondary" onClick={() => onCursor((value) => ({ ...value, editor: { kind: "course", id: "new", isNew: true }, questionId: "course.add" }))}>{t(lang, "addCourse")}</button>
            <button type="button" className="wrapped-text-button" onClick={skipQuestion}>{t(lang, "skipCredentials")}</button>
          </div>
        )}

        {current.input === "credentialReview" && (
          <div className="wrapped-stack">
            <EntryList
              items={[
                ...credentialList(draft.certifications).map((text, index) => ({ id: `cert:${text}`, label: `${t(lang, "kindCert")}: ${text}`, index })),
                ...credentialList(draft.courses).map((text, index) => ({ id: `course:${text}`, label: `${t(lang, "kindCourse")}: ${text}`, index: credentialList(draft.certifications).length + index })),
              ]}
              lang={lang}
              onEdit={(id) => {
                const [kind, ...rest] = id.split(":");
                const text = rest.join(":");
                onCursor((value) => ({
                  ...value,
                  editor: { kind: kind === "cert" ? "cert" : "course", id: text, isNew: false },
                  questionId: kind === "cert" ? "cert.add" : "course.add",
                }));
              }}
              onRemove={(id) => {
                if (!window.confirm(t(lang, "confirmRemove"))) return;
                const [kind, ...rest] = id.split(":");
                const text = rest.join(":");
                onDraft((currentDraft) => kind === "cert"
                  ? { ...currentDraft, certifications: credentialList(currentDraft.certifications).filter((item) => item !== text).join("\n") }
                  : { ...currentDraft, courses: credentialList(currentDraft.courses).filter((item) => item !== text).join("\n") });
              }}
              onAdd={() => onCursor((value) => ({ ...value, editor: { kind: "cert", id: "new", isNew: true }, questionId: "cert.add" }))}
              addLabel={t(lang, "addCertification")}
            />
            <button type="button" className="wrapped-secondary" onClick={() => onCursor((value) => ({ ...value, editor: { kind: "course", id: "new", isNew: true }, questionId: "course.add" }))}>{t(lang, "addCourse")}</button>
          </div>
        )}

        {current.input === "jobReview" && (
          <EntryList
            items={namedJobEntries(draft).map((job, index) => ({ id: job.id, label: [job.title, job.company].filter(Boolean).join(" · "), index }))}
            lang={lang}
            onEdit={(id) => onCursor((value) => ({ ...value, editor: { kind: "job", id, isNew: false, original: draft.jobs.find((job) => job.id === id) }, questionId: `job.company:${id}` }))}
            onRemove={(id) => {
              if (!window.confirm(t(lang, "confirmRemove"))) return;
              onDraft((currentDraft) => ({ ...currentDraft, jobs: currentDraft.jobs.filter((job) => job.id !== id) }));
            }}
            onAdd={startJob}
            addLabel={namedJobEntries(draft).length ? t(lang, "addRole") : t(lang, "addRoleNow")}
          />
        )}

        {current.input === "checks" && current.entryId && (
          <div className="wrapped-stack">
            <label className="wrapped-check">
              <input type="checkbox" checked={Boolean(draft.jobs.find((job) => job.id === current.entryId)?.startedThisYear)} onChange={(event) => onDraft((currentDraft) => ({ ...currentDraft, jobs: currentDraft.jobs.map((job) => job.id === current.entryId ? { ...job, startedThisYear: event.target.checked } : job) }))} />
              {t(lang, "startedThisYearLabel")}
            </label>
            <label className="wrapped-check">
              <input type="checkbox" checked={Boolean(draft.jobs.find((job) => job.id === current.entryId)?.current)} onChange={(event) => onDraft((currentDraft) => ({ ...currentDraft, jobs: currentDraft.jobs.map((job) => job.id === current.entryId ? { ...job, current: event.target.checked } : job) }))} />
              {t(lang, "stillHere")}
            </label>
          </div>
        )}
      </div>

      {(error || localError) && <p className="wrapped-error" role="alert">{localError || error}</p>}

      {!gate && (
        <div className="wrapped-actions wrapped-question-nav">
          {cursor.editor.kind && <button type="button" disabled={readingMedia} className="wrapped-text-button" onClick={cancelEditor}>{t(lang, "cancel")}</button>}
          {canSkip && (
            <button type="button" disabled={readingMedia} className="wrapped-text-button" onClick={cursor.editor.kind ? handleContinue : skipQuestion}>{t(lang, "skipForNow")}</button>
          )}
          {canSkipSection && (
            <button type="button" className="wrapped-text-button" onClick={skipCategory}>{t(lang, "skipCategory")}</button>
          )}
          {canSaveEntry && current.input !== "photo" && current.field !== "milestones" && (
            <button type="button" className="wrapped-secondary" onClick={() => {
              setJustSaved(true);
              onCursor({ ...cursor, editor: { kind: "", id: "", isNew: false }, questionId: cursor.editor.kind === "job" ? "jobs.review" : "projects.review" });
            }}>{t(lang, "finishEntry")}</button>
          )}
          <button type="button" disabled={readingMedia} className="wrapped-primary" onClick={handleContinue}>
            {t(lang, "continue")}
          </button>
        </div>
      )}
    </section>
  );
}

function EntryList({
  items,
  lang,
  onEdit,
  onRemove,
  onAdd,
  addLabel,
}: {
  items: { id: string; label: string; index: number }[];
  lang: Lang;
  onEdit: (id: string) => void;
  onRemove: (id: string) => void;
  onAdd: () => void;
  addLabel: string;
}) {
  return (
    <div className="wrapped-stack">
      <ol className="wrapped-entry-list">
        {items.map((item) => (
          <li key={item.id}>
            <span>{String(item.index + 1).padStart(2, "0")}</span>
            <strong>{item.label}</strong>
            <button type="button" className="wrapped-text-button" onClick={() => onEdit(item.id)}>{t(lang, "edit")}</button>
            <button type="button" className="wrapped-text-button" onClick={() => onRemove(item.id)}>{t(lang, "remove")}</button>
          </li>
        ))}
      </ol>
      <button type="button" className="wrapped-secondary" onClick={onAdd}>{addLabel}</button>
    </div>
  );
}
