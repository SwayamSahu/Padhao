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
  private pace = 1;
  private pacing = false;
  onSpeaking: (speaking: boolean) => void = () => {};

  /** Speed for reading a page aloud. Coaching always keeps its normal speed. */
  setPace(pace: number) {
    this.pace = pace;
    if (this.pacing && this.audio) this.audio.playbackRate = pace;
  }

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

  /** Speaks each line, announcing its position. Resolves false if something else interrupted it. */
  async say(clips: Clip[], options: { onLine?: (index: number) => void; paced?: boolean } = {}): Promise<boolean> {
    this.stop();
    const run = this.run;
    this.pacing = options.paced ?? false;
    this.onSpeaking(true);
    for (const [i, clip] of clips.entries()) {
      // Fetch the next line during this one, so there is no gap between them.
      const loading = this.url(clip);
      if (clips[i + 1]) void loading.then(() => { if (run === this.run) void this.url(clips[i + 1]); });
      const url = await loading;
      if (run !== this.run) return false;
      options.onLine?.(i);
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
    if (clip.src) return clip.src;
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
      audio.defaultPlaybackRate = audio.playbackRate = this.pacing ? this.pace : 1;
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
      line.rate = this.pacing ? 0.9 * this.pace : 0.9;
      // Some browsers never fire "end", so don't wait forever.
      const timer = setTimeout(() => done(), 3000 + clip.text.length * 130);
      const done = () => { clearTimeout(timer); this.stopCurrent = () => {}; resolve(); };
      this.stopCurrent = () => { synth.cancel(); done(); };
      line.onend = line.onerror = done;
      synth.speak(line);
    });
  }
}
