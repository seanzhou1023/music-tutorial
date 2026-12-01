# 简谱入门 · Jianpu Basics

An interactive, bilingual (English / 中文) music-theory tutorial for **absolute beginners**.
It teaches how to read **jianpu** (简谱, numbered musical notation) with animated slides,
sound, hands-on exercises and a quiz after every lesson.

It's a **pure static site** (HTML + CSS + vanilla JavaScript). There's no build step, no framework
and no dependencies, so it runs on **GitHub Pages** as-is. You can also just open `index.html` from disk.

## Status

| Lesson | Topic | Status |
| --- | --- | --- |
| 1 | Anatomy of a jianpu score: 标题 title, 出处 source, 调号 key, 拍号 time, 速度 tempo, 音符 notes, 小节线 bar lines, 终止线 final bar line, 歌词 lyrics | ✅ prototype |
| 2–6 | Notes & solfège, octave dots, note lengths, beat & rhythm, first song | placeholders |

## What a lesson looks like

* **Slides** with an explanation on the left and an interactive stage on the right. The stage uses
  animated SVG scores: draw-in, "camera" zoom onto a part, highlighting and notes lighting up during playback.
* **Interactions** on every slide: tap parts of the score, a guided tour, flip cards, a key switcher
  with a piano, a time-signature beat visualiser, a tempo slider with a metronome, note stairs,
  bar counting, sing-along lyrics and a "label the score" game.
* **Sound** comes from a small built-in Web Audio synthesiser, so there are no audio files to download.
* **Quiz** at the end with 6 question types: single choice, multiple choice, true/false,
  *tap the score* (hotspot), *listen* (audio), and *match*. You get instant feedback and an
  explanation for each question, then a results screen. Your best score is saved.
* Progress and language choice are saved in `localStorage`.
* Works with keyboard (← / → change slides), is responsive on mobile and respects `prefers-reduced-motion`.

## Run locally

```bash
# any static server works, for example:
python3 -m http.server 8000
# then open http://localhost:8000
```

Opening `index.html` directly (file://) also works, because everything is loaded with classic `<script>` tags.

## Deploy to GitHub Pages

1. Push this repository to GitHub.
2. Go to **Settings → Pages → Build and deployment**, pick **Deploy from a branch**, then choose
   `main` and `/ (root)`.
3. After a minute the site is live at `https://<user>.github.io/<repo>/`.

The `.nojekyll` file tells Pages to serve the files exactly as they are.

## Project structure

```
index.html                 app shell (top bar, language switch, script tags)
css/main.css               all styles (colour per score part: --c-title, --c-key, …)
js/core/util.js            DOM helpers, mini markup → HTML, storage, script loader, confetti
js/core/i18n.js            language registry, t(key), fallback to English, live switching
js/core/audio.js           Web Audio synth, metronome, sequence player with per-note callbacks
js/core/jianpu.js          jianpu text parser + SVG renderer + highlight / zoom / click API
js/i18n/ui.{en,zh}.js      interface strings
js/ui/widgets.js           play buttons, piano, segmented control, mini-quiz, tooltips, pins
js/ui/lesson-view.js       slide player (navigation, progress, term ↔ score highlighting)
js/ui/quiz.js              quiz engine (6 question types, results)
js/ui/home.js              landing page
js/app.js                  hash router (#/lesson/1/3, #/lesson/1/quiz) and lazy lesson loading
lessons/catalog.js         list of lessons
lessons/songs*.js          shared public-domain melodies + translated titles/credits/lyrics
lessons/01-score-anatomy/  lesson.js (slides + quiz logic) and i18n.{en,zh}.js (all texts)
```

### Writing jianpu

Scores are written in a compact text format (see the top of `js/core/jianpu.js`):

```js
{
  title: 'Twinkle, Twinkle, Little Star', source: ['Words: Jane Taylor', 'Music: French folk melody'],
  key: 'C', time: [4, 4], tempo: { text: 'Moderato', bpm: 96 },
  music: '1 1 5 5 | 6 6 5 - | 4 4 3 3 | 2 2 1 - |]',
  lyrics: 'Twin- kle twin- kle lit- tle star, ...'
}
```

`1–7` notes · `0` rest · `-` dash · `'`/`,` high/low octave · `_` underline (halves) · `.` dot ·
`#`/`b` accidentals · `|` `||` `|]` `|:` `:|` bar lines · newline = new line of music.

### Adding a language

1. Add it to `LANGUAGES` in `js/core/i18n.js`.
2. Copy `js/i18n/ui.en.js`, `lessons/songs.en.js` and each `lessons/*/i18n.en.js` to `*.xx.js` and translate them.
3. Add the new `ui.xx.js` and `songs.xx.js` script tags to `index.html`. Lesson files are found automatically.

Any key you haven't translated falls back to English.

### Adding a lesson

1. Create `lessons/02-something/lesson.js` that calls
   `MT.registerLesson({ id: 2, key: 'l2', slides: [...], quiz: [...] })`.
   Each slide's `mount(stage, L)` builds its interactive area. It can return `{ onTerm, destroy }`.
2. Put all texts in `lessons/02-something/i18n.{en,zh}.js` under `l2.slides.<id>` and `l2.quiz.<id>`.
3. In `lessons/catalog.js`, set `dir` and `pages` and remove `soon: true`.

Lesson 1 is the reference for every widget and question type.
