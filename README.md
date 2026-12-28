# Padhao

**She can't read this page. Tonight, she's the teacher.**

Many parents want to help with reading homework but can't read the book themselves, so they can't tell whether their child understood it. Most reading apps talk to the child. Padhao coaches the parent, by voice, in the parent's own language.

## How it works

1. The parent photographs a page, or picks a sample story.
2. The phone says what the page is about and gives one question to ask.
3. The child answers aloud, in any language.
4. The phone tells the parent what to say next: praise, re-read the yellow line, or explain again.
5. After three questions, the parent hears what the child understood.

No step needs the parent to read. Even the book's language is chosen by matching letter shapes.

## Six Sarvam products, one flow

```mermaid
flowchart TD
  A[Photo of a page] --> B[Document AI: page text]
  B --> C[Sarvam 105B: summary, 3 questions, answers, evidence lines]
  C --> D[Mayura: parent's language]
  D --> E[Bulbul: spoken to the parent]
  E --> F[Parent asks, child answers aloud]
  F --> G[Saaras: transcript]
  G --> H{Prism: does it match the page?}
  H -->|correct, 75% or more| I[Praise your child]
  H -->|incorrect, 75% or more| J[Re-read the yellow line]
  H -->|anything less sure| K[Ask them to explain again]
  J --> F
  K --> F
  I --> L[Next question, then a spoken summary]
```

Only Saaras and Prism run after an answer. The coaching audio is fetched beforehand.

## Set up

Needs Node 20.9 or later and one [Sarvam API key](https://indus.sarvam.ai/key-management), which covers all six products.

```bash
npm install
cp .env.example .env.local   # then add SARVAM_API_KEY
npm run check                # tries all six products for real, about ₹1
npm run audio                # records the fixed lines and samples once, about ₹15
npm run dev
```

Microphones need HTTPS, except on `localhost`. To test on a phone, use the deployed site.
Add `?debug` to the URL to see what Saaras heard and how sure Prism was.

**Deploying to Vercel:** import the repo and set `SARVAM_API_KEY`. Run `npm run audio` first and commit `public/audio`, so the samples start instantly.

## Being careful with children

- **Unsure is never wrong.** Below 75%, the app asks the child to explain again. An outage never counts against the child.
- **This app doesn't store voices.** A recording is held in memory for one request and is never written to disk or logs.
- **Sarvam has its own retention setting.** A workspace keeps data indefinitely by default. Before real use, the owner should set Model APIs to **0 days** under Settings > Workspace > Data policy. Document AI keeps page photos for about 8 days.
- **No login, no database.** Lessons live in the browser tab and are signed, so the public site can't be used to run other text on our credits.

## Code map

| Path | What it does |
|---|---|
| `components/Padhao.tsx` | Every screen and the flow between them |
| `app/api/` | Page upload, lesson, speech and answer endpoints |
| `lib/sarvam/` | One small client per Sarvam product |
| `lib/verdict.ts`, `lib/session.ts` | Confidence rule, retries and scoring |
| `lib/phrases.ts`, `lib/samples.ts` | Everything the phone says that never changes |
| `scripts/mock-sarvam.ts` | Stand-in for Sarvam, used by the tests |

To add a parent language, add its code to `PARENT_LANGS` and fill in what TypeScript then asks for: phrases, sample stories and a voice. Then add its button in `Padhao.tsx`.

## Tests

```bash
npm test                          # rules and API routes
npm run build && npm run e2e      # walks the app in Chrome
```

These use the mock. `npm run check` is the one that tests real answers.

## Known limits

- Speech recognition is less certain for young children. Try real answers and tune `MIN_PROBABILITY`.
- Hourly limits per visitor are kept in memory, so they slow abuse but aren't a hard spending cap.
- The Hindi and Kannada lines should be checked by native speakers.
