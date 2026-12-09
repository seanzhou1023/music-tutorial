# Tests

Automated checks that drive a real (headless) Chrome through the Chrome DevTools
protocol. They need only Node 22+ and Google Chrome: no npm packages. The site never
loads anything from this folder.

```bash
# 1. serve the site
python3 -m http.server 8799 --bind 127.0.0.1

# 2. in another terminal
node tests/practice-test.mjs            # Extra practice: audit + full sets through the UI
node tests/lesson-test.mjs 1-1 en,zh    # every slide + the full quiz of a lesson
node tests/lesson-test.mjs 1-2 zh 1     # … on a phone-sized screen (last arg = mobile)
node tests/reset-test.mjs               # progress reset at every level
```

| Script | What it checks |
| --- | --- |
| `practice-test.mjs` | Generates 2,000 practice questions per lesson and checks every one in both languages: no raw keys or `{{…}}`, unique options, valid answer, hotspot targets exist. It also independently re-checks the music facts behind answers (key-signature pitch classes, half-step counts, bars actually drawn) and that the difficulty bands hold. Then it plays full 50- and 25-question sets through the UI, including the results, the “Show all answers” toggle, language switching, the saved practice best, and that clearing scores clears practice too. |
| `lesson-test.mjs` | Every slide renders without raw keys, lesson-specific interactions work, and the full quiz can be answered and is graded correctly (one wrong answer on purpose). |
| `reset-test.mjs` | Resetting a lesson, a quiz, a chapter and the whole course from the home page, lesson pages and quiz page, with confirmation dialogs (Cancel / Esc / confirm). |

Each script exits with code 1 if anything fails and prints the problems.
Options: `MT_BASE` (default `http://127.0.0.1:8799/`) and `CHROME_PATH`.
Screenshots go to `tests/shots/` (git-ignored); look through them after UI changes.
