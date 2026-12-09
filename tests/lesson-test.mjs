// Generic lesson test via Chrome DevTools protocol (no dependencies).
// Usage: node lesson-test.mjs <lessonId> [langs=en,zh] [mobile=0|1]
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const LESSON = process.argv[2] || '1-2';
const LANGS = (process.argv[3] || 'en,zh').split(',');
const MOBILE = process.argv[4] === '1';
const BASE = process.env.MT_BASE || 'http://127.0.0.1:8799/';
const OUT = new URL('./shots/', import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });
const CHROME = process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9600 + Math.floor(Math.random() * 300);
const profile = join(tmpdir(), 'mt-lt-' + Date.now());
const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`,
  '--no-first-run', '--no-default-browser-check', '--hide-scrollbars', '--mute-audio', '--autoplay-policy=no-user-gesture-required', 'about:blank'], { stdio: 'ignore' });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let ws, id = 0; const pending = new Map(); const problems = [];
const send = (method, params = {}) => new Promise((resolve, reject) => { const m = ++id; pending.set(m, { resolve, reject }); ws.send(JSON.stringify({ id: m, method, params })); });
async function ev(expr) {
  const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw new Error((r.exceptionDetails.exception?.description || r.exceptionDetails.text) + '\n in: ' + expr.slice(0, 160));
  return r.result.value;
}
async function shot(name) {
  const r = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true });
  writeFileSync(join(OUT, name + '.png'), Buffer.from(r.data, 'base64'));
}
const check = (c, msg) => { if (!c) problems.push('FAIL: ' + msg); else console.log('  ok -', msg); };

try {
  let url;
  for (let i = 0; i < 50 && !url; i++) { try { url = (await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json()).find(t => t.type === 'page')?.webSocketDebuggerUrl; } catch {} await sleep(200); }
  ws = new WebSocket(url);
  await new Promise(r => ws.addEventListener('open', r));
  ws.addEventListener('message', e => {
    const m = JSON.parse(e.data);
    if (m.id && pending.has(m.id)) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.reject(new Error(m.error.message)) : p.resolve(m.result); return; }
    if (m.method === 'Runtime.exceptionThrown') problems.push('EXC: ' + (m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text));
    if (m.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(m.params.type)) problems.push('CONSOLE: ' + m.params.args.map(a => a.value ?? a.description).join(' '));
    if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') problems.push('LOG: ' + m.params.entry.text + ' ' + (m.params.entry.url || ''));
  });
  await send('Runtime.enable'); await send('Log.enable'); await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', MOBILE ? { width: 390, height: 844, deviceScaleFactor: 1, mobile: true } : { width: 1280, height: 860, deviceScaleFactor: 1, mobile: false });
  const tag = MOBILE ? 'm' : 'd';

  for (const lang of LANGS) {
    console.log(`== ${LESSON} ${lang} ${MOBILE ? 'mobile' : 'desktop'}`);
    await send('Page.navigate', { url: `${BASE}?lang=${lang}#/` });
    await sleep(1200);
    await ev(`localStorage.clear(); MT.i18n.setLang('${lang}'); true`);
    await ev(`location.hash = '#/lesson/${LESSON}/1'`);
    await sleep(1800);
    const total = await ev(`MT.lessons['${LESSON}'].slides.length`);
    for (let i = 1; i <= total; i++) {
      if (i > 1) { await ev(`location.hash = '#/lesson/${LESSON}/${i}'`); await sleep(1300); }
      const info = await ev(`({ title: document.querySelector('.slide-text h2')?.textContent, id: MT.lessons['${LESSON}'].slides[${i - 1}].id,
        raw: (document.body.innerText.match(/\\b(l1_?\\d?|ui|quiz|home)\\.[a-zA-Z_.]+/g) || []) })`);
      check(!!info.title, `slide ${i} (${info.id}) renders: ${info.title}`);
      if (info.raw.length) problems.push(`slide ${i} raw keys: ${info.raw.join(', ')}`);

      // Lesson 1.2 specific interactions
      if (LESSON === '1-2') {
        if (info.id === 'keyboard') {
          // Auto tour starts on first visit: step buttons must be disabled while it runs.
          const running = await ev(`(() => { const b = document.querySelectorAll('.tour-row .btn'); return { prev: b[1].disabled, next: b[2].disabled }; })()`);
          check(running.prev && running.next, 'keyboard: prev/next disabled while auto tour runs');
          await ev(`document.querySelectorAll('.tour-row .btn')[0].click()`); // stop
          await sleep(150);
          const cap1 = await ev(`document.querySelector('.kb-caption').textContent`);
          check(await ev(`!document.querySelectorAll('.tour-row .btn')[2].disabled`), 'keyboard: next step enabled after stopping');
          await ev(`document.querySelectorAll('.tour-row .btn')[2].click()`);
          await sleep(150);
          check(cap1 !== await ev(`document.querySelector('.kb-caption').textContent`), 'keyboard: next step changes caption');
          // go to step 4 (C keys) and check highlights
          await ev(`(async () => {
            const b = document.querySelectorAll('.tour-row .btn');
            const cur = () => +document.querySelector('.tour-count').textContent.split('/')[0];
            while (cur() < 4) { b[2].click(); await new Promise(r => setTimeout(r, 50)); }
            while (cur() > 4) { b[1].click(); await new Promise(r => setTimeout(r, 50)); }
          })()`);
          await sleep(250);
          check(await ev(`document.querySelectorAll('.piano .wk.hl').length === 2`), 'keyboard: step 4 highlights the two C keys');
          await shot(`${tag}-${lang}-${LESSON}-keyboard-step4`);
          // Find-the-key game: 7 in a row
          await ev(`[...document.querySelectorAll('.seg button')][1].click()`);
          await sleep(300);
          check(await ev(`document.querySelector('.piano').classList.contains('hide-names')`), 'keyboard: names hidden in find mode');
          const won = await ev(`(async () => {
            for (let k = 0; k < 7; k++) {
              const letter = document.querySelector('.kb-target').getAttribute('data-target');
              document.querySelector('.piano .wk[aria-label^="' + letter + '"]').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
              await new Promise(r => setTimeout(r, 850));
            }
            const ok = document.querySelector('.kb-box .feedback-line.ok');
            return !!ok && ok.textContent.includes('7');
          })()`);
          check(won, 'keyboard: find-the-key 7-streak celebration');
        }
        if (info.id === 'names') {
          const ok = await ev(`(async () => {
            const sol = MT.t('l1_2.solfege');
            for (let k = 0; k < 7; k++) {
              const n = +document.querySelector('.drill-num').textContent;
              [...document.querySelectorAll('.drill-opts .opt')][n - 1].click();
              await new Promise(r => setTimeout(r, 750));
            }
            return document.querySelector('.drill .feedback-line.ok') !== null;
          })()`);
          check(ok, 'name drill: 7-streak celebration');
        }
        if (info.id === 'steps') {
          await ev(`document.querySelectorAll('.pair-chip')[2].click()`);
          await sleep(300);
          check(await ev(`document.querySelector('.feedback-line.ok') !== null && document.querySelectorAll('.stair.pair').length === 2 && /E\\s*→\\s*F/.test(document.querySelector('.feedback-line.ok').textContent)`), 'steps: 3→4 half step mentions E → F');
        }
        if (info.id === 'home') {
          await ev(`[...document.querySelectorAll('.seg button')][0].click()`);
          await sleep(400);
          check(await ev(`(() => { const n = [...document.querySelectorAll('.jp-part[data-part="note"]')]; return n[n.length-1].textContent.trim() === '1'; })()`), 'home: ending switched to 1');
        }
        if (info.id === 'contour') {
          await ev(`document.querySelectorAll('.panel .row .btn')[0].click()`);
          await sleep(200);
          await ev(`document.querySelectorAll('.contour-answers .opt')[0].click()`);
          await sleep(200);
          check(await ev(`!!document.querySelector('.contour-answers .opt.right')`), 'contour: answer reveals right option');
        }
        if (info.id === 'compose') {
          await ev(`(() => { const b = document.querySelectorAll('.pad button'); [0,2,4,7,6,4,1,0].forEach(i => b[i].click()); })()`);
          await sleep(300);
          check(await ev(`document.querySelectorAll('.slide-stage .jp-part[data-part="note"]').length === 8 && !!document.querySelector('.slide-stage .jp-part[data-part="final"]') && !!document.querySelector('.slide-stage .feedback-line.ok')`), 'compose: 8 notes, final bar line, home message');
        }
        if (info.id === 'echo') {
          for (let r = 0; r < 3; r++) {
            await ev(`(() => { const set = [['1 2 3 4'],['5 5 6 5'],["1 3 5 1'"]][${r}][0]; const b = [...document.querySelectorAll('.echo-opt')].find(x => x.getAttribute('aria-label') === set); b.click(); })()`);
            await sleep(200);
            if (r === 0) await shot(`${tag}-${lang}-${LESSON}-echo-answered`);
            await ev(`(() => { const n = [...document.querySelectorAll('.slide-stage .btn')].find(b => !b.classList.contains('hidden') && b.textContent.includes(MT.t('l1_2.slides.echo.next'))); n && n.click(); })()`);
            await sleep(250);
          }
          check(await ev(`!!document.querySelector('.echo-done')`), 'echo: 3 rounds complete');
        }
      }
      await shot(`${tag}-${lang}-${LESSON}-${String(i).padStart(2, '0')}`);
    }

    // Quiz: answer everything correctly except the first truefalse (answered wrong on purpose).
    await ev(`location.hash = '#/lesson/${LESSON}/quiz'`);
    await sleep(1000);
    const types = await ev(`MT.lessons['${LESSON}'].quiz.map(q => q.type)`);
    const wrongIdx = types.indexOf('truefalse');
    for (let n = 0; n < types.length; n++) {
      await ev(`(() => {
        const L = MT.lessons['${LESSON}'], q = L.quiz[${n}], base = L.key + '.quiz.' + q.id;
        const body = document.querySelector('.q-body');
        const click = el => el.dispatchEvent(new MouseEvent('click', { bubbles: true }));
        const opts = () => [...body.querySelectorAll('.opts .opt')];
        const label = i => MT.plain(MT.t(base + '.options')[i]);
        if (q.type === 'choice' || q.type === 'listen') click(opts().find(b => b.textContent.trim() === label(q.answer)));
        else if (q.type === 'truefalse') click(opts()[${n} === ${wrongIdx} ? (q.answer ? 1 : 0) : (q.answer ? 0 : 1)]);
        else if (q.type === 'multi') q.answers.forEach(i => click(opts().find(b => b.textContent.trim() === label(i))));
        else if (q.type === 'piano') {
          body.querySelector('.piano .wk[aria-label^="' + q.answer + '"]').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
        }
        else if (q.type === 'hotspot') {
          const el = q.answerNotes ? body.querySelector('.jp-part[data-part="note"][data-i="' + q.answerNotes[0] + '"]') : body.querySelector('.jp-part[data-part="' + q.answer + '"]');
          click(el);
        } else if (q.type === 'match') {
          const rights = MT.t(base + '.right');
          const cols = body.querySelectorAll('.match .col');
          const R = [...cols[1].querySelectorAll('.opt')];
          cols[0].querySelectorAll('.opt').forEach((b, i) => { click(b); click(R.find(r => r.textContent.trim() === MT.plain(rights[i]))); });
        }
      })()`);
      await sleep(120);
      check(await ev(`!document.querySelector('.q-actions .btn').disabled`), `quiz q${n + 1} (${types[n]}) can be submitted`);
      await ev(`document.querySelector('.q-actions .btn').click()`);
      await sleep(200);
      const ok = await ev(`!!document.querySelector('.q-feedback.ok')`);
      check(n === wrongIdx ? !ok : ok, `quiz q${n + 1} graded ${n === wrongIdx ? 'wrong (intended)' : 'correct'}`);
      if (types[n] === 'hotspot' || types[n] === 'match' || types[n] === 'piano') await shot(`${tag}-${lang}-${LESSON}-quiz-${n + 1}`);
      await ev(`document.querySelector('.q-actions .btn').click()`);
      await sleep(250);
    }
    await sleep(1400);
    const expect = Math.round((types.length - 1) / types.length * 100) + '%';
    const pct = await ev(`document.querySelector('.ring b')?.textContent`);
    check(pct === expect, `results show ${expect} (got ${pct})`);
    await shot(`${tag}-${lang}-${LESSON}-results`);
    await ev(`location.hash = '#/'`);
    await sleep(900);
    check(await ev(`[...document.querySelectorAll('a.lesson-card')].some(a => a.getAttribute('href').includes('${LESSON}') && a.querySelector('.badge.ok'))`), 'home shows lesson completed');
    await shot(`${tag}-${lang}-home`);
  }
  console.log(`\n== problems (${problems.length})`);
  problems.forEach(p => console.log(' - ' + p));
  process.exitCode = problems.length ? 1 : 0;
} catch (e) {
  console.error(e); process.exitCode = 1;
} finally {
  try { ws && ws.close(); } catch {}
  chrome.kill(); await sleep(300);
  try { rmSync(profile, { recursive: true, force: true }); } catch {}
}
