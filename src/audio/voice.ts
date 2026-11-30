import { VOICE_LINES } from '../content/voice-lines';
import { sfx } from './sfx';

const buffers = new Map<string, AudioBuffer | null>();
let current: AudioBufferSourceNode | undefined;

async function load(key: string): Promise<AudioBuffer | null> {
  if (buffers.has(key)) return buffers.get(key) ?? null;
  let buffer: AudioBuffer | null = null;
  try {
    const res = await fetch(`${import.meta.env.BASE_URL}audio/de/${key}.mp3`);
    // A dev server answers unknown files with the HTML page, so check the type too.
    if (res.ok && (res.headers.get('content-type') ?? '').startsWith('audio') && sfx.ctx) {
      buffer = await sfx.ctx.decodeAudioData(await res.arrayBuffer());
    }
  } catch {
    buffer = null;
  }
  buffers.set(key, buffer);
  return buffer;
}

function speak(text: string): Promise<void> {
  return new Promise((resolve) => {
    const synth = window.speechSynthesis;
    if (!synth) return resolve();
    synth.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'de-DE';
    u.rate = 0.85;
    u.pitch = 1.15;
    const voice = synth.getVoices().find((v) => v.lang.toLowerCase().startsWith('de'));
    if (voice) u.voice = voice;
    // Some phones never fire onend (silent mode, no German voice): give up after a few seconds.
    const giveUp = window.setTimeout(resolve, 6000);
    const done = () => {
      window.clearTimeout(giveUp);
      resolve();
    };
    u.onend = done;
    u.onerror = done;
    synth.speak(u);
  });
}

/** Says a line from VOICE_LINES. Uses the recorded file when there is one, the browser's German voice otherwise. */
export async function say(key: string): Promise<void> {
  stop();
  const buffer = await load(key);
  if (buffer && sfx.ctx && sfx.output) {
    await new Promise<void>((resolve) => {
      const source = sfx.ctx!.createBufferSource();
      source.buffer = buffer;
      source.connect(sfx.output!);
      source.onended = () => resolve();
      current = source;
      source.start();
    });
    return;
  }
  const text = VOICE_LINES[key];
  if (text) await speak(text);
}

export function stop(): void {
  try {
    current?.stop();
  } catch {
    /* already stopped */
  }
  current = undefined;
  window.speechSynthesis?.cancel();
}

export async function sayAll(keys: string[]): Promise<void> {
  for (const key of keys) await say(key);
}
