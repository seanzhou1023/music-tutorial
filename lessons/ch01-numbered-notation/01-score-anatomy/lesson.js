/*
 * Lesson 1 — Anatomy of a jianpu score (一份简谱的构成)
 *
 * 12 slides + a 12-question quiz. All text lives in i18n.<lang>.js
 * (keys under "l1."); this file only contains structure and interactions.
 */
(function () {
  'use strict';
  var MT = window.MT;
  var util = MT.util;
  var h = util.h;
  var S = util.s;
  var W = MT.W;
  var J = MT.Jianpu;
  var A = MT.audio;
  var t = MT.t;
  var K = 'l1';

  var HEADER = ['title', 'source', 'key', 'time', 'tempo'];
  var BODY = ['note', 'barline', 'final', 'lyrics'];
  var MAP_PARTS = HEADER.concat(BODY);
  var TERM_MAP = {
    header: HEADER,
    body: ['note', 'dash', 'barline', 'final', 'lyrics'],
    bar: ['barline', 'final']
  };

  /* ------------------------------------------------------------------ */
  /* helpers                                                              */
  /* ------------------------------------------------------------------ */

  function tk(key, params) { return t(K + '.' + key, params); }
  function song(id, over) { return MT.song(id, over); }
  function partName(p) { return tk('parts.' + p + '.name'); }
  function partTip(p) {
    var alt = MT.i18n.has(K + '.parts.' + p + '.alt') ? tk('parts.' + p + '.alt') : '';
    return '<b>' + util.escapeHtml(partName(p)) +
      (alt ? ' <span class="zh">' + util.escapeHtml(alt) + '</span>' : '') + '</b>' +
      util.richInline(tk('parts.' + p + '.desc'));
  }
  function feedback(el, ok, text) {
    el.className = 'feedback-line ' + (ok ? 'ok' : 'bad');
    el.innerHTML = util.richInline(text);
  }
  function debounce(fn, ms) {
    var id;
    var d = function () { clearTimeout(id); id = setTimeout(fn, ms); };
    d.cancel = function () { clearTimeout(id); };
    return d;
  }

  /** Hovering a coloured term in the text focuses that part of the score. */
  function termFocus(sc, base) {
    return function (part, on) {
      if (on) sc.focus(TERM_MAP[part] || [part], { pulse: false });
      else if (base) sc.focus(base);
      else sc.clearFocus();
    };
  }

  /** "Camera" animation: zoom onto a part, hold, zoom back out. */
  function zoomIntro(L, sc, parts, o) {
    o = o || {};
    var t1 = null, t2 = null, cancelled = false;
    t1 = setTimeout(function () {
      if (cancelled) return;
      sc.zoomTo(parts, { pad: o.pad || 46, maxScale: o.maxScale || 2.4 });
      t2 = setTimeout(function () { if (!cancelled) sc.zoomReset(); }, o.hold || 2400);
    }, o.delay || 650);
    function cancel() { cancelled = true; clearTimeout(t1); clearTimeout(t2); }
    L.dispose.add(cancel);
    return cancel;
  }

  function zoomButton(sc, parts, cancelIntro) {
    var zoomed = false;
    var b = W.button(t('ui.zoomIn'), function () {
      if (cancelIntro) cancelIntro();
      zoomed = !zoomed;
      b.querySelector('.lbl').textContent = t(zoomed ? 'ui.zoomOut' : 'ui.zoomIn');
      if (zoomed) sc.zoomTo(parts, { pad: 46 }); else sc.zoomReset();
    }, 'btn-ghost btn-sm', '🔍');
    return b;
  }

  /** The "Twinkle" score as context, with one part focused and a zoom intro. */
  function context(stage, L, parts, o) {
    o = o || {};
    parts = [].concat(parts);
    var lines = o.lines === undefined ? 1 : o.lines;
    var sp = W.scorePanel(stage, song('twinkle', o.over), { lines: lines, body: lines !== 0 });
    var sc = sp.sc;
    sc.focus(parts);
    if (o.zoom !== false) {
      var cancel = zoomIntro(L, sc, parts, o);
      sp.tools.appendChild(zoomButton(sc, parts, cancel));
    }
    return { sp: sp, sc: sc, onTerm: termFocus(sc, parts) };
  }

  /** One bar of metronome events with strong / medium / weak accents. */
  function meterEvents(top) {
    var list = [];
    for (var b = 0; b < top; b++) {
      var lvl = J.accentLevel(b, top);
      list.push({ t: b, d: 1, midi: null, click: lvl, beat: b });
      if (lvl === 2) list.push({ t: b, d: 0.45, midi: 48, vel: 0.9, beat: -1 }); // low "boom" on beat 1
    }
    return list;
  }

  function playMeter(top, bars, onEnd, bpm) {
    var list = [];
    for (var m = 0; m < bars; m++) {
      meterEvents(top).forEach(function (ev) { list.push(Object.assign({}, ev, { t: ev.t + m * top })); });
    }
    return A.play(list, { bpm: bpm || 104, onEnd: onEnd });
  }

  /* ------------------------------------------------------------------ */
  /* slides                                                               */
  /* ------------------------------------------------------------------ */

  var slides = [];

  /* 1 — What is jianpu? ------------------------------------------------ */
  slides.push({
    id: 'intro',
    mount: function (stage, L) {
      var sp = W.scorePanel(stage, song('twinkle'), { animate: true });
      var player = W.playToggle({
        label: tk('common.listen'), className: 'btn-primary',
        start: function (done) { return W.playScore(sp.sc, { onEnd: done }); }
      });
      sp.tools.appendChild(player.el);
      sp.tools.appendChild(W.button(t('ui.replay'), function () { sp.sc.replay(); }, 'btn-ghost', '↻'));
      return { onTerm: termFocus(sp.sc) };
    }
  });

  /* 2 — The map: header & body ----------------------------------------- */
  slides.push({
    id: 'map',
    mount: function (stage, L) {
      var st = L.state;
      st.explored = st.explored || {};
      var sp = W.scorePanel(stage, song('twinkle'), {});
      var sc = sp.sc;
      sc.svg.classList.add('jp-glow');
      var chips = {};
      var tourTimer = null;
      var touring = false;
      var currentIdx = st.currentIdx !== undefined ? st.currentIdx : -1;
      var counter = h('span', { class: 'muted small' });
      var tourBtn = W.button(t('ui.tour'), function () { if (touring) stopTour(); else startTour(); }, 'btn-primary btn-sm', '▶');
      var prevStepBtn = W.button(t('ui.prevStep'), function () { stepBy(-1); }, 'btn-sm', '‹');
      var nextStepBtn = W.button(t('ui.nextStep'), function () { stepBy(1); }, 'btn-sm', '›');
      // Put the › icon on the right side of Next step for visual symmetry.
      nextStepBtn.appendChild(nextStepBtn.querySelector('.ico'));

      var tipPart = null;
      function syncStepBtns() {
        prevStepBtn.disabled = touring || currentIdx <= 0;
        nextStepBtn.disabled = touring || currentIdx >= MAP_PARTS.length - 1;
      }
      function stepBy(delta) {
        if (touring) return;
        var next = currentIdx < 0 ? (delta > 0 ? 0 : -1) : currentIdx + delta;
        if (next < 0 || next >= MAP_PARTS.length) return;
        show(MAP_PARTS[next]);
      }
      function placeTip() {
        if (!tipPart || !sp.host.isConnected) return;
        var els = sc.parts(tipPart);
        var anchor = els.length > 2 ? els[2] : els[0];
        W.tip(sp.host, sc, anchor ? sc.bbox(anchor) : null, partTip(tipPart), { part: tipPart });
      }
      function show(part, fromTour) {
        if (!fromTour) stopTour();
        sc.focus(part === 'note' ? ['note', 'dash'] : [part], { pad: 5 });
        tipPart = part;
        currentIdx = MAP_PARTS.indexOf(part);
        st.currentIdx = currentIdx;
        placeTip();
        st.explored[part] = true;
        paint();
        syncStepBtns();
        var n = Object.keys(st.explored).length;
        if (n === MAP_PARTS.length && !st.celebrated) {
          st.celebrated = true;
          L.dispose.timeout(function () { util.toast(tk('slides.map.allDone'), 'ok'); A.sfx('done'); }, 400);
        }
      }
      function paint() {
        MAP_PARTS.forEach(function (p) {
          chips[p].classList.toggle('is-done', !!st.explored[p]);
          chips[p].classList.toggle('is-on', p === tipPart);
        });
        counter.textContent = tk('slides.map.explored', { n: Object.keys(st.explored).length, total: MAP_PARTS.length });
      }
      function startTour() {
        var i = (currentIdx >= 0 && currentIdx < MAP_PARTS.length - 1) ? currentIdx + 1 : 0;
        touring = true;
        tourBtn.querySelector('.ico').textContent = '■';
        tourBtn.querySelector('.lbl').textContent = t('ui.stop');
        (function step() {
          show(MAP_PARTS[i], true);
          i++;
          tourTimer = setTimeout(i < MAP_PARTS.length ? step : stopTour, 2600);
        })();
      }
      function stopTour() {
        if (!touring) { syncStepBtns(); return; }
        touring = false;
        clearTimeout(tourTimer);
        tourTimer = null;
        tourBtn.querySelector('.ico').textContent = '▶';
        tourBtn.querySelector('.lbl').textContent = t('ui.tour');
        syncStepBtns();
      }
      function group(parts) {
        stopTour();
        tipPart = null;
        W.clearTips(sp.host);
        sc.focus(parts, { pad: 4 });
        paint();
      }

      sc.onPartClick(function (part) {
        var p = part === 'dash' ? 'note' : part;
        if (MAP_PARTS.indexOf(p) >= 0) show(p);
      });
      sp.tools.appendChild(tourBtn);
      sp.tools.appendChild(prevStepBtn);
      sp.tools.appendChild(nextStepBtn);
      sp.tools.appendChild(W.button(tk('slides.map.headerBtn'), function () { group(HEADER); }, 'btn-sm'));
      sp.tools.appendChild(W.button(tk('slides.map.bodyBtn'), function () { group(TERM_MAP.body); }, 'btn-sm'));
      sp.tools.appendChild(h('span', { class: 'spacer' }));
      sp.tools.appendChild(counter);

      var legend = h('div', { class: 'legend' });
      MAP_PARTS.forEach(function (p) {
        var c = h('button', { type: 'button', class: 'chip', 'data-part': p }, h('span', { class: 'dot' }), partName(p));
        c.addEventListener('click', function () { show(p); });
        chips[p] = c;
        legend.appendChild(c);
      });
      sp.panel.appendChild(legend);
      paint();
      syncStepBtns();

      L.dispose.add(stopTour);
      var reTip = debounce(placeTip, 120);
      L.dispose.listen(window, 'resize', reTip);
      L.dispose.add(reTip.cancel);
      if (!st.toured) { st.toured = true; L.dispose.timeout(startTour, 900); }
      else if (currentIdx >= 0) { requestAnimationFrame(function () { if (sp.host.isConnected) show(MAP_PARTS[currentIdx]); }); }

      return {
        onTerm: function (part, on) {
          if (on) { stopTour(); tipPart = null; W.clearTips(sp.host); sc.focus(TERM_MAP[part] || [part], { pulse: false }); }
          else sc.clearFocus();
        }
      };
    }
  });

  /* 3 — Title ---------------------------------------------------------- */
  slides.push({
    id: 'title', part: 'title',
    mount: function (stage, L) {
      var ctx = context(stage, L, 'title');
      var panel = h('div', { class: 'panel' }, h('h4', null, '👆 ' + tk('slides.title.practice')));
      var host = h('div', { class: 'score-host' });
      var fb = h('div', { class: 'feedback-line', role: 'status' });
      panel.appendChild(host);
      panel.appendChild(fb);
      stage.appendChild(panel);
      var jingle = song('jingle');
      var sc2 = J.render(host, jingle, { lines: 1 });
      var solved = false;
      sc2.onPartClick(function (part, el) {
        if (solved || !el) return;
        sc2.svg.querySelectorAll('.is-wrong').forEach(function (e) { e.classList.remove('is-wrong'); });
        if (part === 'title') {
          solved = true;
          el.classList.add('is-right');
          feedback(fb, true, '✓ ' + tk('slides.title.right', { title: jingle.title }));
          A.sfx('correct');
          L.dispose.timeout(function () { W.playScore(sc2, {}); }, 700);
        } else {
          el.classList.add('is-wrong');
          feedback(fb, false, '✗ ' + tk('slides.title.wrong', { part: partName(part) }));
          A.sfx('wrong');
        }
      });
      return { onTerm: ctx.onTerm };
    }
  });

  /* 4 — Source / credits ------------------------------------------------ */
  slides.push({
    id: 'source', part: 'source',
    mount: function (stage, L) {
      var ctx = context(stage, L, 'source');
      var panel = h('div', { class: 'panel' }, h('h4', null, '🃏 ' + tk('slides.source.cardsTitle')));
      var cards = h('div', { class: 'cards' });
      tk('slides.source.cards').forEach(function (c) {
        var card = h('button', { type: 'button', class: 'flip', 'aria-pressed': 'false' },
          h('div', { class: 'inner' },
            h('div', { class: 'face front' },
              h('div', { class: 'src' }, c.front),
              c.gloss ? h('div', { class: 'gloss' }, c.gloss) : null,
              h('div', { class: 'tap' }, tk('slides.source.tap'))),
            h('div', { class: 'face back rich', html: util.rich(c.back) })));
        card.addEventListener('click', function () {
          var f = card.classList.toggle('is-flipped');
          card.setAttribute('aria-pressed', String(f));
          A.sfx('tap');
        });
        cards.appendChild(card);
      });
      panel.appendChild(cards);
      stage.appendChild(panel);

      var labels = tk('slides.source.qOptions');
      var q = W.miniChoice({
        question: tk('slides.source.q'),
        options: util.shuffle(labels.map(function (label, i) { return { label: label, correct: i === 0 }; })),
        right: tk('slides.source.qRight'),
        wrong: tk('slides.source.qWrong')
      });
      stage.appendChild(h('div', { class: 'panel' }, q.el));
      return { onTerm: ctx.onTerm };
    }
  });

  /* 5 — Pitch names (C..B) & solfege (1..7 / do..ti) --------------------- */
  var WHITE_LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
  var DEG = [0, 0, 2, 4, 5, 7, 9, 11];

  slides.push({
    id: 'pitch', part: 'key',
    mount: function (stage, L) {
      var solf = tk('slides.notes.solfege');
      var base = 60; // C4
      var letterVal = h('b', null, 'C');
      var solVal = h('b', null, '1 · ' + solf[0]);
      var readout = h('div', { class: 'pitch-readout', 'aria-live': 'polite' },
        h('div', { class: 'pitch-pill' }, h('span', null, tk('slides.pitch.letterLabel')), letterVal),
        h('div', { class: 'pitch-pill solfege' }, h('span', null, tk('slides.pitch.solfegeLabel')), solVal));

      var cols = [];
      function selectDegree(d) {
        var idx = d - 1;
        letterVal.textContent = WHITE_LETTERS[idx];
        solVal.textContent = d + ' · ' + solf[idx];
        cols.forEach(function (c, i) { c.classList.toggle('on', i === idx); });
      }

      var pn = W.piano({
        from: base, octaves: 1,
        onKey: function (m) {
          var off = m - base;
          var d = DEG.indexOf(off, 1);
          if (d >= 1) selectDegree(d);
        }
      });
      var labels = {};
      for (var d = 1; d <= 7; d++) labels[base + DEG[d]] = { text: String(d), tonic: d === 1 };
      pn.mark(labels);

      var playBtn = W.playToggle({
        label: tk('slides.pitch.playAll'), className: 'btn-primary',
        start: function (done) {
          var list = [1, 2, 3, 4, 5, 6, 7].map(function (dd, i) {
            return { t: i * 0.6, d: 0.6, midi: base + DEG[dd], deg: dd };
          });
          return A.play(list, {
            bpm: 92,
            onEvent: function (ev) { pn.press(ev.midi, 320); selectDegree(ev.deg); },
            onEnd: done
          });
        }
      });

      stage.appendChild(h('div', { class: 'panel' },
        readout,
        pn.el,
        h('div', { class: 'row center', style: { marginTop: '14px' } }, playBtn.el)));

      var grid = h('div', { class: 'pitch-grid' });
      for (var k = 1; k <= 7; k++) {
        (function (deg) {
          var col = h('button', {
            type: 'button', class: 'pitch-col' + (deg === 1 ? ' on' : ''),
            'aria-label': WHITE_LETTERS[deg - 1] + ' = ' + deg + ' ' + solf[deg - 1]
          },
          h('span', { class: 'let' }, WHITE_LETTERS[deg - 1]),
          h('span', { class: 'num' }, String(deg)),
          h('span', { class: 'sol' }, solf[deg - 1]));
          col.addEventListener('click', function () {
            var m = base + DEG[deg];
            A.note(m, 0.75);
            pn.press(m, 300);
            selectDegree(deg);
          });
          cols.push(col);
          grid.appendChild(col);
        })(k);
      }

      stage.appendChild(h('div', { class: 'panel' },
        h('h4', { html: '🎹 ' + util.richInline(tk('slides.pitch.tableTitle')) }),
        grid,
        h('p', { class: 'hint', html: util.richInline(tk('slides.pitch.hint')) })));

      return {};
    }
  });

  /* 6 — Key signature ---------------------------------------------------- */
  var KEYS = ['C', 'D', 'E', 'F', 'G', 'A', 'bB'];
  var SHARP_NAMES = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
  var FLAT_NAMES = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B'];

  slides.push({
    id: 'key', part: 'key',
    mount: function (stage, L) {
      var st = L.state;
      st.key = st.key || 'C';
      var ctxPanel = h('div', { class: 'panel paper' });
      var host = h('div', { class: 'score-host' });
      ctxPanel.appendChild(host);
      stage.appendChild(ctxPanel);
      var sc = null;
      function renderCtx() {
        util.clear(host);
        sc = J.render(host, song('twinkle', { key: st.key }), { lines: 1 });
        sc.focus(['key']);
      }
      renderCtx();
      zoomIntro(L, sc, ['key'], { maxScale: 2.6 });

      var panel = h('div', { class: 'panel' });
      var letter = h('span', { class: 'letter' }, J.keyLabel(st.key));
      var big = h('div', { class: 'big-sign' }, h('div', { class: 'big-key' }, '1 = ', letter));
      var seg = W.segmented(KEYS.map(function (k) { return { value: k, label: J.keyLabel(k) }; }), st.key, function (k) {
        if (k === st.key) return;
        st.key = k;
        A.stop();
        letter.textContent = J.keyLabel(k);
        letter.classList.remove('flip');
        void letter.offsetWidth;
        letter.classList.add('flip');
        renderCtx();
        markPiano();
        A.note(A.KEY_BASE[k], 0.9);
        pn.press(A.KEY_BASE[k], 500);
      }, { pc: 'var(--c-key)' });
      var pn = W.piano({});
      var mapping = h('p', { class: 'hint', style: { textAlign: 'center' } });

      function markPiano() {
        var base = A.KEY_BASE[st.key];
        var labels = {};
        for (var d = 1; d <= 7; d++) labels[base + DEG[d]] = { text: String(d), tonic: d === 1 };
        labels[base + 12] = { text: '1', high: true, tonic: true };
        pn.mark(labels);
        var names = /^b|^F$/.test(st.key) ? FLAT_NAMES : SHARP_NAMES;
        var parts = [];
        for (var e = 1; e <= 7; e++) parts.push(e + ' → ' + names[(base + DEG[e]) % 12]);
        mapping.innerHTML = util.richInline(tk('slides.key.mapping', { key: J.keyLabel(st.key) })) + ' ' + parts.join(' · ');
      }
      markPiano();

      var scaleBtn = W.playToggle({
        label: tk('slides.key.playScale'),
        start: function (done) {
          var base = A.KEY_BASE[st.key];
          var degs = [1, 2, 3, 4, 5, 6, 7, 8];
          var list = degs.map(function (d, i) {
            return { t: i * 0.5, d: 0.5, midi: d === 8 ? base + 12 : base + DEG[d] };
          });
          return A.play(list, { bpm: 96, onEvent: function (ev) { pn.press(ev.midi, 260); }, onEnd: done });
        }
      });
      var songBtn = W.playToggle({
        label: tk('slides.key.playSong'), className: 'btn-primary',
        start: function (done) {
          return W.playScore(sc, { onEvent: function (ev) { if (ev.midi !== null && ev.midi !== undefined) pn.press(ev.midi, 300); }, onEnd: done });
        }
      });

      panel.appendChild(big);
      panel.appendChild(h('div', { class: 'row center', style: { marginBottom: '14px' } }, seg.el));
      panel.appendChild(pn.el);
      panel.appendChild(mapping);
      panel.appendChild(h('div', { class: 'row center' }, scaleBtn.el, songBtn.el));
      stage.appendChild(panel);

      return {
        onTerm: function (part, on) {
          if (on) sc.focus(TERM_MAP[part] || [part], { pulse: false }); else sc.focus(['key']);
        }
      };
    }
  });

  /* 6 — Time signature ---------------------------------------------------- */
  slides.push({
    id: 'time', part: 'time',
    mount: function (stage, L) {
      var st = L.state;
      st.top = st.top || 4;
      var ctx = context(stage, L, 'time', { lines: 0, maxScale: 2.8 });

      var panel = h('div', { class: 'panel' });
      var fracTop = h('span');
      var annTop = h('div', { class: 'ann' });
      var annBot = h('div', { class: 'ann', html: util.richInline(tk('slides.time.botAnn')) });
      var feel = h('p', { class: 'hint', style: { textAlign: 'center', fontWeight: '650', color: 'var(--ink-2)' } });
      var beatsRow = h('div', { class: 'beats' });
      var balls = [];

      var seg = W.segmented([2, 3, 4].map(function (n) { return { value: n, label: n + '/4' }; }), st.top, function (n) {
        st.top = n;
        renderBeats();
        player.restart();
      }, { pc: 'var(--c-time)' });

      function renderBeats() {
        util.clear(beatsRow);
        balls = [];
        for (var b = 0; b < st.top; b++) {
          var lvl = J.accentLevel(b, st.top);
          var lab = tk('slides.time.labels.' + (lvl === 2 ? 'strong' : lvl === 1 ? 'medium' : 'weak'));
          var el = h('div', { class: 'beat s' + lvl },
            h('div', { class: 'ball' }), h('div', { class: 'n' }, String(b + 1)), h('div', { class: 'lab' }, lab));
          beatsRow.appendChild(el);
          balls.push(el);
        }
        fracTop.textContent = String(st.top);
        annTop.innerHTML = util.richInline(tk('slides.time.topAnn', { n: st.top }));
        feel.textContent = tk('slides.time.feel.' + st.top);
      }

      var player = W.playToggle({
        label: tk('slides.time.play'), className: 'btn-primary',
        start: function (done) {
          return A.play(meterEvents(st.top), {
            bpm: 92, loop: true, totalBeats: st.top,
            onEvent: function (ev) {
              if (ev.beat === undefined || ev.beat < 0) return;
              balls.forEach(function (b, i) { b.classList.toggle('on', i === ev.beat); });
            },
            onEnd: function (r) { balls.forEach(function (b) { b.classList.remove('on'); }); done(r); }
          });
        }
      });

      panel.appendChild(h('div', { class: 'frac-annot' },
        h('div', { class: 'frac', 'aria-hidden': 'true' }, fracTop, h('i', { class: 'bar' }), h('span', null, '4')),
        h('div', { style: { display: 'grid', gap: '26px' } }, annTop, annBot)));
      panel.appendChild(h('div', { class: 'row center', style: { margin: '16px 0 4px' } }, seg.el));
      panel.appendChild(beatsRow);
      panel.appendChild(feel);
      panel.appendChild(h('div', { class: 'row center' }, player.el));
      stage.appendChild(panel);
      renderBeats();
      return { onTerm: ctx.onTerm };
    }
  });

  /* 7 — Tempo & expression ------------------------------------------------- */
  slides.push({
    id: 'tempo', part: 'tempo',
    mount: function (stage, L) {
      var st = L.state;
      st.bpm = st.bpm || 96;
      var names = tk('slides.tempo.names');
      var descs = tk('slides.tempo.desc');
      var presets = [66, 80, 96, 132, 168];
      function idx(b) { return b < 72 ? 0 : b < 92 ? 1 : b < 116 ? 2 : b < 152 ? 3 : 4; }

      var ctxPanel = h('div', { class: 'panel paper' });
      var host = h('div', { class: 'score-host' });
      ctxPanel.appendChild(host);
      stage.appendChild(ctxPanel);
      var sc = null;
      function renderCtx() {
        util.clear(host);
        sc = J.render(host, song('twinkle', { tempo: { text: names[idx(st.bpm)], bpm: st.bpm } }), { lines: 1 });
        sc.focus(['tempo']);
      }
      renderCtx();
      zoomIntro(L, sc, ['tempo'], { maxScale: 2.6 });

      var panel = h('div', { class: 'panel' });
      var pend = h('div', { class: 'pendulum-box run' }, h('div', { class: 'body' }), h('div', { class: 'arm' }));
      var readout = h('div', { class: 'bpm-readout' });
      var nameEl = h('div', { class: 'tempo-name' });
      var slider = h('input', { type: 'range', min: '40', max: '200', step: '1', value: String(st.bpm), 'aria-label': 'BPM' });
      var chipRow = h('div', { class: 'row' });
      var chipEls = presets.map(function (b, i) {
        var c = h('button', { type: 'button', class: 'chip', 'data-part': 'tempo' }, names[i] + ' ♩=' + b);
        c.addEventListener('click', function () { setBpm(b, true); });
        chipRow.appendChild(c);
        return c;
      });

      var pendingRender = 0;
      function setBpm(b, fromChip) {
        st.bpm = b;
        slider.value = String(b);
        paint();
        cancelAnimationFrame(pendingRender);
        pendingRender = requestAnimationFrame(renderCtx);
        if (fromChip) player.restart();
      }
      function paint() {
        util.clear(readout);
        readout.appendChild(document.createTextNode('♩= ' + st.bpm));
        readout.appendChild(h('small', null, tk('slides.tempo.bpmUnit')));
        nameEl.textContent = descs[idx(st.bpm)];
        pend.style.setProperty('--period', (60 / st.bpm).toFixed(3) + 's');
        chipEls.forEach(function (c, i) { c.classList.toggle('is-on', presets[i] === st.bpm); });
      }
      slider.addEventListener('input', function () { setBpm(+slider.value); });
      slider.addEventListener('change', function () { player.restart(); });

      var player = W.playToggle({
        label: tk('slides.tempo.play'), className: 'btn-primary',
        start: function (done) {
          pend.classList.remove('run');
          void pend.offsetWidth;
          pend.classList.add('run');
          return W.playScore(sc, { bpm: st.bpm, beats: true, onEnd: done });
        }
      });

      panel.appendChild(h('div', { class: 'metro' }, pend,
        h('div', null, readout, nameEl, slider, chipRow)));
      panel.appendChild(h('div', { class: 'row center', style: { marginTop: '12px' } }, player.el));
      stage.appendChild(panel);
      paint();
      L.dispose.add(function () { cancelAnimationFrame(pendingRender); });
      return {
        onTerm: function (part, on) {
          if (on) sc.focus(TERM_MAP[part] || [part], { pulse: false }); else sc.focus(['tempo']);
        }
      };
    }
  });

  /* 8 — Notes, rest, dash ---------------------------------------------------- */
  slides.push({
    id: 'notes', part: 'note',
    mount: function (stage, L) {
      var ctx = context(stage, L, ['note'], { zoom: false });
      var solf = tk('slides.notes.solfege');
      var colors = ['#e4572e', '#ef8a17', '#e0a800', '#1e9e5a', '#0ea5e9', '#2f80ed', '#8e5cd9'];
      var stairs = h('div', { class: 'stairs' });
      var steps = [];
      function press(d) {
        var b = steps[d - 1];
        if (!b) return;
        b.classList.add('down');
        setTimeout(function () { b.classList.remove('down'); }, 220);
      }
      for (var d = 1; d <= 7; d++) {
        (function (d) {
          var b = h('button', {
            type: 'button', class: 'stair', 'aria-label': d + ' — ' + solf[d - 1],
            style: { '--h': (54 + d * 20) + 'px', background: colors[d - 1] }
          }, h('b', null, String(d)), h('span', null, solf[d - 1]));
          b.addEventListener('click', function () { A.note(A.degreeToMidi(d, 0, 'C'), 0.8); press(d); });
          stairs.appendChild(b);
          steps.push(b);
        })(d);
      }
      var allBtn = W.playToggle({
        label: tk('slides.notes.playAll'),
        start: function (done) {
          var list = [1, 2, 3, 4, 5, 6, 7].map(function (dd, i) {
            return { t: i * 0.5, d: 0.5, midi: A.degreeToMidi(dd, 0, 'C'), deg: dd };
          });
          return A.play(list, { bpm: 100, onEvent: function (ev) { press(ev.deg); }, onEnd: done });
        }
      });
      stage.appendChild(h('div', { class: 'panel' }, stairs, h('div', { class: 'row center', style: { marginTop: '10px' } }, allBtn.el)));

      // "5 5" vs "5 –" vs "5 0"
      var G = A.degreeToMidi(5, 0, 'C');
      var demos = [
        { sym: '5  5', segs: [{ span: 1 }, { span: 1 }], notes: [{ t: 0, d: 1 }, { t: 1, d: 1 }] },
        { sym: '5  –', segs: [{ span: 2 }], notes: [{ t: 0, d: 2 }] },
        { sym: '5  0', segs: [{ span: 1 }, { span: 1, sil: true }], notes: [{ t: 0, d: 1 }] }
      ];
      var texts = tk('slides.notes.demos');
      var rows = h('div', { class: 'demo-rows' });
      demos.forEach(function (dm, i) {
        var segEls = dm.segs.map(function (sg) {
          return h('i', { class: sg.sil ? 'sil' : 'snd', style: { flex: String(sg.span) } });
        });
        function light(beat) {
          var acc = 0;
          dm.segs.forEach(function (sg, k) {
            var on = beat >= acc && beat < acc + sg.span;
            segEls[k].classList.toggle('on', on);
            acc += sg.span;
          });
        }
        var btn = W.playToggle({
          className: 'btn-sm', label: t('ui.play'),
          start: function (done) {
            var list = dm.notes.map(function (n) { return { t: n.t, d: n.d, midi: G }; });
            list.push({ t: 0, d: 1, midi: null, click: 0, beat: 0 });
            list.push({ t: 1, d: 1, midi: null, click: 0, beat: 1 });
            return A.play(list, {
              bpm: 80, totalBeats: 2,
              onEvent: function (ev) { if (ev.beat !== undefined) light(ev.beat); },
              onEnd: function (r) { light(-1); done(r); }
            });
          }
        });
        rows.appendChild(h('div', { class: 'demo-row' },
          h('div', { class: 'sym' }, dm.sym),
          h('div', null, h('div', { class: 'desc' }, texts[i]), h('div', { class: 'timeline' }, segEls)),
          btn.el));
      });
      stage.appendChild(h('div', { class: 'panel' }, h('h4', null, '🎧 ' + tk('slides.notes.demoTitle')), rows));
      return { onTerm: ctx.onTerm };
    }
  });

  /* 9 — Bar lines & final bar line ------------------------------------------- */
  slides.push({
    id: 'bars', part: 'barline',
    mount: function (stage, L) {
      var st = L.state;
      st.counted = st.counted || [];
      var sp = W.scorePanel(stage, song('twinkle'), { header: false });
      var sc = sp.sc;
      var total = sc.model.bars.length;
      var countLayer = S('g', { class: 'jp-count-layer' });
      sc.svg.appendChild(countLayer);
      var counter = h('span', { class: 'muted small' });
      var fb = h('div', { class: 'feedback-line', role: 'status' });
      var linesOn = false;

      function draw() {
        util.clear(countLayer);
        sc.svg.querySelectorAll('.jp-bar').forEach(function (r) { r.classList.remove('is-counted'); });
        st.counted.forEach(function (b, i) {
          var rect = sc.svg.querySelector('.jp-bar[data-bar="' + b + '"]');
          if (!rect) return;
          rect.classList.add('is-counted');
          var bb = sc.bbox(rect);
          var cx = bb.x + 4, cy = bb.y + 3;
          countLayer.appendChild(S('circle', { cx: cx, cy: cy, r: 9, class: 'jp-count' }));
          countLayer.appendChild(S('text', { x: cx, y: cy + 4.5, 'text-anchor': 'middle', class: 'jp-count-txt' }, String(i + 1)));
        });
        counter.textContent = tk('slides.bars.counted', { n: st.counted.length });
        if (st.counted.length === total) feedback(fb, true, tk('slides.bars.allCounted', { n: total }));
        else fb.textContent = '';
      }

      sc.onPartClick(function (part, el, info) {
        if (info.bar < 0 || st.counted.indexOf(info.bar) >= 0) return;
        st.counted.push(info.bar);
        A.sfx('tap');
        draw();
        if (st.counted.length === total) A.sfx('done');
      });

      var player = W.playToggle({
        label: tk('slides.bars.playCount'), className: 'btn-primary',
        start: function (done) { return W.playScore(sc, { beats: true, bars: true, onEnd: done }); }
      });
      var linesBtn = W.button(tk('slides.bars.showLines'), function () {
        linesOn = !linesOn;
        linesBtn.setAttribute('aria-pressed', String(linesOn));
        if (linesOn) sc.focus(['barline', 'final']); else sc.clearFocus();
      }, 'btn-sm', '|');
      linesBtn.setAttribute('aria-pressed', 'false');
      var resetBtn = W.button(t('ui.reset'), function () { st.counted = []; draw(); }, 'btn-ghost btn-sm', '↺');
      sp.tools.appendChild(player.el);
      sp.tools.appendChild(linesBtn);
      sp.tools.appendChild(resetBtn);
      sp.tools.appendChild(h('span', { class: 'spacer' }));
      sp.tools.appendChild(counter);
      sp.panel.appendChild(fb);
      draw();

      var labels = tk('slides.bars.qOptions');
      var q = W.miniChoice({
        question: tk('slides.bars.q'),
        options: labels.map(function (label, i) { return { label: label, correct: i === 0 }; })
          .sort(function (a, b) { return (+a.label) - (+b.label); }),
        right: tk('slides.bars.qRight'),
        wrong: tk('slides.bars.qWrong')
      });
      stage.appendChild(h('div', { class: 'panel' }, q.el));

      return {
        onTerm: function (part, on) {
          if (on) sc.focus(TERM_MAP[part] || [part], { pulse: false });
          else if (linesOn) sc.focus(['barline', 'final']);
          else sc.clearFocus();
        }
      };
    }
  });

  /* 10 — Lyrics ------------------------------------------------------------- */
  slides.push({
    id: 'lyrics', part: 'lyrics',
    mount: function (stage, L) {
      var st = L.state;
      st.speed = st.speed || 1;
      var sp = W.scorePanel(stage, song('twinkle'), {});
      var sc = sp.sc;
      var speed = W.segmented([{ value: 0.75, label: t('ui.slow') }, { value: 1, label: t('ui.normal') }], st.speed, function (v) {
        st.speed = v;
        player.restart();
      });
      var player = W.playToggle({
        label: tk('slides.lyrics.sing'), className: 'btn-primary', icon: '🎤',
        start: function (done) {
          sc.clearFocus();
          return W.playScore(sc, { bpm: Math.round(96 * st.speed), onEnd: done });
        }
      });
      sp.tools.appendChild(player.el);
      sp.tools.appendChild(speed.el);
      sc.focus(['lyrics'], { pad: 3 });
      L.dispose.timeout(function () { if (!player.playing) sc.clearFocus(); }, 2800);
      return { onTerm: termFocus(sc) };
    }
  });

  /* 11 — Label the score (practice game) -------------------------------------- */
  var LABELS = ['title', 'source', 'key', 'time', 'tempo', 'note', 'barline', 'final', 'lyrics'];
  // Where each pin goes (on a one-line score), chosen so pins never overlap.
  var PINS = {
    title: { place: 'below' }, source: { place: 'below' }, key: { place: 'above' },
    time: { place: 'right' }, tempo: { place: 'right' }, note: { place: 'above', pick: 8 },
    barline: { place: 'above', pick: 2 }, final: { place: 'below' }, lyrics: { place: 'below', pick: 4 }
  };
  var LABEL_MUSIC = '1 1 5 5 | 6 6 5 - | 4 4 3 3 | 2 2 1 - |]';

  slides.push({
    id: 'label',
    mount: function (stage, L) {
      var st = L.state;
      st.placed = st.placed || {};
      var selected = null;

      var bank = h('div', { class: 'label-bank', role: 'group' });
      var chips = {};
      LABELS.forEach(function (p) {
        var c = h('button', { type: 'button', class: 'chip', 'data-part': p, 'aria-pressed': 'false' },
          h('span', { class: 'dot' }), partName(p));
        c.addEventListener('click', function () {
          if (st.placed[p] !== undefined) return;
          selected = selected === p ? null : p;
          paintChips();
        });
        chips[p] = c;
        bank.appendChild(c);
      });
      stage.appendChild(h('div', { class: 'panel' }, h('h4', null, '🏷️ ' + tk('slides.label.bankTitle')), bank));

      var sp = W.scorePanel(stage, song('twinkle', { music: LABEL_MUSIC }), {});
      var sc = sp.sc;
      var fb = h('div', { class: 'feedback-line', role: 'status' });
      var doneBox = h('div');
      sp.panel.insertBefore(fb, sp.tools);
      sp.panel.appendChild(doneBox);
      var all = Array.prototype.slice.call(sc.svg.querySelectorAll('.jp-part'));

      function paintChips() {
        LABELS.forEach(function (p) {
          chips[p].classList.toggle('is-placed', st.placed[p] !== undefined);
          chips[p].setAttribute('aria-pressed', String(selected === p));
        });
      }
      function drawPins() {
        if (!sp.host.isConnected) return;
        sp.host.querySelectorAll('.pin').forEach(function (e) { e.remove(); });
        all.forEach(function (e) { e.classList.remove('is-labeled'); });
        Object.keys(st.placed).forEach(function (p) {
          var cfg = PINS[p];
          var els = sc.parts(p);
          els.forEach(function (e) { e.classList.add('is-labeled'); });
          var el = els[cfg.pick || 0] || els[0];
          var r = el ? sc.bbox(el) : null;
          if (r) W.pin(sp.host, sc, r, partName(p), p, cfg.place);
        });
      }
      function checkDone(celebrate) {
        util.clear(doneBox);
        if (Object.keys(st.placed).length < LABELS.length) return;
        doneBox.appendChild(h('div', { class: 'done-banner', style: { marginTop: '12px' } }, '🎉 ' + tk('slides.label.done')));
        if (celebrate) { A.sfx('done'); util.confetti(); }
      }

      sc.onPartClick(function (part, el) {
        if (!el) return;
        if (!selected) {
          feedback(fb, false, '👆 ' + tk('slides.label.pickFirst'));
          chips[LABELS.filter(function (p) { return st.placed[p] === undefined; })[0]].focus();
          return;
        }
        if (part === selected) {
          st.placed[part] = all.indexOf(el);
          feedback(fb, true, tk('slides.label.right', { part: partName(part) }));
          selected = null;
          A.sfx('correct');
          paintChips();
          drawPins();
          checkDone(true);
        } else {
          A.sfx('wrong');
          el.classList.add('is-wrong');
          setTimeout(function () { el.classList.remove('is-wrong'); }, 650);
          var chip = chips[selected];
          chip.classList.remove('shake');
          void chip.offsetWidth;
          chip.classList.add('shake');
          feedback(fb, false, tk('slides.label.wrong', { clicked: partName(part), part: partName(selected) }));
        }
      });

      sp.tools.appendChild(W.button(t('ui.reset'), function () {
        st.placed = {};
        selected = null;
        fb.textContent = '';
        paintChips();
        drawPins();
        checkDone(false);
      }, 'btn-ghost btn-sm', '↺'));

      paintChips();
      // Pins need the final layout, so draw them on the next frame.
      requestAnimationFrame(function () { drawPins(); checkDone(false); });
      var redraw = debounce(drawPins, 120);
      L.dispose.listen(window, 'resize', redraw);
      L.dispose.add(redraw.cancel);
      return {};
    }
  });

  /* 12 — Summary --------------------------------------------------------------- */
  slides.push({
    id: 'summary',
    mount: function (stage, L) {
      W.scorePanel(stage, song('twinkle'), { colorParts: true, animate: true });
      function item(p) {
        return h('li', { 'data-part': p }, h('span', { class: 'dot' }),
          h('span', null, h('b', null, partName(p)), ' — ', h('span', { html: util.richInline(tk('parts.' + p + '.desc')) })));
      }
      var recap = h('ul', { class: 'recap' });
      recap.appendChild(h('li', { class: 'recap-head' }, tk('slides.summary.headerTitle')));
      HEADER.forEach(function (p) { recap.appendChild(item(p)); });
      recap.appendChild(h('li', { class: 'recap-head' }, tk('slides.summary.bodyTitle')));
      ['note', 'rest', 'dash', 'barline', 'final', 'lyrics'].forEach(function (p) { recap.appendChild(item(p)); });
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

  var FRAC = function (a, b) {
    return '<span class="frac" style="font-size:22px"><span>' + a + '</span><i class="bar" style="height:3px;margin:3px 0"></i><span>' + b + '</span></span>';
  };
  var FINAL_SVG = '<svg width="26" height="36" viewBox="0 0 26 36" aria-label="final bar line"><line x1="8" y1="3" x2="8" y2="33" stroke="currentColor" stroke-width="2"/><rect x="13" y="3" width="6" height="30" fill="currentColor"/></svg>';

  var quiz = [
    { id: 'q1', type: 'hotspot', score: function () { return song('mary'); }, render: { lines: 1 }, answer: 'title' },
    { id: 'q2', type: 'choice', answer: 0 },
    { id: 'q3', type: 'choice', answer: 0 },
    { id: 'q4', type: 'hotspot', score: function () { return song('ode'); }, render: { lines: 1 }, answer: 'key' },
    { id: 'q5', type: 'choice', answer: 0 },
    { id: 'q6', type: 'truefalse', answer: false },
    { id: 'q7', type: 'choice', answer: 0 },
    { id: 'q8', type: 'listen', answer: 1, shuffle: false, play: function (done) { return playMeter(3, 4, done); } },
    { id: 'q9', type: 'choice', answer: 0 },
    { id: 'q10', type: 'hotspot', score: function () { return song('tigers'); }, render: {}, answer: 'final' },
    { id: 'q11', type: 'multi', answers: [0, 1, 2, 5] },
    {
      id: 'q12', type: 'match',
      left: ['<span class="sym-big">1 = D</span>', FRAC(2, 4), '<span class="sym-big">♩= 88</span>', FINAL_SVG]
    }
  ];

  /* ------------------------------------------------------------------ */
  /* extra practice: question generators (fresh questions every time)     */
  /* Levels: 1 = basic, 2 = harder, 3 = advanced.                         */
  /* ------------------------------------------------------------------ */

  var P = MT.Practice;
  function pk(key, params) { return tk('practice.' + key, params); }
  function pkf(key, i, params) { return P.fmt(pk(key)[i], params || {}); }
  function solfOf(d) { return tk('slides.notes.solfege')[d - 1]; }
  var SONG_IDS = ['twinkle', 'jingle', 'ode', 'mary', 'tigers'];
  var LETTER_NAMES = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
  var NAT = [0, 2, 4, 5, 7, 9, 11];
  var TF_ANSWERS = [false, true, true, false, true, false, true, true, false, true, true, false];
  var BAR_PATTERNS = ['1 2 3 4', '5 - 3 -', '1 1 5 5', '6 6 5 -', '4 4 3 3', '2 2 1 -', '3 - - -', '5 5 6 5',
    '1 - 0 1', '3 4 5 -', '6 5 4 3', '2 - 0 0', '1 3 5 3', '4 - 2 -'];

  /** Correctly spelled major scale: majorScale('G') -> ['G', 'A', 'B', 'C', 'D', 'E', 'F♯'] */
  function majorScale(key) {
    var acc = key.charAt(0) === 'b' ? -1 : key.charAt(0) === '#' ? 1 : 0;
    var li0 = LETTER_NAMES.indexOf(key.replace(/^[b#]/, ''));
    var tonic = (NAT[li0] + acc + 12) % 12;
    var out = [];
    for (var d = 1; d <= 7; d++) {
      var li = (li0 + d - 1) % 7;
      var diff = ((tonic + DEG[d]) % 12 - NAT[li] + 12) % 12;
      out.push(LETTER_NAMES[li] + (diff === 1 ? '♯' : diff === 11 ? '♭' : ''));
    }
    return out;
  }

  function randomMelody(nBars) {
    var bars = [];
    for (var i = 0; i < nBars; i++) bars.push(P.pick(BAR_PATTERNS));
    var lines = [];
    for (var j = 0; j < nBars; j += 4) lines.push(bars.slice(j, j + 4).join(' | ') + (j + 4 >= nBars ? ' |]' : ' |'));
    return lines.join('\n');
  }

  function countBarsGen(id, level, min, max) {
    return {
      id: id, level: level, make: function () {
        var n = P.int(min, max);
        var music = randomMelody(n);
        var others = [n - 2, n - 1, n + 1, n + 2, n + 4].filter(function (x) { return x >= 2; });
        var q = P.choice({
          correct: n, others: others, keepOrder: function (a, b) { return a - b; }, sig: music,
          label: function (x) { return String(x); },
          prompt: function () { return pk('bars'); },
          explain: function () { return pk('barsExplain', { n: n }); }
        });
        q.visual = function (el) { J.render(el, { key: 'C', time: [4, 4], music: music }, { header: false }); };
        return q;
      }
    };
  }

  var practice = [
    { id: 'tapPart', level: 1, make: function () {
      var sid = P.pick(SONG_IDS);
      var parts = ['title', 'source', 'key', 'time', 'tempo', 'final', 'barline'];
      if (sid === 'twinkle') parts.push('lyrics');
      var part = P.pick(parts);
      return {
        type: 'hotspot', answer: part, sig: sid + part,
        score: function () { return song(sid); }, render: part === 'final' ? {} : { lines: 1 },
        texts: function () { return { prompt: pk('tapPart', { part: partName(part) }), explain: tk('parts.' + part + '.desc') }; }
      };
    } },

    { id: 'zone', level: 1, make: function () {
      var part = P.pick(['title', 'source', 'key', 'time', 'tempo', 'note', 'barline', 'final', 'lyrics']);
      var header = HEADER.indexOf(part) >= 0;
      return P.choice({
        correct: header ? 0 : 1, others: [0, 1], n: 2, keepOrder: true, sig: part,
        label: function (i) { return pk('zoneOptions')[i]; },
        prompt: function () { return pk('zone', { part: partName(part) }); },
        explain: function () { return pk(header ? 'zoneHeader' : 'zoneBody', { part: partName(part) }); }
      });
    } },

    { id: 'keyDo', level: 1, make: function () {
      var key = P.pick(KEYS);
      return P.choice({
        correct: key, others: KEYS, sig: key,
        label: function (k) { return J.keyLabel(k); },
        prompt: function () { return pk('keyDo', { key: J.keyLabel(key) }); },
        explain: function () { return pk('keyDoExplain', { key: J.keyLabel(key) }); }
      });
    } },

    { id: 'beats', level: 1, make: function () {
      var a = P.pick([2, 3, 4]);
      return P.choice({
        correct: a, others: [2, 3, 4, 1], n: 4, keepOrder: function (x, y) { return x - y; }, sig: String(a),
        label: function (x) { return String(x); },
        prompt: function () { return pk('beats', { a: a }); },
        explain: function () { return pk('beatsExplain', { a: a }); }
      });
    } },

    { id: 'bpm', level: 1, make: function () {
      var bpm = P.pick([60, 72, 88, 96, 108, 120, 132]);
      return P.choice({
        correct: 0, others: [0, 1, 2, 3], sig: String(bpm),
        label: function (i) { return pkf('bpmOptions', i, { bpm: bpm }); },
        prompt: function () { return pk('bpm', { bpm: bpm }); },
        explain: function () { return pk('bpmExplain', { bpm: bpm }); }
      });
    } },

    { id: 'faster', level: 1, make: function () {
      var pair = P.sample([60, 66, 72, 80, 88, 96, 108, 120, 132, 144], 2);
      var fast = Math.max(pair[0], pair[1]), slow = Math.min(pair[0], pair[1]);
      return P.choice({
        correct: fast, others: [slow], n: 2, sig: fast + '/' + slow,
        label: function (x) { return '`♩= ' + x + '`'; },
        prompt: function () { return pk('faster'); },
        explain: function () { return pk('fasterExplain', { fast: fast, slow: slow }); }
      });
    } },

    { id: 'credits', level: 1, make: function () {
      var two = P.sample([0, 1, 2, 3, 4, 5], 2);
      var role = P.pick(['melody', 'words']);
      var names = function () { return pk('names'); };
      return P.choice({
        correct: role === 'melody' ? 'b' : 'a', others: ['a', 'b', 'both', 'none'], n: 4, sig: two.join() + role,
        label: function (id) {
          if (id === 'a') return names()[two[0]];
          if (id === 'b') return names()[two[1]];
          return pk(id === 'both' ? 'creditsBoth' : 'creditsNone');
        },
        prompt: function () { return pk('credits', { a: names()[two[0]], b: names()[two[1]], role: pk(role === 'melody' ? 'roleMelody' : 'roleWords') }); },
        explain: function () { return pk('creditsExplain', { a: names()[two[0]], b: names()[two[1]] }); }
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

    { id: 'beatNote', level: 2, make: function () {
      var a = P.pick([2, 3, 4]);
      return P.choice({
        correct: 0, others: [0, 1, 2, 3], sig: String(a),
        label: function (i) { return pk('beatNoteOptions')[i]; },
        prompt: function () { return pk('beatNote', { a: a }); },
        explain: function () { return pk('beatNoteExplain'); }
      });
    } },

    { id: 'tempoWord', level: 2, make: function () {
      var i = P.int(0, 4);
      return P.choice({
        correct: i, others: [0, 1, 2, 3, 4], sig: String(i),
        label: function (k) { return pk('tempoWords')[k]; },
        prompt: function () { return pk('tempoWord', { meaning: pk('tempoMeaning')[i] }); },
        explain: function () { return pk('tempoWordExplain', { word: pk('tempoWords')[i], meaning: pk('tempoMeaning')[i] }); }
      });
    } },

    countBarsGen('bars', 2, 3, 8),

    { id: 'match', level: 2, make: function () {
      var key = P.pick(KEYS), a = P.pick([2, 3, 4]), bpm = P.pick([72, 88, 96, 120]);
      var ALL = {
        key: '<span class="sym-big">1 = ' + J.keyLabel(key) + '</span>',
        time: FRAC(a, 4),
        tempo: '<span class="sym-big">♩= ' + bpm + '</span>',
        rest: '<span class="sym-big">0</span>',
        dash: '<span class="sym-big">–</span>',
        final: FINAL_SVG
      };
      var chosen = P.sample(Object.keys(ALL), 4);
      return {
        type: 'match', sig: chosen.join(), left: chosen.map(function (p) { return ALL[p]; }),
        texts: function () { return { prompt: pk('match'), right: chosen.map(partName), explain: pk('matchExplain') }; }
      };
    } },

    { id: 'meter', level: 2, make: function () {
      var a = P.pick([2, 3, 4]);
      var bpm = P.int(88, 120);
      return P.choice({
        type: 'listen', correct: a, others: [2, 3, 4], n: 3, keepOrder: function (x, y) { return x - y; }, sig: a + '@' + bpm,
        play: function (done) { return playMeter(a, 4, done, bpm); },
        label: function (x) { return '`' + x + '/4`'; },
        prompt: function () { return pk('meter'); },
        explain: function () { return pk('meterExplain', { a: a }); }
      });
    } },

    { id: 'keyMap', level: 3, make: function () {
      var key = P.pick(KEYS), d = P.int(2, 7);
      var sc = majorScale(key);
      var ans = sc[d - 1];
      var twin = ans.length > 1 ? ans.charAt(0) : ans + '♯'; // F♯ <-> F: the tempting wrong answer
      return P.choice({
        correct: ans, others: sc.concat([twin]), sig: key + d,
        label: function (x) { return x; },
        prompt: function () { return pk('keyMap', { key: J.keyLabel(key), deg: d, solf: solfOf(d) }); },
        explain: function () { return pk('keyMapExplain', { key: J.keyLabel(key), scale: sc.join(' '), deg: d, ans: ans }); }
      });
    } },

    { id: 'keyMapReverse', level: 3, make: function () {
      var key = P.pick(KEYS), d = P.int(2, 7);
      var sc = majorScale(key);
      return P.choice({
        correct: d, others: [1, 2, 3, 4, 5, 6, 7], sig: key + d,
        label: function (x) { return '`' + x + '` (' + solfOf(x) + ')'; },
        prompt: function () { return pk('keyMapReverse', { key: J.keyLabel(key), letter: sc[d - 1] }); },
        explain: function () { return pk('keyMapExplain', { key: J.keyLabel(key), scale: sc.join(' '), deg: d, ans: sc[d - 1] }); }
      });
    } },

    countBarsGen('barsHard', 3, 9, 14)
  ];

  MT.registerLesson({ id: '1-1', code: '1.1', chapter: 1, key: K, slides: slides, quiz: quiz, practice: practice,
    _test: { majorScale: majorScale } });
})();
