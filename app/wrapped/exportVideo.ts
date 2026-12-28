import {
  AudioBufferSource,
  BufferTarget,
  CanvasSource,
  Mp4OutputFormat,
  Output,
  Quality,
  canEncodeAudio,
  canEncodeVideo,
} from "mediabunny";
import { drawFrame, type DrawAssets } from "./draw";
import { t } from "./i18n";
import type { Lang, Timeline, WrappedDraft, WrappedTheme } from "./types";

export type ExportProgress = {
  ratio: number;
  label: string;
};

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export function downloadVideo(blob: Blob, filename: string) {
  downloadBlob(blob, filename);
}

async function exportWithMediabunny(
  canvas: HTMLCanvasElement,
  draft: WrappedDraft,
  theme: WrappedTheme,
  timeline: Timeline,
  assets: DrawAssets,
  audio: AudioBuffer | null,
  lang: Lang,
  onProgress: (progress: ExportProgress) => void,
): Promise<Blob> {
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Could not create a drawing surface for export.");

  const canVideo = await canEncodeVideo("avc", { width: canvas.width, height: canvas.height });
  if (!canVideo) {
    throw new Error("This browser cannot encode H.264 video.");
  }

  const output = new Output({
    format: new Mp4OutputFormat(),
    target: new BufferTarget(),
  });

  const videoSource = new CanvasSource(canvas, {
    codec: "avc",
    quality: new Quality("high"),
  });
  output.addVideoTrack(videoSource, { frameRate: 30 });

  let audioSource: AudioBufferSource | null = null;
  if (audio && (await canEncodeAudio("aac"))) {
    audioSource = new AudioBufferSource({
      codec: "aac",
      quality: new Quality("high"),
    });
    output.addAudioTrack(audioSource);
  }

  await output.start();

  const fps = 30;
  const totalFrames = Math.max(1, Math.round(timeline.duration * fps));
  for (let frame = 0; frame < totalFrames; frame += 1) {
    const time = frame / fps;
    drawFrame(context, canvas.width, canvas.height, time, draft, theme, timeline, assets);
    await videoSource.add(time, 1 / fps);
    if (frame % 4 === 0) {
      onProgress({
        ratio: frame / totalFrames,
        label: t(lang, "renderingFrame", { current: frame + 1, total: totalFrames }),
      });
    }
  }

  if (audioSource && audio) {
    onProgress({ ratio: 0.96, label: t(lang, "addingSoundtrack") });
    await audioSource.add(audio);
  }

  await output.finalize();
  const buffer = output.target.buffer;
  if (!buffer) throw new Error("The MP4 file could not be finalized.");
  return new Blob([buffer], { type: "video/mp4" });
}

async function exportWithMediaRecorder(
  canvas: HTMLCanvasElement,
  draft: WrappedDraft,
  theme: WrappedTheme,
  timeline: Timeline,
  assets: DrawAssets,
  audio: AudioBuffer | null,
  lang: Lang,
  onProgress: (progress: ExportProgress) => void,
): Promise<Blob> {
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Could not create a drawing surface for export.");

  const canvasStream = canvas.captureStream(30);
  const mixed = new MediaStream(canvasStream.getVideoTracks());
  let audioContext: AudioContext | null = null;

  if (audio) {
    audioContext = new AudioContext();
    const destination = audioContext.createMediaStreamDestination();
    const source = audioContext.createBufferSource();
    source.buffer = audio;
    source.connect(destination);
    source.start();
    destination.stream.getAudioTracks().forEach((track) => mixed.addTrack(track));
  }

  const mimeType = MediaRecorder.isTypeSupported("video/mp4;codecs=avc1,mp4a.40.2")
    ? "video/mp4;codecs=avc1,mp4a.40.2"
    : MediaRecorder.isTypeSupported("video/mp4")
      ? "video/mp4"
      : MediaRecorder.isTypeSupported("video/webm;codecs=vp9,opus")
        ? "video/webm;codecs=vp9,opus"
        : "video/webm";

  const recorder = new MediaRecorder(mixed, { mimeType, videoBitsPerSecond: 8_000_000 });
  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (event) => {
    if (event.data.size) chunks.push(event.data);
  };

  const finished = new Promise<Blob>((resolve, reject) => {
    recorder.onerror = () => reject(new Error("Video recording failed."));
    recorder.onstop = () => resolve(new Blob(chunks, { type: mimeType.includes("mp4") ? "video/mp4" : "video/webm" }));
  });

  recorder.start();
  const started = performance.now();
  await new Promise<void>((resolve) => {
    const tick = () => {
      const time = (performance.now() - started) / 1000;
      drawFrame(context, canvas.width, canvas.height, Math.min(time, timeline.duration), draft, theme, timeline, assets);
      onProgress({
        ratio: Math.min(time / timeline.duration, 1),
        label: t(lang, "recordingPreview"),
      });
      if (time >= timeline.duration) {
        resolve();
        return;
      }
      requestAnimationFrame(tick);
    };
    tick();
  });

  recorder.stop();
  mixed.getTracks().forEach((track) => track.stop());
  const blob = await finished;
  if (audioContext) await audioContext.close();
  return blob;
}

export async function exportWrappedVideo(options: {
  draft: WrappedDraft;
  theme: WrappedTheme;
  timeline: Timeline;
  assets: DrawAssets;
  audio: AudioBuffer | null;
  lang?: Lang;
  onProgress: (progress: ExportProgress) => void;
}): Promise<{ blob: Blob; filename: string }> {
  const lang = options.lang === "ar" ? "ar" : "en";
  const portrait = options.theme.format === "9:16";
  const canvas = document.createElement("canvas");
  canvas.width = portrait ? 1080 : 1920;
  canvas.height = portrait ? 1920 : 1080;

  try {
    options.onProgress({ ratio: 0.02, label: t(lang, "preparingExport") });
    const blob = await exportWithMediabunny(
      canvas,
      options.draft,
      options.theme,
      options.timeline,
      options.assets,
      options.audio,
      lang,
      options.onProgress,
    );
    return {
      blob,
      filename: `career-wrapped-${options.draft.year || "year"}-${options.theme.format.replace(":", "x")}.mp4`,
    };
  } catch (error) {
    options.onProgress({
      ratio: 0.04,
      label: `${t(lang, "mp4Unsupported")} ${t(lang, "fallbackExport")}`,
    });
    const blob = await exportWithMediaRecorder(
      canvas,
      options.draft,
      options.theme,
      options.timeline,
      options.assets,
      options.audio,
      lang,
      options.onProgress,
    );
    const extension = blob.type.includes("mp4") ? "mp4" : "webm";
    return {
      blob,
      filename: `career-wrapped-${options.draft.year || "year"}-${options.theme.format.replace(":", "x")}.${extension}`,
    };
  }
}
