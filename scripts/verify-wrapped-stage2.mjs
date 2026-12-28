import { createServer } from "vite";
import fs from "node:fs";
import { fileURLToPath } from "node:url";

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

const server = await createServer({
  root: fileURLToPath(new URL("../", import.meta.url)),
  server: { middlewareMode: true, hmr: false },
  appType: "custom",
});

try {
  const draftMod = await server.ssrLoadModule("/app/wrapped/draft.ts");
  const questions = await server.ssrLoadModule("/app/wrapped/questionFlow.ts");
  const story = await server.ssrLoadModule("/app/wrapped/story.ts");
  const i18n = await server.ssrLoadModule("/app/wrapped/i18n.ts");
  const read = (file) => fs.readFileSync(new URL(`../app/wrapped/${file}`, import.meta.url), "utf8");
  const css = read("CareerWrapped.css");
  const ui = read("Questionnaire.tsx");
  const app = read("CareerWrapped.tsx");
  const translate = await server.ssrLoadModule("/app/wrapped/translate.ts");

  const cursor = draftMod.createFlowCursor();
  const blank = draftMod.createDraft();
  const firstFlow = questions.buildQuestions(blank, cursor);
  assert(!blank.jobs.length && !blank.projects.length && !blank.achievementEntries.length, "No empty entries in new drafts");
  assert(questions.credentialList("Design، design, Research\nResearch").length === 2, "Mixed delimiters and duplicates");
  assert(firstFlow[0].id === "name", "Questionnaire should start with the name question");
  assert(firstFlow.filter((item) => item.category === "profile").length >= 4, "Profile should keep name, year, title, and photo");
  assert(firstFlow.some((item) => item.id === "achievement.ask"), "Empty drafts should ask for one achievement at a time");
  assert(!firstFlow.some((item) => item.id.startsWith("job.")), "A new draft should not force job questions");

  const unemployed = draftMod.createDraft();
  unemployed.name = "Noor";
  unemployed.workPath = "skip";
  unemployed.achievementEntries = [{ id: "a1", text: "Finished a personal project" }];
  unemployed.technicalSkills = "Research";
  const unemployedCursor = { ...cursor, backgroundChoice: "preparing" };
  const unemployedFlow = questions.buildQuestions(unemployed, unemployedCursor);
  assert(!unemployedFlow.some((item) => item.id.startsWith("job.")), "Preparing users should not see employer questions");
  assert(unemployedFlow.some((item) => item.id === "preparing.working"), "Preparing users should get respectful follow-up questions");
  assert(story.namedJobs(unemployed).length === 0, "Skipped work paths must stay out of the video");
  assert(story.achievementItems(unemployed).length === 1, "A single achievement should still count");
  assert(story.skillItems(unemployed).length === 1, "An independently learned skill should still count");

  const student = draftMod.createDraft();
  student.workPath = "student";
  const studentFlow = questions.buildQuestions(student, { ...cursor, backgroundChoice: "studying" });
  assert(studentFlow.some((item) => item.id === "student.study"), "Students should be asked what they studied");
  assert(!studentFlow.some((item) => item.id.startsWith("job.")), "Students should not be forced through employment questions");

  const freelancer = draftMod.createDraft();
  freelancer.workPath = "freelance";
  freelancer.projects = [
    { ...draftMod.createProject(), id: "p1", name: "Campaign" },
    { ...draftMod.createProject(), id: "p2", name: "Workshop" },
  ];
  const freelanceFlow = questions.buildQuestions(freelancer, { ...cursor, backgroundChoice: "freelance" });
  assert(freelanceFlow.some((item) => item.id === "projects.review"), "Named projects should appear as a compact review");
  assert(freelanceFlow.some((item) => item.id === "freelance.work"), "Freelancers should get freelance questions");
  freelancer.projects = freelancer.projects.filter((project) => project.id !== "p2");
  assert(story.namedProjects(freelancer).length === 1, "Removing a project should update summary counts");

  const employed = draftMod.createDraft();
  employed.workPath = "employed";
  employed.jobs = [
    { ...draftMod.createJob(), id: "j1", company: "Northwind", title: "Analyst" },
    { ...draftMod.createJob(), id: "j2", company: "Contoso", title: "Lead" },
  ];
  const employedFlow = questions.buildQuestions(employed, { ...cursor, backgroundChoice: "working" });
  assert(employedFlow.some((item) => item.id === "jobs.review"), "Employed users should review saved roles");
  employed.workPath = "freelance";
  employed.graduation = "Hidden studies";
  employed.freelanceProjects = "Visible work";
  employed.freelanceAchievements = "Independent achievement";
  const freelanceOnly = questions.activeAnswers(employed, cursor);
  assert(!freelanceOnly.jobs.length && !freelanceOnly.graduation, "Inactive paths cannot reach the video");
  assert(!translate.translationFields(freelanceOnly).some((field) => field.key.startsWith("job.")), "Do not translate inactive jobs");
  assert(story.achievementItems(freelanceOnly).includes("Independent achievement"), "Active freelance achievement should count");
  assert(employed.jobs.length === 2, "Changing work path must keep previously entered jobs");
  employed.workPath = "employed";
  const jobsOnly = questions.activeAnswers(employed, cursor);
  assert(!story.achievementItems(jobsOnly).includes("Independent achievement"), "Hidden freelance achievements cannot count");
  assert(story.namedJobs(jobsOnly).length === 2, "Restore both roles in the active video");
  assert(employed.graduation === "Hidden studies", "Filtering cannot mutate source answers");
  assert(questions.buildQuestions(employed, { ...cursor, backgroundChoice: "working" }).some((item) => item.id === "jobs.review"), "Returning to employed should restore job review");

  const progressBefore = questions.categoryProgress({ ...cursor, completed: ["profile", "achievements"] }, "projects");
  freelancer.projects.push({ ...draftMod.createProject(), id: "p3", name: "Another project" });
  const progressAfter = questions.categoryProgress({ ...cursor, completed: ["profile", "achievements"] }, "projects");
  assert(progressBefore.ratio === progressAfter.ratio, "Adding another project should not reduce category progress");
  const skipped = questions.categoryProgress({ ...cursor, skipped: ["projects"] }, "skills");
  assert(skipped.completedCount === 1, "Skipping an optional category should count as completing it");

  const years = questions.yearOptions("2024");
  assert(years.includes("2024") && years.includes(String(new Date().getFullYear())), "Year selector should keep the draft year and allow earlier years");

  const keys = [
    "welcomeTitle",
    "getStarted",
    "continueDraft",
    "startOver",
    "qName",
    "qAchievement",
    "skipForNow",
    "progressSaved",
    "createWrapped",
    "qProjectTools",
    "pathPreparing",
    "translateChanged",
  ];
  for (const key of keys) {
    assert(i18n.t("en", key) && i18n.t("ar", key), `Missing bilingual copy for ${key}`);
    assert(i18n.t("en", key) !== i18n.t("ar", key) || key === "getStarted", `Arabic copy should be localized for ${key}`);
  }

  assert(ui.includes("wrapped-question"), "Questionnaire should render one question panel");
  assert(app.includes("WelcomeScreen") && app.includes("SummaryScreen"), "Career Wrapped should use the Stage 2 welcome and summary screens");
  assert(!app.includes("FORM_STEPS"), "Old multi-field form steps should be gone");
  assert(css.includes("prefers-reduced-motion"), "Animations must respect reduced motion");
  assert(css.includes("max-width: 680px"), "Questionnaire container should stay comfortably centered");

  console.log("Stage 2 questionnaire checks passed");
} finally {
  await server.close();
}
