// Run against Vite with playwright-core on NODE_PATH and Chrome installed.
// All fixtures live in the disposable browser context, never in the application.
import { createRequire } from "node:module";
import { mkdir, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import assert from "node:assert/strict";

const { chromium } = createRequire(import.meta.url)("playwright-core");
const root = process.env.WRAPPED_OUTPUT ?? join(tmpdir(), "Career-Wrapped-Stage3");
await mkdir(root, { recursive: true });
const mode = process.argv[2] ?? "inspect";
const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage();
page.on("pageerror", (error) => {
  throw error;
});
page.on("console", (message) => {
  if (message.type() === "log") console.log(message.text());
});
await page.exposeFunction("saveSheet", (name, url) =>
  writeFile(join(root, `${name}.jpg`), Buffer.from(url.split(",")[1], "base64"))
);
try {
  await page.goto(process.env.WRAPPED_URL ?? "http://127.0.0.1:5173/Portfolio/wrapped", {
    waitUntil: "domcontentloaded",
  });
  await page.locator(".wrapped-app").waitFor();
  await page.evaluate(async () => {
    const modules = await Promise.all(
      ["draft", "catalog", "timeline", "draw", "story", "exportVideo", "audio", "i18n"].map((file) =>
        import(`/Portfolio/app/wrapped/${file}.ts`)
      )
    );
    const api = Object.assign({}, ...modules);
    const {
      createDraft,
      createJob,
      createProject,
      createAchievement,
      themeFromStyle,
      buildTimeline,
      drawFrame,
      loadWrappedFonts,
    } = api;
    const project = (name, description, technologies = "") => ({
      ...createProject(),
      name,
      description,
      technologies,
    });
    const job = (company, title, responsibilities) => ({
      ...createJob(),
      company,
      title,
      responsibilities,
      startDate: "March 2026",
    });
    const sample = (name, title, wins, data = {}) => ({
      ...createDraft(),
      name,
      title,
      year: "2026",
      achievementEntries: wins.map((win) => createAchievement(win)),
      ...data,
    });
    const samples = {
      graduate: sample("Avery Bennett", "Recent graduate", ["Presented my first research poster."]),
      marketing: sample("Maya Ellis", "Brand strategist", ["Hosted my first community workshop."], {
        workPath: "employed",
        jobs: [job("Field Notes", "Brand strategist", "Led our first bilingual campaign.")],
        projects: [
          project(
            "After Hours",
            "An evening arts programme for our neighbourhood.",
            "Art direction, Print, Photography"
          ),
        ],
        softSkills: "Public speaking, Facilitation, Writing, Research, Leadership",
        certifications: "Digital strategy",
        courses: "Colour theory",
        goals: "Make room for more local voices.",
        futureMessage: "See you in the next chapter.",
      }),
      freelance: sample("Theo Rivers", "Independent designer", ["Completed my first marathon."], {
        workPath: "freelance",
        freelanceProjects: "Editorial commissions",
        freelanceClients: "Two local arts collectives",
        projects: [
          project("Open Studio", "A photography series about makers."),
          project("Common Ground", "Designed an identity for a public garden."),
          project("Listening Room", "A research archive of oral histories."),
        ],
        skillsLearned: "Illustration, Photography",
        projectsToBuild: "A photo book about the coast.",
      }),
      student: sample("Ada Morgan", "Student", [], {
        workPath: "student",
        graduation: "Environmental science",
        educationMilestones: "Completed my first field survey.",
        courses: "Soil ecology, Cartography",
        certifications: "First aid",
        skillsToDevelop: "Study marine ecology.",
      }),
      return: sample("Claire Wu", "", ["Returned to studying after a career break."], {
        workPath: "skip",
        experiences: "Volunteered at a library",
        goals: "Explore a new direction.",
      }),
      engineer: sample("Ira Chen", "Software engineer", ["Completed a cloud computing bootcamp."], {
        projects: [
          project("Tide", "Built a mobile app for tide watchers.", "Swift, Accessibility"),
          project("Weather Window", "A website for tracking forecasts."),
          project("Flow", "Automated our deployment workflow."),
        ],
        technicalSkills: "SQL, Python, React, TypeScript, Go, CSS, Kotlin, Rust, Testing, Docker",
        ambitions: "Start a business.",
      }),
      work: sample("Nina Silva", "Nurse", [], {
        workPath: "employed",
        jobs: [job("City Clinic", "Nurse", "Mentored new colleagues.")],
        softSkills: "Mentoring",
      }),
      extensive: sample(
        "Gabriel de la Cruz Moreno Valdés Herrera",
        "Community engagement and international partnership development coordinator",
        [
          "Organized an exhibition with neighbours. ".repeat(22),
          ...Array.from({ length: 10 }, (_, i) => `Archive entry ${i + 1}`),
        ],
        {
          workPath: "employed",
          jobs: [
            job(
              "Cultural Exchange Network",
              "Program coordinator",
              "Collected interviews and prepared transcripts for the archive. ".repeat(22)
            ),
          ],
          projects: [
            project(
              "An oral history of our neighbourhood and its changing landscapes",
              "Mapped routes and documented their history. ".repeat(32),
              Array.from({ length: 38 }, (_, i) => `Field technique ${i + 1}`).join(", ")
            ),
          ],
          skillsLearned: Array.from({ length: 24 }, (_, i) => `Skill ${i + 1}`).join(","),
          goals: "Continue learning. ".repeat(32),
        }
      ),
      arabic: sample("ليان منصور", "مصممة مستقلة", ["عدت إلى الدراسة وتعلّمت التصوير."], {
        uiLang: "ar",
        inputLang: "ar",
        videoLang: "ar",
        workPath: "freelance",
        freelanceProjects: "تصميم هويات بصرية",
        projects: [
          project("حكايات المدينة", "وثّقت تفاصيل الحياة اليومية في صور وملصقات.", "التصوير، Figma، التصميم"),
        ],
        skillsLearned: "التواصل، الإلقاء، البحث، الكتابة",
        courses: "أساسيات التصوير",
        certifications: "إدارة المشاريع",
        goals: "تنظيم معرض يجمع أعمال فنانين محليين.",
        futureMessage: "إلى لقاء جديد.",
      }),
      minimal: sample("Sam", "", []),
    };
    const canvas = (width, height) => Object.assign(document.createElement("canvas"), { width, height });
    const print = new Image();
    print.src = `data:image/svg+xml,${encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="450"><rect width="800" height="450" fill="#332957"/><circle cx="515" cy="188" r="158" fill="#ffad7d"/><path d="M0 320Q160 80 390 320T800 260V450H0Z" fill="#8666dd"/><path d="M0 400Q180 210 410 360T800 270V450H0Z" fill="#121e33"/><path d="M34 35h732v380H34Z" fill="none" stroke="#fff" stroke-width="4"/></svg>'
    )}`;
    await print.decode();
    const assets = { photo: null, projectImages: { [samples.marketing.projects[0].id]: print } };
    await loadWrappedFonts(themeFromStyle("minimal"));
    const prepare = (key, format = "9:16", style = "minimal", overrides = {}) => {
      const draft = samples[key];
      const theme = { ...themeFromStyle(style), format, ...overrides };
      const timeline = buildTimeline(draft, theme);
      const portrait = format === "9:16";
      const frame = canvas(portrait ? 360 : 640, portrait ? 640 : 360);
      const ctx = frame.getContext("2d", { willReadFrequently: true });
      function render(time) {
        drawFrame(ctx, frame.width, frame.height, time, draft, theme, timeline, assets);
        return frame;
      }
      return { draft, theme, timeline, assets, render, portrait };
    };
    async function sheet(name, frames, columns, width, height) {
      const image = canvas(columns * (width + 4), Math.ceil(frames.length / columns) * (height + 4));
      const ctx = image.getContext("2d");
      ctx.fillStyle = "#303536";
      ctx.fillRect(0, 0, image.width, image.height);
      frames.forEach((fn, index) => {
        ctx.drawImage(
          fn(),
          (index % columns) * (width + 4),
          Math.floor(index / columns) * (height + 4),
          width,
          height
        );
      });
      await window.saveSheet(name, image.toDataURL("image/jpeg", 0.94));
    }
    window.testKit = { api, prepare, sheet, canvas, samples };
  });

  if (mode === "accents") await page.evaluate(async () => {
    const { api, prepare, sheet } = window.testKit;
    const frames = [];
    for (const accent of ["#8FAE9F", "#247aff", "#f43380", "#00bf91", "#ff662e"]) {
      const theme = api.applyAccent(api.themeFromStyle("minimal"), accent);
      const movie = prepare("marketing", "9:16", "minimal", theme);
      for (const id of ["opening","journey","projects","skills","ahead"]) {
        const scene = movie.timeline.scenes.find(s => s.id === id);
        frames.push(() => movie.render(scene.start + scene.duration * .75));
      }
    }
    await sheet("accents", frames, 5, 162, 288);
  });

  if (mode === "before" || mode === "inspect")
    await page.evaluate(async (mode) => {
      const { prepare, sheet, samples } = window.testKit;
      const mid = (movie) =>
        movie.timeline.scenes.map((scene) => () => movie.render(scene.start + scene.duration * 0.7));
      const main = prepare("marketing");
      if (mode === "inspect") {
        for (const format of ["9:16", "16:9"]) {
          for (const key of Object.keys(samples)) {
            const movie = prepare(key, format, "minimal", { accent: "#270038" });
            const scenes = movie.timeline.scenes;
            const text = (id) =>
              scenes
                .filter((s) => s.id === id)
                .flatMap((s) => s.composition.rows.flatMap((r) => r.parts.map((p) => p.text)))
                .join(" ")
                .replace(/\s+/g, " ")
                .trim();
            const check = (value) => {
              if (!value) throw Error("Content mismatch " + key + " " + format);
            };
            check(
              text("achievements") ===
                window.testKit.api.achievementItems(movie.draft).join(" ").replace(/\s+/g, " ").trim()
            );
            check(
              scenes.every((s) => !s.composition.stats || s.composition.stats.every((stat) => stat.value > 0))
            );
            if (key === "minimal") check(scenes.length === 2);
            if (key === "extensive") check(text("projects").includes("Field technique 38"));
            const at = movie.timeline.duration * 0.42;
            const frame = movie.render(at).toDataURL();
            movie.render(0);
            check(frame === movie.render(at).toDataURL());
          }
        }
      }
      await sheet(mode === "before" ? "before" : "portrait", mid(main), 4, 270, 480);
      if (mode === "before") return;
      await sheet("landscape", mid(prepare("marketing", "16:9")), 3, 448, 252);
      await sheet("arabic", mid(prepare("arabic")), 4, 252, 448);
      for (const [start, end] of [
        [0, 6],
        [6, main.timeline.scenes.length],
      ]) {
        const frames = main.timeline.scenes
          .slice(start, end)
          .flatMap((scene) =>
            [0.12, 0.85, scene.duration * 0.72, scene.duration - 0.19, scene.duration + 0.09].map(
              (time) => () => main.render(Math.min(main.timeline.duration, scene.start + time))
            )
          );
        await sheet(`motion-${start}`, frames, 5, 153, 272);
      }
      const selections = [];
      for (const key of Object.keys(samples)) {
        const movie = prepare(key);
        const scenes = movie.timeline.scenes;
        console.log(`${key}: ${scenes.length} pages, ${movie.timeline.duration.toFixed(2)}s`);
        if (["marketing", "arabic"].includes(key)) continue;
        const frames = mid(movie);
        if (key === "extensive") {
          for (const id of ["opening", "experience", "projects", "achievements", "skills", "ahead"]) {
            const matching = frames.filter((_, index) => scenes[index].id === id);
            selections.push(matching[0], matching.at(-1));
          }
        } else
          selections.push(
            ...frames.filter(
              (_, index) => !["opening", "closing", "journey"].includes(scenes[index].id) || key === "minimal"
            )
          );
      }
      for (let i = 0; i < selections.length; i += 20)
        await sheet(`stories-${i}`, selections.slice(i, i + 20), 5, 207, 368);
    }, mode);

  if (mode === "encode" || mode === "before") {
    const requests =
      mode === "before"
        ? ["before"]
        : process.argv.slice(3).length
        ? process.argv.slice(3)
        : ["portrait", "landscape", "arabic"];
    for (const name of requests) {
      const download = page.waitForEvent("download", { timeout: 300000 });
      download.catch(() => {});
      const result = await page.evaluate(async (name) => {
        const { prepare, api } = window.testKit;
        const movie = prepare(
          name === "arabic" ? "arabic" : "marketing",
          name === "landscape" ? "16:9" : "9:16"
        );
        const start = performance.now();
        const audio = await api.buildSoundtrackBuffer(
          { kind: name === "landscape" ? "none" : "library", trackId: "happyness", volume: 0.5 },
          null,
          movie.timeline
        );
        const { blob, filename } = await api.exportWrappedVideo({ ...movie, audio, onProgress() {} });
        const elapsed = (performance.now() - start) / 1000;
        const video = document.createElement("video");
        video.muted = true;
        video.src = URL.createObjectURL(blob);
        await new Promise((resolve, reject) => {
          video.onloadeddata = resolve;
          video.onerror = reject;
        });
        await video.play();
        await new Promise((resolve) => video.requestVideoFrameCallback(resolve));
        video.pause();
        // Compare decoded frames with the shared preview at the same presentation times.
        const preview = movie.render(0);
        const decoded = window.testKit.canvas(preview.width, preview.height);
        const ctx = decoded.getContext("2d", { willReadFrequently: true });
        const pictures = [];
        // Read by presentation timestamp. A paused HTMLVideoElement can retain
        // the previous surface even after its seeked event in headless Chrome.
        const bundle = performance.getEntriesByType("resource").find(entry => entry.name.includes("/mediabunny.js"));
        const { Input, BlobSource, ALL_FORMATS, CanvasSink } = await import(bundle.name);
        const media = new Input({source: new BlobSource(blob), formats: ALL_FORMATS});
        const sink = new CanvasSink(await media.getPrimaryVideoTrack(), {poolSize: 1});
        let worst = 0;
        for (const scene of movie.timeline.scenes) {
          const time = Math.floor((scene.start + scene.duration * 0.7) * 30) / 30;
          const decodedFrame = await sink.getCanvas(time + 0.001);
          if (!decodedFrame || Math.abs(decodedFrame.timestamp-time) > 0.035) throw Error("Missing frame");
          ctx.drawImage(decodedFrame.canvas, 0, 0, preview.width, preview.height);
          const actual = ctx.getImageData(0, 0, preview.width, preview.height).data;
          const expected = movie
            .render(time)
            .getContext("2d")
            .getImageData(0, 0, preview.width, preview.height).data;
          let delta = 0;
          for (let i = 0; i < actual.length; i += 4)
            for (let j = 0; j < 3; j++) delta += Math.abs(actual[i + j] - expected[i + j]);
          worst = Math.max(worst, delta / (actual.length * 0.75));
          const picture = await createImageBitmap(decoded);
          pictures.push(() => picture);
        }

        await window.testKit.sheet(
          name + "-decoded",
          pictures,
          movie.portrait ? 4 : 3,
          movie.portrait ? 270 : 448,
          movie.portrait ? 480 : 252
        );
        if (worst > 6) throw Error("Decoded frame mismatch " + worst);
        pictures.forEach((fn) => fn().close());
        URL.revokeObjectURL(video.src);
        api.downloadVideo(blob, filename);
        return {
          worstRgbError: worst,
          type: blob.type,
          duration: movie.timeline.duration,
          actual: video.duration,
          size: blob.size,
          width: video.videoWidth,
          height: video.videoHeight,
          elapsed,
        };
      }, name);
      await (await download).saveAs(join(root, `${name}.mp4`));
      console.log(name, result);
      assert.equal(result.type, "video/mp4");
      assert(Math.abs(result.actual - result.duration) < 0.12);
      assert.equal(result.width, name === "landscape" ? 1920 : 1080);
      assert.equal(result.height, name === "landscape" ? 1080 : 1920);
      const { Input, ALL_FORMATS, BufferSource } = await import("mediabunny");
      const { readFile } = await import("node:fs/promises");
      const input = new Input({
        formats: ALL_FORMATS,
        source: new BufferSource(await readFile(join(root, name + ".mp4"))),
      });
      const track = await input.getPrimaryVideoTrack();
      const sound = await input.getPrimaryAudioTrack();
      console.log(
        "tracks",
        track.codec,
        sound?.codec,
        await track.computeDuration(),
        await sound?.computeDuration()
      );
      assert.equal(track.codec, "avc");
      assert.equal(sound?.codec, name === "landscape" ? undefined : "aac");
      if (sound) assert(Math.abs((await sound.computeDuration()) - result.duration) < 0.12);
    }
  }
  console.log(root);
} finally {
  await browser.close();
}
