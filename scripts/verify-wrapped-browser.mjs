// Optional integration checks. Run with the Vite server up and playwright-core
// available on NODE_PATH. No application dependency or persistent profile.
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import assert from "node:assert/strict";
const { chromium } = createRequire(import.meta.url)("playwright-core");
const browser = await chromium.launch({ channel: "chrome", headless: true });
const url = process.env.WRAPPED_URL ?? "http://127.0.0.1:5173/Portfolio/wrapped";
const errors = [];
const widths = [320, 360, 375, 390, 414, 768, 1024, 1440, 1920];
const tests = process.argv.slice(2);
let page;
const button = (name) => page.getByRole("button", { name, exact: true });
const click = (name) => button(name).click();
const next = () => click("Continue");
const phase = (value) => page.locator(`[data-phase="${value}"]`).waitFor();
const question = (id) => page.locator(`[data-question-id^="${id}"]`).waitFor();
const input = () => page.getByRole("textbox").first();
const answer = async (value) => { await input().fill(value); await next(); };
const draft = () => page.evaluate(() => JSON.parse(sessionStorage.getItem("career-wrapped-draft")));
const shot = async (name) => {
  await page.evaluate(() => document.fonts.ready);
  const path = join(tmpdir(), `career-stage2-${name}.png`);
  await page.screenshot({ path, fullPage: true, animations: "disabled" });
  console.log(path);
};
async function checkWidths(name) {
  for (const width of widths) {
    await page.setViewportSize({ width, height: width < 450 ? 680 : 900 });
    const result = await page.evaluate(async () => {
      await document.fonts.ready;
      const nodes = [...document.querySelectorAll(".wrapped-app :is(h1,h2,button,input:not([type=file]),select,textarea,summary)")];
      const visible = nodes.filter((node) => node.checkVisibility() && node.getClientRects().length);
      const rects = visible.map((node) => node.getBoundingClientRect());
      const overlaps = [];
      rects.forEach((a, i) => rects.forEach((b, j) => {
        if (j > i && Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 &&
          Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1) {
          overlaps.push([visible[i].outerHTML.slice(0,100), visible[j].outerHTML.slice(0,100)]);
        }
      }));
      return {
        overflow: document.documentElement.scrollWidth > innerWidth,
        clipped: rects.some((r) => r.left < -1 || r.right > innerWidth + 1 || r.bottom + scrollY > document.documentElement.scrollHeight + 1),
        overlap: overlaps.length ? overlaps : false,
      };
    });
    assert.deepEqual(result, { overflow: false, clipped: false, overlap: false }, `${name} ${width}: ${JSON.stringify(result)}`);
  }
  await page.setViewportSize({ width: 1280, height: 840 });
  console.log(name, "geometry passed:", widths.join(", "));
}
async function start(options = {}) {
  if (page) await page.context().close();
  page = await browser.newPage({ viewport: { width: 1280, height: 840 }, reducedMotion: "reduce", ...options });
  page.setDefaultTimeout(8000);
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto(url, { waitUntil: "domcontentloaded" });
  await phase("welcome");
}
async function profile(path) {
  await click("Get started");
  await answer("Noor Ali");
  await next();
  await click("Skip for now");
  await click("Skip for now");
  await question("background");
  if (path) await click(path);
  await next();
  await question("achievement.ask");
}
async function toExperience() {
  await click("Skip for now");
  await click("Continue without projects");
  await click("Skip for now");
  await click("Skip for now");
}
try {
  if (!tests.length || tests.includes("paths")) {
    await start();
    await checkWidths("welcome");
    await shot("welcome");
    await profile("I was preparing for my next opportunity.");
    await page.setViewportSize({ width: 320, height: 340 });
    await input().focus();
    await input().scrollIntoViewIfNeeded();
    assert.equal(await input().evaluate((el) => el.getBoundingClientRect().bottom <= innerHeight), true);
    await input().fill("Returned to studying");
    await page.keyboard.press("Enter");
    assert.equal(await input().inputValue(), "Returned to studying\n");
    await page.reload();
    await click("Continue where I left off");
    assert.equal(await input().inputValue(), "Returned to studying\n");
    await next();
    await click("Add another");
    await answer("Practiced writing");
    await next();
    await click("Continue without projects");
    await answer("Research");
    await click("Skip for now");
    await question("preparing.working");
    await click("Skip this section");
    await click("Skip this section");
    await phase("summary");
    await page.reload();
    await page.reload();
    await click("Continue where I left off");
    await phase("summary");
    await page.setViewportSize({ width: 1280, height: 840 });
    assert.equal((await draft()).jobs.length, 0);
    assert.equal((await draft()).skillsLearned, "Research");
    console.log("B/F: opportunity path, no job, pending text, refresh passed");

    await start();
    await profile("I was studying.");
    await click("Skip for now");
    await click("Continue without projects");
    await click("Skip for now");
    await click("Add a course");
    await answer("Photography");
    await click("Edit");
    await answer("Photography basics");
    await next();
    await question("student.study");
    await answer("Visual arts");
    await click("Skip this section");
    await click("Skip this section");
    await phase("summary");
    assert.equal((await draft()).certifications, "");
    assert.equal((await draft()).courses, "Photography basics");
    assert.equal((await draft()).graduation, "Visual arts");
    console.log("C: student and course editing passed");

    await start();
    await profile("I was freelancing.");
    await click("Back");
    await checkWidths("background");
    await page.locator("summary").click();
    await checkWidths("expanded milestones");
    await page.locator("summary").click();
    await shot("background");
    await next();
    await answer("Hosted a community workshop");
    await next();
    await click("Add a project");
    await answer("Community newsletter");
    await input().fill("Interviewed local artists");
    await click("Back");
    await next();
    assert.equal(await input().inputValue(), "Interviewed local artists");
    await click("Save entry");
    await click("Add another project");
    await input().fill("Photo essay");
    await click("Save entry");
    await button("Edit").first().click();
    await input().fill("Discard changes");
    await click("Cancel");
    assert.equal((await draft()).projects[0].name, "Community newsletter");
    await button("Edit").first().click();
    await input().fill("Arts newsletter");
    await click("Save entry");
    await checkWidths("project review");
    await shot("projects");
    page.once("dialog", (dialog) => dialog.accept());
    await button("Remove").last().click();
    await next();
    await input().evaluate((node) => {
      const clipboardData = new DataTransfer();
      clipboardData.setData("text/plain", "Research, research، Writing");
      node.dispatchEvent(new ClipboardEvent("paste", { clipboardData, bubbles: true, cancelable: true }));
    });
    await click("Design");
    await checkWidths("skill chips");
    await shot("skills");
    await next();
    await click("Add a certification");
    await answer("Design fundamentals");
    await next();
    await answer("Editorial work");
    await answer("Local artists");
    await answer("Published six issues");
    await click("Skip this section");
    await phase("summary");
    assert.equal((await draft()).projects.length, 1);
    assert.equal((await draft()).projects[0].name, "Arts newsletter");
    await button("03 Skills Edit").waitFor();
    await checkWidths("summary");
    await shot("summary");
    console.log("D: project CRUD, freelance details and counts passed");

    await start();
    await profile("I was working.");
    await toExperience();
    await click("Add a role");
    await answer("East");
    await answer("Editor");
    await input().fill("Trained a team");
    await click("Save entry");
    await click("Add another role");
    await answer("West");
    await input().fill("Writer");
    await click("Save entry");
    await next();
    await click("Skip this section");
    for (const path of ["I was studying.", "I was working."]) {
      await click("Edit my answers");
      await click("Your year");
      await click(path);
      await next();
      await phase("summary");
      assert.equal((await draft()).jobs.length, 2);
      assert.equal(await button("02 Professional experience Edit").count(), path.includes("working") ? 1 : 0);
    }
    await click("02 Professional experience Edit");
    assert.equal(await button("Edit").count(), 2);
    await next();
    await phase("summary");
    console.log("E: two jobs preserved, hidden, and restored");
  }
  if (!tests.length || tests.includes("languages")) {
    for (const ar of [true, false]) {
      await start();
      const advance = () => click(ar ? "متابعة" : "Continue");
      const skip = () => click(ar ? "تخطي الآن" : "Skip for now");
      if (ar) await click("العربية");
      await page.getByRole("combobox").last().selectOption(ar ? "en" : "ar");
      await click(ar ? "ابدأ" : "Get started");
      assert.equal(await page.locator(".wrapped-app").getAttribute("dir"), ar ? "rtl" : "ltr");
      await input().fill(ar ? "نور علي" : "Noor Ali");
      await page.keyboard.press("Enter");
      await advance();
      await skip(); await skip();
      await advance();
      await input().fill(ar ? "نظّمت ورشة عمل" : "Organized a workshop");
      await advance(); await advance();
      await click(ar ? "المتابعة بدون مشاريع" : "Continue without projects");
      await input().fill(ar ? "الكتابة،البحث،الكتابة،" : "Writing,Research,Writing,");
      assert.equal(await page.locator(".wrapped-chip:not(.is-suggestion)").count(), 2);
      if (ar) {
        await checkWidths("Arabic skills");
        await page.setViewportSize({ width: 375, height: 812 });
        await shot("arabic");
      }
      await advance(); await skip();
      await click(ar ? "تخطي هذا القسم" : "Skip this section");
      await click(ar ? "أنشئ الملخص" : "Create my Wrapped");
      await phase("translate");
      const translated = ar ? "Noor" : "نور";
      assert.equal(await input().getAttribute("dir"), ar ? "ltr" : "rtl");
      await input().fill(translated);
      await advance();
      await page.reload();
      await click(ar ? "متابعة من حيث توقفت" : "Continue where I left off");
      await page.locator('[data-translate-index="1"]').waitFor();
      await page.locator(".wrapped-actions .wrapped-secondary").click();
      assert.equal(await input().inputValue(), translated);
      await advance();
      if (ar) await shot("translation");
      await click(ar ? "استخدام النص الأصلي" : "Use original text");
      await advance();
      await input().fill(ar ? "Organized a workshop" : "نظّمت ورشة عمل");
      await advance();
      await phase("style");
      if (!ar) {
        await click("Back");
        await click("Back"); await click("Back"); await click("Back");
        await phase("summary");
        await click("01 Achievements Edit");
        await click("Edit");
        await answer("Presented a workshop");
        await next();
        await click("Create my Wrapped");
        assert.equal(await input().inputValue(), translated);
        await next(); await next();
        await page.getByText(/The original answer changed/).waitFor();
        await click("Use original text");
        assert.equal(await input().inputValue(), "Presented a workshop");
      }
      console.log("G: translation, resume, Back and use-original passed", ar ? "AR → EN" : "EN → AR");
    }
  }
  if (!tests.length || tests.includes("export")) {
    await start();
    await click("English");
    await button("Get started").focus();
    await page.keyboard.press("Enter");
    await question("name");
    assert.equal(await input().evaluate((node) => node === document.activeElement && getComputedStyle(node).outlineStyle !== "none"), true);
    assert.equal(await page.locator(".wrapped-question-body").evaluate((node) => getComputedStyle(node).animationName), "none");
    await input().press("Enter");
    await page.getByRole("alert").waitFor();
    await input().fill("Alex Morgan");
    await page.keyboard.press("Tab");
    assert(await button("Continue").evaluate((node) => node === document.activeElement && getComputedStyle(node).outlineStyle !== "none"));
    await page.keyboard.press("Shift+Tab");
    await input().dispatchEvent("keydown", { key: "Enter", isComposing: true });
    await question("name");
    await page.keyboard.press("Enter");
    await page.getByRole("combobox").selectOption("2024");
    await next(); await click("Skip for now");
    await page.locator("input[type=file]").setInputFiles({
      name: "test.png", mimeType: "image/png",
      buffer: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=", "base64"),
    });
    await click("Remove photo");
    await click("Skip for now"); await next();
    await answer("Organized a local meetup");
    await next(); await click("Continue without projects");
    await click("Skip for now"); await click("Skip for now");
    assert.match(await page.locator("h2").innerText(), /2025/);
    await click("Skip this section");
    await click("Create my Wrapped");
    const swatches = page.locator(".wrapped-swatches button");
    const picker = page.locator('input[type="color"]');
    const preset = await picker.inputValue();
    await swatches.nth(2).click();
    assert.equal(await picker.inputValue(), "#247aff");
    await swatches.first().click();
    assert.equal(await picker.inputValue(), preset);
    await picker.fill("#f43380");
    await next();
    const tracks = page.locator(".wrapped-track-list button");
    assert.deepEqual(await tracks.locator("strong").allTextContents(), [
      "Happyness", "Superman · Your Choices, Your Actions", "The Winner Is", "Learning to Communicate",
    ]);
    assert.equal(await tracks.first().evaluate(button => button.classList.contains("is-active")), true);
    for (const index of [1, 2, 3, 0]) {
      await tracks.nth(index).click();
      await click("Play soundtrack");
      await click("Pause soundtrack");
    }
    await page.evaluate(async () => {
      const { LIBRARY_TRACKS } = await import("/Portfolio/app/wrapped/catalog.ts");
      const { buildSoundtrackBuffer } = await import("/Portfolio/app/wrapped/audio.ts");
      for (const track of LIBRARY_TRACKS) {
        const duration = track.id === "communicate" ? 43 : 5;
        const audio = await buildSoundtrackBuffer({kind:"library", trackId:track.id, volume:.7}, null, {duration});
        const samples = audio.getChannelData(0);
        if (audio.duration !== duration || !samples.slice(-144000).some(x => Math.abs(x) > .005) || samples.at(-1) !== 0)
          throw Error("Invalid soundtrack " + track.id);
      }
    });
    await click("Play soundtrack");
    await click("Pause soundtrack");
    await click("Preview complete video");
    await phase("studio");
    await click("Generate video");
    await button("Download MP4").waitFor({ timeout: 150000 });
    const download = page.waitForEvent("download");
    await click("Download MP4");
    const stream = await (await download).createReadStream();
    let size = 0;
    let header;
    for await (const chunk of stream) { header ??= chunk; size += chunk.length; }
    assert.equal(header.toString("ascii", 4, 8), "ftyp");
    assert(size > 10000);
    await input().fill("A revised opening");
    await page.getByText("Your information changed. Generate the video again.").waitFor();
    assert.equal(await button("Download MP4").count(), 0);
    await click("Back to portfolio");
    await page.locator(".wrapped-fab").waitFor();
    await page.locator(".wrapped-fab").click();
    await phase("welcome");
    const pages = await page.evaluate(async () => {
      const { createDraft, createJob, createAchievement } = await import("/Portfolio/app/wrapped/draft.ts");
      const { buildTimeline } = await import("/Portfolio/app/wrapped/timeline.ts");
      const { themeFromStyle } = await import("/Portfolio/app/wrapped/catalog.ts");
      const { drawFrame } = await import("/Portfolio/app/wrapped/draw.ts");
      const source = { ...createDraft(), name: "Test", workPath: "employed",
        jobs: Array.from({ length: 16 }, (_, i) => ({ ...createJob(), company: `Company ${i}`, title: "Research analyst" })),
        achievementEntries: Array.from({ length: 30 }, (_, i) => createAchievement(`Workshop ${i}`)),
      };
      const counts = [];
      for (const format of ["9:16", "16:9"]) {
        const theme = { ...themeFromStyle("minimal"), format };
        const timeline = buildTimeline(source, theme);
        for (const scene of ["experience", "achievements"]) {
          const items = timeline.scenes.filter((item) => item.id === scene);
          counts.push(items.length);
          if (items.some((item) => item.pageCount !== items.length)) throw Error("Page count mismatch");
        }
        // Compare actual text positions in the two canvas coordinate spaces,
        // including continuation pages. Raster antialiasing may differ.
        const render = (shortEdge) => {
          const canvas = document.createElement("canvas");
          const longEdge = shortEdge * 16 / 9;
          canvas.width = format === "9:16" ? shortEdge : longEdge;
          canvas.height = format === "9:16" ? longEdge : shortEdge;
          const ctx = canvas.getContext("2d");
          const text = [];
          const paint = ctx.fillText.bind(ctx);
          ctx.fillText = (value, x, y, ...args) => {
            const pos = ctx.getTransform().transformPoint({ x, y });
            text.push([value, pos.x * 1080 / shortEdge, pos.y * 1080 / shortEdge]);
            paint(value, x, y, ...args);
          };
          for (const scene of timeline.scenes) {
            drawFrame(ctx, canvas.width, canvas.height, scene.start + scene.duration / 2, source, theme, timeline, { photo: null, projectImages: {} });
          }
          if (!text.length) throw Error("Expected visible frame text");
          return text;
        };
        const preview = render(720);
        const video = render(1080);
        if (preview.length !== video.length) throw Error(`Text count mismatch for ${format}`);
        const delta = Math.max(...preview.map(([value, x, y], i) => {
          if (value !== video[i][0]) throw Error(`Text mismatch: ${value} vs ${video[i][0]}`);
          return Math.hypot(x - video[i][1], y - video[i][2]);
        }));
        // Chrome stores canvas transforms with finite precision (e.g. scale 2/3).
        if (delta > 0.01) throw Error(`Preview/export mismatch ${format}: ${delta} pixels`);
        counts.push({ format, maxTextOffsetPixels: delta });
      }
      return counts;
    });
    assert(pages.filter(Number.isInteger).every((count) => count > 1));
    console.log("Portrait and landscape pagination", pages);
    console.log("A/I/J: keyboard, audio, MP4 bytes, invalidation and portfolio round trip passed", size);
  }
  assert.deepEqual(errors, []);
} catch (error) {
  console.error(errors, await page?.locator("body").innerText({ timeout: 1000 }).catch(() => ""));
  throw error;
} finally {
  await browser.close();
}
