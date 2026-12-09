// Progress-reset tests via Chrome DevTools protocol.  Usage: node reset-test.mjs
import { spawn } from 'node:child_process';
import { writeFileSync, rmSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const BASE = process.env.MT_BASE || 'http://127.0.0.1:8799/';
const HERE = new URL('./', import.meta.url).pathname;
mkdirSync(join(HERE, 'shots'), { recursive: true });
const CHROME = process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9750 + Math.floor(Math.random() * 200);
const profile = join(tmpdir(), 'mt-reset-' + Date.now());
const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`,
  '--no-first-run', '--no-default-browser-check', '--hide-scrollbars', '--mute-audio', 'about:blank'], { stdio: 'ignore' });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let ws, id = 0; const pending = new Map(); const problems = [];
const send = (method, params = {}) => new Promise((resolve, reject) => { const m = ++id; pending.set(m, { resolve, reject }); ws.send(JSON.stringify({ id: m, method, params })); });
async function ev(expr) {
  const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw new Error((r.exceptionDetails.exception?.description || r.exceptionDetails.text) + '\n in: ' + expr.slice(0, 200));
  return r.result.value;
}
async function shot(name, full = false) {
  const r = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: full });
  writeFileSync(join(HERE, 'shots', name + '.png'), Buffer.from(r.data, 'base64'));
}
const check = (c, msg) => { if (!c) problems.push('FAIL: ' + msg); else console.log('  ok -', msg); };

const SEED = { '1-1': { slide: 4, max: 7, quizBest: 92, quizLast: 92, completed: true }, '1-2': { slide: 2, max: 3 } };
const seed = async (lang) => {
  await ev(`localStorage.setItem('mt.progress', ${JSON.stringify(JSON.stringify(SEED))}); localStorage.setItem('mt.lang', '"${lang}"'); location.hash = '#/x'; true`);
  await sleep(150);
  await ev(`location.hash = '#/'; true`);
  await sleep(700);
};
const prog = () => ev(`JSON.parse(localStorage.getItem('mt.progress') || '{}')`);
const card = (lid) => `document.querySelector('a.lesson-card[href*="${lid}"]').closest('.lesson-card-wrap') || document.querySelector('a.lesson-card[href*="${lid}"]')`;
const openMenu = async (lid) => { await ev(`(${card(lid)}).querySelector('.card-menu-btn').click()`); await sleep(150); };
const menuItems = (lid) => ev(`[...(${card(lid)}).querySelectorAll('.pop-menu.open .pop-item')].map(b => b.textContent.trim())`);
const clickItem = async (lid, i) => { await ev(`(${card(lid)}).querySelectorAll('.pop-menu.open .pop-item')[${i}].click()`); await sleep(250); };
const modal = () => ev(`(() => { const m = document.querySelector('.modal'); return m ? { title: m.querySelector('h3').textContent, msg: m.querySelector('.rich').textContent, focus: document.activeElement.textContent } : null; })()`);
const modalBtn = async (i) => { await ev(`document.querySelectorAll('.modal-actions .btn')[${i}].click()`); await sleep(350); };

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

  // ---- nothing saved: no reset buttons
  await ev(`localStorage.removeItem('mt.progress'); location.hash = '#/x'; true`); await sleep(100);
  await ev(`location.hash = '#/'; true`); await sleep(600);
  check(await ev(`!document.querySelector('.card-menu-btn') && !document.querySelector('.reset-chapter') && !document.querySelector('.reset-course')`), 'no reset buttons when nothing is saved');

  // ---- seeded state
  await seed('zh');
  check(await ev(`document.querySelectorAll('.card-menu-btn').length === 2`), 'menu shown on the 2 started lesson cards');
  check(await ev(`!!document.querySelector('.reset-chapter') && !!document.querySelector('.reset-course')`), 'chapter and course reset buttons shown');
  check(/1 \/ 2/.test(await ev(`document.querySelector('.progress-footer').textContent`)), 'footer summary: 1 of 2 lessons completed');

  await openMenu('1-1');
  check((await menuItems('1-1')).length === 2, 'lesson 1.1 menu: restart lesson + clear quiz score');
  await shot('reset-menu-zh');
  // Esc closes the menu
  await ev(`document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))`); await sleep(100);
  check(await ev(`!document.querySelector('.pop-menu.open')`), 'Esc closes the menu');

  await openMenu('1-2');
  check((await menuItems('1-2')).length === 2 && await ev(`(${card('1-2')}).querySelectorAll('.pop-menu.open .pop-item')[1].disabled`), 'lesson 1.2 (no quiz yet): Clear quiz score shown but greyed out');
  await ev(`document.body.click()`); await sleep(100);
  check(await ev(`!document.querySelector('.pop-menu.open')`), 'clicking outside closes the menu');

  // ---- clear quiz score: cancel first, then confirm
  await openMenu('1-1'); await clickItem('1-1', 1);
  let m = await modal();
  check(m && m.title.includes('1.1') && m.focus === '取消', 'quiz-reset dialog opens, focus on Cancel: ' + (m && m.title));
  await shot('reset-modal-zh');
  await modalBtn(0);
  check(JSON.stringify(await prog()) === JSON.stringify(SEED), 'Cancel keeps everything');
  await openMenu('1-1'); await clickItem('1-1', 1);
  await ev(`document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))`); await sleep(300);
  check(!(await modal()) && JSON.stringify(await prog()) === JSON.stringify(SEED), 'Esc cancels the dialog');
  await openMenu('1-1'); await clickItem('1-1', 1);
  await modalBtn(1);
  let p = await prog();
  check(p['1-1'] && p['1-1'].max === 7 && p['1-1'].quizBest === undefined && !p['1-1'].completed && p['1-2'], 'clear quiz score: quiz removed, page progress and other lessons kept');
  check(await ev(`(${card('1-1')}).querySelector('.badge.hot') !== null`), 'card now shows "in progress"');

  // ---- restart lesson 1.2
  await openMenu('1-2'); await clickItem('1-2', 0);
  await modalBtn(1);
  p = await prog();
  check(!p['1-2'] && p['1-1'], 'restart lesson 1.2: only 1.2 cleared');
  check(await ev(`!document.querySelector('a.lesson-card[href*="1-2"]').closest('.lesson-card-wrap')`), 'lesson 1.2 card has no menu after reset');

  // ---- chapter reset
  await seed('zh');
  await ev(`document.querySelector('.reset-chapter').click()`); await sleep(250);
  m = await modal();
  check(m && m.title.includes('1'), 'chapter dialog: ' + (m && m.title));
  await modalBtn(1);
  p = await prog();
  check(!p['1-1'] && !p['1-2'], 'chapter reset clears every lesson in chapter 1');
  check(await ev(`!document.querySelector('.reset-chapter') && !document.querySelector('.reset-course')`), 'reset buttons disappear when nothing is left');

  // ---- whole course reset keeps settings
  await seed('zh');
  await ev(`localStorage.setItem('mt.muted', 'true')`);
  await ev(`document.querySelector('.reset-course').click()`); await sleep(250);
  await shot('reset-course-modal-zh');
  await modalBtn(1);
  p = await prog();
  check(Object.keys(p).length === 0, 'course reset clears all progress');
  check(await ev(`localStorage.getItem('mt.lang') === '"zh"' && localStorage.getItem('mt.muted') === 'true'`), 'language and sound settings kept');
  await ev(`localStorage.setItem('mt.muted', 'false')`);

  // ---- an unfinished quiz attempt is forgotten by a reset
  await ev(`location.hash = '#/lesson/1-1/quiz'`); await sleep(900);
  await ev(`(() => { document.querySelector('.q-body .jp-part[data-part="title"]').dispatchEvent(new MouseEvent('click', { bubbles: true })); const b = document.querySelector('.q-actions .btn'); b.click(); b.click(); })()`);
  await sleep(300);
  check(/第 2 题/.test(await ev(`document.querySelector('.quiz-head').textContent`)), 'quiz attempt in progress (question 2)');
  await ev(`location.hash = '#/'`); await sleep(600);
  await ev(`location.hash = '#/lesson/1-1/quiz'`); await sleep(700);
  check(/第 2 题/.test(await ev(`document.querySelector('.quiz-head').textContent`)), 'without reset, the attempt resumes at question 2');
  await ev(`location.hash = '#/'`); await sleep(600);
  check(await ev(`!!document.querySelector('a.lesson-card[href*="1-1"]').closest('.lesson-card-wrap') && !!document.querySelector('.reset-course')`), 'an unfinished quiz attempt counts as progress (menu + course reset shown)');
  await ev(`document.querySelector('.reset-course').click()`); await sleep(250);
  await modalBtn(1);
  await ev(`location.hash = '#/lesson/1-1/quiz'`); await sleep(700);
  check(/第 1 题/.test(await ev(`document.querySelector('.quiz-head').textContent`)), 'after reset, the quiz starts again at question 1');

  // ---- "⋯" menu on the quiz page
  await seed('zh');
  await ev(`location.hash = '#/lesson/1-1/quiz'`); await sleep(800);
  check(await ev(`!!document.querySelector('.quiz-title-row .card-menu-btn')`), 'quiz page has a ⋯ menu next to the title');
  await ev(`(() => { document.querySelector('.q-body .jp-part[data-part="title"]').dispatchEvent(new MouseEvent('click', { bubbles: true })); const b = document.querySelector('.q-actions .btn'); b.click(); b.click(); })()`);
  await sleep(300);
  check(/第 2 题/.test(await ev(`document.querySelector('.quiz-head').textContent`)), 'quiz page: at question 2');
  await ev(`document.querySelector('.quiz-title-row .card-menu-btn').click()`); await sleep(150);
  const qItems = await ev(`[...document.querySelectorAll('.quiz-title-row .pop-menu.open .pop-item')].map(b => b.textContent.trim())`);
  check(qItems.length === 2, 'quiz page menu: ' + qItems.join(' / '));
  await shot('reset-quiz-menu-zh');
  await ev(`document.querySelectorAll('.quiz-title-row .pop-menu.open .pop-item')[1].click()`); await sleep(250);
  await modalBtn(1);
  await sleep(200);
  p = await prog();
  check(/第 1 题/.test(await ev(`document.querySelector('.quiz-head').textContent`)) && p['1-1'] && p['1-1'].quizBest === undefined && p['1-1'].max === 7,
    'quiz page: Clear quiz score restarts at question 1 and keeps page progress');

  // ---- "⋯" menu on a lesson page
  await ev(`location.hash = '#/lesson/1-1/5'`); await sleep(900);
  check(await ev(`!!document.querySelector('.lesson-head .card-menu-btn')`), 'lesson page has a ⋯ menu next to the page counter');
  await ev(`document.querySelector('.lesson-head .card-menu-btn').click()`); await sleep(150);
  await shot('reset-lesson-menu-zh');
  const lItems = await ev(`[...document.querySelectorAll('.lesson-head .pop-menu.open .pop-item')].map(b => b.textContent.trim())`);
  check(lItems.length === 2 && await ev(`document.querySelectorAll('.lesson-head .pop-menu.open .pop-item')[1].disabled`), 'lesson page menu (quiz already cleared): Clear quiz score greyed out: ' + lItems.join(' / '));
  await ev(`document.querySelectorAll('.lesson-head .pop-menu.open .pop-item')[0].click()`); await sleep(250);
  m = await modal();
  check(m && m.msg.includes('认识简谱'), 'lesson-page dialog names the lesson: ' + (m && m.msg));
  await modalBtn(1);
  await sleep(500);
  p = await prog();
  check((await ev(`location.hash`)) === '#/lesson/1-1/1' && (await ev(`document.querySelector('.lesson-head .count').textContent`)) === '1 / 13',
    'lesson page: Restart lesson goes back to page 1');
  check(p['1-1'] && p['1-1'].max === 0, 'lesson page: progress reset (now on page 1 only)');
  // First visit to a lesson: menu is there right away
  await ev(`location.hash = '#/lesson/1-2/1'`); await sleep(900);
  check(await ev(`!!document.querySelector('.lesson-head .card-menu-btn')`), 'menu present on the first page of a newly opened lesson');
  await ev(`location.hash = '#/'`); await sleep(500);

  // ---- English + mobile screenshots
  await send('Page.navigate', { url: `${BASE}?lang=en#/` }); await sleep(1000);
  await seed('en');
  await openMenu('1-1');
  await shot('reset-menu-en');
  await ev(`document.body.click()`); await sleep(100);
  await ev(`window.scrollTo(0, document.body.scrollHeight)`); await sleep(200);
  await shot('reset-footer-en');
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await ev(`location.hash = '#/x'`); await sleep(100); await ev(`location.hash = '#/'`); await sleep(700);
  await ev(`window.scrollTo(0, document.querySelector('.chapter-block').offsetTop - 70)`); await sleep(200);
  await openMenu('1-1');
  await shot('reset-menu-mobile');
  await ev(`(${card('1-1')}).querySelectorAll('.pop-menu.open .pop-item')[0].click()`); await sleep(300);
  await shot('reset-modal-mobile');
  await modalBtn(0);

  console.log(`\n== problems (${problems.length})`);
  problems.forEach(x => console.log(' - ' + x));
  process.exitCode = problems.length ? 1 : 0;
} catch (e) {
  console.error(e); process.exitCode = 1;
} finally {
  try { ws && ws.close(); } catch {}
  chrome.kill(); await sleep(300);
  try { rmSync(profile, { recursive: true, force: true }); } catch {}
}
