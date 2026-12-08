# SymbolSense

Snap a formula. Circle a symbol. Get it.

**Live demo: https://symbolsense.onrender.com** (free hosting: the first visit after a quiet
spell can take about a minute to wake the server up).

A mobile-first web app that explains mathematical notation from a photo of your notes. You never
type a formula: take a photo (or pick one from your gallery), circle the symbol you don't
understand with your finger, and get a short explanation of **that symbol, in the context of that
formula** — how to read it aloud, what it means here and the usual pitfall. Or explain every
symbol of the formula at once.

The whole app, explanations included, works in English, Norwegian Bokmål or Spanish.

| Choose a photo | Circle a symbol | Get it explained |
| --- | --- | --- |
| ![Home screen with the Add a photo button and three example photos](docs/screenshots/home.png) | ![Marking screen: the population variance formula with μ circled in red, and the quick questions](docs/screenshots/marking.png) | ![Explanation of μ: how to read it, what it means here and the answer to the question](docs/screenshots/result.png) |

## How it works

1. **Prepare the photo in the browser.** The image is drawn onto a `<canvas>`, which applies the
   EXIF orientation, scaled so its longest side is at most 1600 px, and compressed to JPEG.
2. **Circle a symbol.** Pointer Events on a canvas, with pinch-to-zoom and pan, and no drawing
   library. The red mark is drawn **onto the image** that is sent: no coordinates. Vision models
   understand a red circle very well, and it keeps the API simple.
3. **Ask Gemini.** `POST /api/explain` sends the marked photo to Google Gemini (a Flash model of the
   free tier) with **structured output**: a JSON schema built from the same Zod schemas that
   validate the answer. An answer that does not match is retried once, then turned into a friendly
   error.
4. **Show the answer.** The recognised formula and every symbol are rendered with KaTeX, so you
   can check the app read your notes correctly.

## Decisions worth mentioning

- **AI for context, not for maths.** The same symbol means different things in different formulas;
  a lookup table can't know that, but a model that sees the whole formula can. The model is told to
  never solve or calculate anything: it only explains notation.
- **Don't trust the AI blindly.** Its output is validated with Zod; its LaTeX is rendered with
  KaTeX's safe defaults (`trust: false`), so a broken formula shows in red instead of breaking the
  page. The student's note is sent as quoted data in its own tag, never as instructions (basic
  prompt-injection defence).
- **Built to live on a free tier.** Gemini's free plan allows few requests a day, so:
  - three **pre-generated examples** are served from `data/examples.json` without spending quota;
  - an **in-memory cache** keyed by a SHA-256 hash of the image and options answers repeated
    requests instantly;
  - a simple **per-IP limit** (10 AI requests a minute) protects the quota; cached answers and
    examples don't count against it.
- **Privacy.** Photos are only held in memory to answer the request: never written to disk, logged
  or stored. The UI says honestly that photos are sent to Google Gemini. The API key lives only on
  the server.
- **Mobile-first and accessible.** Big buttons within reach of the thumb, nothing that depends on
  hover, light and dark mode, semantic HTML, focus management between screens, and MathML next to
  every rendered formula for screen readers.

## Tech stack

Next.js (App Router) · TypeScript (strict) · Tailwind CSS · KaTeX · Google Gemini via
`@google/genai` (server only) · Zod · Vitest

## Getting started

Requires Node.js 20.12 or newer and a free Gemini API key from Google AI Studio.

```bash
npm install
cp .env.example .env.local   # then fill in GEMINI_API_KEY and GEMINI_MODEL (or set AI_MODE=mock)
npm run dev
```

Open http://localhost:3000. The examples work without any API calls.

### Mock mode: work on the interface without spending quota

The free Gemini tier allows about 20 requests a day per model, and failed calls count too. To
develop or demo the interface without a key, set this in `.env.local` and restart the server:

```bash
AI_MODE=mock
```

`/api/explain` then never calls Gemini. After a 1.5-second pause (to show the loading state) it
answers with realistic fixed explanations of the population variance, in the chosen language:

| To see | Do this |
| --- | --- |
| Symbol mode | Circle anything and tap **Explain this symbol** (each quick question has its own answer) |
| Full mode | Tap **Explain everything** |
| `no_formula` | Write `no formula` in the note |
| `unclear_mark` | Write `unclear` in the note |

Validation, the cache and the rate limit still apply, as with Gemini. Leave `AI_MODE` empty (the
default) to use Gemini; never set it on the live site.

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` / `npm start` | Build and run in production |
| `npm test` | Run the tests (Gemini is mocked: no real calls) |
| `npm run lint` / `npm run typecheck` | ESLint / TypeScript |
| `npm run generate:examples` | Regenerate `data/examples.json` (spends Gemini quota; `-- --preview` only draws the marked photos) |
| `npx fallow` | Code quality analysis (dead code, duplication, complexity) |

## Project structure

```
src/
  app/
    page.tsx                # the single page
    api/explain/route.ts    # validates the request, then examples → cache → rate limit → Gemini
  components/               # one small component per screen and part of a screen
  lib/
    ai/                     # Gemini client, prompt, structured output and the mock mode
    image/                  # loading, resizing and marking the photo
    messages/               # the interface's text in English, Norwegian Bokmål and Spanish
    schemas.ts              # Zod schemas shared by the browser and the server
    cache.ts, rate-limit.ts # free-tier protection
    examples.ts             # the example photos and their fixed marks
public/examples/            # three photos of real lecture notes
data/examples.json          # pre-generated answers for the examples
scripts/generate-examples.ts
docs/SPEC.md                # the full specification
```
