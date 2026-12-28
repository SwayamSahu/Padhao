import type { Clip } from "../types";
import { fetchSpeech } from "./api";

// 0.05 s of silence, played inside the first tap so phones allow sound afterwards.
const SILENCE =
  "data:audio/wav;base64,UklGRrQBAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YZABAACA" + "gICA".repeat(132) + "gICA";

/** Plays the phone's lines in order. Starting new speech always stops the old. */
export class Voice {
  private audio: HTMLAudioElement | null = null;
  private run = 0;
  private stopCurrent: () => void = () => {};
  private urls = new Map<string, Promise<string | null>>();
  private manifest: Promise<Record<string, string>> | null = null;
  onSpeaking: (speaking: boolean) => void = () => {};

  /** Call from a tap. */
  unlock() {
    if (this.audio) return;
    this.audio = new Audio(SILENCE);
    void this.audio.play().catch(() => {});
  }

  /** Fetches audio ahead of time, two at a time, so replies feel instant. */
  async prepare(clips: Clip[]) {
    const queue = [...clips];
    const worker = async () => { for (let c = queue.shift(); c; c = queue.shift()) await this.url(c); };
    await Promise.all([worker(), worker()]);
  }

  /** Speaks each line. Resolves false if something else interrupted it. */
  async say(clips: Clip[]): Promise<boolean> {
    this.stop();
    const run = this.run;
    this.onSpeaking(true);
    for (const clip of clips) {
      const url = await this.url(clip);
      if (run !== this.run) return false;
      if (url) await this.playUrl(url);
      else await this.speakWithPhone(clip);
      if (run !== this.run) return false;
    }
    this.onSpeaking(false);
    return true;
  }

  stop() {
    this.run++;
    this.stopCurrent();
    this.onSpeaking(false);
  }

  private url(clip: Clip): Promise<string | null> {
    const key = `${clip.lang}|${clip.text}`;
    let found = this.urls.get(key);
    if (!found) {
      found = this.load(clip).catch(() => { this.urls.delete(key); return null; });
      this.urls.set(key, found);
    }
    return found;
  }

  private async load(clip: Clip): Promise<string> {
    if (clip.id) {
      this.manifest ??= fetch("/audio/manifest.json").then((r) => r.json()).catch(() => ({}));
      if ((await this.manifest)[clip.id] === clip.text) return `/audio/${clip.id}.mp3`;
    }
    return URL.createObjectURL(await fetchSpeech(clip));
  }

  private playUrl(url: string): Promise<void> {
    return new Promise((resolve) => {
      const audio = (this.audio ??= new Audio());
      const done = () => {
        audio.onended = audio.onerror = null;
        this.stopCurrent = () => {};
        resolve();
      };
      this.stopCurrent = () => { audio.pause(); done(); };
      audio.onended = audio.onerror = done;
      audio.src = url;
      audio.play().catch(done);
    });
  }

  /** Backup when Bulbul can't be reached: the phone's own voice, if it has one. */
  private speakWithPhone(clip: Clip): Promise<void> {
    return new Promise((resolve) => {
      const synth = window.speechSynthesis;
      const base = clip.lang.slice(0, 2);
      const voice = synth?.getVoices().find((v) => v.lang.startsWith(base));
      if (!voice) return resolve();
      const line = new SpeechSynthesisUtterance(clip.text);
      line.voice = voice;
      line.lang = voice.lang;
      line.rate = 0.9;
      // Some browsers never fire "end", so don't wait forever.
      const timer = setTimeout(() => done(), 3000 + clip.text.length * 130);
      const done = () => { clearTimeout(timer); this.stopCurrent = () => {}; resolve(); };
      this.stopCurrent = () => { synth.cancel(); done(); };
      line.onend = line.onerror = done;
      synth.speak(line);
    });
  }
}
