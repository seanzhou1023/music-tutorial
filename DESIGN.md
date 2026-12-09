# Interactive Tutorial Platform — Design & Architecture Reference

> **Purpose:** This document captures the pedagogical model, visual design system, interactive patterns, and static web architecture established by the `music-tutorial` prototype. It is intended as a reusable blueprint so that any human developer or AI coding agent can build new interactive beginner tutorials for other subjects (e.g., **Mathematics**, **Geography**, **Physics**, **Biology**, **Programming**) with the exact same polish, usability, and structure.

---

## 1. Core Principles

1. **Zero-Prerequisite Pedagogy**
   - Assume the learner starts with zero domain knowledge.
   - Never use domain jargon before explaining it. If Concept B depends on Concept A (e.g., *Key Signatures* depend on *Letter Names & Solfège*, or *Linear Equations* depend on *Coordinate Axes*), insert a dedicated quick-prep slide immediately before Concept B.
   - Introduce **one idea per slide**. Keep prose short (2–4 concise paragraphs or a short bullet list) and let the interactive visual do the heavy lifting.

2. **Dynamic & Interactive Over Passive**
   - Prefer **programmable SVG / Canvas / DOM animations** over static images or GIFs. Unlike GIFs, live SVG stages can zoom, highlight, react to hover/clicks, stay crisp at any resolution, and switch languages instantaneously.
   - **Every slide must have an action** (`👆 Try it` cue): clicking parts of a diagram, toggling options, dragging sliders, flipping cards, stepping through a guided tour, or solving a quick mini-check.
   - **Every lesson ends with a multi-format quiz** with instant per-question feedback, explanations, and a summary score card.

3. **Pure Static, Zero-Dependency Web App**
   - Built with plain **HTML + CSS + vanilla JavaScript** (no framework, no npm build step, no external CDN fonts or scripts).
   - Loads scripts via classic `<script>` tags under a single global namespace (e.g., `window.APP` / `window.MT`) rather than ES modules, so it runs identically on **GitHub Pages** *and* when `index.html` is opened directly from disk (`file://`).

4. **First-Class Multilingual Support (Pure Target Language)**
   - All user-facing copy lives in separate language dictionary files (`i18n.<lang>.js`), never hardcoded inside logic or layout files.
   - Switching languages updates the entire UI, active slide, diagrams, and in-progress quiz **in place** without losing state or answers.
   - **Pure Target Language Rule:** Each language version must feel native. Localize examples, character names, diagram labels, and cultural references — do **not** leak source-language terms or scripts into another language version unless the tutorial is specifically teaching that language.

5. **Client-Side Persistence & Accessibility**
   - Save progress, best quiz scores, language choice, and mute preference in `localStorage` (not cookies).
   - Full keyboard support (`←` / `→` for slides, `Tab` / `Enter` / `Space` for interactive elements), `aria-live` status feedback, `aria-pressed` toggle states, and `prefers-reduced-motion` compliance.

---

## 2. Visual Design System

The visual identity is **warm paper-craft editorial**: friendly, uncluttered, high-contrast ink on warm cream paper, with vibrant semantic accents that tie text explanations directly to visual diagrams.

### 2.1 Color Palette (CSS Custom Properties)

Define all tokens in `:root` inside `css/main.css`:

```css
:root {
  /* Surfaces */
  --bg: #f6f1e9;          /* Warm cream canvas */
  --bg-2: #efe7da;        /* Secondary surface (pills, tracks, hover) */
  --card: #ffffff;        /* Primary UI cards */
  --paper: #fffdf8;       /* Diagram / worksheet paper surface */
  --line: #e6dccb;        /* Subtle warm borders */

  /* Typography */
  --ink: #26283b;         /* Primary text (deep slate, softer than pure black) */
  --ink-2: #4a4e69;       /* Secondary text */
  --muted: #7b7f96;       /* Captions, breadcrumbs, counters */

  /* Brand & Semantic States */
  --primary: #e4572e;     /* Warm coral-vermilion CTA accent (customizable per subject) */
  --primary-ink: #ffffff;
  --primary-soft: #fde6dd;
  --ok: #1e9e5a;          /* Correct / completed */
  --ok-soft: #dcf5e7;
  --bad: #d64545;         /* Incorrect / error */
  --bad-soft: #fde2e2;
  --active: #f5b301;      /* Active playback / highlight press */
  --focus-ring: 0 0 0 3px rgba(47, 128, 237, .45);

  /* Radii & Elevation */
  --radius: 16px;
  --radius-sm: 10px;
  --shadow: 0 1px 2px rgba(38, 40, 59, .06), 0 8px 24px rgba(38, 40, 59, .08);
  --shadow-lg: 0 2px 4px rgba(38, 40, 59, .06), 0 18px 48px rgba(38, 40, 59, .14);

  /* Layout */
  --topbar-h: 60px;
}
```

Background treatment uses two soft radial washes over `--bg` (`#fde6dd` top-right, `#e3eefc` bottom-left) so the page feels warm without competing with diagrams.

### 2.2 Signature Pattern: Concept Color Coding

Assign **one distinct CSS color variable (`--c-<part>`) per concept/component** in the domain:

| Subject Example | `--c-*` Concept Tokens |
| --- | --- |
| **Music** (Reference) | `--c-title` `#e4572e`, `--c-source` `#8e5cd9`, `--c-key` `#2f80ed`, `--c-time` `#1e9e5a`, `--c-tempo` `#ef8a17`, `--c-note` `#d97706`, `--c-barline` `#0e9488`, `--c-final` `#b91c1c`, `--c-lyrics` `#d6457a` |
| **Mathematics (Algebra)** | `--c-xaxis` `#2f80ed`, `--c-yaxis` `#0e9488`, `--c-slope` `#e4572e`, `--c-intercept` `#8e5cd9`, `--c-point` `#1e9e5a`, `--c-quadrant` `#ef8a17` |
| **Geography (Maps)** | `--c-title` `#e4572e`, `--c-compass` `#2f80ed`, `--c-scale` `#1e9e5a`, `--c-legend` `#8e5cd9`, `--c-river` `#0ea5e9`, `--c-mountain` `#d97706`, `--c-border` `#b91c1c` |

Use each concept's `--c-<part>` color consistently across **all five UI touchpoints**:
1. **Slide kicker** (`text-transform: uppercase`, colored with the slide's concept color).
2. **Inline terms in prose** (`[[part|Label]]` renders with a subtle colored underline; hovering/focusing/tapping it highlights the matching part on the live diagram).
3. **Diagram focus state** (dims unrelated SVG elements to `opacity: 0.2`, colors the focused element with `--pc`, and draws a gently pulsing dashed bounding box around it).
4. **Legend chips & floating pins/tooltips** (colored status dot or badge pill).
5. **End-of-lesson summary list** (color-coded cheat sheet).

### 2.3 Typography & Layout Geometry

- **Fonts:** System UI stack with CJK fallbacks (`-apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Noto Sans SC", ...`). Use a geometric sans stack (`--display-font` / `--score-font`) for diagram labels, numbers, and formulas.
- **Sticky Topbar (`60px`):** Translucent frosted glass (`backdrop-filter: blur(12px)`). Left: Brand badge + name (`#/` link). Center: Breadcrumbs (`Home › Lesson N · Title › Quiz`). Right: Mute/SFX toggle button + segmented Language Switcher (`EN | ZH | ...`, labeled in each language's native script).
- **Home Page:**
  - Two-column Hero (Headline + lead + primary "Start / Continue" CTA + feature badges on the left; a tilted, animated preview diagram card on the right).
  - "What is [Topic]?" concise intro card.
  - Responsive grid of Lesson Cards (`repeat(auto-fill, minmax(260px, 1fr))`) showing lesson number badge, status pill (`Not started` / `In progress` / `Completed`), description, page count, best quiz score, and a thin progress bar. Started lessons get a `⋯` menu for resetting progress (see 6.3). Future lessons appear as dashed "Coming soon" cards to show the learning roadmap.
  - A "Your progress" panel at the bottom summarizes completed lessons and holds the whole-course reset.
  - 3-step "How each lesson works" strip (`Watch & listen` → `Try it yourself` → `Check with a quiz`).
- **Lesson View:**
  - Top progress bar + `current / total` numeric counter (`font-variant-numeric: tabular-nums`).
  - **Desktop (`> 960px`):** Asymmetric 2-column grid (`minmax(300px, 5fr) 7fr`):
    - **Left (`slide-text`):** Sticky card (`position: sticky; top: calc(var(--topbar-h) + 16px)`) containing kicker, heading, rich-text explanation, and the green `👆 Try it` pill.
    - **Right (`slide-stage`):** Vertical stack of 1–2 `panel` cards (usually a `panel paper` context diagram on top, and an interactive sandbox or mini-check below).
  - **Fixed Bottom Navigation Bar (`slide-nav`):** `← Back` button, clickable slide progress dots (plus a square dot at the end for the Quiz), and `Next →` (changes to `Take the quiz ✎` on the final slide).
- **Responsive Breakpoints:**
  - `<= 960px`: Lesson grid collapses to single column; text card unsticks.
  - `<= 640px` (Mobile): Brand title hides to preserve breadcrumb space; button labels in bottom nav hide to icons only; **diagrams automatically switch to a compact/narrow layout** (e.g., narrower SVG viewBox, fewer columns per row) so labels and tap targets remain large and legible. Crossing the breakpoint triggers an automatic re-render.

---

## 3. Pedagogical Blueprint (Lesson Structure)

A well-paced beginner lesson consists of **10–14 short slides** followed by an **8–12 question quiz**:

| Stage | Slide Type | Goal & Interactive Pattern |
| --- | --- | --- |
| **1. Hook** | Welcome / Big Example | Present a complete, recognizable artifact (a famous melody, a real map, a clean geometric figure) with a staggered **draw-in animation**, a `Replay` button, and a primary `Play` / `Animate` trigger. |
| **2. Overview** | Interactive Map + Guided Tour | Show how the whole artifact splits into 2–3 high-level zones. Include: (a) **Guided Tour** (`▶ Auto / ■ Stop`), (b) **Step controls** (`‹ Prev step` / `Next step ›`, automatically **disabled while the auto-tour is running** and enabled when stopped — use the reusable `W.tour({ count, show(i), duration(i) })` helper in `widgets.js`), (c) Zone highlight buttons, (d) Clickable diagram parts & legend chips, and (e) an exploration counter (`Explored N / M`) with a completion toast. |
| **3. Prep Bridge** *(as needed)* | Prerequisite Concept | Whenever the next concept needs background terminology (e.g., *Letter names & solfège* before *Key signature*; *X/Y coordinates* before *Slope*), teach it first with a clean side-by-side interactive comparator. |
| **4. Core Concepts** *(1 per slide)* | Context + Interactive Sandbox | Top panel shows the main artifact **auto-zoomed** onto the target part (zoom in → hold ~2.4s → zoom out, with a manual `🔍 Zoom in / out` button). Bottom panel gives a **hands-on widget** tailored to that concept (see Section 3.1). |
| **5. Synthesis** | Capstone Practice Game | "Label the Diagram" (or "Build It Yourself"): pick a concept chip from a bank, then tap the matching region on the diagram. Correct placements pin non-overlapping colored labels and colorize the part; wrong clicks shake the chip and name what the learner actually clicked. Confetti on completion. |
| **6. Summary** | Color-Coded Recap | Full artifact rendered with all parts colored (`colorParts: true`), paired with a grouped bullet recap, a prominent `Take the quiz` CTA and a secondary `🎯 Extra practice` button. |
| **7. Assessment** | End-of-Lesson Quiz | 8–12 questions mixing multiple question types (see Section 5), instant feedback with explanations, animated score ring, star rating (0–3 stars), and question-by-question review list. |
| **8. Extra Practice** | Generated Question Sets | Optional, unlimited practice for learners who want more: sets of 10 / 25 / 50 fresh questions that get harder as they go (levels 1–3), with a separate best score (see Section 5.1). |

### 3.1 Reusable Interaction Patterns Across Subjects

Every core concept slide should choose the interaction widget that makes the concept *tangible*:

| Interaction Pattern | Music Example | Mathematics Example | Geography Example |
| --- | --- | --- | --- |
| **Guided Tour + Stepper** | Tour all 9 parts of a score | Tour parts of an equation / coordinate plane | Tour elements of a map (title, compass, scale, legend) |
| **Find-It Hotspot Practice** | Tap the title on a new score | Tap the y-intercept on a new graph | Tap the compass rose on a new map |
| **Flip Cards + Mini-Check** | Flip credit-line conventions + 1 question | Flip function notation forms + 1 question | Flip map symbol cards + 1 question |
| **Segmented Switcher + Live Visual** | Switch key (`C, D, E, F, G…`) → piano & score update live | Switch equation type (`linear, quadratic, absolute`) → curve morphs live | Switch map projection (`Mercator, Robinson, Globe`) → distortion updates live |
| **Continuous Slider + Animated Gauge** | Drag BPM slider → swinging metronome & tempo label update | Drag slope $m$ / intercept $b$ sliders → plotted line rotates/shifts live | Drag latitude slider → climate zone & sun angle diagram update live |
| **Tap-to-Count / Step-Through** | Tap bars 1–12 to count measures | Tap grid squares to count area / perimeter | Tap time zones east/west to count hour offsets |
| **Side-by-Side Comparison Demos** | Compare `5 5` vs `5 –` vs `5 0` with beat timelines | Compare `<`, `<=`, `>`, `>=` on number lines | Compare topographic contour spacing (steep vs. gentle slope) |
| **Label-the-Diagram Game** | Place 9 labels on a one-line score | Place labels on parts of a circle (radius, chord, tangent, arc) | Place labels on continents, oceans, or river features |

---

## 4. Technical Architecture

### 4.1 Directory Structure

Keep the structure flat, predictable, and modular so adding lessons or languages requires touching almost no core code:

```text
.
├── .nojekyll                      # Ensures GitHub Pages serves files as-is
├── index.html                     # App shell, topbar, classic <script> tags
├── README.md                      # Quick start & contributor guide
├── DESIGN.md                      # This architecture & style reference
├── tests/                         # Headless-Chrome test scripts (never loaded by the site; see Section 7)
├── css/
│   └── main.css                   # Tokens, layout, components, animations, responsive rules
├── js/
│   ├── app.js                     # Boot, hash router, breadcrumbs, lazy lesson loader, resize watcher
│   ├── core/
│   │   ├── util.js                # DOM builders, mini-markdown, localStorage, disposer, emitter, toast, confetti
│   │   ├── i18n.js                # Language registry, t(key, params), fallback, live switching
│   │   ├── audio.js               # Optional Web Audio SFX (correct/wrong/tap/done) + subject synth
│   │   └── <domain-engine>.js     # Subject-specific SVG/Canvas renderer (e.g., jianpu.js, graph.js, geomap.js)
│   ├── i18n/
│   │   ├── ui.en.js               # Shared UI strings (English)
│   │   └── ui.zh.js               # Shared UI strings (Chinese)
│   └── ui/
│       ├── widgets.js             # Reusable controls (segmented, miniChoice, tip, pin, button, playToggle)
│       ├── home.js                # Landing page view
│       ├── lesson-view.js         # Slide player, keyboard nav, progress saving, term ↔ diagram binding
│       └── quiz.js                # Multi-format quiz engine & results screen
└── lessons/
    ├── catalog.js                 # Chapters -> Lessons curriculum registry + lookup helpers
    ├── <shared-data>.js           # Shared subject datasets (e.g., songs.js, shapes.js, maps.js) + .en/.zh
    └── ch01-<chapter-slug>/
        └── 01-<lesson-slug>/
            ├── lesson.js          # Slide mount functions + quiz definitions (no hardcoded text!)
            ├── i18n.en.js         # All Lesson 1.1 copy (English)
            └── i18n.zh.js         # All Lesson 1.1 copy (Chinese)
```

### 4.2 Script Loading & Global Namespace

- Wrap every JS file in an IIFE `(function () { 'use strict'; ... })();` and attach exports to a single namespace (e.g., `window.APP` or `window.MT`).
- Core files are loaded via `<script src="...">` at the bottom of `index.html`.
- Individual lessons are **lazy-loaded on demand** via `util.loadScripts(...)` (dynamically injecting `<script>` tags in sequence):
  1. Load `entry.dir + 'i18n.' + lang.code + '.js'` for every registered language (missing translation files log a warning and fall back to English instead of crashing).
  2. Load `entry.dir + 'lesson.js'`, which calls `APP.registerLesson({ id, key, slides, quiz })`.
- **Why classic `<script>` tags instead of ES modules?** ES modules fail with CORS errors when a user double-clicks `index.html` locally (`file://`). Classic scripts work everywhere: GitHub Pages, local HTTP servers, and offline `file://`.

### 4.3 Core Module Contracts

#### A. `util.js` — Helpers & Mini-Markup
- `h(tag, attrs, ...children)` / `s(svgTag, attrs, ...children)`: lightweight DOM/SVG factories supporting `onClick`, `style` objects (including CSS custom properties `--*`), `dataset`, `html`, and nested arrays.
- `rich(str)` / `richInline(str)`: tiny markup parser so translators never write raw HTML:
  - `**bold**` → `<strong>`
  - `*italic*` → `<em>`
  - `` `symbol` `` → `<code class="sym">` (styled symbol/formula pill)
  - `[[part|Term]]` → `<span class="term" tabindex="0" data-part="part">Term</span>` (color-coded & interactive)
  - Blank lines → `<p>`, lines starting with `- ` → `<ul><li>`
- `disposer()`: cleanup bag passed to every slide as `L.dispose`. Provides `.add(fn)`, `.timeout(fn, ms)`, `.interval(fn, ms)`, `.listen(target, type, fn)` and runs all cleanups in reverse order when leaving a slide or switching languages. **Crucial rule:** Every timer, animation frame, resize listener, or audio handle created in a slide must register with `L.dispose` to prevent leaks or stale callbacks.
- `store.get(key, fallback)` / `store.set(key, value)`: `try/catch`-wrapped `localStorage` with app-specific prefix.
- `toast(msg, kind)` & `confetti(target)`: lightweight celebratory feedback (respects `prefers-reduced-motion`).

#### B. `i18n.js` — Multilingual Engine
- Registers `LANGUAGES = [{ code, label, name, htmlLang }, ...]`.
- Auto-detects initial language in priority order: URL query (`?lang=xx`) → `localStorage` → `navigator.languages` → fallback (`'en'`).
- `add(lang, obj)` deep-merges dictionary fragments.
- `t(key, params)` resolves dot paths (e.g., `'l1.slides.map.explored'`), falls back to English if missing, and interpolates `{{param}}` placeholders.
- `setLang(code)` persists to `localStorage`, updates `document.documentElement.lang`, refreshes `[data-i18n]` / `[data-i18n-attr]` elements, and emits `'change'` so the active view calls its `relang()` hook.

#### C. `lesson-view.js` — Slide Player Contract
Each slide object in `lesson.slides` has the shape:
```js
{
  id: 'concept-slug',      // Reads copy from <lesson.key>.slides.<id>.{kicker, title, sub?, body, try?}
  part: 'key',             // Optional: colors the kicker with --c-<part>
  wide: false,             // Optional: full-width single-column layout
  mount: function (stage, L) {
    // stage: right-hand DOM container
    // L: { lesson, index, state, dispose, next, go, t }
    // L.state persists across language switches within the session!
    return {
      onTerm: function (partName, isActive) { /* highlight diagram part on prose term hover/tap */ },
      destroy: function () { /* optional custom teardown */ }
    };
  }
}
```
- **Term ↔ Diagram Sync:** When the learner hovers, focuses, or taps any `[[part|Label]]` in the left prose card, `lesson-view.js` invokes `inst.onTerm(part, true/false)` so the right-hand diagram immediately spotlights that exact element.
- **State Preservation on Language Switch:** Storing interactive state in `L.state` (e.g., selected slider value, explored parts, placed pins, current guided-tour step) ensures `relang()` re-mounts the slide in the new language with the user's progress intact.

#### D. Domain Engine Contract (`<domain-engine>.js`)
To adapt this platform to a new subject (e.g., Math or Geography), **this is the primary module you create from scratch**. Its rendered instance should expose a consistent interactive API so slides, tooltips, pins, and hotspot quizzes work identically:

```js
var view = DomainEngine.render(container, dataModel, opts);
// Required methods:
view.svg               // Underlying <svg> element (wrapped in .stage-wrap with overflow: hidden)
view.parts(names)      // Returns array of <g class="part" data-part="..."> matching name(s)
view.focus(names, o)   // Dims everything else, colors focused parts, draws pulsing dashed highlight box
view.clearFocus()      // Restores normal appearance
view.zoomTo(names, o)  // Smoothly interpolates SVG viewBox to frame the named parts (aspect-preserved)
view.zoomReset(o)      // Smoothly restores full viewBox
view.onPartClick(fn)   // Adds generous invisible hit rects (.hit) + keyboard tabindex/Enter/Space + click callback
view.bbox(el)          // Safe getBBox() wrapper returning { x, y, w, h } or null
view.toPixels(rect, host) // Projects an SVG-space rect into CSS pixel coords relative to host (for tips & pins)
view.replay()          // Re-triggers CSS draw-in animation
view.destroy()         // Cancels active animations and removes DOM
```
- **SVG Wrapping Rule:** Always wrap the SVG in a container with `aspect-ratio` and `overflow: hidden` so `zoomTo()` never leaks graphics outside the panel card.
- **Hit-Area Rule:** Thin lines (bar lines, coordinate axes, country borders) are hard to tap on touchscreens. `onPartClick` must inject invisible `<rect class="hit">` elements with minimum dimensions (at least `22 × 30` SVG units) behind each interactive part.
- **Mobile Narrow Mode:** Support a `narrow` option (defaulting to `window.innerWidth < 640`) that adapts the SVG coordinate width or wraps rows so text and tap targets never shrink to unreadable sizes on phones.

---

## 5. Quiz Engine Specification (`quiz.js`)

The quiz engine is **100% subject-agnostic** and supports **7 interactive question types**:

| Type | Config in `lesson.js` | Copy in `i18n.<lang>.js` | Notes |
| --- | --- | --- | --- |
| `choice` | `{ id, type: 'choice', answer: 0, shuffle?: true }` | `prompt`, `options[]`, `explain` | Single choice; options auto-shuffled by default while preserving stable index tracking. |
| `multi` | `{ id, type: 'multi', answers: [0, 2, 3] }` | `prompt`, `options[]`, `explain` | Multi-select checkboxes; reveals correct, wrong, and missed (dashed green) answers. |
| `truefalse` | `{ id, type: 'truefalse', answer: false }` | `prompt`, `explain` | Uses shared `quiz.tf` labels (`True` / `False`). |
| `hotspot` | `{ id, type: 'hotspot', diagram(), render: {}, answer: 'part' }` | `prompt`, `explain` | Renders a fresh diagram; learner taps directly on the target region. |
| `listen` / `watch` / `media` | `{ id, type: 'listen', answer: 1, play(onEnd) }` | `prompt`, `options[]`, `explain` | Big play/stop trigger plus choice options. One controller; name it after what the learner does: `listen` for audio (clips, synthesized rhythms), `watch` for a short animation (it passes `diagram(host)` and gets `play(view, onEnd)`). Music uses `listen`. |
| `match` | `{ id, type: 'match', left: [html…] }` | `prompt`, `right[]`, `explain` | Two-column color-coded pairing; left index `i` matches right index `i` (right column is shuffled). |
| `piano` *(domain widget)* | `{ id, type: 'piano', answer: 'C' }` or `answerMidi: [60]` | `prompt`, `explain` | Learner taps a key on an on-screen keyboard (letter names hidden until graded). Shows the pattern for adding a subject-specific "tap the widget" type: render the domain widget, store the response by a stable id (MIDI number), reveal right/wrong on the widget itself. |

`hotspot` also accepts `answerNotes: [i]` to target one specific element (e.g., "tap the note sung *la*") instead of a whole part type.

### 5.1 Extra Practice (generated question sets)

Beyond the fixed quiz, every lesson offers **Extra practice** (`#/lesson/<id>/practice`) for learners who want more:

- **Fresh every time:** questions are produced by generators, so learners never memorize a fixed set. The learner picks **10** (quick warm-up), **25** (solid workout) or **50** (for advanced learners).
- **Gets harder as you go:** each generator has a level, `1` basic, `2` harder or `3` advanced. `buildPractice` picks the **level first**, with fixed odds per band, then a random generator of that level (not the same one twice in a row when there's a choice). This gives the same ramp whatever the number of generators per level:

  | Position in the set | Level odds |
  | --- | --- |
  | first 30% | basic only |
  | 30–65% | 70% harder, 30% basic |
  | last 35% | 70% advanced, 20% harder, 10% basic |

  A level with no generators falls back to the next lower level. Aim for **at least 4 generators per level**, so a 50-question set doesn't keep cycling through the same few question types (the `sig` duplicate check only prevents identical questions).
- **Level tags and results:** each question shows its level (`● Basic`, `●● Harder`, `●●● Advanced`). Results show the score per level and list only the mistakes, with a *Show all answers* toggle to re-read every explanation.
- **Separate record:** `practiceBest` / `practiceLast` are saved per lesson. They never change lesson completion. The quiz reset (labelled *Clear quiz & practice scores* when the lesson has practice) clears them too, and its confirmation says so.
- **Entry points:** the quiz title row, the quiz results screen, the lesson's summary slide, and the practice best is shown on the home lesson card. Mark the lesson's catalog entry with `practice: true`, so the home page knows before the lesson's files are loaded.

A lesson registers generators with `MT.registerLesson({ …, practice: [...] })`:

```js
{ id: 'keyMap', level: 3, make: function () {
    var key = P.pick(KEYS), d = P.int(2, 7), sc = majorScale(key);
    return P.choice({                      // MT.Practice helpers: pick, int, sample, fmt, choice, truefalse
      correct: sc[d - 1], others: sc, sig: key + d,          // sig: avoids duplicates within a set
      label: function (x) { return x; },
      prompt: function () { return pk('keyMap', { key: key, deg: d }); },   // texts resolved at render time
      explain: function () { return pk('keyMapExplain', { /* … */ }); }
    });
} }
```

- A generated question uses any quiz type. It carries its texts as `q.texts() -> { prompt, options | right, explain }`, evaluated at render time, so a language switch re-renders it in place. Store **indices/parameters**, never translated strings.
- Optional `q.visual(el)` draws something above the options (e.g. a random score for "How many bars?").
- Texts live in `<lesson key>.practice.*` in each language file.
- **QA rule:** audit thousands of generated questions in every language. Check that there are no raw keys or placeholders, that options are unique and the answer index is valid, and that hotspot targets exist. Independently re-check the facts behind the answers (e.g. pitch classes of key-signature answers, half-step counts, bars actually drawn), and that levels stay inside their bands. `tests/practice-test.mjs` does all of this (see Section 7).

#### 5.1.1 Deferred ideas (not built yet; pick up when the trigger applies)

| Idea | What it would do | Why it's deferred | Pick it up when… | How to build it |
| --- | --- | --- | --- | --- |
| **Hand-written practice questions** | Mix fixed, hand-written questions (facts, carefully worded misconception checks, recorded clips) into generated practice sets. | No lesson needs one yet: all practice questions are generated, and an unused helper would go untested. | A lesson needs questions that can't be generated (e.g. composer facts, recognizing instruments from recordings). | Texts in `<lesson key>.practice.fixed.<id>.*`, each with `level`, `type` and answer. Wrap the **whole bank as one generator per level** that picks a not-yet-used question (`sig` = question id). **Don't** make each fixed question its own generator: practice picks a level and then a generator evenly, so 100 fixed questions next to 6 generators would make ~94% of that level's questions fixed, undoing "fresh every time". Small job (< 1 h). |
| **Time estimates on the 10 / 25 / 50 buttons** | Show "about N min" under each size. | Time per question varies too much for a flat rate: tapping a key takes seconds, listening questions take 10 s+ to play and are often replayed, and advanced questions (the end of big sets) are slower. A wrong estimate is worse than none. | Learners ask how long sets take. | Measure instead of guessing: save each finished set's duration with the practice score and show "your last 25-question set took 9 min". |
| **Load practice texts only when practice opens** | Put `<key>.practice.*` texts (and generators) in separate files that load only on the practice route. | Not worth it at today's sizes: practice texts are ~4 KB per language per lesson, and lesson files already load only when their lesson opens. Splitting adds files, a loading state and a failure case to save ~4 KB. | A lesson's practice texts pass roughly **20–30 KB** per language (most likely after adding hand-written banks). | Load `practice.<lang>.js` from the practice route before building the first set, the way lessons are lazy-loaded today. |

**Key Quiz Rules:**
1. **Language-Independent State:** Store user responses by **canonical option index** (or DOM element index for hotspots), never by translated text string. Switching language mid-quiz immediately re-renders the current question and feedback in the new language with all selections preserved.
2. **Instant Pedagogical Feedback:** Every question requires clicking **Check**, immediately grades with subtle SFX (`correct` / `wrong`), displays a green or red explanation box (hiding the instruction hint once graded), and advances via **Next question**.
3. **Results Screen:** Displays an animated SVG progress ring (`pct%`), 0–3 star rating (`>=90%`: 3★, `>=70%`: 2★, `>=40%`: 1★), tiered encouragement message, best-score tracking, a per-question pass/fail review list, and three actions (`Try again`, `Review the lesson`, `Back to lessons`). Confetti triggers at `>= 70%`.

---

## 6. Routing, State & Deployment

### 6.1 Hash Routing (`app.js`)
Use hash URLs so deep links and browser Back/Forward work on GitHub Pages without server-side URL rewriting:
- `#/` — Home page (hero, active chapter grids, upcoming chapters roadmap, progress overview)
- `#/lesson/:id` — Resumes Lesson `:id` (e.g., `1-1`) at the last visited slide
- `#/lesson/:id/:slide` — Opens Lesson `:id` at 1-based slide `:slide`
- `#/lesson/:id/quiz` — Opens Lesson `:id` quiz
- `#/lesson/:id/practice` — Opens Lesson `:id` Extra practice (choose 10 / 25 / 50, or resume an unfinished set)
- Legacy ids still work: `#/lesson/1/…` is mapped to `1-1` by `normalizeLessonId`.

### 6.2 `localStorage` Schema
All keys are namespaced under a short project prefix (e.g., `mt.` for Music Tutorial, `math.` for Math Tutorial, `geo.` for Geography Tutorial):
- `<prefix>.lang` — Active language code (`"en"`, `"zh"`, …)
- `<prefix>.muted` — Boolean sound-effects mute flag
- `<prefix>.progress` — Map keyed by lesson ID (`"<chapter>-<lesson>"`):
  ```json
  {
    "1-1": {
      "slide": 4,
      "max": 8,
      "quizBest": 92,
      "quizLast": 92,
      "completed": true,
      "practiceBest": 88,
      "practiceLast": 80
    }
  }
  ```
  `completed` becomes `true` when the learner achieves `>= 60%` on the lesson's **quiz**; Extra practice never changes it. Progress saved under the old single-chapter key `"1"` is migrated to `"1-1"` automatically.

### 6.3 Resetting Progress
Learners can clear progress at four levels. Every reset asks for confirmation first (`W.confirm`: focus starts on **Cancel**; Esc and the backdrop also cancel), then re-renders the page and shows a toast.

| Level | Where | What is cleared |
| --- | --- | --- |
| **Lesson** | `⋯` menu on a started lesson card, next to the page counter on every lesson page, or next to the quiz title → *Restart lesson* | Page progress + quiz and practice scores + unfinished quiz and practice sets |
| **Quiz** | Same `⋯` menu → *Clear quiz score*, labelled *Clear quiz & practice scores* when the lesson has Extra practice. Always listed; greyed out with "No quiz score yet" / "No scores yet" when there's nothing to clear | `quizBest`, `quizLast`, `completed`, `practiceBest`, `practiceLast` + unfinished quiz and practice sets; page progress kept. The confirmation says practice scores are cleared too. On the quiz page, the quiz restarts at question 1 |
| **Chapter** | *↺ Reset chapter* in the chapter header | Everything for every lesson in the chapter |
| **Course** | *Your progress* panel at the bottom of the home page → *Reset all progress* | All lesson progress; language and sound settings are kept |

API: `MT.progress.clear(ids | null, 'all' | 'quiz')` (`'quiz'` also covers practice) and `MT.progress.has(id, 'any' | 'quiz')`. The shared UI helpers are `MT.W.Reset.{lesson, quiz, chapter, course, menu}` (confirmation + toast built in). An unfinished quiz attempt or practice set (kept in memory by `quiz.js`) counts as progress. The lesson-level menu and the chapter/course buttons only appear when there is something to clear.

### 6.4 GitHub Pages Deployment
- Include an empty `.nojekyll` file at the repository root.
- Use **relative paths only** (`css/main.css`, `js/app.js`, `lessons/01-.../`) — never leading `/` — so the site works cleanly under project subpaths like `https://<user>.github.io/<repo>/`.
- Configure GitHub Pages: **Settings → Pages → Deploy from a branch → `main` / `/ (root)`**.

---

## 7. Automated Testing & Visual QA Checklist (For Agents)

Before declaring a tutorial or lesson complete, agents **must** run an automated headless Chrome (CDP / Playwright) verification pass across **all supported languages** and **both desktop (`1280 × 860`) and mobile (`390 × 844`)** viewports:

1. **Zero Runtime Errors:** Fail on any uncaught JS exception, `console.error`, `console.warn` (including `[i18n] missing key`), or broken asset load.
2. **Every Slide Renders & Interacts:** Visit every slide `1..N`, verify title + diagram rendered, verify no raw i18n keys leak into visible text, and programmatically exercise key interactive widgets (guided tour start/stop & prev/next disabled states, hotspot clicks, sliders, switchers, label games).
3. **Full Quiz End-to-End:** Answer every question (including at least one intentionally wrong answer to verify wrong-state styling and feedback), check final percentage calculation, verify `localStorage` completion badge updates on Home.
4. **Live Language Switch:** Switch languages mid-slide and mid-quiz, verifying DOM updates cleanly without losing quiz answers or throwing errors.
5. **Visual Screenshot Inspection:** Visually inspect screenshots to catch layout issues automated assertions miss:
   - Tooltips use `width: max-content; max-width: min(260px, 80vw)` so text never wraps narrowly near container edges.
   - Label-game pins use curated anchor positions (`above` / `below` / `right`) so 0 pins overlap each other.
   - Zoomed SVGs stay clipped inside their card (`overflow: hidden`).
   - Match-quiz buttons hide single-choice letter badges (`::before`).
   - Mobile scores/diagrams remain legible and tappable without overlapping the fixed bottom nav bar.
6. **Extra Practice Audit:** generate thousands of practice questions per lesson in every language, re-check the facts behind the answers independently, check that the difficulty bands hold, and play full sets through the UI (Section 5.1).

**The test suite lives in `tests/`** (never loaded by the site; Node 22+ and Chrome only, no npm packages). `practice-test.mjs` covers the practice audit and full sets, `lesson-test.mjs` covers every slide and the quiz of a lesson (desktop or mobile), and `reset-test.mjs` covers progress resets. See `tests/README.md` for how to run them. Extend these scripts when you add a lesson, instead of writing new ones from scratch.

---

## 8. Quick-Start Prompt Template for Future Tutorials

When asking an AI agent to create a new tutorial in this style (for example, Mathematics or Geography), you can provide this prompt alongside `DESIGN.md`:

```text
Read DESIGN.md in full and follow its design system, pedagogy, static zero-dependency
architecture, multilingual (EN + ZH, pure target language) structure, and QA checklist.

Build a new interactive beginner tutorial for: [SUBJECT, e.g., "Coordinate Geometry" or "Reading Maps"]
Target repository / folder: [PATH]
Languages: English (en) and Simplified Chinese (zh)
Prototype scope: Home page (with 5–6 planned lessons on the roadmap) + complete Lesson 1:
  Lesson 1 topic: [TOPIC, e.g., "Anatomy of a Map (title, compass, scale, legend, grid, symbols)"]

Requirements:
1. Build a reusable SVG domain engine following Section 4.3D (focus, zoomTo, onPartClick, narrow mobile mode).
2. Include prerequisite bridge slide(s) wherever a beginner would need background vocabulary first.
3. Include a Guided Tour slide with Auto/Stop + Prev step / Next step buttons (disabled while auto-tour runs).
4. Include an interactive sandbox on every slide, a capstone "Label the Diagram" practice slide,
   and an end-of-lesson quiz using at least 5 of the 7 quiz question types.
5. Provide Extra practice generators for every lesson (levels 1–3, at least 4 generators per level)
   and audit thousands of generated questions per language as described in Section 5.1.
6. Verify in headless Chrome across EN, ZH, and mobile viewports with zero console errors
   (start from the scripts in tests/), and visually inspect screenshots before finishing.
```
