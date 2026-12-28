"use client";

import { useMemo, useRef, useState } from "react";
import { record, type Recording } from "@/lib/client/recorder";
import { Mic, Stop } from "./Icons";

/** One recording at a time, for answers, reading aloud and questions alike. */
export function useMic() {
  const [live, setLive] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const active = useRef<Recording | null>(null);
  const starting = useRef(false);
  const run = useRef(0);

  const controls = useMemo(() => ({
    button,
    isBusy: () => starting.current,
    isLive: () => active.current !== null,
    stop: () => active.current?.stop(),
    cancel: () => {
      run.current++;
      active.current?.cancel();
      active.current = null;
      setLive(false);
    },
    /** Resolves with the audio, or null if it was cancelled. Rejects if the mic is refused. */
    async listen(silenceMs?: number): Promise<Blob | null> {
      const mine = run.current;
      starting.current = true;
      let recording: Recording;
      try {
        recording = await record({
          silenceMs, onLevel: (level) => button.current?.style.setProperty("--level", level.toFixed(2)),
        });
      } finally {
        starting.current = false;
      }
      if (mine !== run.current) { recording.cancel(); return null; }
      active.current = recording;
      setLive(true);
      const audio = await recording.result;
      if (mine !== run.current) return null;
      active.current = null;
      setLive(false);
      return audio;
    },
  }), []);
  return { ...controls, live };
}
export type MicControl = ReturnType<typeof useMic>;

/** The blue microphone. While live, its ring grows with the child's voice. */
export function MicButton({ mic, label, stopLabel, onTap }: { mic: MicControl; label: string; stopLabel: string; onTap: () => void }) {
  return (
    <button ref={mic.button} className={`round mic${mic.live ? " live" : ""}`} onClick={onTap} aria-label={mic.live ? stopLabel : label}>
      {mic.live ? <Stop /> : <Mic />}
    </button>
  );
}
