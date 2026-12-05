# 乐理入门 · Music Theory Basics

An interactive, bilingual (English / 中文) **music theory** tutorial for **absolute beginners**.
Learn notation, rhythm, intervals, scales and chords step by step through animated slides,
built-in audio, hands-on exercises and end-of-lesson quizzes.

It's a **pure static site** (HTML + CSS + vanilla JavaScript) with no build step and no
dependencies, so it runs on **GitHub Pages** as-is and also works when opening `index.html`
directly from disk.

Every slide and quiz question can be **read aloud** (🔊 Read aloud / Pause / Resume / Restart / Stop) in English or Chinese using the browser's built-in voices.

See [DESIGN.md](DESIGN.md) for the reusable architecture and style guide.

## Curriculum Roadmap

| Chapter | Topic | Lessons | Status |
| --- | --- | --- | --- |
| **Chapter 1** | **Numbered Notation (简谱入门)** | 1.1 Anatomy of a Numbered Score ✅ · 1.2 Notes & Solfège ✅ · 1.3–1.6 planned | In progress |
| **Chapter 2** | **Staff Notation (五线谱入门)** | 2.1 Staff & Clefs · 2.2 Pitches · 2.3 Note Values · 2.4 Accidentals | Planned |
| **Chapter 3** | **Intervals & Scales (音程与音阶)** | 3.1 Half/Whole Steps · 3.2 Intervals · 3.3 Major & Minor · 3.4 Circle of Fifths | Planned |
| **Chapter 4** | **Chords & Harmony (和弦与和声)** | 4.1 Triads · 4.2 Chord Progressions · 4.3 Harmonizing a Melody | Planned |

## Run locally

```bash
python3 -m http.server 8000
# then open http://localhost:8000
```

Opening `index.html` directly (`file://`) also works because scripts use classic `<script>` tags.

## Project structure

```text
index.html                                         app shell (topbar, language switch, script tags)
css/main.css                                       all styles & concept color tokens
js/core/util.js                                    DOM helpers, mini markup, localStorage, disposer, confetti
js/core/i18n.js                                    language registry, t(key), fallback, live switching
js/core/audio.js                                   Web Audio synth, metronome, sequence player
js/core/narrator.js                                read-aloud narration (Web Speech API, per-language voices)
js/core/jianpu.js                                  numbered-notation parser + interactive SVG renderer
js/i18n/ui.{en,zh}.js                              interface strings, chapter & lesson catalog text
js/ui/widgets.js                                   reusable controls (piano, playToggle, segmented, tips, pins)
js/ui/lesson-view.js                               slide player, progress saving, term <-> diagram sync
js/ui/quiz.js                                      quiz engine (6 question types, results)
js/ui/home.js                                      multi-chapter landing page
js/app.js                                          hash router (#/lesson/1-1/3, #/lesson/1-1/quiz) & lazy loader
lessons/catalog.js                                 chapters -> lessons curriculum registry
lessons/songs*.js                                  shared public-domain melodies + translated metadata
lessons/ch01-numbered-notation/01-score-anatomy/   Lesson 1.1 (lesson.js + i18n.{en,zh}.js)
lessons/ch01-numbered-notation/02-notes-solfege/   Lesson 1.2 (lesson.js + i18n.{en,zh}.js)
```

### Adding a lesson or chapter

1. Create `lessons/ch<NN-chapter>/<NN-lesson>/` with `lesson.js` calling
   `MT.registerLesson({ id: '1-2', code: '1.2', chapter: 1, key: 'l1_2', slides: [...], quiz: [...] })`
   plus `i18n.en.js` and `i18n.zh.js`.
2. In `lessons/catalog.js`, add `dir` and `pages` and remove `soon: true` on the lesson (and on its chapter if it's the first active lesson in that chapter).
3. Add the title and description under `catalog.<key>` (and `chapters.<key>` for a new chapter) in `js/i18n/ui.{en,zh}.js`.
