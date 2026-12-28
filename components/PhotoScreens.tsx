import type { ReactNode } from "react";
import { LANGUAGES } from "@/lib/languages";
import type { Stage } from "@/lib/client/api";
import type { BookLang } from "@/lib/types";
import { Book, Camera, Check, Gallery, Star } from "./Icons";

/** Phones open the camera for one kind of input and the photo album for the other. */
function PhotoInput({ camera, label, onPhoto }: { camera: boolean; label: string; onPhoto: (photo: File) => void }) {
  return (
    <input type="file" accept="image/*" aria-label={label} {...(camera && { capture: "environment" as const })}
      onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) onPhoto(f); }} />
  );
}

export function LettersScreen({ first, speaking, onPhoto }: {
  first?: BookLang; speaking: BookLang | null; onPhoto: (photo: File, bookLang: BookLang) => void;
}) {
  const languages = [...LANGUAGES].sort((a, b) => Number(b.code === first) - Number(a.code === first));
  return (
    <div className="tiles">
      {languages.map((b) => (
        <div key={b.code} className="letters-row">
          <label className={`tile letters${speaking === b.code ? " now" : ""}`} lang={b.code}>
            <PhotoInput camera label={`Photograph a page in ${b.englishName}`} onPhoto={(f) => onPhoto(f, b.code)} />
            <span><small>{b.name}</small>{b.letters}</span><Camera />
          </label>
          <label className="tile gallery">
            <PhotoInput camera={false} label={`Choose a saved photo in ${b.englishName}`} onPhoto={(f) => onPhoto(f, b.code)} />
            <Gallery />
          </label>
        </div>
      ))}
    </div>
  );
}

export function PreviewScreen({ url, unclear, caption, onUse, onRetake }: {
  url: string; unclear: boolean; caption: ReactNode; onUse: () => void; onRetake: (photo: File) => void;
}) {
  return (
    <>
      {/* A photo still on the phone, so there is nothing for next/image to optimise. */}
      
      <img className={`photo${unclear ? " unclear" : ""}`} src={url} alt="The page you photographed" />
      {caption}
      <div className="actions">
        <label className="round retake"><PhotoInput camera label="Take the photo again" onPhoto={onRetake} /><Camera /></label>
        <button className="round go" onClick={onUse} aria-label="Use this photo"><Check /></button>
      </div>
    </>
  );
}

/** Sending the photo, reading its words, writing the questions. */
export function PreparingScreen({ stage, caption }: { stage: Stage | null; caption: ReactNode }) {
  return (
    <>
      <div className="reading"><Book /></div>
      {stage !== null && (
        <ol className="steps" aria-label={`Step ${stage + 1} of 3`}>
          {[<Camera key="photo" />, <Book key="read" />, <Star key="ask" />].map((icon, i) => (
            <li key={i} className={i < stage ? "done" : i === stage ? "now" : ""}>{icon}</li>
          ))}
        </ol>
      )}
      {caption}
    </>
  );
}
