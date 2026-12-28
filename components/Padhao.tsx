"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ApiError, askTeacher, checkAnswer, checkReading, getLibraryLesson, getLocale, makeLesson, type Stage, type Trouble } from "@/lib/client/api";
import { photoLooksUnclear } from "@/lib/client/photo";
import { shareResult } from "@/lib/client/share";
import { emptySaved, loadSaved, withPage, withResult, writeSaved, type Saved } from "@/lib/client/store";
import { Voice } from "@/lib/client/voice";
import { LANGUAGES } from "@/lib/languages";
import type { LibraryTopic } from "@/lib/library";
import { languageNameClip } from "@/lib/names";
import { phrase, type BaseLang, type PhraseKey } from "@/lib/phrases";
import { sampleLesson, type Sample } from "@/lib/samples";
import { finishPhrase, judge, nextQuestion, startSession, type Coaching, type Session } from "@/lib/session";
import { splitSentences } from "@/lib/text";
import type { AnswerResult, BookLang, Clip, Lesson, LocalePack, ParentLang, ReadingResult, TeacherAnswer } from "@/lib/types";
import { Again, Back, Book, Home, Mic, Next, Question, ReadAloud, Share, Slow, Speaker, Star, Stop } from "./Icons";
import { LibraryScreen } from "./LibraryScreen";
import { LettersScreen, PreparingScreen, PreviewScreen } from "./PhotoScreens";
import { MicButton, useMic } from "./useMic";
import { Week } from "./Week";

type Kind = Trouble | "no-mic";
type Photo = { file: File; url: string; bookLang: BookLang };
type Screen =
  | { name: "language" }
  | { name: "selecting" }
  | { name: "pick" }
  | { name: "letters" }
  | { name: "preview"; photo: Photo; unclear: boolean }
  | { name: "preparing"; stage: Stage | null }
  | { name: "intro" }
  | { name: "reading"; at: number; checking?: boolean; result?: ReadingResult }
  | { name: "teacher"; from: Screen; thinking?: boolean; reply?: TeacherAnswer }
  | { name: "ask"; coaching?: Coaching }
  | { name: "checking" }
  | { name: "settled"; coaching: Coaching }
  | { name: "finish" }
  | { name: "problem"; kind: Kind; back: Screen; retry?: () => void };

/** Only whoever runs the site can fix these, so say so in plain text for them. */
const OWNER_HELP: Partial<Record<Kind, string>> = {
  config: "Site owner: add SARVAM_API_KEY to .env.local (or Vercel) and restart.",
  auth: "Site owner: Sarvam rejected SARVAM_API_KEY. Check that it is correct.",
  credits: "Site owner: the Sarvam account is out of credits.",
};
const PROBLEM_PHRASE: Partial<Record<Kind, PhraseKey>> = {
  "no-text": "noText", "no-mic": "noMic", offline: "offline", busy: "busy",
};
/** Young readers pause between words, so wait longer before deciding they have finished. */
const READING_PAUSE_MS = 3500;
const SLOW_PACE = 0.75;

const kindOf = (e: unknown): Trouble => e instanceof ApiError ? e.kind : "failed";

export function Padhao() {
  const [lang, setLang] = useState<ParentLang>("hi-IN");
  const [locale, setLocale] = useState<LocalePack | null>(null);
  const [localeError, setLocaleError] = useState(false);
  const [screen, setScreen] = useState<Screen>({ name: "language" });
  const [lesson, setLesson] = useState<Lesson | null>(null);
  const [session, setSession] = useState<Session>(startSession(3));
  const [lastAnswer, setLastAnswer] = useState<AnswerResult | null>(null);
  const [speaking, setSpeaking] = useState(false);
  /** Position of the language or page line being spoken, for highlighting it. */
  const [now, setNow] = useState<number | null>(null);
  const [slow, setSlow] = useState(false);
  const [debug, setDebug] = useState(false);
  const [saved, setSaved] = useState<Saved>(emptySaved);
  const [firstLang, setFirstLang] = useState<ParentLang>("en-IN");

  const mic = useMic();
  const voice = useRef<Voice | null>(null);
  const replay = useRef<() => void>(() => {});
  /** Where the child got to when reading aloud. */
  const readTo = useRef(0);
  /** Bumped whenever the parent leaves, so late replies are ignored. */
  const visit = useRef(0);

  const remember = useCallback((change: (saved: Saved) => Saved) => {
    // Read again first, so a second tab's lessons are not lost.
    const next = change(loadSaved());
    writeSaved(next);
    setSaved(next);
  }, []);

  const { cancel: cancelMic } = mic;
  useEffect(() => {
    const v = voice.current = new Voice();
    v.onSpeaking = setSpeaking;
    setDebug(new URLSearchParams(location.search).has("debug"));
    const found = loadSaved();
    setSaved(found);
    const phone = LANGUAGES.find((l) => l.code.slice(0, 2) === navigator.language.slice(0, 2).toLowerCase());
    setFirstLang(found.lang ?? phone?.code ?? "en-IN");
    return () => { v.stop(); cancelMic(); };
  }, [cancelMic]);
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);
  useEffect(() => {
    if (now !== null) document.querySelector(".now")?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [now]);

  // Keep the open lesson, so a refresh or a phone call never loses it.
  useEffect(() => {
    if (!lesson || !["intro", "ask", "settled"].includes(screen.name)) return;
    remember((s) => ({ ...s, active: { lang, lesson, session, at: Date.now() } }));
  }, [lang, lesson, session, screen.name, remember]);

  // The phone's own Back button goes back one screen instead of closing Padhao.
  const guarded = useRef(false);
  const goBackRef = useRef(() => {});
  useEffect(() => {
    if (screen.name === "language" || guarded.current) return;
    window.history.pushState(null, "", location.href);
    guarded.current = true;
  }, [screen]);
  useEffect(() => {
    const onBack = () => { guarded.current = false; goBackRef.current(); };
    window.addEventListener("popstate", onBack);
    return () => window.removeEventListener("popstate", onBack);
  }, []);

  /** Coaching lines. */
  const say = useCallback((clips: Clip[]) => {
    const run = () => { setNow(null); void voice.current?.say(clips); };
    replay.current = run;
    run();
  }, []);
  const p = (key: PhraseKey): Clip => locale?.phrases[key] ?? phrase("en-IN", key);

  /** Lines that light up while they are spoken. `skip` lines at the start have no place on screen. */
  function sayAlong(clips: Clip[], { skip = 0, from = 0, paced = false } = {}) {
    setNow(null);
    void voice.current?.say(clips, { paced, onLine: (i) => setNow(i < skip ? null : i - skip + from) })
      .then((finished) => { if (finished) setNow(null); });
  }
  function hush() {
    voice.current?.stop();
    setNow(null);
  }

  function leave() {
    visit.current++;
    mic.cancel();
    hush();
  }

  function problem(kind: Kind, back: Screen, retry?: () => void) {
    setScreen({ name: "problem", kind, back, retry });
    say([p(PROBLEM_PHRASE[kind] ?? "error")]);
  }

  // Choosing -----------------------------------------------------------------

  const languages = useMemo(() =>
    [...LANGUAGES].sort((a, b) => Number(b.code === firstLang) - Number(a.code === firstLang)), [firstLang]);

  function sayLanguages() {
    voice.current?.unlock();
    if (speaking) return hush();
    sayAlong(languages.map((l) => languageNameClip(l.code)));
  }

  async function chooseLanguage(l: ParentLang) {
    voice.current?.unlock();
    leave();
    const mine = visit.current;
    setLang(l);
    setLocale(null);
    setLocaleError(false);
    setScreen({ name: "selecting" });
    try {
      const pack = await getLocale(l);
      if (mine !== visit.current) return;
      setLocale(pack);
      setFirstLang(l);
      remember((s) => ({ ...s, lang: l }));
      openPick(pack);
      void voice.current?.prepare([pack.phrases.letters, pack.phrases.aboutPage, pack.phrases.readFirst, pack.phrases.wait, pack.phrases.waitLesson]);
    } catch {
      if (mine !== visit.current) return;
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

  /** The last book's language comes first, both on screen and in the list read aloud. */
  const bookLanguages = [...LANGUAGES].sort((a, b) => Number(b.code === saved.bookLang) - Number(a.code === saved.bookLang));
  function openLetters() {
    leave();
    setScreen({ name: "letters" });
    const run = () => sayAlong([p("letters"), ...bookLanguages.map((l) => languageNameClip(l.code))], { skip: 1 });
    replay.current = run;
    run();
  }

  // Lessons ------------------------------------------------------------------

  function openLesson(l: Lesson) {
    setLesson(l);
    readTo.current = 0;
    setSession(startSession(l.questions.length));
    setLastAnswer(null);
    setScreen({ name: "intro" });
    say([p("aboutPage"), l.summary, p("readFirst")]);
    // Everything the phone might say next, ready before it is needed.
    const [first, ...others] = l.questions;
    void voice.current?.prepare([
      first.ask, p("askChild"), p("record"), p("praise"), p("reread"), p("explain"), p("reveal"), ...(l.lineClips ?? []).slice(0, 1),
      ...(first.hint ? [p("hint"), first.hint] : []), first.reveal, ...others.flatMap((q) => [q.ask, ...(q.hint ? [q.hint] : []), q.reveal]),
    ]);
  }
  const backToIntro = () => { leave(); setScreen({ name: "intro" }); };

  function openSample(s: Sample, baseLang: BaseLang) {
    leave();
    openLesson(sampleLesson(s, baseLang));
  }

  async function openLibrary(topic: LibraryTopic) {
    leave();
    const mine = visit.current;
    setScreen({ name: "preparing", stage: null });
    say([p("waitLesson")]);
    try {
      const made = await getLibraryLesson(topic.id, lang);
      if (mine === visit.current) openLesson({ ...made, id: topic.id });
    } catch (e) {
      if (mine === visit.current) problem(kindOf(e), { name: "pick" }, () => void openLibrary(topic));
    }
  }

  async function openPreview(file: File, bookLang: BookLang) {
    leave();
    const mine = visit.current;
    if (screen.name === "preview") URL.revokeObjectURL(screen.photo.url);
    const unclear = await photoLooksUnclear(file);
    if (mine !== visit.current) return;
    remember((s) => ({ ...s, bookLang }));
    setScreen({ name: "preview", photo: { file, url: URL.createObjectURL(file), bookLang }, unclear });
    say([p(unclear ? "noText" : "checkPhoto")]);
  }

  async function usePhoto(photo: Photo) {
    leave();
    const mine = visit.current;
    setScreen({ name: "preparing", stage: 0 });
    say([p("wait")]);
    try {
      const made = await makeLesson(photo.file, photo.bookLang, lang, () => mine !== visit.current,
        (stage) => { if (mine === visit.current) setScreen({ name: "preparing", stage }); });
      if (mine !== visit.current) return;
      const page = { ...made, id: `page-${Date.now()}` };
      remember((s) => withPage(s, lang, page));
      openLesson(page);
    } catch (e) {
      if (mine !== visit.current) return;
      const kind = kindOf(e);
      // An unreadable photo needs a new photo. Anything else can be sent again as it is.
      problem(kind, { name: "letters" }, kind === "no-text" ? undefined : () => void usePhoto(photo));
    }
  }

  function continueLesson() {
    const active = saved.active;
    if (!active) return;
    leave();
    const { lesson: l, session: s } = active;
    const untouched = s.index === 0 && !s.outcomes.length && !s.tried.length;
    if (untouched) return openLesson(l);
    setLesson(l);
    readTo.current = 0;
    if (s.outcomes.length <= s.index) return askQuestion(s, l);
    const next = nextQuestion(s);
    if (next) askQuestion(next, l);
    else finish(s, l);
  }

  // Microphone ---------------------------------------------------------------

  /** Starts listening, or ends it if already listening. Resolves null when there is nothing to use. */
  async function hear(here: Screen, silenceMs?: number): Promise<Blob | null> {
    if (mic.isLive()) { mic.stop(); return null; }
    if (mic.isBusy() || !lesson) return null;
    const mine = visit.current;
    hush();
    try {
      return await mic.listen(silenceMs);
    } catch {
      if (mine === visit.current) problem("no-mic", here);
      return null;
    }
  }

  // Page, read aloud ---------------------------------------------------------

  function readToMe(from: number) {
    const clips = lesson?.lineClips;
    if (!clips) return;
    if (now === from) return hush();
    sayAlong(clips.slice(from), { from, paced: true });
  }
  function toggleSlow() {
    voice.current?.setPace(slow ? 1 : SLOW_PACE);
    setSlow(!slow);
  }

  const sentences = useMemo(() => (lesson?.lineClips ?? []).flatMap((clip) =>
    splitSentences(clip.text).map((text, part) => ({ clip, text, part }))), [lesson]);

  function openReading() {
    leave();
    setScreen({ name: "reading", at: Math.min(readTo.current, sentences.length - 1) });
    say([p("readLine")]);
  }
  async function tapReading(at: number) {
    const here: Screen = { name: "reading", at };
    const audio = await hear(here, READING_PAUSE_MS);
    if (audio) void submitReading(audio, at);
  }
  async function submitReading(audio: Blob, at: number) {
    const mine = visit.current;
    setScreen({ name: "reading", at, checking: true });
    try {
      const result = await checkReading(audio, sentences[at].clip, sentences[at].part);
      if (mine !== visit.current) return;
      setScreen({ name: "reading", at, result });
      say([p(result.status === "good" ? "readGood" : result.status === "again" ? "readAgain" : "notHeard")]);
    } catch (e) {
      if (mine === visit.current) problem(kindOf(e), { name: "reading", at }, () => void submitReading(audio, at));
    }
  }
  function nextSentence(at: number) {
    leave();
    if (at + 1 >= sentences.length) { readTo.current = 0; return setScreen({ name: "intro" }); }
    readTo.current = at + 1;
    setScreen({ name: "reading", at: at + 1 });
  }

  // Teacher ------------------------------------------------------------------

  function openTeacher(from: Screen) {
    leave();
    setScreen({ name: "teacher", from });
    say([p("askTeacher")]);
  }
  async function tapTeacher(from: Screen) {
    const audio = await hear({ name: "teacher", from });
    if (audio) void submitQuestion(audio, from);
  }
  async function submitQuestion(audio: Blob, from: Screen) {
    const mine = visit.current;
    setScreen({ name: "teacher", from, thinking: true });
    say([p("thinking")]);
    try {
      const reply = await askTeacher(audio, lesson!.questions[0].grading, lang);
      if (mine !== visit.current) return;
      setScreen({ name: "teacher", from, reply });
      say([reply.answer ?? p(reply.status === "unheard" ? "notHeard" : "notOnPage")]);
    } catch (e) {
      if (mine === visit.current) problem(kindOf(e), { name: "teacher", from }, () => void submitQuestion(audio, from));
    }
  }

  // Questions ----------------------------------------------------------------

  function askQuestion(s: Session, l = lesson!) {
    leave();
    setSession(s);
    setLastAnswer(null);
    setScreen({ name: "ask" });
    say([p("askChild"), l.questions[s.index].ask, p("record")]);
  }
  async function tapMic() {
    const here = screen;
    const audio = await hear(here);
    if (audio) void submitAnswer(audio, here);
  }
  async function submitAnswer(audio: Blob, here: Screen) {
    if (!lesson) return;
    const mine = visit.current;
    setScreen({ name: "checking" });
    try {
      const question = lesson.questions[session.index];
      const answer = await checkAnswer(audio, question.grading);
      if (mine !== visit.current) return;
      setLastAnswer(answer);
      const { session: next, coaching } = judge(session, answer.verdict, !!question.hint);
      setSession(next);
      if (coaching === "praise" || coaching === "reveal") {
        setScreen({ name: "settled", coaching });
        say(coaching === "praise" ? [p("praise")] : [p("reveal"), question.reveal]);
      } else {
        setScreen({ name: "ask", coaching });
        say([p(coaching), ...(coaching === "hint" ? [question.hint!] : []), question.ask]);
      }
    } catch (e) {
      // A failed check is our problem, so it never counts against the child.
      if (mine === visit.current) problem(kindOf(e), here, () => void submitAnswer(audio, here));
    }
  }

  function moveOn() {
    const next = nextQuestion(session);
    if (next) askQuestion(next);
    else finish(session, lesson!);
  }
  function finish(s: Session, l: Lesson) {
    leave();
    setSession(s);
    setScreen({ name: "finish" });
    remember((old) => withResult(old, lang, l, s));
    const learned = l.questions.filter((_, i) => s.outcomes[i] === "understood").map((q) => q.learned);
    say([
      p(finishPhrase(s.outcomes)), ...learned,
      ...(learned.length < s.outcomes.length ? [p("practise")] : []), p("goodnight"),
    ]);
  }
  function openBonus(l: Lesson, bonus: Lesson["questions"]) {
    const more = { ...l, questions: bonus, bonus: undefined };
    setLesson(more);
    askQuestion(startSession(bonus.length), more);
  }

  // Going back ---------------------------------------------------------------

  /** Returns to a screen that was left because of a problem or a question to the teacher. */
  function reopen(back: Screen) {
    if (back.name === "letters") return openLetters();
    if (back.name === "pick") return openPick();
    leave();
    setScreen(back);
    if (back.name === "ask") say([p("askChild"), lesson!.questions[session.index].ask, p("record")]);
  }
  function goBack() {
    switch (screen.name) {
      case "language": return;
      case "selecting": case "pick": leave(); return setScreen({ name: "language" });
      case "preview": return openLetters();
      case "reading": return backToIntro();
      case "teacher": return reopen(screen.from);
      case "problem": return reopen(screen.back);
      default: return openPick();
    }
  }
  useEffect(() => { goBackRef.current = goBack; });

  // Screens ------------------------------------------------------------------

  const question = lesson?.questions[session.index];
  const yellowLine = question && lesson ? lesson.lines[question.evidenceLine - 1] : "";
  const bookLang = lesson?.bookLang;
  const caption = (clip?: Clip) => clip && <p className="caption">{clip.text}</p>;

  let body: ReactNode;
  switch (screen.name) {
    case "language":
      body = (
        <>
          <div className="brand-row">
            <h1 className="brand">Padhao</h1>
            <button className={`small hear-all${speaking ? " speaking" : ""}`} onClick={sayLanguages} aria-label="Hear every language name">
              {speaking ? <Stop /> : <Speaker />}
            </button>
          </div>
          <p className="tagline">She can&rsquo;t read this page. Tonight, she&rsquo;s the teacher.</p>
          <div className="tiles language-grid">
            {languages.map((l, i) => (
              <button key={l.code} className={`tile language-tile${i === 0 ? " language-first" : ""}${now === i ? " now" : ""}`} lang={l.code} onClick={() => void chooseLanguage(l.code)}>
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
      body = <LibraryScreen lang={lang} locale={locale} saved={saved} onCamera={openLetters} onTopic={(t) => void openLibrary(t)}
        onSample={openSample} onContinue={continueLesson}
        onPractise={(l) => { leave(); openLesson(l); }} onPage={(l) => { leave(); openLesson(l); }} />;
      break;

    case "letters":
      body = <LettersScreen first={saved.bookLang} speaking={now === null ? null : bookLanguages[now].code}
        onPhoto={(file, code) => void openPreview(file, code)} />;
      break;

    case "preview":
      body = <PreviewScreen url={screen.photo.url} unclear={screen.unclear} caption={caption(p(screen.unclear ? "noText" : "checkPhoto"))}
        onUse={() => void usePhoto(screen.photo)} onRetake={(file) => void openPreview(file, screen.photo.bookLang)} />;
      break;

    case "preparing":
      body = <PreparingScreen stage={screen.stage} caption={caption(p(screen.stage === null ? "waitLesson" : "wait"))} />;
      break;

    case "intro":
      body = lesson && (
        <>
          {lesson.title && <h2 className="lesson-title" lang={bookLang}>{lesson.title}</h2>}
          <div className="page" lang={bookLang}>
            {lesson.lines.map((l, i) => (
              <p key={i} className={now === i ? "now" : ""} onClick={() => readToMe(i)}>{l}</p>
            ))}
          </div>
          {caption(lesson.summary)}
          <div className="actions">
            {lesson.lineClips && <>
              <button className="round side" onClick={() => now === null ? readToMe(0) : hush()} aria-label={now === null ? "Read the page to us" : "Stop reading"}>
                {now === null ? <Speaker /> : <Stop />}
              </button>
              <button className="round side" onClick={openReading} aria-label="Listen to my child read"><ReadAloud /></button>
            </>}
            <button className="round side" onClick={() => openTeacher({ name: "intro" })} aria-label="Ask a question about the page"><Question /></button>
            <button className="round go" onClick={() => askQuestion(session)} aria-label="My child has read the page"><Next /></button>
          </div>
        </>
      );
      break;

    case "reading": {
      const { at, result, checking } = screen;
      const again = result?.status === "again";
      body = (
        <>
          <progress className="progress" value={at + (result?.status === "good" ? 1 : 0)} max={sentences.length} aria-label="Reading progress" />
          <p className="read-line" lang={bookLang}>
            {again
              ? result.words.map((w, i) => <span key={i}>{w.read ? w.text : <mark>{w.text}</mark>} </span>)
              : sentences[at].text}
          </p>
          {result?.status === "good" && <div className="badge praise small-badge"><Star /></div>}
          {caption(p(!result ? "readLine" : result.status === "good" ? "readGood" : again ? "readAgain" : "notHeard"))}
          {checking
            ? <div className="reading listening" role="status" aria-label="Checking the reading"><Mic /></div>
            : result?.status === "good"
              ? <button className="round go" onClick={() => nextSentence(at)} aria-label="Next line"><Next /></button>
              : (
                <div className="actions">
                  <button className="round side" disabled={mic.live} onClick={() => sayAlong([sentences[at].clip], { paced: true })} aria-label="Hear this part"><Speaker /></button>
                  <MicButton mic={mic} label="Record my child reading" stopLabel="Stop, the reading is finished" onTap={() => void tapReading(at)} />
                  <button className="round side" onClick={() => nextSentence(at)} aria-label="Skip this line"><Next /></button>
                </div>
              )}
        </>
      );
      break;
    }

    case "teacher": {
      const { reply, from } = screen;
      body = (
        <>
          {!reply && !screen.thinking && <div className="badge teacher"><Question /></div>}
          {reply?.heard && <p className="heard">&ldquo;{reply.heard}&rdquo;</p>}
          {reply?.answer
            ? <p className="question answer">{reply.answer.text}</p>
            : caption(p(screen.thinking ? "thinking" : !reply ? "askTeacher" : reply.status === "unheard" ? "notHeard" : "notOnPage"))}
          {screen.thinking
            ? <div className="reading" role="status" aria-label="Thinking"><Question /></div>
            : <MicButton mic={mic} label="Ask by voice" stopLabel="Stop, the question is finished" onTap={() => void tapTeacher(from)} />}
        </>
      );
      break;
    }

    case "ask":
      body = question && (
        <>
          {screen.coaching === "reread" && <p className="yellow" lang={bookLang}><mark>{yellowLine}</mark></p>}
          {screen.coaching && caption(p(screen.coaching))}
          {screen.coaching === "hint" && question.hint && <p className="hint">{question.hint.text}</p>}
          <p className="question">{question.ask.text}</p>
          <MicButton mic={mic} label="Record my child's answer" stopLabel="Stop, the answer is finished" onTap={() => void tapMic()} />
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
          {screen.coaching === "praise" && lastAnswer?.transcript && <p className="heard">&ldquo;{lastAnswer.transcript}&rdquo;</p>}
          {caption(p(screen.coaching))}
          {screen.coaching === "reveal" && <p className="question">{question.reveal.text}</p>}
          <button className="round go" onClick={moveOn} aria-label="Next"><Next /></button>
        </>
      );
      break;

    case "finish": {
      const stars = session.outcomes.filter((o) => o === "understood").length;
      const bonus = lesson?.bonus;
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
          <Week days={saved.days} />
          <div className="actions">
            <button className="round side" aria-label="Share tonight's result"
              onClick={() => void shareResult({ title: lesson.title, stars, total: session.outcomes.length, message: p("goodnight").text })}><Share /></button>
            {!!bonus?.length && (
              <button className="round side bonus" onClick={() => openBonus(lesson, bonus)} aria-label={`${bonus.length} more questions`}>+{bonus.length}</button>
            )}
            <button className="round side" onClick={() => openTeacher({ name: "finish" })} aria-label="Ask a question about the page"><Question /></button>
            <button className="round go" onClick={() => openPick()} aria-label="Choose another page"><Home /></button>
          </div>
        </>
      );
      break;
    }

    case "problem": {
      const { retry, back } = screen;
      body = (
        <>
          <div className="badge trouble"><Again /></div>
          {caption(p(PROBLEM_PHRASE[screen.kind] ?? "error"))}
          {OWNER_HELP[screen.kind] && <p className="owner" lang="en">{OWNER_HELP[screen.kind]}</p>}
          <button className="round go" onClick={() => { if (retry) { leave(); retry(); } else reopen(back); }} aria-label="Try again"><Again /></button>
        </>
      );
    }
  }

  const inSession = screen.name === "ask" || screen.name === "checking" || screen.name === "settled";
  const silent = mic.live || screen.name === "checking" || (screen.name === "reading" && screen.checking);
  return (
    <main className="notebook" data-screen={screen.name}>
      {screen.name !== "language" && screen.name !== "selecting" && (
        <header>
          <button className="small" aria-label="Go back" onClick={goBack}><Back /></button>
          {inSession && (
            <ol className="dots" aria-label={`Question ${session.index + 1} of ${session.total}`}>
              {Array.from({ length: session.total }, (_, i) => (
                <li key={i} className={session.outcomes[i] ?? (i === session.index ? "now" : "")} />
              ))}
            </ol>
          )}
          {(screen.name === "intro" || screen.name === "reading") && lesson?.lineClips && (
            <button className="small slow" aria-pressed={slow} onClick={toggleSlow} aria-label="Read slowly"><Slow /></button>
          )}
          <button className={`small replay${speaking ? " speaking" : ""}`} disabled={silent}
            onClick={() => replay.current()} aria-label="Hear that again"><Speaker /></button>
        </header>
      )}
      <section key={`${screen.name}-${screen.name === "reading" ? screen.at : session.index}`}>{body}</section>
      {debug && lastAnswer && (
        <footer className="debug" lang="en">
          Saaras heard: &ldquo;{lastAnswer.transcript || "nothing"}&rdquo; · Prism: {lastAnswer.verdict} ({Math.round(lastAnswer.probability * 100)}%)
        </footer>
      )}
    </main>
  );
}
