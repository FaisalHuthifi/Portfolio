import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { applyAccent, FONT_OPTIONS, LIBRARY_TRACKS, libraryTrackUrl, STYLE_PRESETS, themeFromStyle } from "./catalog";
import { readableTint, withAlpha } from "./color";
import { createDraft, clearDraft, createFlowCursor, hasMeaningfulDraft, loadDraft, loadFlowCursor, saveDraft, saveFlowCursor, type FlowCursor, type FlowPhase } from "./draft";
import { drawFrame, loadWrappedFonts, type DrawAssets } from "./draw";
import { audioBufferToWav, buildSoundtrackBuffer, decodeAudioFile } from "./audio";
import { downloadVideo, exportWrappedVideo } from "./exportVideo";
import { isRtl, sceneLabel, styleCopy, t } from "./i18n";
import { assertFileSize, loadHtmlImage, posterFromVideo, readImageFile } from "./media";
import { buildTimeline, sceneAt } from "./timeline";
import {
  applyVideoValue,
  needsVideoTranslation,
  syncVideoDraft,
  translationFields,
  videoDraftFrom,
} from "./translate";
import type {
  AnimationStyle,
  BackgroundVisual,
  Lang,
  SceneId,
  SoundtrackChoice,
  VideoFormat,
  WrappedDraft,
  WrappedStyleId,
  WrappedTheme,
} from "./types";
import Questionnaire, { SummaryScreen, WelcomeScreen } from "./Questionnaire";
import { activeAnswers, buildQuestions, firstQuestionInCategory, type CategoryId } from "./questionFlow";
import "./CareerWrapped.css";

type Phase = FlowPhase;
type StageId = "style" | "sound" | "preview";

const STAGES: StageId[] = ["style", "sound", "preview"];

function Field({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <label className="wrapped-field">
      <span>{label}</span>
      {children}
    </label>
  );
}

function translationLabel(lang: Lang, label: string, year: string) {
  const [kind, index] = label.split(":");
  const map: Record<string, string> = {
    name: t(lang, "nameLabel"),
    title: t(lang, "titleLabel"),
    graduation: t(lang, "graduationLabel"),
    highlights: t(lang, "achievementsLabel"),
    skills: t(lang, "skillsLabel"),
    skillsLearned: t(lang, "categorySkills"),
    experiences: t(lang, "categoryWork"),
    softSkills: t(lang, "softSkillsLabel"),
    certifications: t(lang, "certificationsLabel"),
    courses: t(lang, "coursesLabel"),
    freelanceProjects: t(lang, "freelanceProjects"),
    freelanceClients: t(lang, "freelanceClients"),
    freelanceAchievements: t(lang, "freelanceAchievements"),
    educationMilestones: t(lang, "educationMilestones"),
    careerPrep: t(lang, "careerPrep"),
    ambitions: t(lang, "ambitionsLabel"),
    goals: t(lang, "goalsLabel", { year }),
    skillsToDevelop: t(lang, "skillsToDevelopLabel"),
    projectsToBuild: t(lang, "projectsToBuildLabel"),
    future: t(lang, "futureLabel"),
    achievement: `${t(lang, "achievementsLabel")} ${index ?? ""}`.trim(),
    projectName: `${t(lang, "projectName")} ${index ?? ""}`.trim(),
    projectDescription: `${t(lang, "projectDescription")} ${index ?? ""}`.trim(),
    projectTech: `${t(lang, "projectTech")} ${index ?? ""}`.trim(),
    company: `${t(lang, "company")} ${index ?? ""}`.trim(),
    jobTitle: `${t(lang, "jobTitle")} ${index ?? ""}`.trim(),
    startDate: `${t(lang, "startDate")} ${index ?? ""}`.trim(),
    roleAchievements: `${t(lang, "roleAchievements")} ${index ?? ""}`.trim(),
    roleResponsibilities: `${t(lang, "roleResponsibilities")} ${index ?? ""}`.trim(),
    roleSkills: `${t(lang, "roleSkills")} ${index ?? ""}`.trim(),
    roleMilestones: `${t(lang, "roleMilestones")} ${index ?? ""}`.trim(),
  };
  return map[kind] ?? label;
}

function stageLabel(lang: Lang, stage: StageId) {
  const keys: Record<StageId, Parameters<typeof t>[1]> = {
    style: "categoryStyle",
    sound: "categorySound",
    preview: "categoryPreview",
  };
  return t(lang, keys[stage]);
}

export default function CareerWrapped({ onExit }: { onExit: () => void }) {
  const [phase, setPhase] = useState<Phase>("welcome");
  const [draft, setDraft] = useState<WrappedDraft>(() => loadDraft());
  const [cursor, setCursor] = useState<FlowCursor>(() => loadFlowCursor());
  const [savedNotice, setSavedNotice] = useState(false);
  const [readingMedia, setReadingMedia] = useState(false);
  const mediaRequest = useRef(0);
  const [fontsReady, setFontsReady] = useState(false);
  const [exportStale, setExportStale] = useState(false);
  const [showMoreSettings, setShowMoreSettings] = useState(false);
  const [theme, setTheme] = useState<WrappedTheme>(() => themeFromStyle("minimal"));
  const [soundtrack, setSoundtrack] = useState<SoundtrackChoice>({
    kind: "library",
    trackId: LIBRARY_TRACKS[0].id,
    uploadName: "",
    volume: 0.7,
  });
  const [uploadedAudio, setUploadedAudio] = useState<AudioBuffer | null>(null);
  const [error, setError] = useState("");
  const [previewTime, setPreviewTime] = useState(0.8);
  const [playing, setPlaying] = useState(false);
  const [audioPlaying, setAudioPlaying] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [exportLabel, setExportLabel] = useState("");
  const [exportRatio, setExportRatio] = useState(0);
  const [exported, setExported] = useState<{ blob: Blob; filename: string } | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const assetsRef = useRef<DrawAssets>({ photo: null, projectImages: {} });
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const previewUrlRef = useRef<string>("");
  const previewKeyRef = useRef<string>("");
  const playIdRef = useRef(0);
  const exportIdRef = useRef(0);
  const exportSignatureRef = useRef("");
  const soundtrackRef = useRef(soundtrack);
  const uploadedAudioRef = useRef(uploadedAudio);
  soundtrackRef.current = soundtrack;
  uploadedAudioRef.current = uploadedAudio;

  const uiLang = draft.uiLang;
  const rtl = isRtl(uiLang);
  const nextYear = String(Number(draft.year || new Date().getFullYear()) + 1);
  const active = useMemo(() => activeAnswers(draft, cursor), [draft, cursor.backgroundChoice]);
  const fields = useMemo(() => translationFields(active), [active]);
  const translationId = (key: string) => `${draft.inputLang}:${draft.videoLang}:${key}`;
  const videoDraft = useMemo(() => {
    if (!needsVideoTranslation(active)) return null;
    let translated = syncVideoDraft(active, null, null);
    const emptyDescriptions = active.projects.filter(p => !p.description.trim()).map(p => ({
      key: `project.${p.id}.description`, original: p.description,
    }));
    for (const field of [...fields, ...emptyDescriptions]) {
      const saved = cursor.translations?.[translationId(field.key)];
      if (saved?.original === field.original && (saved.text.trim() || field.key.endsWith(".description"))) {
        translated = applyVideoValue(translated, field.key, saved.text);
      }
    }
    return translated;
  }, [active, fields, cursor.translations]);
  const videoContent = useMemo(() => videoDraftFrom(active, videoDraft), [active, videoDraft]);
  const timeline = useMemo(() => buildTimeline(videoContent, theme), [videoContent, theme, fontsReady]);
  const exportSignature = useMemo(
    () =>
      JSON.stringify({
        videoContent,
        theme,
        soundtrack: {
          kind: soundtrack.kind,
          trackId: soundtrack.trackId,
          uploadName: soundtrack.uploadName,
          volume: soundtrack.volume,
        },
      }),
    [videoContent, theme, soundtrack],
  );
  const currentStage: StageId = phase === "style" ? "style" : phase === "sound" ? "sound" : "preview";
  const stageIndex = Math.max(0, STAGES.indexOf(currentStage));
  const showCanvas = phase === "style" || phase === "studio";

  const stopSoundtrack = () => {
    playIdRef.current += 1;
    audioRef.current?.pause();
    if (audioRef.current) { audioRef.current.currentTime = 0; audioRef.current.volume = soundtrackRef.current.volume; }
    setAudioPlaying(false);
  };

  useEffect(() => {
    const ok = saveDraft(draft);
    setSavedNotice(ok && saveFlowCursor({ ...cursor, phase: phase === "welcome" ? cursor.phase : phase }));
  }, [draft, cursor, phase]);

  useEffect(() => {
    setError("");
  }, [phase, cursor.questionId]);

  useEffect(() => {
    const links = [
      "https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700&family=Cinzel:wght@500;700&family=DM+Sans:wght@400;500;700&family=Noto+Naskh+Arabic:wght@500;700&family=Outfit:wght@500;700&display=swap",
    ];
    const created = links.map((href) => {
      const link = document.createElement("link");
      link.rel = "stylesheet";
      link.href = href;
      document.head.appendChild(link);
      return link;
    });
    return () => {
      created.forEach((link) => link.remove());
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      await loadWrappedFonts(theme);
      if (!cancelled) setFontsReady(true);
      const photo = draft.photoUrl ? await loadHtmlImage(draft.photoUrl).catch(() => null) : null;
      const projectImages: Record<string, HTMLImageElement | null> = {};
      for (const project of draft.projects) {
        projectImages[project.id] = project.mediaUrl
          ? await loadHtmlImage(project.mediaUrl).catch(() => null)
          : null;
      }
      if (!cancelled) assetsRef.current = { photo, projectImages };
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [draft, theme]);

  useEffect(() => {
    if (!showCanvas || !fontsReady) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const portrait = theme.format === "9:16";
    canvas.width = portrait ? 720 : 1280;
    canvas.height = portrait ? 1280 : 720;
    const context = canvas.getContext("2d");
    if (!context) return;

    let frame = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const delta = (now - last) / 1000;
      last = now;
      setPreviewTime((current) => {
        const next = playing ? current + delta : current;
        const time = next >= timeline.duration ? 0 : next;
        if (phase === "studio" && playing && audioRef.current) {
          const audio = audioRef.current;
          if (next >= timeline.duration) audio.currentTime = 0;
          const fade = Math.min(2, timeline.duration / 4);
          audio.volume = soundtrackRef.current.volume * (soundtrackRef.current.kind === "library"
            ? Math.min(1, (timeline.duration - time) / fade) : 1);
        }
        drawFrame(context, canvas.width, canvas.height, time, videoContent, theme, timeline, assetsRef.current);
        return playing && next >= timeline.duration ? 0 : time;
      });
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [phase, showCanvas, playing, videoContent, theme, timeline, fontsReady]);

  useEffect(() => {
    if (!exportSignatureRef.current) {
      exportSignatureRef.current = exportSignature;
      return;
    }
    if (exportSignatureRef.current === exportSignature) return;
    exportSignatureRef.current = exportSignature;
    exportIdRef.current += 1;
    setExporting(false);
    setExported((current) => {
      if (current) setExportStale(true);
      return null;
    });
  }, [exportSignature]);

  useEffect(() => {
    if (phase !== "studio" && phase !== "sound") stopSoundtrack();
  }, [phase]);

  useEffect(() => {
    return () => {
      audioRef.current?.pause();
      if (previewUrlRef.current.startsWith("blob:")) URL.revokeObjectURL(previewUrlRef.current);
    };
  }, []);

  useEffect(() => {
    if (audioRef.current) audioRef.current.volume = soundtrack.volume;
  }, [soundtrack.volume]);

  const updateDraft = (patch: Partial<WrappedDraft>) => {
    setDraft((current) => ({ ...current, ...patch }));
  };

  const startQuestionnaire = () => {
    setError("");
    setCursor({ ...createFlowCursor(), phase: "form" });
    setPhase("form");
  };

  const resumeQuestionnaire = () => {
    setError("");
    if (cursor.phase === "translate" && videoDraft && fields.length) {
      setPhase("translate");
      return;
    }
    setPhase(cursor.phase === "form" || cursor.phase === "welcome" ? "form" : "summary");
  };

  const startOver = () => {
    if (!window.confirm(t(uiLang, "startOverConfirm"))) return;
    mediaRequest.current++;
    setReadingMedia(false);
    clearDraft();
    setDraft({ ...createDraft(), uiLang, inputLang: draft.inputLang, videoLang: draft.videoLang });
    setCursor(createFlowCursor());
    setTheme(themeFromStyle("minimal"));
    setUploadedAudio(null);
    setSoundtrack({ kind: "library", trackId: LIBRARY_TRACKS[0].id, uploadName: "", volume: 0.7 });
    setExportStale(false);
    setExported(null);
    setPhase("welcome");
  };

  const finishQuestionnaire = () => {
    setCursor((current) => ({
      ...current,
      phase: "summary",
      returnToSummary: false,
      editor: { kind: "", id: "", isNew: false },
    }));
    setPhase("summary");
  };

  const editCategory = (category: CategoryId) => {
    const questions = buildQuestions(draft, { ...cursor, editor: { kind: "", id: "", isNew: false }, returnToSummary: true });
    setCursor((current) => ({
      ...current,
      phase: "form",
      returnToSummary: true,
      editor: { kind: "", id: "", isNew: false },
      questionId: firstQuestionInCategory(questions, category),
    }));
    setPhase("form");
  };

  const handlePhoto = async (file: File | undefined) => {
    if (!file) return;
    const request = ++mediaRequest.current;
    setError("");
    setReadingMedia(true);
    try {
      const photoUrl = await readImageFile(file);
      if (request === mediaRequest.current) updateDraft({ photoUrl });
    } catch {
      if (request === mediaRequest.current) setError(t(uiLang, "imageError"));
    } finally {
      if (request === mediaRequest.current) setReadingMedia(false);
    }
  };

  const handleProjectMedia = async (id: string, file: File | undefined) => {
    if (!file) return;
    const request = ++mediaRequest.current;
    setError("");
    setReadingMedia(true);
    try {
      const isVideo = file.type.startsWith("video/");
      const mediaUrl = isVideo ? await posterFromVideo(file) : await readImageFile(file);
      if (request !== mediaRequest.current) return;
      setDraft((current) => ({
        ...current,
        projects: current.projects.map((project) =>
          project.id === id ? { ...project, mediaUrl, mediaKind: isVideo ? "video" : "image" } : project,
        ),
      }));
    } catch {
      if (request === mediaRequest.current) setError(t(uiLang, "imageError"));
    } finally {
      if (request === mediaRequest.current) setReadingMedia(false);
    }
  };

  const choiceKey = (choice: SoundtrackChoice, uploaded: AudioBuffer | null) =>
    `${choice.kind}:${choice.trackId}:${choice.uploadName}:${uploaded ? "1" : "0"}`;

  const ensureSoundtrack = async (choice = soundtrackRef.current, uploaded = uploadedAudioRef.current) => {
    const key = choiceKey(choice, uploaded);
    if (audioRef.current && previewKeyRef.current === key && previewUrlRef.current) {
      return audioRef.current;
    }
    const buffer = choice.kind === "upload" ? uploaded : null;
    if (!buffer && choice.kind !== "library") throw new Error(t(uiLang, "chooseSoundtrack"));
    audioRef.current?.pause();
    audioRef.current = null;
    if (previewUrlRef.current.startsWith("blob:")) URL.revokeObjectURL(previewUrlRef.current);
    const url = buffer ? URL.createObjectURL(audioBufferToWav(buffer)) : libraryTrackUrl(choice.trackId);
    previewUrlRef.current = url;
    previewKeyRef.current = key;
    const audio = new Audio(url);
    audio.loop = true;
    audio.volume = choice.volume;
    audio.onended = () => setAudioPlaying(false);
    audioRef.current = audio;
    return audio;
  };

  const playSoundtrack = async (choice = soundtrackRef.current, uploaded = uploadedAudioRef.current) => {
    const playId = ++playIdRef.current;
    setError("");
    try {
      audioRef.current?.pause();
      const audio = await ensureSoundtrack(choice, uploaded);
      if (playId !== playIdRef.current) return;
      if (phase === "studio") {
        const seek = () => {
          if (playId === playIdRef.current && audio.duration > 0) {
            audio.currentTime = previewTime % audio.duration;
          }
        };
        if (audio.readyState >= 1) seek();
        else audio.addEventListener("loadedmetadata", seek, { once: true });
      }
      await audio.play();
      if (playId !== playIdRef.current) {
        audio.pause();
        return;
      }
      setAudioPlaying(true);
    } catch {
      if (playId === playIdRef.current) {
        setError(t(uiLang, "soundtrackError"));
      }
    }
  };

  const toggleSoundtrack = async () => {
    if (audioRef.current && !audioRef.current.paused) {
      audioRef.current.pause();
      setAudioPlaying(false);
      return;
    }
    if (audioRef.current && audioRef.current.paused && previewKeyRef.current === choiceKey(soundtrackRef.current, uploadedAudioRef.current)) {
      try {
        await audioRef.current.play();
        setAudioPlaying(true);
      } catch {
        setError(t(uiLang, "resumeError"));
      }
      return;
    }
    await playSoundtrack();
  };

  const selectLibraryTrack = (trackId: string) => {
    const wasPlaying = Boolean(audioRef.current && !audioRef.current.paused);
    stopSoundtrack();
    previewKeyRef.current = "";
    const next = { ...soundtrackRef.current, kind: "library" as const, trackId };
    soundtrackRef.current = next;
    setSoundtrack(next);
    if (wasPlaying) void playSoundtrack(next, uploadedAudioRef.current);
  };

  const handleAudioUpload = async (file: File | undefined) => {
    if (!file) return;
    try {
      assertFileSize(file, "audio");
      const wasPlaying = Boolean(audioRef.current && !audioRef.current.paused);
      stopSoundtrack();
      previewKeyRef.current = "";
      const buffer = await decodeAudioFile(file);
      const next = {
        ...soundtrackRef.current,
        kind: "upload" as const,
        uploadName: file.name,
      };
      uploadedAudioRef.current = buffer;
      soundtrackRef.current = next;
      setUploadedAudio(buffer);
      setSoundtrack(next);
      if (wasPlaying) void playSoundtrack(next, buffer);
    } catch (caught) {
      setError(caught instanceof Error && /too large/i.test(caught.message) ? t(uiLang, "fileTooLarge", { kind: "audio", limit: 15 }) : t(uiLang, "audioErrorFriendly"));
    }
  };

  const generateVideo = async () => {
    const exportId = ++exportIdRef.current;
    setError("");
    setExportStale(false);
    setExporting(true);
    setExported(null);
    setPlaying(false);
    stopSoundtrack();
    try {
      await loadWrappedFonts(theme);
      const audio = await buildSoundtrackBuffer(soundtrack, uploadedAudio, timeline);
      const result = await exportWrappedVideo({
        draft: videoContent,
        theme,
        timeline,
        assets: assetsRef.current,
        audio,
        lang: draft.videoLang,
        onProgress: (progress) => {
          if (exportId !== exportIdRef.current) return;
          setExportRatio(progress.ratio);
          setExportLabel(progress.label);
        },
      });
      if (exportId !== exportIdRef.current) return;
      setExported(result);
      setExportLabel(result.filename.endsWith(".mp4") ? t(uiLang, "videoReady") : t(uiLang, "fallbackReady"));
      setExportRatio(1);
    } catch {
      if (exportId === exportIdRef.current) setError(t(uiLang, "exportFailed"));
    } finally {
      if (exportId === exportIdRef.current) setExporting(false);
    }
  };

  const shareVideo = async () => {
    if (!exported) return;
    const file = new File([exported.blob], exported.filename, { type: exported.blob.type || "video/mp4" });
    if (!navigator.canShare?.({ files: [file] })) {
      setError(t(uiLang, "shareUnsupported"));
      return;
    }
    try {
      await navigator.share({
        files: [file],
        title: `${videoContent.name} ${t(draft.videoLang, "product")} ${draft.year}`,
        text: t(uiLang, "shareText"),
      });
    } catch (caught) {
      if (caught instanceof DOMException && caught.name === "AbortError") return;
      if (caught instanceof Error && caught.name === "AbortError") return;
      setError(t(uiLang, "shareError"));
    }
  };

  const moveScene = (id: SceneId, direction: -1 | 1) => {
    setTheme((current) => {
      const visible = [...new Set(timeline.scenes.map((scene) => scene.id))];
      const order = [...current.sceneOrder];
      for (const sceneId of visible) {
        if (!order.includes(sceneId)) order.push(sceneId);
      }
      const visibleOrder = order.filter((sceneId) => visible.includes(sceneId));
      const index = visibleOrder.indexOf(id);
      const next = index + direction;
      if (index < 0 || next < 0 || next >= visibleOrder.length) return current;
      [visibleOrder[index], visibleOrder[next]] = [visibleOrder[next], visibleOrder[index]];
      const hidden = order.filter((sceneId) => !visible.includes(sceneId));
      return { ...current, sceneOrder: [...visibleOrder, ...hidden] };
    });
  };

  const openTranslateOrStyle = () => {
    if (videoDraft && fields.length) {
      setCursor((current) => ({ ...current, translationKey: fields[0].key }));
      setPhase("translate");
      return;
    }
    setPreviewTime(0.8);
    setPlaying(true);
    setPhase("style");
  };

  const openStudio = () => {
    setPreviewTime(0);
    setPlaying(false);
    setPhase("studio");
  };

  const togglePreview = async () => {
    const next = !playing;
    setPlaying(next);
    if (phase !== "studio") return;
    if (next) await playSoundtrack();
    else {
      audioRef.current?.pause();
      setAudioPlaying(false);
    }
  };

  const currentScene = sceneAt(timeline, previewTime);
  const previewProject = videoContent.projects.find(p => p.id === currentScene.composition.projectId);
  function editDescription(id: string, description: string) {
    if (videoDraft) {
      const key = translationId(`project.${id}.description`);
      const original = active.projects.find(p => p.id === id)?.description ?? "";
      setCursor(current => ({
        ...current,
        translations: { ...current.translations, [key]: { original, text: description } },
      }));
    } else {
      setDraft(current => ({
        ...current,
        projects: current.projects.map(p => p.id === id ? { ...p, description } : p),
      }));
    }
  }
  const presetAccent = STYLE_PRESETS.find(style => style.id === theme.styleId)!.accent;
  const uiAccent = readableTint(theme.accent);
  const appStyle = {
    "--wrapped-accent": uiAccent,
    "--wrapped-accent-soft": withAlpha(uiAccent, 0.16),
    "--wrapped-accent-border": withAlpha(uiAccent, 0.34),
    "--wrapped-bg": theme.background,
  } as CSSProperties;

  const inputDir = draft.inputLang === "ar" ? "rtl" : "ltr";

  const progress = phase === "welcome" || phase === "form" || phase === "summary" || phase === "translate" ? null : (
    <div className="wrapped-stage-progress">
      <div className="wrapped-progress" aria-hidden="true">
        <span style={{ width: `${((stageIndex + 1) / STAGES.length) * 100}%` }} />
      </div>
      <ol className="wrapped-stage-list">
        {STAGES.map((stage, index) => (
          <li key={stage} className={index === stageIndex ? "is-active" : index < stageIndex ? "is-done" : ""}>
            {stageLabel(uiLang, stage)}
          </li>
        ))}
      </ol>
    </div>
  );

  return (
    <div className={`wrapped-app ${rtl ? "is-rtl" : ""}`} style={appStyle} dir={rtl ? "rtl" : "ltr"} lang={uiLang} data-phase={phase}>
      <header className="wrapped-topbar">
        <button
          type="button"
          className="wrapped-back"
          onClick={() => {
            stopSoundtrack();
            onExit();
          }}
        >
          {t(uiLang, "backToPortfolio")}
        </button>
        <p>{t(uiLang, "product")}</p>
        {(phase === "form" || phase === "summary") && (
          <button type="button" className="wrapped-text-button" onClick={() => {
            setCursor((current) => ({ ...current, phase }));
            setPhase("welcome");
          }}>{t(uiLang, "changeLanguage")}</button>
        )}
      </header>

      {phase === "welcome" && (
        <WelcomeScreen
          lang={uiLang}
          draft={draft}
          canResume={hasMeaningfulDraft(draft) || Boolean(cursor.editor.kind || cursor.pendingAchievement || cursor.pendingSkill)}
          onLang={updateDraft}
          onStart={startQuestionnaire}
          onResume={resumeQuestionnaire}
          onStartOver={startOver}
        />
      )}

      {phase === "form" && (
        <Questionnaire
          draft={draft}
          cursor={cursor}
          lang={uiLang}
          inputDir={inputDir}
          error={error}
          saved={savedNotice}
          readingMedia={readingMedia}
          nextYear={nextYear}
          onDraft={setDraft}
          onCursor={setCursor}
          onPhoto={(file) => void handlePhoto(file)}
          onProjectMedia={(id, file) => void handleProjectMedia(id, file)}
          onBackToWelcome={() => setPhase("welcome")}
          onComplete={finishQuestionnaire}
        />
      )}

      {phase === "summary" && (
        <SummaryScreen
          lang={uiLang}
          draft={active}
          categories={[...new Set(buildQuestions(draft, cursor).map((item) => item.category))]}
          onEdit={editCategory}
          onCreate={openTranslateOrStyle}
        />
      )}

      {phase === "translate" && videoDraft && (() => {
        const index = Math.max(0, fields.findIndex((field) => field.key === cursor.translationKey));
        const setTranslateIndex = (next: number) => setCursor((current) => ({ ...current, translationKey: fields[next]?.key }));
        const field = fields[index];
        if (!field) {
          return (
            <section className="wrapped-panel wrapped-question">
              <h2>{t(uiLang, "translateTitle")}</h2>
              <div className="wrapped-actions">
                <button type="button" className="wrapped-secondary" onClick={() => setPhase("summary")}>{t(uiLang, "back")}</button>
                <button type="button" className="wrapped-primary" onClick={() => { setPreviewTime(0.8); setPlaying(true); setPhase("style"); }}>{t(uiLang, "continue")}</button>
              </div>
            </section>
          );
        }
        const id = translationId(field.key);
        const saved = cursor.translations?.[id];
        const originalChanged = saved && saved.original !== field.original;
        const setTranslation = (text: string) => setCursor((current) => ({
          ...current,
          translations: { ...current.translations, [id]: { original: field.original, text } },
        }));
        const value = saved && !originalChanged ? saved.text : field.original;
        const advance = () => {
          if (!saved || originalChanged || !value.trim()) setTranslation(field.original);
          if (index < fields.length - 1) return setTranslateIndex(index + 1);
          setPreviewTime(0.8);
          setPlaying(true);
          setPhase("style");
        };
        return (
          <section className="wrapped-panel wrapped-question" data-translate-index={index}>
            <p className="wrapped-kicker">{t(uiLang, "translateKicker")}</p>
            <h2>{t(uiLang, "translateTitle")}</h2>
            <p className="wrapped-help" role="status">{t(uiLang, "translateProgress", { current: index + 1, total: fields.length })}</p>
            <p className="wrapped-help">
              {t(uiLang, "sourceLanguage")}: {draft.inputLang === "ar" ? t(uiLang, "arabic") : t(uiLang, "english")}
              {" · "}
              {t(uiLang, "targetLanguage")}: {draft.videoLang === "ar" ? t(uiLang, "arabic") : t(uiLang, "english")}
            </p>
            <article key={field.key} className="wrapped-card wrapped-translate-card">
              <p className="wrapped-kicker">{translationLabel(uiLang, field.label, nextYear)}</p>
              <p className="wrapped-help">
                {t(uiLang, "originalText")}: <bdi lang={draft.inputLang} dir={inputDir}>{field.original}</bdi>
              </p>
              {originalChanged && <p className="wrapped-error" role="status">{t(uiLang, "translateChanged")}</p>}
              <Field label={t(uiLang, "videoText")}>
                {field.multiline ? (
                  <textarea
                    dir={draft.videoLang === "ar" ? "rtl" : "ltr"}
                    autoFocus lang={draft.videoLang} value={value}
                    onChange={(event) => setTranslation(event.target.value)}
                  />
                ) : (
                  <input
                    dir={draft.videoLang === "ar" ? "rtl" : "ltr"}
                    autoFocus lang={draft.videoLang} value={value}
                    onChange={(event) => setTranslation(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.nativeEvent.isComposing || event.key !== "Enter") return;
                      event.preventDefault();
                      advance();
                    }}
                  />
                )}
              </Field>
              <button
                type="button"
                className="wrapped-text-button"
                onClick={() => setTranslation(field.original)}
              >
                {t(uiLang, "copyOriginal")}
              </button>
            </article>
            <div className="wrapped-actions">
              <button
                type="button"
                className="wrapped-secondary"
                onClick={() => {
                  if (index > 0) setTranslateIndex(index - 1);
                  else setPhase("summary");
                }}
              >
                {t(uiLang, "back")}
              </button>
              <button
                type="button"
                className="wrapped-primary"
                onClick={advance}
              >
                {t(uiLang, "continue")}
              </button>
            </div>
          </section>
        );
      })()}

      {phase === "style" && (
        <section className="wrapped-studio">
          <div className="wrapped-preview-col">
            <canvas ref={canvasRef} className={`wrapped-canvas ${theme.format === "9:16" ? "is-portrait" : "is-landscape"}`} />
            <div className="wrapped-preview-controls">
              <button type="button" className="wrapped-secondary" onClick={() => setPlaying((current) => !current)}>
                {playing ? t(uiLang, "pause") : t(uiLang, "playPreview")}
              </button>
              <input
                type="range"
                min={0}
                max={timeline.duration}
                step={0.05}
                value={previewTime}
                onChange={(event) => {
                  setPlaying(false);
                  setPreviewTime(Number(event.target.value));
                }}
              />
            </div>
            <p className="wrapped-help">
              {currentScene.label} · {previewTime.toFixed(1)}s / {timeline.duration.toFixed(1)}s
            </p>
          </div>
          <div className="wrapped-studio-col">
            {progress}
            <h2>{t(uiLang, "styleTitle")}</h2>
            <p className="wrapped-help">{t(uiLang, "styleLead")}</p>
            <div className="wrapped-style-grid">
              {STYLE_PRESETS.map((style) => {
                const copy = styleCopy(uiLang, style.id);
                return (
                  <button
                    key={style.id}
                    type="button"
                    className={`wrapped-style ${theme.styleId === style.id ? "is-active" : ""}`}
                    onClick={() =>
                      setTheme((current) => ({
                        ...themeFromStyle(style.id as WrappedStyleId),
                        format: current.format,
                        sceneOrder: current.sceneOrder,
                        sceneText: current.sceneText,
                      }))
                    }
                  >
                    <strong>{copy.name}</strong>
                    <span>{copy.blurb}</span>
                  </button>
                );
              })}
            </div>
            <div className="wrapped-swatches" role="group" aria-label={t(uiLang, "accent")}>
              {[presetAccent, "#00bf91", "#247aff", "#974bff", "#f43380", "#ff662e", "#edb21c"].map((color, index) => (
                <button key={color} type="button" style={{ backgroundColor: color }}
                  aria-label={index ? color : t(uiLang, "presetAccent")}
                  title={index ? color : t(uiLang, "presetAccent")}
                  aria-pressed={theme.accent.toLowerCase() === color.toLowerCase()}
                  onClick={() => setTheme(current => applyAccent(current, color))}
                />
              ))}
            </div>
            <Field label={t(uiLang, "accent") + " · " + theme.accent.toUpperCase()}>
              <input
                type="color"
                value={theme.accent}
                onChange={(event) => setTheme((current) => applyAccent(current, event.target.value))}
              />
            </Field>
            <div className="wrapped-actions">
              <button
                type="button"
                className="wrapped-secondary"
                onClick={() => {
                  setPlaying(false);
                  setPhase(needsVideoTranslation(draft) ? "translate" : "summary");
                }}
              >
                {t(uiLang, "back")}
              </button>
              <button
                type="button"
                className="wrapped-primary"
                onClick={() => {
                  setPlaying(false);
                  setPhase("sound");
                }}
              >
                {t(uiLang, "continue")}
              </button>
            </div>
          </div>
        </section>
      )}

      {phase === "sound" && (
        <section className="wrapped-panel">
          {progress}
          <h2>{t(uiLang, "soundTitle")}</h2>
          <p className="wrapped-help">{t(uiLang, "soundLead")}</p>
          <div className="wrapped-track-list">
            {LIBRARY_TRACKS.map((track) => {

              return (
                <button
                  key={track.id}
                  type="button"
                  className={`wrapped-style ${soundtrack.kind === "library" && soundtrack.trackId === track.id ? "is-active" : ""}`}
                  onClick={() => selectLibraryTrack(track.id)}
                >
                  <strong>{track.name}</strong>
                  <span>{track[uiLang]}</span>
                </button>
              );
            })}
          </div>
          <Field label={t(uiLang, "uploadAudio")}>
            <input type="file" accept="audio/*" onChange={(event) => void handleAudioUpload(event.target.files?.[0])} />
          </Field>
          {soundtrack.kind === "upload" && <p className="wrapped-help">{t(uiLang, "usingUpload", { name: soundtrack.uploadName })}</p>}
          <Field label={t(uiLang, "volume", { value: Math.round(soundtrack.volume * 100) })}>
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={soundtrack.volume}
              onChange={(event) => setSoundtrack((current) => ({ ...current, volume: Number(event.target.value) }))}
            />
          </Field>
          <div className="wrapped-actions">
            <button type="button" className="wrapped-secondary" onClick={() => void toggleSoundtrack()}>
              {audioPlaying ? t(uiLang, "pauseSoundtrack") : t(uiLang, "playSoundtrack")}
            </button>
          </div>
          {error && <p className="wrapped-error">{error}</p>}
          <div className="wrapped-actions">
            <button
              type="button"
              className="wrapped-secondary"
              onClick={() => {
                stopSoundtrack();
                setPlaying(true);
                setPhase("style");
              }}
            >
              {t(uiLang, "back")}
            </button>
            <button
              type="button"
              className="wrapped-primary"
              onClick={() => {
                stopSoundtrack();
                openStudio();
              }}
            >
              {t(uiLang, "previewComplete")}
            </button>
          </div>
        </section>
      )}

      {phase === "studio" && (
        <section className="wrapped-studio">
          <div className="wrapped-preview-col">
            <canvas ref={canvasRef} className={`wrapped-canvas ${theme.format === "9:16" ? "is-portrait" : "is-landscape"}`} />
            <div className="wrapped-preview-controls">
              <button type="button" className="wrapped-secondary" onClick={() => void togglePreview()}>
                {playing ? t(uiLang, "pause") : t(uiLang, "playPreview")}
              </button>
              <input
                type="range"
                min={0}
                max={timeline.duration}
                step={0.05}
                value={previewTime}
                onChange={(event) => {
                  setPlaying(false);
                  audioRef.current?.pause();
                  setAudioPlaying(false);
                  setPreviewTime(Number(event.target.value));
                }}
              />
            </div>
            <p className="wrapped-help">
              {currentScene.label} · {previewTime.toFixed(1)}s / {timeline.duration.toFixed(1)}s
            </p>
          </div>

          <div className="wrapped-studio-col">
            {progress}
            <h2>{t(uiLang, "previewVideo")}</h2>
            {previewProject && (
              <Field label={`${t(uiLang, "projectDescription")} · ${previewProject.name}`}>
                <textarea
                  rows={2}
                  dir={draft.videoLang === "ar" ? "rtl" : "ltr"}
                  placeholder={t(uiLang, "qProjectDescriptionPlaceholder")}
                  value={previewProject.description}
                  onFocus={() => { if (playing) void togglePreview(); }}
                  onChange={event => editDescription(previewProject.id, event.target.value)}
                />
              </Field>
            )}
            <Field label={t(uiLang, "editScene", { scene: sceneLabel(uiLang, currentScene.id) })}>
              <input
                dir={draft.videoLang === "ar" ? "rtl" : "ltr"}
                value={theme.sceneText[currentScene.id] ?? ""}
                placeholder={currentScene.id === "closing" ? t(uiLang, "closingStatement") : t(uiLang, "customHeadline")}
                onChange={(event) =>
                  setTheme((current) => ({
                    ...current,
                    sceneText: { ...current.sceneText, [currentScene.id]: event.target.value },
                  }))
                }
              />
            </Field>

            <button type="button" className="wrapped-text-button" onClick={() => setShowMoreSettings((current) => !current)}>
              {showMoreSettings ? t(uiLang, "hideSettings") : t(uiLang, "moreSettings")}
            </button>

            {showMoreSettings && (
              <div className="wrapped-stack">
                <div className="wrapped-grid">
                  <Field label={t(uiLang, "font")}>
                    <select
                      value={theme.fontDisplay}
                      onChange={(event) => setTheme((current) => ({ ...current, fontDisplay: event.target.value }))}
                    >
                      {FONT_OPTIONS.map((font) => (
                        <option key={font}>{font}</option>
                      ))}
                    </select>
                  </Field>
                  <Field label={t(uiLang, "format")}>
                    <select
                      value={theme.format}
                      onChange={(event) => setTheme((current) => ({ ...current, format: event.target.value as VideoFormat }))}
                    >
                      <option value="9:16">{t(uiLang, "vertical")}</option>
                      <option value="16:9">{t(uiLang, "horizontal")}</option>
                    </select>
                  </Field>
                  <Field label={t(uiLang, "animation")}>
                    <select
                      value={theme.animation}
                      onChange={(event) => setTheme((current) => ({ ...current, animation: event.target.value as AnimationStyle }))}
                    >
                      <option value="rise">{t(uiLang, "rise")}</option>
                      <option value="fade">{t(uiLang, "fade")}</option>
                      <option value="slide">{t(uiLang, "slide")}</option>
                      <option value="kinetic">{t(uiLang, "kinetic")}</option>
                    </select>
                  </Field>
                  <Field label={t(uiLang, "background")}>
                    <select
                      value={theme.backgroundVisual}
                      onChange={(event) =>
                        setTheme((current) => ({
                          ...current,
                          backgroundVisual: event.target.value as BackgroundVisual,
                        }))
                      }
                    >
                      <option value="gradient">{t(uiLang, "gradient")}</option>
                      <option value="grid">{t(uiLang, "grid")}</option>
                      <option value="particles">{t(uiLang, "particles")}</option>
                      <option value="glow">{t(uiLang, "glow")}</option>
                      <option value="grain">{t(uiLang, "grain")}</option>
                    </select>
                  </Field>
                </div>
                <h3>{t(uiLang, "sceneOrder")}</h3>
                <ul className="wrapped-scene-list">
                  {timeline.scenes.map((scene) => (
                    <li key={`${scene.id}-${scene.page}-${scene.start}`}>
                      <span>{scene.label}</span>
                      <span>
                        <button type="button" onClick={() => moveScene(scene.id, -1)}>
                          {t(uiLang, "up")}
                        </button>
                        <button type="button" onClick={() => moveScene(scene.id, 1)}>
                          {t(uiLang, "down")}
                        </button>
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {error && <p className="wrapped-error">{error}</p>}
            {exportStale && !exported && <p className="wrapped-help">{t(uiLang, "exportStale")}</p>}
            {exported && !exported.filename.endsWith(".mp4") && <p className="wrapped-help">{t(uiLang, "fallbackReady")}</p>}
            {exporting && (
              <div className="wrapped-export-status">
                <div className="wrapped-progress">
                  <span style={{ width: `${Math.round(exportRatio * 100)}%` }} />
                </div>
                <p>{exportLabel}</p>
              </div>
            )}

            <div className="wrapped-actions">
              <button
                type="button"
                className="wrapped-secondary"
                onClick={() => {
                  stopSoundtrack();
                  setPlaying(false);
                  setPhase("sound");
                }}
              >
                {t(uiLang, "back")}
              </button>
              <button
                type="button"
                className="wrapped-secondary"
                onClick={() => {
                  stopSoundtrack();
                  setPlaying(false);
                  setPhase("summary");
                }}
              >
                {t(uiLang, "editInformation")}
              </button>
              <button type="button" className="wrapped-primary" disabled={exporting} onClick={() => void generateVideo()}>
                {exported ? t(uiLang, "regenerate") : t(uiLang, "generate")}
              </button>
              {exported && (
                <>
                  <button type="button" className="wrapped-primary" onClick={() => downloadVideo(exported.blob, exported.filename)}>
                    {exported.filename.endsWith(".mp4") ? t(uiLang, "downloadMp4") : t(uiLang, "downloadVideo")}
                  </button>
                  <button type="button" className="wrapped-secondary" onClick={() => void shareVideo()}>
                    {t(uiLang, "share")}
                  </button>
                  <button
                    type="button"
                    className="wrapped-secondary"
                    onClick={() => window.open("https://www.linkedin.com/feed/", "_blank", "noopener,noreferrer")}
                  >
                    LinkedIn
                  </button>
                </>
              )}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
