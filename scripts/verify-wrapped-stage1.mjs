import { createServer } from "vite";

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

const server = await createServer({
  root: process.cwd(),
  server: { middlewareMode: true },
  appType: "custom",
});

try {
  const draftMod = await server.ssrLoadModule("/app/wrapped/draft.ts");
  const story = await server.ssrLoadModule("/app/wrapped/story.ts");
  const timeline = await server.ssrLoadModule("/app/wrapped/timeline.ts");
  const catalog = await server.ssrLoadModule("/app/wrapped/catalog.ts");
  const translate = await server.ssrLoadModule("/app/wrapped/translate.ts");

  const theme = catalog.themeFromStyle("minimal");

  const minimal = draftMod.createDraft();
  minimal.name = "Alex Morgan";
  const minimalStats = story.storyStats(minimal);
  assert(minimalStats.length === 0, "Minimal draft should not invent statistics");
  assert(story.certificationItems(minimal).length === 0, "Minimal draft should not invent certifications");
  assert(!story.journeyLines(minimal).some((line) => /freelance practice|first full-time|foundation/i.test(line)), "Minimal journey should stay neutral");
  const minimalScenes = story.activeSceneIds(minimal);
  assert(minimalScenes.includes("opening") && minimalScenes.includes("closing"), "Minimal video still needs opening and closing");
  assert(!minimalScenes.includes("projects"), "Minimal video should omit empty projects");

  const mixed = draftMod.createDraft();
  mixed.name = "Sara";
  mixed.certifications = "AWS Cloud Practitioner\nAZ-900";
  mixed.courses = "IELTS\nBootcamp\nPython course";
  mixed.technicalSkills = "React, react, TypeScript";
  mixed.achievementEntries = [
    { id: "1", text: "Won hackathon" },
    { id: "2", text: "Won hackathon" },
    { id: "3", text: "Shipped portfolio" },
  ];
  mixed.highlights = draftMod.syncHighlights(mixed.achievementEntries);
  assert(story.certificationItems(mixed).length === 2, "Courses must not be counted as certifications");
  assert(story.courseItems(mixed).length === 3, "Courses should stay in their own category");
  assert(story.skillItems(mixed).length === 2, "Duplicate skills should collapse");
  assert(story.achievementItems(mixed).length === 2, "Exact duplicate achievements should collapse once");
  const stats = Object.fromEntries(story.storyStats(mixed).map((item) => [item.kind, item.value]));
  assert(stats.certs === 2, "Certification stat should count only certifications");
  assert(stats.courses === 3, "Course stat should count courses separately");

  const jobs = draftMod.createDraft();
  jobs.workPath = "employed";
  jobs.jobs = [1, 2, 3, 4, 5].map((n) => ({
    ...draftMod.createJob(),
    company: `Company ${n}`,
    title: `Role ${n}`,
    achievements: `Achievement ${n}`,
  }));
  assert(story.experienceCards(jobs).length === 5, "All jobs must remain available for the video");
  jobs.workPath = "freelance";
  jobs.freelanceProjects = "Brand site";
  assert(story.namedJobs(jobs).length === 0, "Inactive jobs should stay out of the generated video");
  assert(jobs.jobs.length === 5, "Inactive jobs must remain in the draft");
  jobs.workPath = "employed";
  assert(story.namedJobs(jobs).length === 5, "Returning to employed should restore jobs to the video");

  const large = draftMod.createDraft();
  large.name = "Large Dataset";
  large.projects = Array.from({ length: 10 }, (_, index) => ({
    ...draftMod.createProject(),
    name: `Project ${index + 1}`,
    description: "A long description that should remain available in the generated video.",
    technologies: "React, TypeScript, Vite, Canvas, CSS, Arabic",
  }));
  large.achievementEntries = Array.from({ length: 15 }, (_, index) => ({ id: String(index), text: `Achievement ${index + 1}` }));
  large.technicalSkills = Array.from({ length: 20 }, (_, index) => `Skill ${index + 1}`).join("\n");
  large.certifications = Array.from({ length: 8 }, (_, index) => `Cert ${index + 1}`).join("\n");
  large.workPath = "employed";
  large.jobs = Array.from({ length: 5 }, (_, index) => ({
    ...draftMod.createJob(),
    company: `Org ${index + 1}`,
    title: `Title ${index + 1}`,
  }));
  assert(story.namedProjects(large).length === 10, "All named projects must be kept");
  assert(story.achievementItems(large).length === 15, "All achievements must be kept");
  assert(story.skillItems(large).length === 20, "All skills must be kept");
  assert(story.certificationItems(large).length === 8, "All certifications must be kept");
  const built = timeline.buildTimeline(large, theme);
  assert(built.scenes.every((scene) => scene.pageCount >= 1), "Timeline scenes need page metadata");
  assert(built.duration > 0, "Timeline duration must be positive");
  const experiencePages = built.scenes.filter((scene) => scene.id === "experience");
  assert(experiencePages.length >= 1, "Experience scene must exist for five jobs");

  const arabic = draftMod.createDraft();
  arabic.uiLang = "ar";
  arabic.inputLang = "ar";
  arabic.videoLang = "ar";
  arabic.name = "فيصل الحذيفي الطويل جدا للاختبار";
  arabic.technicalSkills = "React, تصميم واجهات, TypeScript";
  assert(story.skillItems(arabic).length === 3, "Mixed Arabic and English skills should parse");

  const source = draftMod.createDraft();
  source.inputLang = "en";
  source.videoLang = "ar";
  source.name = "Alex";
  source.title = "Designer";
  const firstVideo = translate.syncVideoDraft(source, null, null);
  firstVideo.title = "مصمم";
  source.title = "Designer";
  const kept = translate.syncVideoDraft(source, source, firstVideo);
  assert(kept.title === "مصمم", "Unchanged originals should keep manual translations");
  const changed = { ...source, title: "Lead Designer" };
  const refreshed = translate.syncVideoDraft(changed, source, firstVideo);
  assert(refreshed.title === "Lead Designer", "Changed originals should refresh the video-language field");

  const overlap = {
    ...minimal, year: "2026", certifications: "Cloud Computing Bootcamp, IELTS, Analytics",
    courses: "Analytics, AWS Certified AI Practitioner",
    achievementEntries: ["Graduated from ABC Cloud Computing Bootcamp", "Completed the Analytics course",
      "Finished AWS Certified AI Practitioner Course"].map(text => draftMod.createAchievement(text)),
    projects: [{ ...draftMod.createProject(), name: "Atlas", description: "Maps local walks." }],
    goals: "In 2027 I want to travel.", skillsToDevelop: "Spanish", projectsToBuild: "A guide", ambitions: "Write",
  };
  assert(story.credentialItems(overlap).map(c => c.text).join(",") === "IELTS,Analytics",
    "Keep distinct credentials even when the corresponding course is already shown");
  const scenes = timeline.buildTimeline(overlap, theme).scenes;
  const rows = id => scenes.filter(s => s.id === id).flatMap(s => s.composition.rows);
  assert(rows("projects")[1].parts[0].text === "Maps local walks.", "Description follows project name");
  const headings = rows("ahead").filter(row => row.role === "year").map(row => row.parts[0].text);
  assert(new Set(headings).size === 4 && !headings.join("").includes("2027"), "Avoid repeating the goal year");
  console.log("Stage 1 story/timeline/translation checks passed");
} finally {
  await server.close();
}
