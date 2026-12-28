const IMAGE_LIMIT = 8 * 1024 * 1024;
const VIDEO_LIMIT = 25 * 1024 * 1024;
const AUDIO_LIMIT = 15 * 1024 * 1024;

export function assertFileSize(file: File, kind: "image" | "video" | "audio") {
  const limit = kind === "image" ? IMAGE_LIMIT : kind === "video" ? VIDEO_LIMIT : AUDIO_LIMIT;
  if (file.size > limit) {
    throw new Error(
      `${file.name} is too large. Use a ${kind} under ${Math.round(limit / (1024 * 1024))} MB.`,
    );
  }
}

export function readImageFile(file: File): Promise<string> {
  assertFileSize(file, "image");
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Could not read that image."));
    reader.readAsDataURL(file);
  });
}

export async function posterFromVideo(file: File): Promise<string> {
  assertFileSize(file, "video");
  const url = URL.createObjectURL(file);
  try {
    const video = document.createElement("video");
    video.src = url;
    video.muted = true;
    video.playsInline = true;
    await new Promise<void>((resolve, reject) => {
      video.onloadeddata = () => resolve();
      video.onerror = () => reject(new Error("Could not read that video."));
    });
    video.currentTime = Math.min(0.2, video.duration || 0.2);
    await new Promise<void>((resolve) => {
      video.onseeked = () => resolve();
    });
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth || 1280;
    canvas.height = video.videoHeight || 720;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Could not capture a video frame.");
    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", 0.86);
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function loadHtmlImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Could not load an uploaded image."));
    image.src = src;
  });
}
