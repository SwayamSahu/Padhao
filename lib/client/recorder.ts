/** Saaras accepts up to 30 seconds per answer. */
export const MAX_SECONDS = 27;
const TYPES = ["audio/webm;codecs=opus", "audio/mp4", "audio/ogg;codecs=opus"];

export type Recording = { stop: () => void; cancel: () => void; result: Promise<Blob | null> };
export type RecordOptions = {
  /** Quiet time after speech that means the child has finished. */
  silenceMs?: number;
  /** Loudness from 0 to 1, about ten times a second. */
  onLevel?: (level: number) => void;
};

/**
 * Says when someone has spoken and then gone quiet. In a steadily noisy room it never
 * hears quiet, so the parent's tap still ends the recording.
 */
export function silenceWatcher(silenceMs: number): (loudness: number, now: number) => boolean {
  let floor = 0.02;
  let spokenTicks = 0;
  let lastLoud = 0;
  return (loudness, now) => {
    floor = Math.min(floor, loudness);
    if (loudness > Math.max(0.015, floor * 3)) { spokenTicks++; lastLoud = now; }
    return spokenTicks >= 3 && now - lastLoud >= silenceMs;
  };
}

/** Watches loudness. Returns a function that ends the watch. Recording works without it. */
function watch(stream: MediaStream, { silenceMs = 2500, onLevel }: RecordOptions, onSilence: () => void): () => void {
  try {
    const context = new AudioContext();
    void context.resume();
    const analyser = context.createAnalyser();
    analyser.fftSize = 1024;
    context.createMediaStreamSource(stream).connect(analyser);
    const samples = new Float32Array(analyser.fftSize);
    const quiet = silenceWatcher(silenceMs);
    const timer = setInterval(() => {
      analyser.getFloatTimeDomainData(samples);
      const loudness = Math.sqrt(samples.reduce((sum, x) => sum + x * x, 0) / samples.length);
      onLevel?.(Math.min(1, loudness * 6));
      if (quiet(loudness, performance.now())) onSilence();
    }, 100);
    return () => { clearInterval(timer); void context.close(); };
  } catch {
    return () => {};
  }
}

/** Records one answer. The mic is released as soon as it ends, and audio stays in memory. */
export async function record(options: RecordOptions = {}): Promise<Recording> {
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true },
  });
  let unwatch = () => {};
  const release = () => { unwatch(); stream.getTracks().forEach((t) => t.stop()); };
  try {
    const mimeType = TYPES.find((t) => MediaRecorder.isTypeSupported(t));
    const recorder = new MediaRecorder(stream, { ...(mimeType && { mimeType }), audioBitsPerSecond: 64_000 });
    const chunks: Blob[] = [];
    let cancelled = false;
    const result = new Promise<Blob | null>((resolve) => {
      recorder.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
      recorder.onstop = () => {
        clearTimeout(timer);
        release();
        resolve(cancelled ? null : new Blob(chunks, { type: (recorder.mimeType || mimeType || "audio/webm").split(";")[0] }));
      };
    });
    const stop = () => { if (recorder.state !== "inactive") recorder.stop(); };
    const timer = setTimeout(stop, MAX_SECONDS * 1000);
    recorder.start();
    unwatch = watch(stream, options, stop);
    return { stop, cancel: () => { cancelled = true; stop(); }, result };
  } catch (e) {
    release();
    throw e;
  }
}
