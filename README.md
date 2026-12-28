# Padhao

**She can't read this page. Tonight, she's the teacher.**

Padhao helps a parent coach a child's reading by voice in the parent's own language. The parent can photograph a book page or choose an original lesson from the built-in library. The app explains the material, asks a question, listens to the child's answer, and suggests praise, a line to reread, or another explanation. It does not require a login or database.

## Current experience

1. The first screen can say every language name aloud while its tile lights up. The last language used, or the phone's own, comes first.
2. Choose one of six library topics, a short story (English, Hindi, or Kannada), or photograph a page. A photo is previewed and gently checked for darkness and blur before it is sent.
3. Hear the summary. **Read to us** reads the page aloud with each line highlighted, and the turtle slows it down. **Listen to my child read** takes one sentence at a time and marks words to try again. **Ask a question** answers a spoken question from that page only.
4. The child answers three questions aloud. Recording ends by itself after a pause, or with a tap. Answers in any language are accepted.
5. A wrong answer brings a clue, then the yellow line, then the answer. An unclear one asks for another explanation. Short stories have no clues and go straight to the yellow line.
6. The end screen shows stars, the last seven days, two bonus questions for library topics, and a result picture to share.

The phone remembers the open lesson, photographed pages, missed questions, and days practised, in `localStorage` only ([`lib/client/store.ts`](lib/client/store.ts)). It never stores a recording, transcript, photo, or name. Clearing browser data removes everything.

The six topics are available in **each of the 11 languages** through on-demand translation. Sarvam [Bulbul and Mayura support these 11 languages](https://docs.sarvam.ai/api/getting-started/supported-languages); Saaras and Document AI support more, but the coaching flow needs text-to-speech. A photographed page can be selected in any of the 11 languages shown in the app. The language grid shows native and English names in two columns, with English first. The photo-book script picker still shows sample letters.

## Built-in reading library

The full passages live in [`lib/library.ts`](lib/library.ts). They are original material. Factual topics were checked against the sources linked below; no textbook chapter or third-party image has been copied into the repository.

| Topic | Subject | Format | Coverage |
| --- | --- | --- | --- |
| Essence of Life: Water | EVS | Lesson | Rain collection, groundwater, water cycle, safe drinking water, conservation |
| Amazing Energy | Science | Lesson | Forms and transformations of energy, renewable and fossil sources, responsible use |
| Bird Migration | EVS | Lesson | Seasonal movement, flyways, stopovers, navigation, habitat protection |
| Our India: Political and Cultural Life | Social Studies | Lesson | Landscapes, languages and cultures, Constitution, levels of government, democracy |
| The Library Lantern | Language Arts | Original story | A class makes a story during a power cut and learns to connect events |
| Song of the Rain | Language Arts | Original poem | Rain, soil, the water cycle, and caring for water |

Each factual lesson and the story has ten substantial reading paragraphs. The poem has sixteen original lines. Every topic stores **five evidence-linked questions**, including a short expected answer, a reveal sentence, and a line number. The coaching flow asks the first three and offers the other two as a bonus round. Clues are in [`lib/hints.ts`](lib/hints.ts). The photo-to-lesson flow still generates three questions from the photographed page.

The earlier short stories remain in [`lib/samples.ts`](lib/samples.ts) and keep their existing English, Hindi, and Kannada spoken scripts. The picker shows only the short story whose book text matches the selected language, so the Kannada screen does not show a Hindi-language book. Their API IDs remain valid. The expanded library is separate and works in all 11 languages.

### Editorial and translation notes

- English is the authored source for the six full topics. Sarvam Translate v1 creates formal translations when a family opens a topic. These translations are generated text; a fluent speaker and a subject teacher should review them before relying on them as curriculum material. The existing Hindi and Kannada interface phrases are locally written, while the eight new languages' interface phrases are translated by Mayura on first selection.
- The translation response is checked for all required strings and the exact number of passage lines and questions. This preserves evidence-line indexes. Grading uses the signed original English source, question, and expected answer, while the child sees and hears the localized passage. The translation must preserve the meaning of each line for the highlight to be useful.
- Translations are cached in memory per running server process. Restarting or deploying a new server instance can cause a fresh paid Sarvam translation. The library text is in the repository; only translations and speech need the live key. Generated voice clips are fetched on demand.
- Each of the 11 languages has a matching Bulbul v4 persona in [`lib/sarvam/bulbul.ts`](lib/sarvam/bulbul.ts). These IDs were checked against Sarvam's current speaker list. Audition them with native speakers before a public release and change the mapping if a different [Bulbul persona](https://docs.sarvam.ai/api/api-guides-tutorials/text-to-speech/voices) suits the lesson better.

### Book covers

The old cartoon-style SVG art has been removed. Each card now has a 2:3 portrait book-cover ratio, a subtle spine, a subject label, a large title, and a Padhao imprint. [`components/LibraryScreen.tsx`](components/LibraryScreen.tsx) places real text over the artwork, so the six library topics display translated titles and subjects in all 11 languages without generating a separate image for each language. The three short stories keep their original-language titles. The overlay and mobile grid sizing are in [`app/globals.css`](app/globals.css); `next/image` serves appropriately sized images.

The nine cover WebP files are hosted in the public Cloudflare R2 bucket provided for Padhao. Their exact object names and lesson mappings are in [`lib/covers.ts`](lib/covers.ts). [`next.config.ts`](next.config.ts) permits image optimization only from that bucket's HTTPS hostname. The six full topics and three short stories each have one distinct cover. The book text remains available if an image is temporarily unavailable; a missing `image` field uses a numbered cover instead. No cover files or storage credentials are stored in this repository. The original cover prompt set remains in [`scripts/cover-prompts.jsonl`](scripts/cover-prompts.jsonl) for later regeneration or replacement.

The reading screen keeps the green Continue button within a normal mobile viewport while the long passage scrolls inside its own panel. A short viewport uses smaller spacing and a smaller button. This is checked in the browser test at three viewport sizes.

To change a cover, upload its optimized WebP to the same public bucket and update its object name in `lib/covers.ts`. Keep the artwork in portrait 2:3 proportion and the lower area calm enough for a readable title. If the bucket hostname changes, update both `lib/covers.ts` and `next.config.ts`, then rebuild. Review generated scenes for visual accuracy before release; the educational facts are in the lesson text, not the artwork.

## How the services fit together

```mermaid
flowchart TD
  A[Photo of a page] --> B[Document AI: page text]
  B --> C[Sarvam 105B: summary and 3 evidence-linked questions]
  C --> D[Mayura: translate coaching text]
  E[Original library topic] --> F[Sarvam Translate: full topic on demand]
  D --> G[Bulbul: spoken coaching]
  F --> G
  G --> H[Child answers aloud]
  H --> I[Saaras: transcript]
  I --> J[Prism: meaning and confidence]
  J --> K[Praise, reread, or explain again]
```

The built-in library avoids Document AI and lesson drafting because its original text and question bank are already authored. The photo path uses all six Sarvam products. The key stays on the server; the client receives signed speech and grading fields so the public API cannot be used for arbitrary text.

## Set up and run

Use Node 20.9 or later and a [Sarvam API key](https://indus.sarvam.ai/key-management). In PowerShell:

```powershell
npm ci
Copy-Item .env.example .env.local
# Add SARVAM_API_KEY to .env.local, never to the tracked .env.example
npm run check
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). `npm run check` makes real calls to all six products and uses a small amount of Sarvam credit. A new language selection or library topic makes several paid translation calls, and speech uses Bulbul credits. See "Make lessons open instantly" below to prepare text and speech in advance.

Microphones work on `localhost` or HTTPS. To test on a phone, deploy to an HTTPS site. Add `?debug` to the URL to see what Saaras heard and the Prism probability while testing. For Vercel, set `SARVAM_API_KEY` in the project environment settings. Do not deploy `.env.local`.

## Make lessons open instantly

Without this step, topics are translated and voiced live the first time, which is slow. Both commands use the real key and **cost Sarvam credits**, so count first with `--dry`:

```
npm run translate -- hi-IN --dry
npm run translate -- hi-IN
npm run audio -- hi-IN --dry
npm run audio -- hi-IN
```

`npm run audio` without a language records only language names, fixed phrases, and short stories. Both commands skip finished work. Commit `lib/generated/` and `public/audio/`, then rebuild. Ask a fluent speaker to review `lib/generated/translations.json`; corrections there are kept, and changing the English source asks for a new translation. Re-run the audio command after a correction.

Optional settings are described in [`.env.example`](.env.example): a signing secret so saved lessons survive a new Sarvam key, and a higher visitor limit for live events.

## For the next partner working on this project

- [`lib/languages.ts`](lib/languages.ts) defines the 11 selectable languages, native and English names, and sample letters. The matching type and API validation are in [`lib/types.ts`](lib/types.ts).
- [`lib/library.ts`](lib/library.ts) holds the complete English source passages, subject and format tags, cover image references, five-question banks, and factual source URLs. To add a chapter, give it a unique ID, a full original passage split into stable evidence lines, five answerable questions, sources for factual claims, and a matching R2 cover entry in `lib/covers.ts`. The existing library routes and cards will pick it up automatically.
- [`lib/server/localize.ts`](lib/server/localize.ts) translates interface labels and topics on demand and caches the results. It uses Mayura for conversational prompts and [`lib/sarvam/translate.ts`](lib/sarvam/translate.ts) for formal reading text. [`app/api/locale/route.ts`](app/api/locale/route.ts) returns signed interface phrases. [`app/api/library/route.ts`](app/api/library/route.ts) returns a localized lesson and signed grading data. Keep evidence lines separate so their indexes remain stable.
- [`components/Padhao.tsx`](components/Padhao.tsx) controls the flow, with larger screens in their own files beside it. [`lib/reading.ts`](lib/reading.ts) compares the child's reading with the page. It displays six full topics in every language and the matching original short story for English, Hindi, or Kannada. The camera path is still available from the same screen.
- [`lib/sarvam/bulbul.ts`](lib/sarvam/bulbul.ts) selects voices. [`lib/phrases.ts`](lib/phrases.ts) retains locally written English, Hindi, and Kannada interface lines. [`lib/client/voice.ts`](lib/client/voice.ts) plays and caches speech in a browser tab.
- The current three-question limit for built-in topics is in [`app/api/library/route.ts`](app/api/library/route.ts), where the question bank is sliced. The flow in `lib/session.ts` already accepts a variable total. If increasing the count, review coaching length, audio spend, the end screen, and the browser tests.

## Verification

```powershell
npm run typecheck
npm test
npm run build
npm run e2e
npm run check
```

The unit, API, and browser tests use [`scripts/mock-sarvam.ts`](scripts/mock-sarvam.ts) and do not bill Sarvam. `npm run check` uses the real key and checks the original six-product photo path. Before release, also open a full library topic in each target language and have a native speaker review text and voice. The end-to-end browser test needs Chrome installed.

## Child safety and known limits

- Prism only marks an answer correct or incorrect when its probability is at least 75%; otherwise the app asks for clarification. An API outage does not count against the child.
- A child's recording is kept in memory for one request and is not written to disk or logs. Review Sarvam's workspace data retention setting before use with children. Document AI retains uploaded photos under its own policy.
- Visitor limits are held in process memory. They slow casual abuse but are not a hard spending cap across many server instances.
- Reading feedback, the pause that ends a recording, and the photo check use untested starting thresholds. Tune them with real families.
- Automatic transcription can mishear children's voices. Try real answers in each language and tune the confidence policy only after evaluating them.
- The textbook links below are references for facts, not a license to copy their chapters. NCERT [restricts republication of textbook content](https://www.ncert.nic.in/textbook.php). Use original text or material with explicit permission.

## Factual references

- Water cycle and fresh water: [NCERT Grade 7 Science, water cycle](https://www.ncert.nic.in/textbook/pdf/gecu107.pdf).
- Energy sources and resource limits: [NCERT Grade 8 Social Science, resources](https://www.ncert.nic.in/textbook/pdf/hees101.pdf); [NCERT Grade 7 Social Science, geography](https://ncert.nic.in/textbook/pdf/gees101.pdf).
- Migration routes, stopovers, and threats: [BirdLife International, migratory birds](https://www.birdlife.org/migratory-birds/); [BirdLife, why birds migrate](https://www.birdlife.org/news/2022/05/14/why-do-birds-migrate-a-tale-of-myths-threats-and-conservation/).
- Indian geography and government: [NCERT Grade 7 Social Science, geographical diversity](https://ncert.nic.in/textbook/pdf/gees101.pdf); [NCERT, the Constitution of India](https://ncert.nic.in/textbook/pdf/gees110.pdf).
