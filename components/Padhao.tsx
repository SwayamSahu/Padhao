"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import Image from "next/image";
import { ApiError, checkAnswer, getLibraryLesson, getLocale, makeLesson } from "@/lib/client/api";
import { record, type Recording } from "@/lib/client/recorder";
import { Voice } from "@/lib/client/voice";
import { lessonClips } from "@/lib/fixed-clips";
import { LANGUAGES } from "@/lib/languages";
import { LIBRARY, type LibraryTopic } from "@/lib/library";
import { phrase, type BaseLang, type PhraseKey } from "@/lib/phrases";
import { SAMPLES, sampleLesson, type Sample } from "@/lib/samples";
import { finishPhrase, judge, nextQuestion, startSession, type Coaching, type Session } from "@/lib/session";
import type { AnswerResult, BookLang, Clip, ErrorKind, Lesson, LocalePack, ParentLang } from "@/lib/types";
import { Again, Back, Book, Camera, Home, Mic, Next, Speaker, Star, Stop } from "./Icons";

type Screen =
  | { name: "language" }
  | { name: "selecting" }
  | { name: "pick" }
  | { name: "letters" }
  | { name: "preparing" }
  | { name: "intro" }
  | { name: "ask"; coaching?: Coaching }
  | { name: "checking" }
  | { name: "settled"; coaching: Coaching }
  | { name: "finish" }
  | { name: "problem"; kind: ErrorKind | "no-mic"; back: Screen };

const isBaseLang = (language: ParentLang): language is BaseLang =>
  language === "hi-IN" || language === "kn-IN" || language === "en-IN";
const subjectKey = { EVS: "evs", Science: "science", "Social Studies": "social", "Language Arts": "languageArts" } as const;

function BookCover({ image, title, category, number }: { image?: string; title: string; category: string; number: number }) {
  return (
    <span className={`book-cover${image ? " has-art" : ""}`}>
      {image && <Image src={image} alt="" fill sizes="(max-width: 480px) 42vw, 200px" className="book-cover-image" />}
      {!image && <span className="book-cover-number" aria-hidden="true">{String(number).padStart(2, "0")}</span>}
      <span className="book-cover-shade" aria-hidden="true" />
      <span className="book-cover-copy">
        <span className="book-cover-category">{category}</span>
        <span className="book-cover-title">{title}</span>
        <span className="book-cover-imprint" aria-hidden="true">Padhao</span>
      </span>
    </span>
  );
}
/** Only whoever runs the site can fix these, so say so in plain text for them. */
const OWNER_HELP: Partial<Record<ErrorKind | "no-mic", string>> = {
  config: "Site owner: add SARVAM_API_KEY to .env.local (or Vercel) and restart.",
  auth: "Site owner: Sarvam rejected SARVAM_API_KEY. Check that it is correct.",
  credits: "Site owner: the Sarvam account is out of credits.",
};

export function Padhao() {
  const [lang, setLang] = useState<ParentLang>("hi-IN");
  const [locale, setLocale] = useState<LocalePack | null>(null);
  const [localeError, setLocaleError] = useState(false);
  const [screen, setScreen] = useState<Screen>({ name: "language" });
  const [lesson, setLesson] = useState<Lesson | null>(null);
  const [session, setSession] = useState<Session>(startSession(3));
  const [lastAnswer, setLastAnswer] = useState<AnswerResult | null>(null);
  const [recording, setRecording] = useState<Recording | null>(null);
  const [speaking, setSpeaking] = useState(false);
  const [debug, setDebug] = useState(false);

  const voice = useRef<Voice | null>(null);
  const activeRecording = useRef<Recording | null>(null);
  const micBusy = useRef(false);
  const lastLines = useRef<Clip[]>([]);
  /** Bumped whenever the parent leaves, so late replies are ignored. */
  const visit = useRef(0);

  useEffect(() => {
    voice.current = new Voice();
    voice.current.onSpeaking = setSpeaking;
    setDebug(new URLSearchParams(location.search).has("debug"));
    return () => { voice.current?.stop(); activeRecording.current?.cancel(); };
  }, []);
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);

  const say = useCallback((clips: Clip[]) => {
    lastLines.current = clips;
    void voice.current?.say(clips);
  }, []);
  const p = (key: PhraseKey): Clip => locale?.phrases[key] ?? phrase("en-IN", key);

  function leave() {
    visit.current++;
    activeRecording.current?.cancel();
    activeRecording.current = null;
    setRecording(null);
    voice.current?.stop();
  }

  function problem(kind: ErrorKind | "no-mic", back: Screen) {
    setScreen({ name: "problem", kind, back });
    say([p(kind === "no-text" ? "noText" : kind === "no-mic" ? "noMic" : "error")]);
  }

  async function chooseLanguage(l: ParentLang) {
    voice.current?.unlock();
    leave();
    setLang(l);
    setLocale(null);
    setLocaleError(false);
    setScreen({ name: "selecting" });
    try {
      const pack = await getLocale(l);
      setLocale(pack);
      openPick(pack);
      void voice.current?.prepare([pack.phrases.letters, pack.phrases.aboutPage, pack.phrases.readFirst, pack.phrases.wait]);
    } catch {
      setLocaleError(true);
      setScreen({ name: "language" });
    }
  }
  function openPick(pack = locale) {
    leave();
    setLesson(null);
    setScreen({ name: "pick" });
    say([pack?.phrases.welcome ?? phrase("en-IN", "welcome")]);
  }
  function openLetters() {
    leave();
    setScreen({ name: "letters" });
    say([p("letters")]);
  }

  function openLesson(l: Lesson) {
    setLesson(l);
    setSession(startSession(l.questions.length));
    setLastAnswer(null);
    setScreen({ name: "intro" });
    say([p("aboutPage"), l.summary, p("readFirst")]);
    // Everything the phone might say next, ready before it is needed.
    const [, ...rest] = lessonClips(l);
    void voice.current?.prepare([
      ...rest.slice(0, 1), p("askChild"), p("record"), p("praise"), p("reread"), p("explain"), p("reveal"), ...rest.slice(1),
    ]);
  }

  function openSample(s: Sample, baseLang: BaseLang) {
    leave();
    openLesson(sampleLesson(s, baseLang));
  }

  async function openLibrary(topic: LibraryTopic) {
    leave();
    const mine = visit.current;
    setScreen({ name: "preparing" });
    say([p("wait")]);
    try {
      const made = await getLibraryLesson(topic.id, lang);
      if (mine === visit.current) openLesson(made);
    } catch (e) {
      if (mine === visit.current) problem(e instanceof ApiError ? e.kind : "failed", { name: "pick" });
    }
  }

  async function openPhoto(photo: File, bookLang: BookLang) {
    leave();
    const mine = visit.current;
    setScreen({ name: "preparing" });
    say([p("wait")]);
    try {
      const made = await makeLesson(photo, bookLang, lang, () => mine !== visit.current);
      if (mine === visit.current) openLesson(made);
    } catch (e) {
      if (mine === visit.current) problem(e instanceof ApiError ? e.kind : "failed", { name: "letters" });
    }
  }

  function askQuestion(s: Session) {
    setSession(s);
    setLastAnswer(null);
    setScreen({ name: "ask" });
    say([p("askChild"), lesson!.questions[s.index].ask, p("record")]);
  }

  async function tapMic() {
    if (recording) { recording.stop(); return; }
    if (micBusy.current || !lesson) return;
    micBusy.current = true;
    const mine = visit.current;
    const here = screen;
    voice.current?.stop();
    let r: Recording;
    try {
      r = await record();
    } catch {
      if (mine === visit.current) problem("no-mic", here);
      return;
    } finally {
      micBusy.current = false;
    }
    if (mine !== visit.current) return r.cancel();
    activeRecording.current = r;
    setRecording(r);

    const audio = await r.result;
    if (mine !== visit.current || !audio) return;
    activeRecording.current = null;
    setRecording(null);
    setScreen({ name: "checking" });
    try {
      const question = lesson.questions[session.index];
      const answer = await checkAnswer(audio, question.grading);
      if (mine !== visit.current) return;
      setLastAnswer(answer);
      const { session: next, coaching } = judge(session, answer.verdict);
      setSession(next);
      if (coaching === "reread" || coaching === "explain") {
        setScreen({ name: "ask", coaching });
        say([p(coaching), question.ask]);
      } else {
        setScreen({ name: "settled", coaching });
        say(coaching === "praise" ? [p("praise")] : [p("reveal"), question.reveal]);
      }
    } catch (e) {
      // A failed check is our problem, so it never counts against the child.
      if (mine === visit.current) problem(e instanceof ApiError ? e.kind : "failed", here);
    }
  }

  function moveOn() {
    const next = nextQuestion(session);
    if (next) return askQuestion(next);
    setScreen({ name: "finish" });
    const learned = lesson!.questions.filter((_, i) => session.outcomes[i] === "understood").map((q) => q.learned);
    say([
      p(finishPhrase(session.outcomes)), ...learned,
      ...(learned.length < session.outcomes.length ? [p("practise")] : []), p("goodnight"),
    ]);
  }

  function goBackFromProblem(back: Screen) {
    if (back.name === "letters") return openLetters();
    if (back.name === "pick") return openPick();
    setScreen(back);
    say([p("askChild"), lesson!.questions[session.index].ask, p("record")]);
  }

  const question = lesson?.questions[session.index];
  const yellowLine = question && lesson ? lesson.lines[question.evidenceLine - 1] : "";
  const bookLang = lesson?.bookLang;
  const caption = (clip?: Clip) => clip && <p className="caption">{clip.text}</p>;

  let body: ReactNode;
  switch (screen.name) {
    case "language":
      body = (
        <>
          <h1 className="brand">Padhao</h1>
          <p className="tagline">She can&rsquo;t read this page. Tonight, she&rsquo;s the teacher.</p>
          <div className="tiles language-grid">
            {LANGUAGES.map((l) => (
              <button key={l.code} className={`tile language-tile${l.code === "en-IN" ? " language-english" : ""}`} lang={l.code} onClick={() => void chooseLanguage(l.code)}>
                <span className="language-native">{l.name}</span>
                <span className="language-english-name" lang="en">{l.code === "en-IN" ? l.letters : l.englishName}</span>
              </button>
            ))}
          </div>
          {localeError && <p className="owner" role="alert">Could not load that language. Please try again.</p>}
        </>
      );
      break;

    case "selecting":
      body = <div className="reading" role="status" aria-label="Loading language"><Book /></div>;
      break;

    case "pick":
      body = (
        <>
          <button className="round camera" onClick={openLetters} aria-label="Take a photo of a page"><Camera /></button>
          <h2 className="library-heading">{locale?.labels.lessons ?? "Lessons and poems"}</h2>
          <div className="stories">
            {LIBRARY.map((topic, index) => (
              <button key={topic.id} className="story" lang={lang} onClick={() => void openLibrary(topic)}>
                <BookCover
                  image={topic.image}
                  title={locale?.titles[topic.id] ?? topic.title}
                  category={`${locale?.labels[topic.kind] ?? topic.kind} · ${topic.subject === "Language Arts" ? LANGUAGES.find((item) => item.code === lang)?.name : locale?.labels[subjectKey[topic.subject]] ?? topic.subject}`}
                  number={index + 1}
                />
              </button>
            ))}
          </div>
          {isBaseLang(lang) && <>
            <h2 className="library-heading">{locale?.labels.shortStories ?? "Short stories"}</h2>
            <div className="stories stories-single">
              {SAMPLES.filter((sample) => sample.bookLang === lang).map((sample, index) => (
                <button key={sample.id} className="story" lang={lang} onClick={() => openSample(sample, lang)}>
                  <BookCover image={sample.image} title={sample.title} category={locale?.labels.story ?? "Story"} number={index + 7} />
                </button>
              ))}
            </div>
          </>}
        </>
      );
      break;

    case "letters":
      body = (
        <div className="tiles">
          {LANGUAGES.map((b) => (
            <label key={b.code} className="tile letters" lang={b.code}>
              <input type="file" accept="image/*" capture="environment" aria-label={`Photograph a page with ${b.letters}`}
                onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) void openPhoto(f, b.code); }} />
              <span><small>{b.name}</small>{b.letters}</span><Camera />
            </label>
          ))}
        </div>
      );
      break;

    case "preparing":
      body = <><div className="reading"><Book /></div>{caption(p("wait"))}</>;
      break;

    case "intro":
      body = lesson && (
        <>
          {lesson.title && <h2 className="lesson-title">{lesson.title}</h2>}
          <div className="page" lang={bookLang}>{lesson.lines.map((l, i) => <p key={i}>{l}</p>)}</div>
          {caption(lesson.summary)}
          <button className="round go" onClick={() => askQuestion(session)} aria-label="My child has read the page"><Next /></button>
        </>
      );
      break;

    case "ask":
      body = question && (
        <>
          {screen.coaching === "reread" && <p className="yellow" lang={bookLang}><mark>{yellowLine}</mark></p>}
          {screen.coaching && caption(p(screen.coaching))}
          <p className="question">{question.ask.text}</p>
          <button className={`round mic${recording ? " live" : ""}`} onClick={tapMic}
            aria-label={recording ? "Stop, the answer is finished" : "Record my child's answer"}>
            {recording ? <Stop /> : <Mic />}
          </button>
        </>
      );
      break;

    case "checking":
      body = <div className="reading listening" role="status" aria-label="Checking the answer"><Mic /></div>;
      break;

    case "settled":
      body = question && (
        <>
          {screen.coaching === "praise"
            ? <div className="badge praise"><Star /></div>
            : <p className="yellow" lang={bookLang}><mark>{yellowLine}</mark></p>}
          {caption(p(screen.coaching))}
          {screen.coaching === "reveal" && <p className="question">{question.reveal.text}</p>}
          <button className="round go" onClick={moveOn} aria-label="Next"><Next /></button>
        </>
      );
      break;

    case "finish":
      body = lesson && (
        <>
          <div className="stars">
            {session.outcomes.map((o, i) => <span key={i} className={o === "understood" ? "on" : ""}><Star on={o === "understood"} /></span>)}
          </div>
          {caption(p(finishPhrase(session.outcomes)))}
          <ul className="results">
            {lesson.questions.map((q, i) => session.outcomes[i] === "understood"
              ? <li key={i}>{q.learned.text}</li>
              : <li key={i} lang={bookLang}><mark>{lesson.lines[q.evidenceLine - 1]}</mark></li>)}
          </ul>
          <button className="round go" onClick={() => openPick()} aria-label="Choose another page"><Home /></button>
        </>
      );
      break;

    case "problem":
      body = (
        <>
          <div className="badge trouble"><Again /></div>
          {caption(p(screen.kind === "no-text" ? "noText" : screen.kind === "no-mic" ? "noMic" : "error"))}
          {OWNER_HELP[screen.kind] && <p className="owner" lang="en">{OWNER_HELP[screen.kind]}</p>}
          <button className="round go" onClick={() => goBackFromProblem(screen.back)} aria-label="Try again"><Again /></button>
        </>
      );
  }

  const inSession = screen.name === "ask" || screen.name === "checking" || screen.name === "settled";
  return (
    <main className="notebook" data-screen={screen.name}>
      {screen.name !== "language" && screen.name !== "selecting" && (
        <header>
          <button className="small" aria-label="Go back"
            onClick={() => { if (screen.name === "pick") { leave(); setScreen({ name: "language" }); } else openPick(); }}><Back /></button>
          {inSession && (
            <ol className="dots" aria-label={`Question ${session.index + 1} of ${session.total}`}>
              {Array.from({ length: session.total }, (_, i) => (
                <li key={i} className={session.outcomes[i] ?? (i === session.index ? "now" : "")} />
              ))}
            </ol>
          )}
          <button className={`small replay${speaking ? " speaking" : ""}`} disabled={!!recording || screen.name === "checking"}
            onClick={() => say(lastLines.current)} aria-label="Hear that again"><Speaker /></button>
        </header>
      )}
      <section key={`${screen.name}-${session.index}`}>{body}</section>
      {debug && lastAnswer && (
        <footer className="debug" lang="en">
          Saaras heard: &ldquo;{lastAnswer.transcript || "nothing"}&rdquo; · Prism: {lastAnswer.verdict} ({Math.round(lastAnswer.probability * 100)}%)
        </footer>
      )}
    </main>
  );
}
