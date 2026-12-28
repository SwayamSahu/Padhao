/** Saaras accepts up to 30 seconds per answer. */
export const MAX_SECONDS = 27;
const TYPES = ["audio/webm;codecs=opus", "audio/mp4", "audio/ogg;codecs=opus"];

export type Recording = { stop: () => void; cancel: () => void; result: Promise<Blob | null> };

/** Records one answer. The mic is released as soon as it ends, and audio stays in memory. */
export async function record(): Promise<Recording> {
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true },
  });
  const release = () => stream.getTracks().forEach((t) => t.stop());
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
    return { stop, cancel: () => { cancelled = true; stop(); }, result };
  } catch (e) {
    release();
    throw e;
  }
}
