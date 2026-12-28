import Image from "next/image";
import { LANGUAGES } from "@/lib/languages";
import { LIBRARY, type LibraryTopic } from "@/lib/library";
import { isBaseLang, type BaseLang } from "@/lib/phrases";
import { SAMPLES, type Sample } from "@/lib/samples";
import type { Saved } from "@/lib/client/store";
import type { Lesson, LocalePack, ParentLang } from "@/lib/types";
import { Again, Camera, Next } from "./Icons";
import { Week } from "./Week";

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

const nameOf = (lesson: Lesson) => lesson.title ?? lesson.lines[0];

export function LibraryScreen({ lang, locale, saved, onCamera, onTopic, onSample, onContinue, onPractise, onPage }: {
  lang: ParentLang;
  locale: LocalePack | null;
  saved: Saved;
  onCamera: () => void;
  onTopic: (topic: LibraryTopic) => void;
  onSample: (sample: Sample, lang: BaseLang) => void;
  onContinue: () => void;
  onPractise: (lesson: Lesson) => void;
  onPage: (lesson: Lesson) => void;
}) {
  const active = saved.active?.lang === lang ? saved.active : undefined;
  // The lesson being continued already has a card of its own.
  const practice = saved.practice.find((p) => p.lang === lang && p.id !== active?.lesson.id);
  const pages = saved.pages.filter((p) => p.lang === lang);
  const labels = locale?.labels;
  return (
    <>
      {saved.days.length > 0 && <Week days={saved.days} />}
      {active && (
        <button className="card continue" onClick={onContinue}>
          <span className="card-icon"><Next /></span>
          <span><small>{labels?.continueLesson ?? "Continue the lesson"}</small><b lang={active.lesson.bookLang}>{nameOf(active.lesson)}</b></span>
        </button>
      )}
      {practice && (
        <button className="card practise" onClick={() => onPractise(practice.lesson)}>
          <span className="card-icon"><Again /></span>
          <span><small>{labels?.practise ?? "Practise again"}</small><b lang={practice.lesson.bookLang}>{nameOf(practice.lesson)}</b></span>
        </button>
      )}
      <button className="round camera" onClick={onCamera} aria-label="Take a photo of a page"><Camera /></button>
      <h2 className="library-heading">{labels?.lessons ?? "Lessons and poems"}</h2>
      <div className="stories">
        {LIBRARY.map((topic, index) => (
          <button key={topic.id} className="story" lang={lang} onClick={() => onTopic(topic)}>
            <BookCover
              image={topic.image}
              title={locale?.titles[topic.id] ?? topic.title}
              category={`${labels?.[topic.kind] ?? topic.kind} · ${topic.subject === "Language Arts" ? LANGUAGES.find((item) => item.code === lang)?.name : labels?.[subjectKey[topic.subject]] ?? topic.subject}`}
              number={index + 1}
            />
          </button>
        ))}
      </div>
      {pages.length > 0 && <>
        <h2 className="library-heading">{labels?.myPages ?? "My pages"}</h2>
        <div className="stories my-pages">
          {pages.map((page, index) => (
            <button key={page.id} className="story" lang={page.lesson.bookLang} onClick={() => onPage(page.lesson)}>
              <BookCover title={nameOf(page.lesson)} category="" number={index + 1} />
            </button>
          ))}
        </div>
      </>}
      {isBaseLang(lang) && <>
        <h2 className="library-heading">{labels?.shortStories ?? "Short stories"}</h2>
        <div className="stories stories-single">
          {SAMPLES.filter((sample) => sample.bookLang === lang).map((sample, index) => (
            <button key={sample.id} className="story" lang={lang} onClick={() => onSample(sample, lang)}>
              <BookCover image={sample.image} title={sample.title} category={labels?.story ?? "Story"} number={index + 7} />
            </button>
          ))}
        </div>
      </>}
    </>
  );
}
