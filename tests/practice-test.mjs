// Extra-practice tests via Chrome DevTools protocol.  Usage: node practice-test.mjs
import { spawn } from 'node:child_process';
import { writeFileSync, rmSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const BASE = process.env.MT_BASE || 'http://127.0.0.1:8799/';
const HERE = new URL('./', import.meta.url).pathname;
mkdirSync(join(HERE, 'shots'), { recursive: true });
const CHROME = process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9800 + Math.floor(Math.random() * 150);
const profile = join(tmpdir(), 'mt-prac-' + Date.now());
const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`,
  '--no-first-run', '--no-default-browser-check', '--hide-scrollbars', '--mute-audio', '--autoplay-policy=no-user-gesture-required', 'about:blank'], { stdio: 'ignore' });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let ws, id = 0; const pending = new Map(); const problems = [];
const send = (method, params = {}) => new Promise((resolve, reject) => { const m = ++id; pending.set(m, { resolve, reject }); ws.send(JSON.stringify({ id: m, method, params })); });
async function ev(expr) {
  const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw new Error((r.exceptionDetails.exception?.description || r.exceptionDetails.text) + '\n in: ' + expr.slice(0, 200));
  return r.result.value;
}
async function shot(name, full = true) {
  const r = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: full });
  writeFileSync(join(HERE, 'shots', name + '.png'), Buffer.from(r.data, 'base64'));
}
const check = (c, msg) => { if (!c) problems.push('FAIL: ' + msg); else console.log('  ok -', msg); };

// In-page audit of generated questions: structure, texts in both languages, and
// independent checks of the musical facts behind the answers.
const AUDIT = (lid, sets) => `(async () => {
  const L = MT.lessons['${lid}'];
  const out = { count: 0, problems: [], gens: {}, levelStats: [] , scales: null };
  const PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const pcOf = (name) => { const m = name.match(/^([A-G])([♯♭]?)$/); return m ? (PC[m[1]] + (m[2] === '♯' ? 1 : m[2] === '♭' ? -1 : 0) + 12) % 12 : null; };
  const DEG = [0, 0, 2, 4, 5, 7, 9, 11];
  const SEMI = [0, 2, 4, 5, 7, 9, 11, 12];
  if (L._test) {
    out.scales = {};
    ['C', 'D', 'E', 'F', 'G', 'A', 'bB'].forEach(k => {
      const sc = L._test.majorScale(k);
      out.scales[k] = sc.join(' ');
      sc.forEach((n, i) => {
        const want = (MT.audio.KEY_BASE[k] + DEG[i + 1]) % 12;
        if (pcOf(n) !== want) out.problems.push('scale ' + k + ' degree ' + (i + 1) + ' = ' + n);
      });
      if (new Set(sc.map(x => x[0])).size !== 7) out.problems.push('scale ' + k + ' repeats a letter');
    });
  }
  for (let s = 0; s < ${sets}; s++) {
    const qs = MT.QuizView.buildPractice(L, 50);
    out.levelStats.push(qs.map(q => q.level));
    for (const q of qs) {
      out.count++;
      out.gens[q.gen] = (out.gens[q.gen] || 0) + 1;
      for (const lang of ['en', 'zh']) {
        MT.i18n.setLang(lang);
        const tx = q.texts();
        const all = JSON.stringify(tx);
        if (/\\{\\{|practice\\.|undefined|null|NaN/.test(all)) out.problems.push(q.gen + ' ' + lang + ' bad text: ' + all.slice(0, 160));
        if (!tx.prompt || !tx.explain) out.problems.push(q.gen + ' ' + lang + ' missing prompt/explain');
        if (q.type === 'choice' || q.type === 'listen') {
          if (!Array.isArray(tx.options) || tx.options.length < 2) out.problems.push(q.gen + ' too few options');
          else {
            if (new Set(tx.options).size !== tx.options.length) out.problems.push(q.gen + ' ' + lang + ' duplicate options: ' + tx.options.join(' | '));
            if (!(q.answer >= 0 && q.answer < tx.options.length)) out.problems.push(q.gen + ' answer index out of range');
          }
          if (q.type === 'listen' && typeof q.play !== 'function') out.problems.push(q.gen + ' listen without play()');
        }
        if (q.type === 'match' && (!tx.right || tx.right.length !== q.left.length || new Set(tx.right).size !== tx.right.length)) out.problems.push(q.gen + ' bad match');
        if (q.type === 'truefalse' && typeof q.answer !== 'boolean') out.problems.push(q.gen + ' bad truefalse');
        if (q.type === 'piano' && !/^[A-G]$/.test(q.answer)) out.problems.push(q.gen + ' bad piano answer');
      }
      // Musical fact checks (language-independent)
      MT.i18n.setLang('en');
      const tx = q.texts();
      if (q.gen === 'keyMap') {
        const key = tx.prompt.match(/1 = ([^\`]+)\`/)[1].replace('♭', 'b').replace('♯', '#');
        const deg = +tx.prompt.match(/pitch is \`(\\d)\`/)[1];
        const ans = tx.options[q.answer];
        const want = (MT.audio.KEY_BASE[key] + DEG[deg]) % 12;
        if (pcOf(ans) !== want) out.problems.push('keyMap wrong: ' + tx.prompt + ' -> ' + ans);
        const sameSound = tx.options.filter(o => pcOf(o) === want);
        if (sameSound.length !== 1) out.problems.push('keyMap ambiguous options: ' + tx.options.join(' | '));
      }
      if (q.gen === 'keyMapReverse') {
        const key = tx.prompt.match(/1 = ([^\`]+)\`/)[1].replace('♭', 'b').replace('♯', '#');
        const letter = tx.prompt.match(/pitch \\*\\*([^*]+)\\*\\*/)[1];
        const deg = +tx.options[q.answer].match(/\`(\\d)\`/)[1];
        if (pcOf(letter) !== (MT.audio.KEY_BASE[key] + DEG[deg]) % 12) out.problems.push('keyMapReverse wrong: ' + tx.prompt + ' -> ' + deg);
      }
      if (q.gen === 'keyDo') {
        const key = tx.prompt.match(/1 = ([^\`]+)\`/)[1];
        if (tx.options[q.answer] !== key) out.problems.push('keyDo wrong');
      }
      if (q.gen === 'beats') {
        const a = +tx.prompt.match(/\`(\\d)\\/4\`/)[1];
        if (+tx.options[q.answer] !== a) out.problems.push('beats wrong');
      }
      if (q.gen === 'faster') {
        const nums = tx.options.map(o => +o.match(/(\\d+)/)[1]);
        if (nums[q.answer] !== Math.max(...nums)) out.problems.push('faster wrong');
      }
      if (q.gen === 'halfCount') {
        const m = tx.prompt.match(/from \`([1-7])(\\u0307?)\`.*up to \`([1-7])(\\u0307?)\`/);
        const idx = (d, hi) => hi ? 7 : (+d - 1);
        const n = SEMI[idx(m[3], m[4])] - SEMI[idx(m[1], m[2])];
        if (+tx.options[q.answer] !== n || n <= 0) out.problems.push('halfCount wrong: ' + tx.prompt + ' -> ' + tx.options[q.answer] + ' (want ' + n + ')');
      }
      if (q.gen === 'step') {
        const m = tx.prompt.match(/\`([1-7])(\\u0307?)\` → \`([1-7])(\\u0307?)\`/);
        const idx = (d, hi) => hi ? 7 : (+d - 1);
        const half = SEMI[idx(m[3], m[4])] - SEMI[idx(m[1], m[2])] === 1;
        if ((q.answer === 1) !== half && tx.options[q.answer] !== (half ? 'A half step' : 'A whole step')) out.problems.push('step wrong: ' + tx.prompt);
        if (tx.options[q.answer] !== (half ? 'A half step' : 'A whole step')) out.problems.push('step wrong: ' + tx.prompt + ' -> ' + tx.options[q.answer]);
      }
      if (q.gen === 'numToSolf') {
        const n = +tx.prompt.match(/\`(\\d)\`/)[1];
        if (tx.options[q.answer] !== ['do', 're', 'mi', 'fa', 'sol', 'la', 'ti'][n - 1]) out.problems.push('numToSolf wrong');
      }
      if (q.gen === 'solfToNum') {
        const s = tx.prompt.match(/\\*\\*(\\w+)\\*\\*/)[1];
        if (+tx.options[q.answer].replace(/\`/g, '') !== ['do', 're', 'mi', 'fa', 'sol', 'la', 'ti'].indexOf(s) + 1) out.problems.push('solfToNum wrong');
      }
      if (q.gen === 'higher') {
        const val = o => { const m = o.match(/\`([1-7])(\\u0307?)\`/); return m[2] ? 8 : +m[1]; };
        const v = tx.options.map(val);
        if (v[q.answer] !== Math.max(...v)) out.problems.push('higher wrong: ' + tx.options.join(' | '));
      }
      if (q.type === 'hotspot') {
        const div = document.createElement('div');
        document.body.appendChild(div);
        const sc = MT.Jianpu.render(div, q.score(), Object.assign({}, q.render || {}));
        const hit = q.answerNotes ? sc.svg.querySelectorAll('.jp-part[data-part="note"][data-i="' + q.answerNotes[0] + '"]').length
          : sc.svg.querySelectorAll('.jp-part[data-part="' + q.answer + '"]').length;
        if (!hit) out.problems.push('hotspot target missing: ' + q.gen + ' ' + (q.answer || q.answerNotes));
        if (q.gen === 'tapNote') {
          const solfIdx = ['do', 're', 'mi', 'fa', 'sol', 'la', 'ti'].indexOf(tx.prompt.match(/\\*\\*([^*]+)\\*\\*/)[1]);
          const want = solfIdx >= 0 ? solfIdx : 7;
          if (q.answerNotes[0] !== want) out.problems.push('tapNote wrong index');
        }
        div.remove();
      }
      if (q.gen === 'bars' || q.gen === 'barsHard') {
        const div = document.createElement('div');
        document.body.appendChild(div);
        q.visual(div);
        const drawn = div.querySelectorAll('.jp-bar').length;
        if (+tx.options[q.answer] !== drawn) out.problems.push('bars wrong: drawn ' + drawn + ' answer ' + tx.options[q.answer]);
        div.remove();
      }
    }
  }
  MT.i18n.setLang('zh');
  return out;
})()`;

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
  });
  await send('Runtime.enable'); await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 860, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: `${BASE}?lang=zh#/` });
  await sleep(1200);
  await ev(`localStorage.clear(); true`);

  // ---------- 1. audit thousands of generated questions
  for (const lid of ['1-1', '1-2']) {
    await ev(`location.hash = '#/lesson/${lid}/practice'`);
    await sleep(1200);
    const a = await ev(AUDIT(lid, 40));
    console.log(`== audit ${lid}: ${a.count} questions; generators used: ${Object.keys(a.gens).length}`);
    console.log('   ' + JSON.stringify(a.gens));
    if (a.scales) console.log('   scales: ' + JSON.stringify(a.scales));
    check(a.problems.length === 0, `${lid}: all generated questions valid` + (a.problems.length ? ' — ' + [...new Set(a.problems)].slice(0, 8).join(' || ') : ''));
    const gensDefined = await ev(`MT.lessons['${lid}'].practice.length`);
    check(Object.keys(a.gens).length === gensDefined, `${lid}: every generator is used (${gensDefined})`);
    // Difficulty bands in a 50-question set: 0–14 basic only; 15–32 basic/harder (≈70% harder);
    // 33–49 ≈70% advanced. Levels never appear outside their band.
    const band = (from, to) => a.levelStats.flatMap(l => l.slice(from, to));
    const share = (arr, lv) => arr.filter(x => x === lv).length / arr.length;
    const b1 = band(0, 15), b2 = band(15, 33), b3 = band(33, 50);
    check(b1.every(x => x === 1), `${lid}: first 30% of a set is basic only`);
    check(b2.every(x => x <= 2) && share(b2, 2) > 0.6 && share(b2, 2) < 0.8, `${lid}: middle band is basic/harder, ${(share(b2, 2) * 100).toFixed(0)}% harder`);
    check(share(b3, 3) > 0.6 && share(b3, 3) < 0.8, `${lid}: last band is ${(share(b3, 3) * 100).toFixed(0)}% advanced (target 70%)`);
  }

  // ---------- 2. play full practice sets through the UI
  const answerCurrent = (lid, wrong) => ev(`(() => {
    const st = MT.QuizView.inspect('${lid}', 'practice');
    const q = st.questions[st.idx];
    const body = document.querySelector('.q-body');
    const click = el => el.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    const opts = () => [...body.querySelectorAll('.opts .opt')];
    if (q.type === 'choice' || q.type === 'listen') {
      const order = st.orders[q.id];
      let target = q.answer;
      if (${wrong}) target = order.find(o => o !== q.answer);
      click(opts()[order.indexOf(target)]);
    } else if (q.type === 'truefalse') {
      click(opts()[(q.answer ? 0 : 1) ^ (${wrong} ? 1 : 0)]);
    } else if (q.type === 'piano') {
      const letters = 'CDEFGAB';
      const L = ${wrong} ? letters[(letters.indexOf(q.answer) + 1) % 7] : q.answer;
      body.querySelector('.piano .wk[aria-label^="' + L + '"]').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    } else if (q.type === 'hotspot') {
      const parts = [...body.querySelectorAll('.jp-part')];
      const good = q.answerNotes ? body.querySelector('.jp-part[data-part="note"][data-i="' + q.answerNotes[0] + '"]') : body.querySelector('.jp-part[data-part="' + q.answer + '"]');
      click(${wrong} ? parts.find(p => p.getAttribute('data-part') !== (q.answer || 'note') || (q.answerNotes && +p.getAttribute('data-i') !== q.answerNotes[0])) : good);
    } else if (q.type === 'match') {
      const order = st.orders[q.id];
      const cols = body.querySelectorAll('.match .col');
      const L = [...cols[0].querySelectorAll('.opt')], R = [...cols[1].querySelectorAll('.opt')];
      L.forEach((b, i) => { click(b); click(R[order.indexOf(${wrong} ? (i + 1) % L.length : i)]); });
    }
    return q.type;
  })()`);

  async function playSet(lid, size, wrongAt) {
    await ev(`document.querySelector('.size-btn[data-size="${size}"]').click()`);
    await sleep(400);
    const types = {};
    for (let n = 0; n < size; n++) {
      const type = await answerCurrent(lid, n === wrongAt);
      types[type] = (types[type] || 0) + 1;
      await sleep(40);
      const enabled = await ev(`!document.querySelector('.q-actions .btn').disabled`);
      if (!enabled) { problems.push(`FAIL: ${lid} q${n + 1} (${type}) could not be submitted`); }
      await ev(`document.querySelector('.q-actions .btn').click()`);
      await sleep(60);
      const ok = await ev(`!!document.querySelector('.q-feedback.ok')`);
      if (ok !== (n !== wrongAt)) problems.push(`FAIL: ${lid} q${n + 1} (${type}) graded ${ok ? 'correct' : 'wrong'} unexpectedly`);
      if (n === Math.floor(size * 0.8) && size >= 25) await shot(`prac-${lid}-advanced-q`);
      await ev(`document.querySelector('.q-actions .btn').click()`);
      await sleep(60);
    }
    await sleep(900);
    return types;
  }

  // Lesson 1.2, 50 questions, one deliberate mistake
  await ev(`location.hash = '#/lesson/1-2/practice'`);
  await sleep(800);
  check(await ev(`document.querySelectorAll('.size-btn').length === 3`), 'practice setup offers 10 / 25 / 50');
  await shot('prac-setup-zh');
  let types = await playSet('1-2', 50, 7);
  console.log('   1.2 question types in a 50-set: ' + JSON.stringify(types));
  check(Object.keys(types).length >= 5, '1.2: a 50-question set mixes at least 5 question types');
  const pct50 = await ev(`document.querySelector('.ring b').textContent`);
  check(pct50 === '98%', '1.2: 49/50 -> 98% (got ' + pct50 + ')');
  check(await ev(`document.querySelectorAll('.review-list li').length === 1`), 'results list only the 1 mistake');
  await ev(`document.querySelector('.review-toggle').click()`); await sleep(150);
  check(await ev(`document.querySelectorAll('.review-list li').length === 50`), '"Show all answers" lists all 50 questions');
  await ev(`document.querySelector('.review-toggle').click()`); await sleep(150);
  check(await ev(`document.querySelectorAll('.review-list li').length === 1`), '"Show mistakes only" goes back to the 1 mistake');
  check(await ev(`document.querySelectorAll('.results-levels .q-level').length === 3`), 'results show the score per level');
  await shot('prac-results-zh');
  let p = await ev(`JSON.parse(localStorage.getItem('mt.progress'))['1-2']`);
  check(p.practiceBest === 98 && !p.completed && p.quizBest === undefined, 'practice best saved; lesson completion and quiz score untouched');

  // Lesson 1.1, 25 questions in English, all correct
  await ev(`MT.i18n.setLang('en'); location.hash = '#/lesson/1-1/practice'`);
  await sleep(900);
  types = await playSet('1-1', 25, -1);
  console.log('   1.1 question types in a 25-set: ' + JSON.stringify(types));
  check((await ev(`document.querySelector('.ring b').textContent`)) === '100%', '1.1: 25/25 -> 100%');
  check(await ev(`!!document.querySelector('.results') && /No mistakes/.test(document.querySelector('.results').textContent)`), 'perfect set says "No mistakes"');
  await shot('prac-results-en');

  // "New set" makes different questions
  const before = await ev(`MT.QuizView.inspect('1-1', 'practice').questions.map(q => q.texts().prompt).join('|')`);
  await ev(`[...document.querySelectorAll('.results .btn')].find(b => /New set/.test(b.textContent)).click()`);
  await sleep(400);
  const after = await ev(`MT.QuizView.inspect('1-1', 'practice').questions.map(q => q.texts().prompt).join('|')`);
  check(before !== after && (await ev(`MT.QuizView.inspect('1-1', 'practice').questions.length`)) === 25, '"New set" generates fresh questions of the same length');

  // Language switch mid-practice keeps position and answers
  await answerCurrent('1-1', false); await ev(`document.querySelector('.q-actions .btn').click()`); await sleep(60);
  await ev(`document.querySelector('.q-actions .btn').click()`); await sleep(100);
  await answerCurrent('1-1', false); await sleep(60);
  const headEn = await ev(`document.querySelector('.quiz-head').textContent`);
  await ev(`document.querySelector('#langSwitch button[lang^="zh"]').click()`);
  await sleep(300);
  const headZh = await ev(`document.querySelector('.quiz-head').textContent`);
  check(/Question 2 of 25/.test(headEn) && /第 2 题/.test(headZh) && (await ev(`!document.querySelector('.q-actions .btn').disabled`)), 'language switch mid-practice keeps the question and the selected answer');

  // Entry points
  await ev(`location.hash = '#/lesson/1-2/quiz'`); await sleep(700);
  check(await ev(`!!document.querySelector('.quiz-title-row a.practice-link[href$="/practice"]')`), 'quiz page links to extra practice');
  await ev(`location.hash = '#/lesson/1-2/10'`); await sleep(700);
  check(await ev(`!!document.querySelector('.slide-stage a[href$="/practice"]')`), 'lesson summary page links to extra practice');
  await ev(`location.hash = '#/'`); await sleep(700);
  check(/加练最高分 98%/.test(await ev(`document.querySelector('a.lesson-card[href*="1-2"]').textContent`)), 'home card shows the practice best score');

  // Clearing the quiz score also clears practice
  await ev(`(document.querySelector('a.lesson-card[href*="1-2"]').closest('.lesson-card-wrap')).querySelector('.card-menu-btn').click()`); await sleep(150);
  check(/清除测验和加练成绩/.test(await ev(`document.querySelector('.pop-menu.open').textContent`)), 'menu says "Clear quiz & practice scores" for a lesson with practice');
  await ev(`[...document.querySelectorAll('.pop-menu.open .pop-item')].pop().click()`); await sleep(250);
  check(/加练/.test(await ev(`document.querySelector('.modal').textContent`)), 'confirmation says practice scores are cleared too');
  await ev(`document.querySelectorAll('.modal-actions .btn')[1].click()`); await sleep(400);
  p = await ev(`JSON.parse(localStorage.getItem('mt.progress'))['1-2'] || {}`);
  check(p.practiceBest === undefined, 'Clear quiz score also clears the practice score');

  // Mobile setup screenshot
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await ev(`location.hash = '#/lesson/1-1/practice'`); await sleep(800);
  await shot('prac-setup-mobile');

  console.log(`\n== problems (${problems.length})`);
  [...new Set(problems)].slice(0, 30).forEach(x => console.log(' - ' + x));
  process.exitCode = problems.length ? 1 : 0;
} catch (e) {
  console.error(e); process.exitCode = 1;
} finally {
  try { ws && ws.close(); } catch {}
  chrome.kill(); await sleep(300);
  try { rmSync(profile, { recursive: true, force: true }); } catch {}
}
