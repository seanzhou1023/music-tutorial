/*
 * narrator.js — reads lesson text aloud with the browser's built-in speech
 * synthesis (Web Speech API): no audio files, works offline with local voices,
 * one voice per language.
 *
 * Text is split into sentence-sized chunks. That keeps highlighting in sync,
 * avoids Chrome's cut-off on long utterances, and makes pause/resume reliable
 * everywhere: "pause" cancels speech and "resume" restarts the current sentence.
 *
 * Session mode: once the learner presses Read aloud, every slide (or quiz
 * question) they move to is read automatically, until they press Pause or Stop.
 *
 * API
 *   MT.narrator.supported
 *   MT.narrator.read(blocks, { lang })   blocks: [{ el, text }]
 *   pause() / resume() / restart() / stop({ keepSession })
 *   state: 'idle' | 'playing' | 'paused';  session: boolean
 *   controls(getBlocks) -> { el, destroy }   ready-made button group
 *   blocksFrom(elements) -> blocks              extract readable text from DOM nodes
 */
(function () {
  'use strict';
  var MT = window.MT;
  var util = MT.util;
  var h = util.h;

  var synth = window.speechSynthesis;
  var supported = !!(synth && window.SpeechSynthesisUtterance);
  var events = util.emitter();

  var state = 'idle';
  var session = false;
  var chunks = [];
  var idx = 0;
  var run = 0;          // invalidates callbacks from cancelled utterances
  var lang = 'en';
  var keep = [];        // hold utterance references (Chrome GC bug drops 'end' events)
  var timer = 0;
  var voiceCache = {};
  var warnedNoVoice = {};

  var LANG_TAG = { en: 'en-US', zh: 'zh-CN' };
  var NOVELTY = /bad news|bahh|bells|boing|bubbles|cellos|good news|jester|organ|superstar|trinoids|whisper|wobble|zarvox|deranged|hysterical|pipe organ|albert|fred|junior|ralph|kathy|grandma|grandpa|rocko|shelley|eddy|flo|reed|sandy/i;

  /* ------------------------------------------------------------------ */
  /* Voices                                                               */
  /* ------------------------------------------------------------------ */

  function voices() { return supported ? synth.getVoices() || [] : []; }
  if (supported && 'onvoiceschanged' in synth) {
    synth.addEventListener('voiceschanged', function () { voiceCache = {}; });
  }

  function scoreVoice(v, code) {
    var l = String(v.lang || '').replace('_', '-').toLowerCase();
    var name = String(v.name || '');
    var s = 0;
    if (code === 'zh') {
      if (l === 'zh-cn' || l === 'cmn-cn' || l === 'cmn-hans-cn') s += 10;
      else if (l.indexOf('zh-hans') === 0) s += 9;
      else if (l === 'zh-tw' || l === 'cmn-tw') s += 4;
      else if (l === 'zh-hk' || l.indexOf('yue') === 0) s -= 20; // Cantonese: wrong for Mandarin text
      else if (l.indexOf('zh') === 0 || l.indexOf('cmn') === 0) s += 6;
      else return -100;
      if (/tingting|ting-ting|xiaoxiao|yunxi|普通话|mandarin|huihui|yaoyao/i.test(name)) s += 3;
    } else {
      if (l === 'en-us') s += 10;
      else if (l === 'en-gb' || l === 'en-au' || l === 'en-ca') s += 8;
      else if (l.indexOf('en') === 0) s += 6;
      else return -100;
      if (/samantha|alex|ava|allison|aria|jenny|guy|daniel|karen|serena/i.test(name)) s += 2;
    }
    if (/google|natural|neural|premium|enhanced|siri/i.test(name)) s += 4;
    if (NOVELTY.test(name)) s -= 30;
    return s;
  }

  function pickVoice(code) {
    if (voiceCache[code] !== undefined) return voiceCache[code];
    var best = null, bestScore = -1;
    voices().forEach(function (v) {
      var sc = scoreVoice(v, code);
      if (sc > bestScore) { best = v; bestScore = sc; }
    });
    var list = voices();
    if (list.length) voiceCache[code] = best; // only cache once voices have loaded
    return best;
  }

  /* ------------------------------------------------------------------ */
  /* Pronunciation helpers                                                */
  /* ------------------------------------------------------------------ */

  var EN_NUM = { 2: 'two', 3: 'three', 4: 'four', 6: 'six', 8: 'eight', 12: 'twelve', 16: 'sixteen' };
  var ZH_NUM = { 2: '二', 3: '三', 4: '四', 6: '六', 8: '八', 12: '十二', 16: '十六' };
  var ZH_SOLFEGE = { do: '哆', re: '来', mi: '咪', fa: '发', sol: '嗦', la: '拉', si: '西', ti: '西' };
  var EN_SOLFEGE = { re: 'ray', mi: 'mee', fa: 'fah', sol: 'soh', la: 'lah', ti: 'tee' };

  /** Turn displayed text into something a speech engine reads naturally. */
  function speakable(text, code) {
    var s = String(text || '');
    var zh = code === 'zh';
    s = s.replace(/([0-7])\u0307/g, zh ? '高音$1' : 'high $1');                     // 1̇
    s = s.replace(/♩\s*=\s*/g, zh ? '四分音符等于' : 'quarter note equals ');
    s = s.replace(/([A-G])♯/g, zh ? '升$1' : '$1 sharp').replace(/([A-G])♭/g, zh ? '降$1' : '$1 flat');
    s = s.replace(/♯/g, zh ? '升号' : 'sharp').replace(/♭/g, zh ? '降号' : 'flat').replace(/♮/g, zh ? '还原号' : 'natural');
    // Time signatures: 4/4 -> "four-four time" / "四四拍" (Chinese reads the bottom number first).
    s = s.replace(/\b(\d{1,2})\s*\/\s*(\d{1,2})\b/g, function (m, a, b, off, all) {
      var rest = all.slice(off + m.length);
      if (zh) return (ZH_NUM[b] || b) + (ZH_NUM[a] || a) + (/^\s*(拍|（读作)/.test(rest) ? '' : '拍');
      return (EN_NUM[a] || a) + '-' + (EN_NUM[b] || b) + (/^\s*(time\b|\(say)/i.test(rest) ? '' : ' time');
    });
    s = s.replace(/\s+=\s+/g, zh ? '等于' : ' equals ');
    s = s.replace(/\s*↔\s*/g, zh ? '和' : ' and ');
    s = s.replace(/\s+\/\s+/g, zh ? '或' : ' or ');
    s = s.replace(/([A-G0-9])\s*–\s*([A-G0-9])/g, zh ? '$1到$2' : '$1 to $2');        // ranges: 1–7, E–F
    // The dash symbol "–" (hold a note): drop it after the word, name it at the start.
    s = zh ? s.replace(/增时线\s*–/g, '增时线') : s.replace(/\bdash\s*–/g, 'dash');
    s = s.replace(/^–(?=\s)/, zh ? '横线' : 'The line').replace(/\s–(?=\s|$)/g, ' ');
    // Arrows: "3 → 4" / "mi → fa" read as "to"; elsewhere "→" is just a pause.
    s = s.replace(/(\b[A-G0-7]\b|\b(?:do|re|mi|fa|sol|la|si|ti)\b|高音\d|high \d)\s*→\s*/g, zh ? '$1到' : '$1 to ');
    s = s.replace(/\s*[→⟶]\s*/g, zh ? '，' : ', ');
    s = s.replace(/[↗↘]/g, '');
    s = s.replace(/\s*·\s*/g, zh ? '，' : ', ');
    if (zh) {
      s = s.replace(/\b(do|re|mi|fa|sol|la|si|ti)\b/gi, function (m) { return ZH_SOLFEGE[m.toLowerCase()] || m; });
    } else {
      // Not inside words like "you're": no letter or apostrophe on either side.
      s = s.replace(/(?<![’'\w])(re|mi|fa|sol|la|ti)(?![’'\w])/g, function (m) { return EN_SOLFEGE[m]; });
      // "do" is also an English verb, so only convert it in solfège contexts.
      s = s.replace(/(?<![’'\w])do(?=[\s,]+(?:ray|re)\b)/g, 'doh')
        .replace(/(\d)\s+do\b/g, '$1 doh')
        .replace(/\(do\)/g, '(doh)')
        .replace(/\b(high|low) do\b/gi, '$1 doh')
        .replace(/\b(on|is|called) do\b/g, '$1 doh')
        .replace(/\bdo again\b/g, 'doh again');
    }
    // Emoji, check marks and other pictographs are skipped.
    s = s.replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}\u{200D}]/gu, '');
    s = s.replace(/\s+/g, ' ').replace(/\s*[,，]\s*$/, '').trim();
    return s;
  }

  /** Split a paragraph into sentences (keeps decimals like "1.2" intact). */
  function sentences(text) {
    var out = [];
    var buf = '';
    for (var i = 0; i < text.length; i++) {
      var ch = text.charAt(i);
      buf += ch;
      var nextCh = text.charAt(i + 1);
      var end = /[。！？!?；;…]/.test(ch) ||
        (ch === '.' && (nextCh === '' || /\s/.test(nextCh)) && !/\b(e\.g|i\.e|No|vs)\.$/i.test(buf)) ||
        (ch === ':' && nextCh === '' );
      if (end && !/[”"’')）]/.test(nextCh)) { out.push(buf); buf = ''; }
    }
    if (buf.trim()) out.push(buf);
    // Tiny fragments (like "B.") are joined to the next sentence (or the previous one at the end).
    var merged = [];
    var carry = '';
    out.forEach(function (sentence) {
      var tx = sentence.trim();
      if (!tx) return;
      if (tx.replace(/[\s\p{P}]/gu, '').length < 3) { carry += tx + ' '; return; }
      merged.push(carry + tx);
      carry = '';
    });
    if (carry.trim()) {
      if (merged.length) merged[merged.length - 1] += ' ' + carry.trim();
      else merged.push(carry.trim());
    }
    return merged;
  }

  /** Visible text of an element, with the high-octave dot and hidden bits handled. */
  function readableText(el) {
    var clone = el.cloneNode(true);
    clone.querySelectorAll('.hd').forEach(function (s) { s.textContent = s.textContent + '\u0307'; });
    clone.querySelectorAll('.zh-term, .tag-skip, [aria-hidden="true"], .narrate-ctl').forEach(function (s) { s.remove(); });
    clone.querySelectorAll('li').forEach(function (li) { li.appendChild(document.createTextNode('. ')); });
    return clone.textContent.replace(/\s+/g, ' ').trim();
  }

  function blocksFrom(elements) {
    var out = [];
    elements.forEach(function (el) {
      if (!el) return;
      if (el.matches && el.matches('.rich')) {
        el.querySelectorAll(':scope > p, :scope > ul > li').forEach(function (b) { out.push({ el: b, text: readableText(b) }); });
      } else {
        out.push({ el: el, text: readableText(el) });
      }
    });
    return out.filter(function (b) { return b.text; });
  }

  /* ------------------------------------------------------------------ */
  /* Playback                                                             */
  /* ------------------------------------------------------------------ */

  function setState(s) {
    state = s;
    events.emit('state', s);
  }

  function highlight(el) {
    document.querySelectorAll('.reading').forEach(function (e) { if (e !== el) e.classList.remove('reading'); });
    if (el) el.classList.add('reading');
  }

  function speakCurrent(delay) {
    clearTimeout(timer);
    var my = ++run;
    // Speak synchronously when possible: iOS Safari only allows the first
    // utterance inside the click handler itself.
    if (!delay) doSpeak(my);
    else timer = setTimeout(function () { doSpeak(my); }, delay);
  }

  function doSpeak(my) {
    {
      if (my !== run) return;
      if (idx >= chunks.length) { finish(); return; }
      var c = chunks[idx];
      highlight(c.el);
      events.emit('chunk', { index: idx, total: chunks.length, chunk: c });
      var u = new SpeechSynthesisUtterance(c.text);
      u.lang = LANG_TAG[lang] || lang;
      var v = pickVoice(lang);
      if (v) u.voice = v;
      else if (voices().length && !warnedNoVoice[lang]) {
        warnedNoVoice[lang] = true;
        util.toast(MT.t('ui.noVoice'));
      }
      u.rate = lang === 'zh' ? 1 : 0.98;
      u.pitch = 1;
      u.onend = function () {
        if (my !== run) return;
        idx++;
        speakCurrent(0);
      };
      u.onerror = function (e) {
        if (my !== run) return;
        if (e && (e.error === 'interrupted' || e.error === 'canceled')) return;
        if (e && e.error === 'not-allowed') { stop(); util.toast(MT.t('ui.voiceBlocked')); return; }
        idx++;
        speakCurrent(0);
      };
      keep.push(u);
      if (keep.length > 20) keep.shift();
      synth.speak(u);
    }
  }


  function finish() {
    run++;
    highlight(null);
    chunks = [];
    idx = 0;
    setState('idle');          // session stays on: the next slide is read automatically
    events.emit('finish');
  }

  function cancelSpeech() {
    run++;
    clearTimeout(timer);
    try { synth.cancel(); } catch (e) { /* ignore */ }
  }

  /** Start reading. blocks: [{ el, text }] */
  function read(blocks, opts) {
    if (!supported) return;
    opts = opts || {};
    var busy = synth.speaking || synth.pending;
    cancelSpeech();
    lang = opts.lang || (MT.i18n && MT.i18n.lang) || 'en';
    chunks = [];
    blocks.forEach(function (b) {
      sentences(b.text).forEach(function (sentence) {
        var said = speakable(sentence, lang);
        if (said) chunks.push({ el: b.el, text: said });
      });
    });
    idx = 0;
    if (!chunks.length) { setState('idle'); return; }
    if (MT.audio && MT.audio.muted) MT.audio.setMuted(false); // explicit request to hear something
    session = true;
    setState('playing');
    speakCurrent(busy ? 90 : 0);
  }

  function pause() {
    if (state !== 'playing') return;
    cancelSpeech();
    session = false;
    setState('paused');
  }

  function resume() {
    if (state !== 'paused') return;
    if (MT.audio && MT.audio.muted) MT.audio.setMuted(false);
    session = true;
    setState('playing');
    speakCurrent(0);
  }

  function restart() {
    if (!chunks.length) return;
    var busy = synth.speaking || synth.pending;
    cancelSpeech();
    idx = 0;
    session = true;
    setState('playing');
    speakCurrent(busy ? 90 : 0);
  }

  /** Stop speaking. keepSession: keep auto-reading the next slide (used on navigation). */
  function stop(o) {
    var keepSession = !!(o && o.keepSession) && state === 'playing';
    cancelSpeech();
    highlight(null);
    chunks = [];
    idx = 0;
    if (!keepSession) session = false;
    if (state !== 'idle') setState('idle');
  }

  if (supported) {
    // Leaving the tab pauses (so it can be resumed); muting stops.
    document.addEventListener('visibilitychange', function () { if (document.hidden) pause(); });
    window.addEventListener('pagehide', function () { stop(); });
    if (MT.audio && MT.audio.onMute) MT.audio.onMute(function (m) { if (m) stop(); });
  }

  /* ------------------------------------------------------------------ */
  /* Controls                                                             */
  /* ------------------------------------------------------------------ */

  /**
   * Button group: [🔊 Read aloud] or [⏸ Pause | ▶ Resume] [↻] [■].
   * getBlocks() is called when reading starts so it always uses the current DOM.
   */
  function controls(getBlocks) {
    if (!supported) return { el: h('span', { class: 'hidden' }), destroy: function () {} };
    var t = MT.t;
    var mine = false; // is this control group the one currently reading?
    var main = h('button', { type: 'button', class: 'narrate-btn main' });
    var restartBtn = h('button', { type: 'button', class: 'narrate-btn icon', title: t('ui.restartReading'), 'aria-label': t('ui.restartReading') }, '↻');
    var stopBtn = h('button', { type: 'button', class: 'narrate-btn icon', title: t('ui.stopReading'), 'aria-label': t('ui.stopReading') }, '■');
    var el = h('div', { class: 'narrate-ctl', role: 'group', 'aria-label': t('ui.readAloud') }, main, restartBtn, stopBtn);

    function paint() {
      var s = mine ? state : 'idle';
      el.setAttribute('data-state', s);
      util.clear(main);
      if (s === 'playing') {
        main.appendChild(h('span', { class: 'eq', 'aria-hidden': 'true' }, h('i'), h('i'), h('i')));
        main.appendChild(h('span', { class: 'lbl' }, t('ui.pauseReading')));
        main.setAttribute('aria-label', t('ui.pauseReading'));
      } else if (s === 'paused') {
        main.appendChild(h('span', { class: 'ico', 'aria-hidden': 'true' }, '▶'));
        main.appendChild(h('span', { class: 'lbl' }, t('ui.resumeReading')));
        main.setAttribute('aria-label', t('ui.resumeReading'));
      } else {
        main.appendChild(h('span', { class: 'ico', 'aria-hidden': 'true' }, '🔊'));
        main.appendChild(h('span', { class: 'lbl' }, t('ui.readAloud')));
        main.setAttribute('aria-label', t('ui.readAloud'));
      }
      main.setAttribute('aria-pressed', String(s === 'playing'));
      restartBtn.classList.toggle('hidden', s === 'idle');
      stopBtn.classList.toggle('hidden', s === 'idle');
    }

    function start() {
      mine = true;
      read(getBlocks(), { lang: MT.i18n.lang });
    }
    main.addEventListener('click', function () {
      var s = mine ? state : 'idle';
      if (s === 'playing') pause();
      else if (s === 'paused') resume();
      else start();
    });
    restartBtn.addEventListener('click', function () { if (mine) restart(); });
    stopBtn.addEventListener('click', function () { if (mine) stop(); });

    var off = events.on('state', function (s) {
      if (s === 'idle' && !session) mine = false;
      paint();
    });
    paint();
    return {
      el: el,
      /** Start automatically if the learner is in read-aloud mode. */
      autoStart: function () { if (session) start(); },
      /** Read some other blocks through this control group (e.g. a quiz explanation). */
      say: function (blocks) { mine = true; read(blocks, { lang: MT.i18n.lang }); },
      destroy: function () { off(); if (mine && state !== 'idle') stop({ keepSession: true }); mine = false; }
    };
  }

  MT.narrator = {
    supported: supported,
    read: read, pause: pause, resume: resume, restart: restart, stop: stop,
    controls: controls, blocksFrom: blocksFrom, textOf: readableText,
    speakable: speakable, sentences: sentences, pickVoice: pickVoice,
    get state() { return state; },
    get session() { return session; },
    on: function (name, fn) { return events.on(name, fn); }
  };
})();
