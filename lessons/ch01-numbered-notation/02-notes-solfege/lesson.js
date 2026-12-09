/*
 * Lesson 1.2 — Notes & Solfège (音符与唱名)
 *
 * 9 slides + a 10-question quiz. All text lives in i18n.<lang>.js under
 * "l1_2."; this file only contains structure and interactions.
 */
(function () {
  'use strict';
  var MT = window.MT;
  var util = MT.util;
  var h = util.h;
  var W = MT.W;
  var J = MT.Jianpu;
  var A = MT.audio;
  var t = MT.t;
  var K = 'l1_2';

  var COLORS = ['#e4572e', '#ef8a17', '#e0a800', '#1e9e5a', '#0ea5e9', '#2f80ed', '#8e5cd9'];
  var SCALE = [[1, 0], [2, 0], [3, 0], [4, 0], [5, 0], [6, 0], [7, 0], [1, 1]];
  var SEMI = [0, 2, 4, 5, 7, 9, 11, 12];
  var SCALE_MUSIC = "1 2 3 4 | 5 6 7 1' |]";

  /* ------------------------------------------------------------------ */
  /* helpers                                                              */
  /* ------------------------------------------------------------------ */

  function tk(key, params) { return t(K + '.' + key, params); }
  function solf() { return tk('solfege'); }
  function midiOf(d, oct) { return A.degreeToMidi(d, oct || 0, 'C'); }

  /** "1 3 5 1'" -> [{d, oct}] (0 = rest) */
  function parseToks(str) {
    return String(str).trim().split(/\s+/).map(function (s) {
      return {
        d: +s.charAt(0),
        oct: (s.match(/'/g) || []).length - (s.match(/,/g) || []).length,
        raw: s
      };
    });
  }

  /** "1" / "1̇" for use in sentences. */
  function numText(d, oct) { return String(d) + (oct > 0 ? '\u0307' : ''); }
  function nameText(d, oct) {
    return numText(d, oct) + ' (' + solf()[d - 1] + ')';
  }

  function scoreOf(music, extra) {
    return Object.assign({ key: 'C', time: [4, 4], music: music, playBpm: 100 }, extra || {});
  }

  /** Play tokens one after another; onEvent receives {idx}. */
  function playToks(toks, o) {
    o = o || {};
    var dur = o.dur || 1;
    var list = toks.map(function (x, i) {
      return { t: i * dur, d: dur, midi: x.d ? midiOf(x.d, x.oct) : null, idx: i };
    });
    return A.play(list, { bpm: o.bpm || 100, onEvent: o.onEvent, onEnd: o.onEnd, totalBeats: toks.length * dur });
  }

  function feedback(el, kind, text) {
    el.className = 'feedback-line' + (kind ? ' ' + kind : '');
    el.innerHTML = util.richInline(text);
  }

  function flash(el, cls, ms) {
    el.classList.remove(cls);
    void el.offsetWidth;
    el.classList.add(cls);
    setTimeout(function () { el.classList.remove(cls); }, ms || 260);
  }

  function stair(d, oct, height, sub) {
    return h('button', {
      type: 'button', class: 'stair' + (oct > 0 ? ' high' : ''),
      'aria-label': numText(d, oct) + ' — ' + sub,
      style: { '--h': height + 'px', background: COLORS[d - 1] }
    }, h('b', null, oct > 0 ? h('i', { class: 'hdot' }) : null, String(d)), h('span', null, sub));
  }

  /** Solfège lyrics for a melody string. */
  function solfLyrics(music) {
    var names = solf();
    var out = [];
    J.parse(music).bars.forEach(function (b) {
      b.tokens.forEach(function (x) { if (x.type === 'note') out.push(names[x.degree - 1]); });
    });
    return out;
  }

  /* ------------------------------------------------------------------ */
  /* slides                                                               */
  /* ------------------------------------------------------------------ */

  var slides = [];

  /* 1 — Seven notes, seven names ---------------------------------------- */
  slides.push({
    id: 'intro', part: 'note',
    mount: function (stage, L) {
      var st = L.state;
      st.mode = st.mode || 'solfege';
      var panel = h('div', { class: 'panel paper' });
      var host = h('div', { class: 'score-host' });
      var tools = h('div', { class: 'panel-tools' });
      panel.appendChild(host);
      panel.appendChild(tools);
      stage.appendChild(panel);
      var sc = null;

      function render(animate) {
        util.clear(host);
        var over = st.mode === 'solfege' ? { lyrics: solfLyrics(MT.songs.twinkle.music) } : {};
        sc = J.render(host, MT.song('twinkle', over), { animate: animate });
      }
      render(true);

      var player = W.playToggle({
        label: tk('slides.intro.sing'), className: 'btn-primary', icon: '🎤',
        start: function (done) { return W.playScore(sc, { onEnd: done }); }
      });
      var seg = W.segmented([
        { value: 'solfege', label: tk('slides.intro.modeSolfege') },
        { value: 'words', label: tk('slides.intro.modeWords') }
      ], st.mode, function (v) {
        st.mode = v;
        player.stop();
        render(false);
      });
      tools.appendChild(player.el);
      tools.appendChild(seg.el);
      return {
        onTerm: function (part, on) {
          if (on) sc.focus([part], { pulse: false }); else sc.clearFocus();
        }
      };
    }
  });

  /* 2 — The scale: a staircase ------------------------------------------- */
  slides.push({
    id: 'scale', part: 'note',
    mount: function (stage, L) {
      var names = solf();
      var stairsEl = h('div', { class: 'stairs' });
      var btns = [];
      stage.appendChild(h('div', { class: 'panel' }, stairsEl));
      var sp = W.scorePanel(stage, scoreOf(SCALE_MUSIC, { lyrics: names.concat([names[0]]) }), { header: false });
      var sc = sp.sc;

      function light(i) {
        flash(btns[i], 'down', 280);
        sc.setActive(i);
      }
      SCALE.forEach(function (dd, i) {
        var b = stair(dd[0], dd[1], 54 + i * 20, dd[1] ? tk('slides.scale.highDo') : names[dd[0] - 1]);
        b.addEventListener('click', function () { A.note(midiOf(dd[0], dd[1]), 0.8); light(i); });
        stairsEl.appendChild(b);
        btns.push(b);
      });
      sc.onPartClick(function (part, el) {
        if (part !== 'note' || !el) return;
        var i = +el.getAttribute('data-i');
        A.note(midiOf(SCALE[i][0], SCALE[i][1]), 0.8);
        light(i);
      });

      function run(order, done) {
        var list = order.map(function (i, k) {
          return { t: k * 0.5, d: 0.5, midi: midiOf(SCALE[i][0], SCALE[i][1]), idx: i };
        });
        return A.play(list, {
          bpm: 92,
          onEvent: function (ev) { light(ev.idx); },
          onEnd: function (r) { sc.setActive(-1); done(r); }
        });
      }
      var up = W.playToggle({
        label: tk('slides.scale.up'), className: 'btn-primary', icon: '↗',
        start: function (done) { return run([0, 1, 2, 3, 4, 5, 6, 7], done); }
      });
      var down = W.playToggle({
        label: tk('slides.scale.down'), icon: '↘',
        start: function (done) { return run([7, 6, 5, 4, 3, 2, 1, 0], done); }
      });
      sp.tools.appendChild(up.el);
      sp.tools.appendChild(down.el);
      return {
        onTerm: function (part, on) {
          if (on) sc.focus([part], { pulse: false }); else sc.clearFocus();
        }
      };
    }
  });

  /* 3 — Number ↔ name + drill --------------------------------------------- */
  slides.push({
    id: 'names', part: 'key',
    mount: function (stage, L) {
      var st = L.state;
      st.streak = st.streak || 0;
      st.best = st.best || 0;
      var names = solf();

      // Reference cards
      var grid = h('div', { class: 'pitch-grid' });
      var cols = [];
      for (var d = 1; d <= 7; d++) {
        (function (deg) {
          var col = h('button', { type: 'button', class: 'pitch-col', 'aria-label': deg + ' ' + names[deg - 1] },
            h('span', { class: 'num' }, String(deg)),
            h('span', { class: 'sol' }, names[deg - 1]));
          col.addEventListener('click', function () {
            A.note(midiOf(deg), 0.7);
            cols.forEach(function (c) { c.classList.toggle('on', c === col); });
          });
          cols.push(col);
          grid.appendChild(col);
        })(d);
      }
      stage.appendChild(h('div', { class: 'panel' }, grid));

      // Drill
      var target = 0;
      var numEl = h('div', { class: 'drill-num', 'aria-live': 'polite' });
      var hear = W.button('', function () { if (target) A.note(midiOf(target), 0.7); }, 'btn-ghost btn-sm', '🔊');
      hear.setAttribute('aria-label', t('ui.listen'));
      var streakEl = h('span', { class: 'streak' });
      var bestEl = h('span', { class: 'streak muted' });
      var fb = h('div', { class: 'feedback-line', role: 'status' });
      var opts = h('div', { class: 'drill-opts' });
      var nameBtns = names.map(function (n, i) {
        var b = h('button', { type: 'button', class: 'opt' }, n);
        b.addEventListener('click', function () { answer(i + 1, b); });
        opts.appendChild(b);
        return b;
      });

      function paint() {
        streakEl.textContent = tk('slides.names.streak', { n: st.streak });
        bestEl.textContent = tk('slides.names.best', { n: st.best });
      }
      function next() {
        var n;
        do { n = 1 + Math.floor(Math.random() * 7); } while (n === target);
        target = n;
        numEl.textContent = String(target);
        flash(numEl, 'pop', 300);
        nameBtns.forEach(function (b) { b.classList.remove('right', 'wrong'); b.disabled = false; });
      }
      function answer(deg, b) {
        if (deg === target) {
          b.classList.add('right');
          nameBtns.forEach(function (x) { x.disabled = true; });
          A.note(midiOf(target), 0.6);
          st.streak++;
          st.best = Math.max(st.best, st.streak);
          if (st.streak === 7) { feedback(fb, 'ok', tk('slides.names.perfect')); A.sfx('done'); util.confetti(); }
          else fb.textContent = '';
          L.dispose.timeout(next, 650);
        } else {
          flash(b, 'wrong', 420);
          A.sfx('wrong');
          st.streak = 0;
          feedback(fb, 'bad', tk('slides.names.wrong', { n: target, name: names[target - 1] }));
        }
        paint();
      }

      stage.appendChild(h('div', { class: 'panel' },
        h('h4', null, '⚡ ' + tk('slides.names.drillTitle')),
        h('div', { class: 'drill' },
          h('div', { class: 'muted small' }, tk('slides.names.drillPrompt')),
          h('div', { class: 'row center' }, numEl, hear),
          opts,
          h('div', { class: 'row center' }, streakEl, bestEl),
          fb)));
      paint();
      next();
      return {};
    }
  });

  /* 4 — Meet the piano keyboard -------------------------------------------- */
  var LETTER_OF = { 0: 'C', 2: 'D', 4: 'E', 5: 'F', 7: 'G', 9: 'A', 11: 'B' };
  var BLACK_NAME = { 1: 'C♯ / D♭', 3: 'D♯ / E♭', 6: 'F♯ / G♭', 8: 'G♯ / A♭', 10: 'A♯ / B♭' };
  var KB_FROM = 60;
  var KB_OCT = 2;

  function kbKeys(test) {
    var out = [];
    for (var m = KB_FROM; m < KB_FROM + 12 * KB_OCT; m++) { if (test(m % 12, m)) out.push(m); }
    return out;
  }

  slides.push({
    id: 'keyboard', part: 'key',
    mount: function (stage, L) {
      var st = L.state;
      st.mode = st.mode || 'tour';
      st.kbStreak = st.kbStreak || 0;
      st.kbBest = st.kbBest || 0;
      var captions = tk('slides.keyboard.steps');

      var whites = kbKeys(function (pc) { return LETTER_OF[pc] !== undefined; });
      var blacks = kbKeys(function (pc) { return LETTER_OF[pc] === undefined; });
      var group2 = kbKeys(function (pc) { return pc === 1 || pc === 3; });
      var group3 = kbKeys(function (pc) { return pc === 6 || pc === 8 || pc === 10; });
      var cKeys = kbKeys(function (pc) { return pc === 0; });
      var fKeys = kbKeys(function (pc) { return pc === 5; });
      var octave = kbKeys(function (pc, m) { return m >= 60 && m <= 72; });

      // Each tour step: highlights (hl = strong, hl2 = soft) + optional sound.
      var STEPS = [
        { hl: [[blacks, 'hl'], [whites, 'hl2']] },
        { hl: [[group2, 'hl']], notes: [61, 63] },
        { hl: [[group3, 'hl']], notes: [66, 68, 70] },
        { hl: [[cKeys, 'hl'], [group2, 'hl2']], notes: [60, 72] },
        { letters: [60, 62, 64, 65, 67, 69, 71, 72], dur: 4800 },
        { hl: [[fKeys, 'hl'], [group3, 'hl2']], notes: [65, 77] },
        { hl: [[octave, 'hl2'], [[60, 72], 'hl']], notes: [60, 72], dur: 3800 },
        { hl: [[[64, 65, 71, 72, 76, 77], 'hl']], notes: [64, 65, 71, 72], dur: 4600 }
      ];

      var panel = h('div', { class: 'panel' });
      stage.appendChild(panel);
      var pn = W.piano({ from: KB_FROM, octaves: KB_OCT, onKey: onKey });
      pn.el.classList.add('big-names');

      /* ---- explore (guided tour) ---- */
      var caption = h('div', { class: 'kb-caption', 'aria-live': 'polite' });
      var pressed = h('div', { class: 'feedback-line' });
      var tour = W.tour({
        count: STEPS.length,
        start: st.kbIdx !== undefined ? st.kbIdx : -1,
        duration: function (i) { return STEPS[i].dur || 3200; },
        show: function (i) { st.kbIdx = i; showStep(i, false); }
      });
      var tourBox = h('div', { class: 'kb-box' }, caption, tour.el);

      /* ---- find-the-key game ---- */
      var target = null;
      var waiting = false;
      var targetEl = h('div', { class: 'drill-num kb-target' });
      var streakEl = h('span', { class: 'streak' });
      var fb = h('div', { class: 'feedback-line', role: 'status' });
      var findBox = h('div', { class: 'kb-box' },
        h('div', { class: 'row center' },
          h('span', { class: 'muted' }, tk('slides.keyboard.findPrompt')), targetEl),
        h('div', { class: 'row center' }, streakEl),
        fb);

      var modeSeg = W.segmented([
        { value: 'tour', label: '🎹 ' + tk('slides.keyboard.modeTour') },
        { value: 'find', label: '🎯 ' + tk('slides.keyboard.modeFind') }
      ], st.mode, setMode);

      panel.appendChild(h('div', { class: 'row center', style: { marginBottom: '12px' } }, modeSeg.el));
      panel.appendChild(tourBox);
      panel.appendChild(findBox);
      panel.appendChild(pn.el);
      panel.appendChild(pressed);

      function mark(list, cls) { list.forEach(function (m) { if (pn.keys[m]) pn.keys[m].classList.add(cls); }); }
      function clearMarks() {
        Object.keys(pn.keys).forEach(function (m) { pn.keys[m].classList.remove('hl', 'hl2', 'right', 'wrong'); });
        pn.el.querySelectorAll('.lbl.name.show').forEach(function (e) { e.classList.remove('show'); });
        pn.el.classList.remove('hide-names');
      }
      function playNotes(list, gap, onEach) {
        return A.play(list.map(function (m, k) { return { t: k * gap, d: gap, midi: m }; }), {
          bpm: 100, onEvent: function (ev) { pn.press(ev.midi, 320); if (onEach) onEach(ev.midi); }
        });
      }

      function showStep(i, silent) {
        A.stop();
        clearMarks();
        pressed.textContent = '';
        caption.innerHTML = '<span class="kb-step">' + (i + 1) + '</span><span class="kb-text">' + util.richInline(captions[i]) + '</span>';
        var s = STEPS[i];
        (s.hl || []).forEach(function (pair) { mark(pair[0], pair[1]); });
        if (s.letters) {
          // Reveal the letter names one by one, with sound.
          pn.el.classList.add('hide-names');
          if (silent) {
            s.letters.forEach(function (m) { pn.keys[m].classList.add('hl'); pn.keys[m].querySelector('.lbl.name').classList.add('show'); });
          } else {
            playNotes(s.letters, 0.6, function (m) {
              pn.keys[m].classList.add('hl');
              pn.keys[m].querySelector('.lbl.name').classList.add('show');
            });
          }
        } else if (s.notes && !silent) {
          playNotes(s.notes, 0.7);
        }
      }

      function paintStreak() {
        streakEl.textContent = tk('slides.names.streak', { n: st.kbStreak }) + '  ·  ' + tk('slides.names.best', { n: st.kbBest });
      }
      function newTarget() {
        var n;
        do { n = 'CDEFGAB'.charAt(Math.floor(Math.random() * 7)); } while (n === target);
        target = n;
        targetEl.textContent = n;
        targetEl.setAttribute('data-target', n);
        flash(targetEl, 'pop', 300);
        waiting = false;
      }
      function flashKey(m, cls, showName) {
        var k = pn.keys[m];
        var lbl = showName ? k.querySelector('.lbl.name') : null;
        k.classList.add(cls);
        if (lbl) lbl.classList.add('show');
        setTimeout(function () { k.classList.remove(cls); if (lbl) lbl.classList.remove('show'); }, 900);
      }

      function onKey(m) {
        var pc = m % 12;
        var letter = LETTER_OF[pc];
        if (st.mode !== 'find') {
          feedback(pressed, '', letter
            ? tk('slides.keyboard.pressedWhite', { name: letter })
            : tk('slides.keyboard.pressedBlack', { name: BLACK_NAME[pc] }));
          return;
        }
        if (waiting || !target) return;
        if (letter === target) {
          waiting = true;
          flashKey(m, 'right', true);
          st.kbStreak++;
          st.kbBest = Math.max(st.kbBest, st.kbStreak);
          if (st.kbStreak === 7) {
            feedback(fb, 'ok', tk('slides.keyboard.perfect'));
            A.sfx('done');
            util.confetti();
          } else {
            feedback(fb, 'ok', tk('slides.keyboard.right', { name: letter }));
          }
          L.dispose.timeout(newTarget, 750);
        } else {
          flashKey(m, 'wrong', !!letter);
          st.kbStreak = 0;
          A.sfx('wrong');
          feedback(fb, 'bad', letter ? tk('slides.keyboard.wrong', { name: letter }) : tk('slides.keyboard.wrongBlack'));
        }
        paintStreak();
      }

      function setMode(m) {
        st.mode = m;
        tour.stop();
        A.stop();
        clearMarks();
        pressed.textContent = '';
        tourBox.classList.toggle('hidden', m !== 'tour');
        findBox.classList.toggle('hidden', m !== 'find');
        if (m === 'find') {
          pn.el.classList.add('hide-names');
          fb.textContent = '';
          newTarget();
        } else if (tour.index >= 0) {
          showStep(tour.index, true);
        } else {
          caption.innerHTML = '<span class="kb-text">' + util.richInline(tk('slides.keyboard.intro')) + '</span>';
        }
      }

      paintStreak();
      setMode(st.mode);
      L.dispose.add(tour.stop);
      if (!st.toured && st.mode === 'tour') {
        st.toured = true;
        L.dispose.timeout(tour.start, 900);
      }
      return {};
    }
  });

  /* 5 — Whole steps & half steps ------------------------------------------ */
  slides.push({
    id: 'steps', part: 'barline',
    mount: function (stage, L) {
      var names = solf();
      var stairsEl = h('div', { class: 'stairs' });
      var btns = [];
      SCALE.forEach(function (dd, i) {
        var b = stair(dd[0], dd[1], 54 + SEMI[i] * 12, dd[1] ? tk('slides.scale.highDo') : names[dd[0] - 1]);
        b.addEventListener('click', function () { A.note(midiOf(dd[0], dd[1]), 0.8); flash(b, 'down'); pn.press(midiOf(dd[0], dd[1]), 300); });
        stairsEl.appendChild(b);
        btns.push(b);
      });

      var pn = W.piano({ from: 60, octaves: 2 });
      var labels = {};
      SCALE.forEach(function (dd) { labels[midiOf(dd[0], dd[1])] = { text: String(dd[0]), high: dd[1] > 0, tonic: dd[0] === 1 }; });
      pn.mark(labels);

      var fb = h('div', { class: 'feedback-line', role: 'status', style: { textAlign: 'center' } });
      var pairRow = h('div', { class: 'pair-row' });
      var chips = [];
      for (var i = 0; i < 7; i++) {
        (function (i) {
          var half = SEMI[i + 1] - SEMI[i] === 1;
          var a = SCALE[i], b = SCALE[i + 1];
          var c = h('button', { type: 'button', class: 'chip pair-chip' + (half ? ' half' : '') },
            h('span', { class: 'pair-nums', html: util.richInline(numText(a[0], a[1]) + ' → ' + numText(b[0], b[1])) }),
            h('span', { class: 'tag' }, tk(half ? 'slides.steps.half' : 'slides.steps.whole')));
          c.addEventListener('click', function () { showPair(i); });
          chips.push(c);
          pairRow.appendChild(c);
        })(i);
      }

      var handle = null;
      function showPair(i) {
        var half = SEMI[i + 1] - SEMI[i] === 1;
        var a = SCALE[i], b = SCALE[i + 1];
        btns.forEach(function (x, k) { x.classList.toggle('pair', k === i || k === i + 1); });
        chips.forEach(function (x, k) { x.classList.toggle('is-on', k === i); });
        feedback(fb, half ? 'ok' : '', tk(half ? 'slides.steps.halfFb' : 'slides.steps.wholeFb', {
          a: nameText(a[0], a[1]), b: nameText(b[0], b[1]),
          la: 'CDEFGAB'.charAt(a[0] - 1), lb: 'CDEFGAB'.charAt(b[0] - 1)
        }));
        if (handle) handle.stop();
        var list = [
          { t: 0, d: 0.9, midi: midiOf(a[0], a[1]), idx: i },
          { t: 1, d: 0.9, midi: midiOf(b[0], b[1]), idx: i + 1 }
        ];
        handle = A.play(list, {
          bpm: 90,
          onEvent: function (ev) { flash(btns[ev.idx], 'down', 300); pn.press(ev.midi, 600); },
          onEnd: function () { handle = null; }
        });
      }

      var scaleBtn = W.playToggle({
        label: tk('slides.steps.playScale'),
        start: function (done) {
          var list = SCALE.map(function (dd, k) { return { t: k * 0.6, d: 0.6, midi: midiOf(dd[0], dd[1]), idx: k }; });
          return A.play(list, {
            bpm: 92,
            onEvent: function (ev) { flash(btns[ev.idx], 'down', 300); pn.press(ev.midi, 300); },
            onEnd: done
          });
        }
      });

      stage.appendChild(h('div', { class: 'panel' }, stairsEl, pairRow, fb));
      stage.appendChild(h('div', { class: 'panel' }, pn.el, h('div', { class: 'row center', style: { marginTop: '12px' } }, scaleBtn.el)));
      L.dispose.add(function () { if (handle) handle.stop(); });
      return {};
    }
  });

  /* 5 — Do feels like home ------------------------------------------------- */
  var HOME_MUSIC = '3 3 4 5 | 5 4 3 2 | 1 1 2 3 | 3. 2_ X - |]';
  var ENDINGS = [1, 2, 3, 5];

  slides.push({
    id: 'home', part: 'final',
    mount: function (stage, L) {
      var st = L.state;
      st.end = st.end || 2;
      var names = solf();
      var panel = h('div', { class: 'panel paper' });
      var host = h('div', { class: 'score-host' });
      var tools = h('div', { class: 'panel-tools' });
      var fb = h('div', { class: 'feedback-line', role: 'status' });
      panel.appendChild(host);
      panel.appendChild(tools);
      panel.appendChild(fb);
      stage.appendChild(panel);
      var sc = null;

      function render() {
        util.clear(host);
        var music = HOME_MUSIC.replace('X', String(st.end));
        sc = J.render(host, scoreOf(music, { playBpm: 120, lyrics: solfLyrics(music) }), { header: false });
        var notes = sc.parts('note');
        if (notes.length) notes[notes.length - 1].classList.add('is-focus');
      }
      render();

      var player = W.playToggle({
        label: tk('slides.home.play'), className: 'btn-primary',
        start: function (done) {
          fb.textContent = '';
          return W.playScore(sc, {
            onEnd: function (r) {
              if (!r.stopped) feedback(fb, st.end === 1 ? 'ok' : '', tk('slides.home.feel.' + st.end));
              done(r);
            }
          });
        }
      });
      var seg = W.segmented(ENDINGS.map(function (e) {
        return { value: e, label: e + ' ' + names[e - 1] };
      }), st.end, function (v) {
        st.end = v;
        player.stop();
        render();
        fb.textContent = '';
        player.el.click();
      }, { pc: 'var(--c-note)' });

      tools.appendChild(player.el);
      tools.appendChild(h('span', { class: 'muted small' }, tk('slides.home.endingLabel')));
      tools.appendChild(seg.el);
      return {};
    }
  });

  /* 6 — Up, down or the same? ---------------------------------------------- */
  var CONTOURS = {
    up: ['1 2 3', '3 4 5', '5 6 7', '1 3 5', '2 3 4', '4 5 6'],
    down: ['3 2 1', '5 4 3', '7 6 5', '5 3 1', '6 5 4', '4 3 2'],
    same: ['1 1 1', '3 3 3', '5 5 5', '2 2 2', '6 6 6']
  };
  var ARROWS = { up: '↗', down: '↘', same: '→' };

  slides.push({
    id: 'contour', part: 'tempo',
    mount: function (stage, L) {
      var st = L.state;
      st.cstreak = st.cstreak || 0;
      var current = null;
      var handle = null;

      function playPattern(p, done) {
        if (handle) handle.stop();
        handle = playToks(parseToks(p), { bpm: 110, onEnd: function (r) { handle = null; if (done) done(r); } });
        return handle;
      }

      var cards = h('div', { class: 'contour-cards' });
      [['up', '1 2 3'], ['down', '3 2 1'], ['same', '3 3 3']].forEach(function (c) {
        var b = h('button', { type: 'button', class: 'contour-card' },
          h('span', { class: 'arrow', 'aria-hidden': 'true' }, ARROWS[c[0]]),
          h('span', { class: 'pat' }, c[1]),
          h('span', { class: 'lab' }, tk('slides.contour.' + c[0])));
        b.addEventListener('click', function () { playPattern(c[1]); });
        cards.appendChild(b);
      });
      stage.appendChild(h('div', { class: 'panel' }, cards));

      var fb = h('div', { class: 'feedback-line', role: 'status' });
      var streakEl = h('span', { class: 'streak' });
      var answerRow = h('div', { class: 'opts contour-answers' });
      var ansBtns = {};
      ['up', 'down', 'same'].forEach(function (k) {
        var b = h('button', { type: 'button', class: 'opt' }, ARROWS[k] + '  ' + tk('slides.contour.' + k));
        b.addEventListener('click', function () { answer(k, b); });
        ansBtns[k] = b;
        answerRow.appendChild(b);
      });

      function paint() { streakEl.textContent = tk('slides.contour.streak', { n: st.cstreak }); }
      function newMelody() {
        var kinds = ['up', 'down', 'same'];
        var kind = kinds[Math.floor(Math.random() * 3)];
        var pool = CONTOURS[kind];
        var p;
        do { p = pool[Math.floor(Math.random() * pool.length)]; } while (current && p === current.pattern && pool.length > 1);
        current = { kind: kind, pattern: p, answered: false };
        Object.keys(ansBtns).forEach(function (k) { ansBtns[k].classList.remove('right', 'wrong'); ansBtns[k].disabled = false; });
        fb.textContent = '';
        playPattern(p);
      }
      function answer(k, b) {
        if (!current) { feedback(fb, 'bad', tk('slides.contour.pickFirst')); return; }
        if (current.answered) return;
        current.answered = true;
        Object.keys(ansBtns).forEach(function (x) { ansBtns[x].disabled = true; });
        if (k === current.kind) {
          b.classList.add('right');
          st.cstreak++;
          A.sfx('correct');
          feedback(fb, 'ok', tk('slides.contour.right', { pattern: current.pattern }));
        } else {
          b.classList.add('wrong');
          ansBtns[current.kind].classList.add('right');
          st.cstreak = 0;
          A.sfx('wrong');
          feedback(fb, 'bad', tk('slides.contour.wrong', { kind: tk('slides.contour.' + current.kind), pattern: current.pattern }));
        }
        paint();
      }

      var newBtn = W.button(tk('slides.contour.newMelody'), newMelody, 'btn-primary', '🎲');
      var replayBtn = W.button(tk('slides.contour.replay'), function () { if (current) playPattern(current.pattern); else newMelody(); }, '', '↻');
      stage.appendChild(h('div', { class: 'panel' },
        h('h4', null, '🎧 ' + tk('slides.contour.gameTitle')),
        h('div', { class: 'row' }, newBtn, replayBtn, h('span', { class: 'spacer' }), streakEl),
        h('div', { style: { marginTop: '12px' } }, answerRow),
        fb));
      paint();
      L.dispose.add(function () { if (handle) handle.stop(); });
      return {};
    }
  });

  /* 7 — Compose your own melody --------------------------------------------- */
  var PAD = [['1', 1, 0], ['2', 2, 0], ['3', 3, 0], ['4', 4, 0], ['5', 5, 0], ['6', 6, 0], ['7', 7, 0], ["1'", 1, 1], ['0', 0, 0]];
  var MAX_NOTES = 8;

  function barsOf(toks) {
    var parts = [];
    for (var i = 0; i < toks.length; i += 4) {
      var slice = toks.slice(i, i + 4);
      var s = slice.join(' ');
      if (slice.length === 4) s += (toks.length === MAX_NOTES && i + 4 >= MAX_NOTES) ? ' |]' : ' |';
      parts.push(s);
    }
    return parts.join(' ');
  }

  slides.push({
    id: 'compose', part: 'lyrics',
    mount: function (stage, L) {
      var st = L.state;
      st.toks = st.toks || [];
      var names = solf();
      var panel = h('div', { class: 'panel paper' });
      var host = h('div', { class: 'score-host' });
      var tools = h('div', { class: 'panel-tools' });
      var fb = h('div', { class: 'feedback-line', role: 'status' });
      var countEl = h('span', { class: 'muted small' });
      panel.appendChild(host);
      panel.appendChild(tools);
      panel.appendChild(fb);
      var sc = null;
      var celebrated = false;

      function render() {
        util.clear(host);
        if (!st.toks.length) {
          sc = null;
          host.appendChild(h('div', { class: 'compose-empty' }, tk('slides.compose.empty')));
        } else {
          sc = J.render(host, scoreOf(barsOf(st.toks)), { header: false });
        }
        countEl.textContent = tk('slides.compose.count', { n: st.toks.length });
        var n = st.toks.length;
        if (n < MAX_NOTES) {
          feedback(fb, '', n ? tk('slides.compose.hint', { n: MAX_NOTES - n }) : '');
        } else {
          var last = st.toks[n - 1];
          var home = last === '1' || last === "1'";
          feedback(fb, home ? 'ok' : '', tk(home ? 'slides.compose.home' : 'slides.compose.notHome'));
          if (home && !celebrated) { celebrated = true; A.sfx('done'); }
          if (!home) celebrated = false;
        }
      }

      var pad = h('div', { class: 'pad' });
      PAD.forEach(function (p) {
        var rest = p[1] === 0;
        var b = h('button', {
          type: 'button', class: rest ? 'rest' : '',
          style: rest ? null : { background: COLORS[p[1] - 1] },
          'aria-label': rest ? tk('slides.compose.rest') : numText(p[1], p[2]) + ' ' + names[p[1] - 1]
        },
        h('b', null, p[2] ? h('i', { class: 'hdot' }) : null, rest ? '0' : String(p[1])),
        h('span', null, rest ? tk('slides.compose.rest') : names[p[1] - 1]));
        b.addEventListener('click', function () {
          if (st.toks.length >= MAX_NOTES) { util.toast(tk('slides.compose.full')); return; }
          if (!rest) A.note(midiOf(p[1], p[2]), 0.6);
          st.toks.push(p[0]);
          render();
        });
        pad.appendChild(b);
      });

      var player = W.playToggle({
        label: t('ui.play'), className: 'btn-primary',
        start: function (done) {
          if (!st.toks.length) { done({ stopped: true }); return { stop: function () {}, playing: false }; }
          // Map token index -> note index (rests don't count as notes).
          var map = [], ni = 0;
          st.toks.forEach(function (x) { map.push(x === '0' ? -1 : ni++); });
          return playToks(parseToks(st.toks.join(' ')), {
            bpm: 100,
            onEvent: function (ev) { if (sc) sc.setActive(map[ev.idx]); },
            onEnd: function (r) { if (sc) sc.setActive(-1); done(r); }
          });
        }
      });
      tools.appendChild(player.el);
      tools.appendChild(W.button(tk('slides.compose.undo'), function () { player.stop(); st.toks.pop(); render(); }, 'btn-sm', '⌫'));
      tools.appendChild(W.button(tk('slides.compose.clear'), function () { player.stop(); st.toks = []; render(); }, 'btn-ghost btn-sm', '↺'));
      tools.appendChild(h('span', { class: 'spacer' }));
      tools.appendChild(countEl);

      stage.appendChild(panel);
      stage.appendChild(h('div', { class: 'panel' }, pad));
      render();
      return {};
    }
  });

  /* 8 — Echo: which melody did you hear? ------------------------------------ */
  var ROUNDS = [
    ['1 2 3 4', '4 3 2 1', '1 3 2 4'],
    ['5 5 6 5', '5 5 4 5', '3 3 6 3'],
    ["1 3 5 1'", '1 3 5 3', '5 3 1 1']
  ];

  slides.push({
    id: 'echo', part: 'source',
    mount: function (stage, L) {
      var st = L.state;
      if (st.round === undefined) st.round = 0;
      st.score = st.score || 0;
      st.orders = st.orders || ROUNDS.map(function () { return util.shuffle([0, 1, 2]); });
      st.picked = st.picked || {};
      var box = h('div', { class: 'panel' });
      stage.appendChild(box);
      var handle = null;

      function play(music, done) {
        if (handle) handle.stop();
        handle = playToks(parseToks(music), { bpm: 100, onEnd: function (r) { handle = null; if (done) done(r); } });
        return handle;
      }

      function render() {
        util.clear(box);
        if (st.round >= ROUNDS.length) {
          box.appendChild(h('div', { class: 'echo-done' },
            h('div', { class: 'big-emoji', 'aria-hidden': 'true' }, st.score === ROUNDS.length ? '🏆' : '🎧'),
            h('p', { html: util.richInline(tk('slides.echo.result', { n: st.score, total: ROUNDS.length })) }),
            W.button(tk('slides.echo.again'), function () {
              st.round = 0; st.score = 0; st.picked = {};
              st.orders = ROUNDS.map(function () { return util.shuffle([0, 1, 2]); });
              render();
            }, 'btn-primary', '↻')));
          return;
        }
        var r = st.round;
        var set = ROUNDS[r];
        var fb = h('div', { class: 'feedback-line', role: 'status' });
        var player = W.playToggle({
          label: tk('slides.echo.play'), className: 'btn-primary', icon: '▶',
          start: function (done) { return play(set[0], done); }
        });
        var nextBtn = W.button(tk('slides.echo.next'), function () { st.round++; render(); }, 'btn-sm', '→');
        nextBtn.classList.add('hidden');
        var grid = h('div', { class: 'echo-opts' });
        var optBtns = [];
        st.orders[r].forEach(function (oi) {
          var b = h('button', { type: 'button', class: 'echo-opt', 'aria-label': set[oi] });
          J.render(b, scoreOf(set[oi] + ' |'), { header: false, compact: true, narrow: false, width: 250, barsPerLine: 1 });
          b.addEventListener('click', function () { pick(oi); });
          optBtns.push({ oi: oi, el: b });
          grid.appendChild(b);
        });

        function reveal() {
          var p = st.picked[r];
          optBtns.forEach(function (o) {
            o.el.disabled = true;
            if (o.oi === 0) o.el.classList.add('right');
            else if (o.oi === p) o.el.classList.add('wrong');
          });
          feedback(fb, p === 0 ? 'ok' : 'bad', tk(p === 0 ? 'slides.echo.right' : 'slides.echo.wrong'));
          nextBtn.classList.remove('hidden');
        }
        function pick(oi) {
          if (st.picked[r] !== undefined) return;
          st.picked[r] = oi;
          if (oi === 0) { st.score++; A.sfx('correct'); } else A.sfx('wrong');
          reveal();
        }

        box.appendChild(h('div', { class: 'row' },
          h('h4', { style: { margin: '0' } }, '🎧 ' + tk('slides.echo.round', { n: r + 1, total: ROUNDS.length })),
          h('span', { class: 'spacer' }),
          player.el));
        box.appendChild(h('div', { style: { marginTop: '14px' } }, grid));
        box.appendChild(h('div', { class: 'row' }, fb, h('span', { class: 'spacer' }), nextBtn));
        if (st.picked[r] !== undefined) reveal();
      }
      render();
      L.dispose.add(function () { if (handle) handle.stop(); });
      return {};
    }
  });

  /* 9 — Summary ---------------------------------------------------------------- */
  slides.push({
    id: 'summary',
    mount: function (stage, L) {
      var names = solf();
      var sp = W.scorePanel(stage, scoreOf(SCALE_MUSIC, { lyrics: names.concat([names[0]]) }), { header: false, animate: true });
      sp.tools.appendChild(W.playToggle({
        label: tk('slides.scale.up'), icon: '↗',
        start: function (done) { return W.playScore(sp.sc, { bpm: 100, onEnd: done }); }
      }).el);
      var recap = h('ul', { class: 'recap one-col' });
      tk('slides.summary.points').forEach(function (p, i) {
        recap.appendChild(h('li', { style: { '--pc': COLORS[i % COLORS.length] } },
          h('span', { class: 'dot' }), h('span', { html: util.richInline(p) })));
      });
      stage.appendChild(h('div', { class: 'panel' }, recap,
        h('div', { class: 'row center', style: { marginTop: '18px' } },
          h('a', { class: 'btn btn-primary btn-lg', href: '#/lesson/' + L.lesson.id + '/quiz' }, '✎ ' + tk('slides.summary.cta')),
          h('a', { class: 'btn btn-lg', href: '#/lesson/' + L.lesson.id + '/practice' }, '🎯 ' + t('quiz.practiceLink')))));
      return {};
    }
  });

  /* ------------------------------------------------------------------ */
  /* quiz                                                                 */
  /* ------------------------------------------------------------------ */

  function big(s) { return '<span class="sym-big">' + s + '</span>'; }

  var quiz = [
    { id: 'q1', type: 'choice', answer: 0 },
    { id: 'q2', type: 'choice', answer: 0 },
    { id: 'q3', type: 'match', left: [big('1'), big('4'), big('6'), big('7')] },
    { id: 'kb1', type: 'piano', answer: 'C' },
    { id: 'kb2', type: 'choice', answer: 0 },
    { id: 'q4', type: 'truefalse', answer: false },
    { id: 'q5', type: 'multi', answers: [0, 1] },
    {
      id: 'q6', type: 'listen', answer: 1, shuffle: false,
      play: function (done) { return playToks(parseToks('5 4 3 2 1'), { bpm: 104, onEnd: done }); }
    },
    {
      id: 'q7', type: 'listen', answer: 1,
      play: function (done) { return playToks(parseToks("1 3 5 1'"), { bpm: 96, onEnd: done }); }
    },
    { id: 'q8', type: 'choice', answer: 0 },
    { id: 'q9', type: 'hotspot', score: function () { return scoreOf(SCALE_MUSIC); }, render: { header: false }, answerNotes: [5] },
    { id: 'q10', type: 'choice', answer: 0 }
  ];

  /* ------------------------------------------------------------------ */
  /* extra practice: question generators (fresh questions every time)     */
  /* Levels: 1 = basic, 2 = harder, 3 = advanced.                         */
  /* Scale positions 0..7 = 1 2 3 4 5 6 7 1̇ (high do).                    */
  /* ------------------------------------------------------------------ */

  var P = MT.Practice;
  function pk(key, params) { return tk('practice.' + key, params); }
  var LETTERS7 = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
  var HL = ['higher', 'lower', 'same'];
  var CONTOUR = ['up', 'down', 'same'];
  var TF_ANSWERS = [true, false, true, false, true, true, false, true, true, true, false, false];
  var PHRASES = [
    '3 3 4 5 | 5 4 3 2 | 1 1 2 3 | 3. 2_ X - |]',
    '1 1 5 5 | 6 6 5 - | 4 4 3 3 | 2 2 X - |]',
    '3 2 1 2 | 3 3 3 - | 2 2 3 2 | X - - - |]',
    '5 5 6 5 | 3 - 1 - | 2 2 3 2 | X - - - |]'
  ];

  function noteText(i) { return numText(SCALE[i][0], SCALE[i][1]); }           // "1" … "7", "1̇"
  function noteName(i) { return i === 7 ? tk('slides.scale.highDo') : solf()[i]; }
  function letterOf(i) { return LETTERS7[i % 7]; }
  function code(s) { return '`' + s + '`'; }
  function tok(i) { return { d: SCALE[i][0], oct: SCALE[i][1] }; }
  function melodyText(idx) { return code(idx.map(noteText).join(' ')); }

  /** 3–4 notes that move up step-wise (1 or 2 scale steps at a time). */
  function risingLine() {
    var len = P.pick([3, 4]);
    var steps = [];
    for (var k = 0; k < len - 1; k++) steps.push(P.pick([1, 1, 2]));
    var total = steps.reduce(function (a, b) { return a + b; }, 0);
    var idx = [P.int(0, 7 - total)];
    steps.forEach(function (s) { idx.push(idx[idx.length - 1] + s); });
    return idx;
  }

  var practice = [
    { id: 'numToSolf', level: 1, make: function () {
      var d = P.int(1, 7);
      return P.choice({
        correct: d, others: [1, 2, 3, 4, 5, 6, 7], sig: String(d),
        label: function (x) { return solf()[x - 1]; },
        prompt: function () { return pk('numToSolf', { n: d }); },
        explain: function () { return pk('numToSolfExplain', { n: d, s: solf()[d - 1] }); }
      });
    } },

    { id: 'solfToNum', level: 1, make: function () {
      var d = P.int(1, 7);
      return P.choice({
        correct: d, others: [1, 2, 3, 4, 5, 6, 7], sig: String(d),
        label: function (x) { return code(x); },
        prompt: function () { return pk('solfToNum', { s: solf()[d - 1] }); },
        explain: function () { return pk('solfToNumExplain', { n: d, s: solf()[d - 1] }); }
      });
    } },

    { id: 'higher', level: 1, make: function () {
      var two = P.sample([0, 1, 2, 3, 4, 5, 6, 7], 2);
      var hi = Math.max(two[0], two[1]), lo = Math.min(two[0], two[1]);
      return P.choice({
        correct: hi, others: [lo], n: 2, sig: hi + '/' + lo,
        label: function (i) { return code(noteText(i)) + ' (' + noteName(i) + ')'; },
        prompt: function () { return pk('higher'); },
        explain: function () { return pk('higherExplain', { ans: code(noteText(hi)) }); }
      });
    } },

    { id: 'pianoFind', level: 1, make: function () {
      var L = P.pick(LETTERS7);
      return {
        type: 'piano', answer: L, sig: L,
        texts: function () { return { prompt: pk('pianoFind', { L: L }), explain: pk('pianoWhere')[LETTERS7.indexOf(L)] }; }
      };
    } },

    { id: 'tapNote', level: 1, make: function () {
      var i = P.int(0, 7);
      return {
        type: 'hotspot', answerNotes: [i], sig: String(i),
        score: function () { return scoreOf(SCALE_MUSIC); }, render: { header: false },
        texts: function () { return { prompt: pk('tapNote', { s: noteName(i) }), explain: pk('tapNoteExplain', { s: noteName(i), n: code(noteText(i)) }) }; }
      };
    } },

    { id: 'step', level: 2, make: function () {
      var i = P.pick([0, 1, 2, 2, 3, 4, 5, 6, 6]); // the two half steps (3→4, 7→1̇) come up more often
      var half = SEMI[i + 1] - SEMI[i] === 1;
      var params = function () { return { a: code(noteText(i)), b: code(noteText(i + 1)), la: letterOf(i), lb: letterOf(i + 1) }; };
      return P.choice({
        correct: half ? 1 : 0, others: [0, 1], n: 2, keepOrder: true, sig: String(i),
        label: function (x) { return pk('stepOptions')[x]; },
        prompt: function () { return pk('step', params()); },
        explain: function () { return pk(half ? 'stepHalf' : 'stepWhole', params()); }
      });
    } },

    { id: 'tf', level: 2, make: function () {
      var i = P.int(0, TF_ANSWERS.length - 1);
      return P.truefalse({
        answer: TF_ANSWERS[i], sig: String(i),
        prompt: function () { return pk('tf')[i].s; },
        explain: function () { return pk('tf')[i].e; }
      });
    } },

    { id: 'listenHigher', level: 2, make: function () {
      var kind = P.pick(['higher', 'higher', 'lower', 'lower', 'same']);
      var a, b;
      if (kind === 'same') { a = b = P.int(0, 7); }
      else {
        var two = P.sample([0, 1, 2, 3, 4, 5, 6, 7], 2).sort(function (x, y) { return x - y; });
        a = kind === 'higher' ? two[0] : two[1];
        b = kind === 'higher' ? two[1] : two[0];
      }
      return P.choice({
        type: 'listen', correct: kind, others: HL, n: 3, sig: a + '>' + b,
        keepOrder: function (x, y) { return HL.indexOf(x) - HL.indexOf(y); },
        play: function (done) { return playToks([tok(a), tok(b)], { bpm: 80, onEnd: done }); },
        label: function (k) { return pk('hlOptions')[HL.indexOf(k)]; },
        prompt: function () { return pk('listenHigher'); },
        explain: function () { return pk('listenHigherExplain', { a: code(noteText(a)), b: code(noteText(b)), ans: pk('hlOptions')[HL.indexOf(kind)] }); }
      });
    } },

    { id: 'contour', level: 2, make: function () {
      var kind = P.pick(CONTOUR);
      var idx;
      if (kind === 'up') idx = risingLine();
      else if (kind === 'down') idx = risingLine().reverse();
      else { var n = P.int(0, 7); idx = [n, n, n].concat(Math.random() < 0.5 ? [n] : []); }
      return P.choice({
        type: 'listen', correct: kind, others: CONTOUR, n: 3, sig: idx.join(),
        keepOrder: function (x, y) { return CONTOUR.indexOf(x) - CONTOUR.indexOf(y); },
        play: function (done) { return playToks(idx.map(tok), { bpm: 110, onEnd: done }); },
        label: function (k) { return pk('contourOptions')[CONTOUR.indexOf(k)]; },
        prompt: function () { return pk('contour'); },
        explain: function () { return pk('contourExplain', { m: melodyText(idx) }); }
      });
    } },

    { id: 'match', level: 2, make: function () {
      var degs = P.sample([1, 2, 3, 4, 5, 6, 7], 4);
      return {
        type: 'match', sig: degs.join(), left: degs.map(function (d) { return big(String(d)); }),
        texts: function () { return { prompt: pk('match'), right: degs.map(function (d) { return solf()[d - 1]; }), explain: pk('matchExplain') }; }
      };
    } },

    { id: 'halfCount', level: 3, make: function () {
      var two = P.sample([0, 1, 2, 3, 4, 5, 6, 7], 2).sort(function (x, y) { return x - y; });
      var a = two[0], b = two[1];
      var n = SEMI[b] - SEMI[a];
      var others = [n - 2, n - 1, n + 1, n + 2, n + 3].filter(function (x) { return x >= 1 && x <= 12; });
      return P.choice({
        correct: n, others: others, keepOrder: function (x, y) { return x - y; }, sig: a + '-' + b,
        label: function (x) { return String(x); },
        prompt: function () { return pk('halfCount', { a: code(noteText(a)) + ' (' + noteName(a) + ')', b: code(noteText(b)) + ' (' + noteName(b) + ')' }); },
        explain: function () { return pk('halfCountExplain', { la: letterOf(a), lb: letterOf(b), n: n }); }
      });
    } },

    { id: 'echo', level: 3, make: function () {
      // A 4-note melody that moves by small steps, plus two look-alike distractors.
      var m = [P.int(0, 5)];
      while (m.length < 4) {
        var next = m[m.length - 1] + P.pick([-2, -1, 1, 1, 2]);
        if (next >= 0 && next <= 7) m.push(next);
      }
      var key = function (x) { return x.join(' '); };
      var cands = [];
      var rev = m.slice().reverse();
      if (key(rev) !== key(m)) cands.push(rev);
      for (var tries = 0; cands.length < 4 && tries < 40; tries++) {
        var c = m.slice();
        var pos = P.int(1, 3);
        c[pos] = Math.max(0, Math.min(7, c[pos] + P.pick([-2, -1, 1, 2])));
        if (key(c) !== key(m) && !cands.some(function (x) { return key(x) === key(c); })) cands.push(c);
      }
      var all = [m].concat(cands.slice(0, 2));
      return P.choice({
        type: 'listen', correct: 0, others: [0, 1, 2], n: 3, sig: key(m),
        play: function (done) { return playToks(m.map(tok), { bpm: 100, onEnd: done }); },
        label: function (i) { return melodyText(all[i]); },
        prompt: function () { return pk('echo'); },
        explain: function () { return pk('echoExplain', { m: melodyText(m) }); }
      });
    } },

    { id: 'home', level: 3, make: function () {
      var finished = Math.random() < 0.5;
      var end = finished ? 1 : P.pick([2, 5, 7]);
      var music = P.pick(PHRASES).replace('X', String(end));
      return P.choice({
        type: 'listen', correct: finished ? 0 : 1, others: [0, 1], n: 2, keepOrder: true, sig: music,
        play: function (done) { return A.play(J.toEvents(J.parse(music), { key: 'C' }), { bpm: 120, onEnd: done }); },
        label: function (x) { return pk('homeOptions')[x]; },
        prompt: function () { return pk('home'); },
        explain: function () { return finished ? pk('homeYes') : pk('homeNo', { n: end, s: solf()[end - 1] }); }
      });
    } }
  ];

  MT.registerLesson({ id: '1-2', code: '1.2', chapter: 1, key: K, slides: slides, quiz: quiz, practice: practice });
})();
