import { libraryTrackUrl } from "./catalog";
import type { SoundtrackChoice, Timeline } from "./types";

function writeString(view: DataView, offset: number, value: string) {
  for (let i = 0; i < value.length; i += 1) {
    view.setUint8(offset + i, value.charCodeAt(i));
  }
}

export function audioBufferToWav(buffer: AudioBuffer): Blob {
  const channels = buffer.numberOfChannels;
  const sampleRate = buffer.sampleRate;
  const samples = buffer.length;
  const bytesPerSample = 2;
  const blockAlign = channels * bytesPerSample;
  const dataSize = samples * blockAlign;
  const arrayBuffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(arrayBuffer);

  writeString(view, 0, "RIFF");
  view.setUint32(4, 36 + dataSize, true);
  writeString(view, 8, "WAVE");
  writeString(view, 12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, channels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * blockAlign, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, 16, true);
  writeString(view, 36, "data");
  view.setUint32(40, dataSize, true);

  let offset = 44;
  const channelData = Array.from({ length: channels }, (_, channel) => buffer.getChannelData(channel));
  for (let i = 0; i < samples; i += 1) {
    for (let channel = 0; channel < channels; channel += 1) {
      const sample = Math.max(-1, Math.min(1, channelData[channel][i]));
      view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
      offset += 2;
    }
  }

  return new Blob([arrayBuffer], { type: "audio/wav" });
}

export async function decodeAudioFile(file: File): Promise<AudioBuffer> {
  const context = new AudioContext();
  try {
    const data = await file.arrayBuffer();
    return await context.decodeAudioData(data.slice(0));
  } finally {
    await context.close();
  }
}

function mixInto(
  target: AudioBuffer,
  source: AudioBuffer,
  offsetSeconds: number,
  gain: number,
) {
  const sampleRate = target.sampleRate;
  const offset = Math.floor(offsetSeconds * sampleRate);
  for (let channel = 0; channel < target.numberOfChannels; channel += 1) {
    const output = target.getChannelData(channel);
    const input = source.getChannelData(Math.min(channel, source.numberOfChannels - 1));
    for (let i = 0; i < input.length; i += 1) {
      const index = offset + i;
      if (index >= output.length) break;
      output[index] += input[i] * gain;
    }
  }
}

function loopInto(target: AudioBuffer, source: AudioBuffer, gain: number) {
  let offset = 0;
  while (offset < target.duration) {
    mixInto(target, source, offset, gain);
    offset += source.duration;
  }
}

function applyGainAndLimit(buffer: AudioBuffer, gain: number) {
  for (let channel = 0; channel < buffer.numberOfChannels; channel += 1) {
    const data = buffer.getChannelData(channel);
    for (let i = 0; i < data.length; i += 1) {
      data[i] = Math.max(-1, Math.min(1, data[i] * gain));
    }
  }
}

export async function buildSoundtrackBuffer(
  soundtrack: SoundtrackChoice,
  uploaded: AudioBuffer | null,
  timeline: Timeline,
): Promise<AudioBuffer | null> {
  if (soundtrack.kind === "none") return null;

  const sampleRate = 48000;
  const context = new OfflineAudioContext(2, Math.ceil(timeline.duration * sampleRate), sampleRate);
  const mixed = context.createBuffer(2, Math.ceil(timeline.duration * sampleRate), sampleRate);

  if (soundtrack.kind === "library") {
    const response = await fetch(libraryTrackUrl(soundtrack.trackId));
    if (!response.ok) throw new Error("Could not load soundtrack");
    const track = await context.decodeAudioData(await response.arrayBuffer());
    loopInto(mixed, track, 1);
    // Ease out at the video boundary, even when it falls mid-phrase.
    const fade = Math.min(sampleRate * 2, Math.floor(mixed.length / 4));
    for (let channel = 0; channel < mixed.numberOfChannels; channel++) {
      const samples = mixed.getChannelData(channel);
      for (let i = 0; i < fade; i++) samples[samples.length - 1 - i] *= i / fade;
    }
  } else if (soundtrack.kind === "upload" && uploaded) {
    loopInto(mixed, uploaded, 1);
  } else {
    return null;
  }

  applyGainAndLimit(mixed, soundtrack.volume);
  return mixed;
}
