/*
 * quiz.js — end-of-lesson quiz engine, plus the "extra practice" mode.
 *
 * Question types (a lesson's `quiz` array; texts in <key>.quiz.<id>.*):
 *   choice     { answer: index into options }               texts: prompt, options[], explain
 *   truefalse  { answer: true | false }                      texts: prompt, explain
 *   multi      { answers: [indices] }                        texts: prompt, options[], explain
 *   listen     { answer, play(onEnd) -> handle }             texts: prompt, options[], explain
 *   hotspot    { score() -> score, render: {...}, answer: 'part' | ['parts'] | answerNotes: [i] }
 *   piano      { answer: 'C' | answerMidi: [60] }            texts: prompt, explain
 *   match      { left: [html…] } (left[i] pairs with right[i]) texts: prompt, right[], explain
 *
 * Extra practice (#/lesson/<id>/practice): questions come from the lesson's
 * `practice` generators ({ id, level: 1|2|3, make() -> question }). A generated
 * question carries its own texts as q.texts() -> { prompt, options, right, explain },
 * evaluated at render time, so switching language re-renders it in place.
 * Sets get harder as they go: basic first, then harder, then advanced.
 *
 * Responses are stored by index (language-independent), so switching
 * language mid-quiz keeps the learner's answers.
 */
(function () {
  'use strict';
  var MT = window.MT;
  var util = MT.util;
  var h = util.h;
  var S = util.s;
  var t = MT.t;

  var sessions = {};
  var PAIR_COLORS = ['#2f80ed', '#e4572e', '#1e9e5a', '#8e5cd9', '#ef8a17', '#d6457a'];
  var TYPE_ICON = { choice: '◉', multi: '☑', truefalse: '⚖️', hotspot: '👆', listen: '🎧', match: '🔗', piano: '🎹' };
  var PRACTICE_SIZES = [10, 25, 50];

  function range(n) { var a = []; for (var i = 0; i < n; i++) a.push(i); return a; }

  /** Text of a question: generated questions carry their own, others come from the dictionary. */
  function qt(lesson, q, field) {
    if (q.texts) return q.texts()[field];
    return t(lesson.key + '.quiz.' + q.id + '.' + field);
  }

  function newState(lesson, questions) {
    var st = { idx: 0, phase: 'answer', responses: {}, results: {}, orders: {}, score: null, questions: questions || lesson.quiz };
    st.questions.forEach(function (q) {
      if (q.type === 'choice' || q.type === 'multi' || q.type === 'listen') {
        var n = (qt(lesson, q, 'options') || []).length;
        st.orders[q.id] = q.shuffle === false ? range(n) : util.shuffle(range(n));
      } else if (q.type === 'match') {
        var m = q.left.length, o;
        do { o = util.shuffle(range(m)); } while (m > 1 && o.every(function (v, i) { return v === i; }));
        st.orders[q.id] = o;
      }
    });
    return st;
  }

  /* ------------------------------------------------------------------ */
  /* Practice sets                                                        */
  /* ------------------------------------------------------------------ */

  /*
   * Difficulty bands: choose the LEVEL first (fixed odds per band), then a generator
   * of that level. This keeps the same ramp whatever the number of generators per level.
   */
  var BANDS = [
    { until: 0.30, odds: [[1, 1]] },                       // first 30%: basic only
    { until: 0.65, odds: [[1, 0.3], [2, 0.7]] },            // up to 65%: mostly harder
    { until: 1.01, odds: [[1, 0.1], [2, 0.2], [3, 0.7]] }   // last 35%: mostly advanced
  ];

  function pickLevel(p, byLevel) {
    var band = BANDS.filter(function (b) { return p < b.until; })[0];
    var r = Math.random(), acc = 0, lv = band.odds[band.odds.length - 1][0];
    for (var i = 0; i < band.odds.length; i++) {
      acc += band.odds[i][1];
      if (r < acc) { lv = band.odds[i][0]; break; }
    }
    // A level without generators falls back to the nearest lower level (then any level).
    while (lv > 1 && !byLevel[lv].length) lv--;
    if (!byLevel[lv].length) lv = [1, 2, 3].filter(function (x) { return byLevel[x].length; })[0];
    return lv;
  }

  /** Build `count` fresh questions, getting harder as the set goes on. */
  function buildPractice(lesson, count) {
    var gens = lesson.practice || [];
    var byLevel = { 1: [], 2: [], 3: [] };
    gens.forEach(function (g) { byLevel[g.level || 1].push(g); });
    var out = [];
    var seen = {};
    var last = null;
    for (var i = 0; i < count; i++) {
      var lv = pickLevel(i / count, byLevel);
      // Within the level, avoid the same generator twice in a row when there's a choice.
      var pool = byLevel[lv].filter(function (g) { return g !== last; });
      if (!pool.length) pool = byLevel[lv];
      var q = null;
      for (var tries = 0; tries < 30 && !q; tries++) {
        var g = pool[Math.floor(Math.random() * pool.length)];
        var cand = g.make();
        var sig = g.id + ':' + (cand.sig || '');
        if (!seen[sig] || tries === 29) { seen[sig] = true; cand.level = g.level || 1; cand.gen = g.id; q = cand; last = g; }
      }
      q.id = 'p' + i;
      out.push(q);
    }
    return out;
  }

  /* Small helpers lessons use to write generators. */
  var P = {
    pick: function (arr) { return arr[Math.floor(Math.random() * arr.length)]; },
    int: function (a, b) { return a + Math.floor(Math.random() * (b - a + 1)); },
    sample: function (arr, n) { return util.shuffle(arr).slice(0, n); },
    fmt: function (str, params) {
      return String(str).replace(/\{\{(\w+)\}\}/g, function (m, k) { return params[k] !== undefined ? params[k] : m; });
    },
    /**
     * Choice-style question: the first option is correct (the engine shuffles the display order).
     * o: { correct, others: [...], n (total options, default 4), label(id) -> text, prompt() , explain(), sig,
     *      type: 'choice' | 'listen', play, keepOrder }
     */
    choice: function (o) {
      var n = o.n || 4;
      var others = o.others.filter(function (x) { return x !== o.correct; });
      var ids = [o.correct].concat(P.sample(others, n - 1));
      if (o.keepOrder) ids.sort(o.keepOrder === true ? undefined : o.keepOrder);
      return {
        type: o.type || 'choice', answer: ids.indexOf(o.correct), shuffle: o.keepOrder ? false : undefined,
        play: o.play, sig: o.sig,
        texts: function () { return { prompt: o.prompt(), options: ids.map(o.label), explain: o.explain() }; }
      };
    },
    truefalse: function (o) {
      return { type: 'truefalse', answer: o.answer, sig: o.sig, texts: function () { return { prompt: o.prompt(), explain: o.explain() }; } };
    }
  };

  /* ------------------------------------------------------------------ */
  /* Question type controllers                                            */
  /* Each returns { complete(), check() -> bool, reveal(), destroy? }     */
  /* ------------------------------------------------------------------ */

  function single(c, labels, order, answer) {
    var wrap = h('div', { class: 'opts' + (labels.length === 2 ? ' two' : '') });
    var btns = {};
    order.forEach(function (oi, pos) {
      var b = h('button', {
        type: 'button', class: 'opt', 'data-letter': String.fromCharCode(65 + pos),
        'aria-pressed': 'false', html: util.richInline(labels[oi])
      });
      b.addEventListener('click', function () {
        if (c.locked()) return;
        c.st.responses[c.q.id] = oi;
        paint();
        c.changed();
      });
      btns[oi] = b;
      wrap.appendChild(b);
    });
    c.body.appendChild(wrap);
    function paint() {
      var r = c.st.responses[c.q.id];
      Object.keys(btns).forEach(function (k) { btns[k].setAttribute('aria-pressed', String(+k === r)); });
    }
    paint();
    return {
      complete: function () { return c.st.responses[c.q.id] !== undefined; },
      check: function () { return c.st.responses[c.q.id] === answer; },
      reveal: function () {
        var r = c.st.responses[c.q.id];
        Object.keys(btns).forEach(function (k) { btns[k].disabled = true; btns[k].setAttribute('aria-pressed', 'false'); });
        if (btns[answer]) btns[answer].classList.add('right');
        if (r !== answer && btns[r]) btns[r].classList.add('wrong');
      }
    };
  }

  var TYPES = {
    choice: function (c) {
      return single(c, c.txt('options'), c.st.orders[c.q.id], c.q.answer);
    },

    truefalse: function (c) {
      return single(c, t('quiz.tf'), [0, 1], c.q.answer ? 0 : 1);
    },

    listen: function (c) {
      var box = h('div', { class: 'listen-box' });
      var btn = h('button', { type: 'button', class: 'listen-btn', 'aria-label': t('quiz.listenPlay') }, '▶');
      var handle = null;
      btn.addEventListener('click', function () {
        if (handle && handle.playing) { handle.stop(); return; }
        MT.audio.unlock();
        btn.classList.add('playing');
        btn.textContent = '■';
        handle = c.q.play(function () {
          handle = null;
          btn.classList.remove('playing');
          btn.textContent = '▶';
        });
      });
      box.appendChild(btn);
      box.appendChild(h('div', { class: 'muted small' }, t('quiz.listenHint')));
      c.body.appendChild(box);
      var ctl = single(c, c.txt('options'), c.st.orders[c.q.id], c.q.answer);
      ctl.destroy = function () { if (handle) handle.stop(); };
      return ctl;
    },

    multi: function (c) {
      var labels = c.txt('options');
      var order = c.st.orders[c.q.id];
      var answers = c.q.answers;
      var sel = c.st.responses[c.q.id] || (c.st.responses[c.q.id] = []);
      c.hint.textContent = t('quiz.multiHint');
      var wrap = h('div', { class: 'opts two' });
      var btns = {};
      order.forEach(function (oi) {
        var b = h('button', { type: 'button', class: 'opt multi', 'aria-pressed': 'false', html: util.richInline(labels[oi]) });
        b.addEventListener('click', function () {
          if (c.locked()) return;
          var at = sel.indexOf(oi);
          if (at >= 0) sel.splice(at, 1); else sel.push(oi);
          paint();
          c.changed();
        });
        btns[oi] = b;
        wrap.appendChild(b);
      });
      c.body.appendChild(wrap);
      function paint() {
        Object.keys(btns).forEach(function (k) { btns[k].setAttribute('aria-pressed', String(sel.indexOf(+k) >= 0)); });
      }
      paint();
      return {
        complete: function () { return sel.length > 0; },
        check: function () {
          return sel.length === answers.length && answers.every(function (a) { return sel.indexOf(a) >= 0; });
        },
        reveal: function () {
          Object.keys(btns).forEach(function (k) {
            var i = +k, b = btns[k];
            var inAns = answers.indexOf(i) >= 0, inSel = sel.indexOf(i) >= 0;
            b.disabled = true;
            if (inAns && inSel) b.classList.add('right');
            else if (inSel) b.classList.add('wrong');
            else if (inAns) b.classList.add('missed');
          });
        }
      };
    },

    hotspot: function (c) {
      c.hint.textContent = t('quiz.hotspotHint');
      var wrapEl = h('div', { class: 'q-score' });
      c.body.appendChild(wrapEl);
      var sc = MT.Jianpu.render(wrapEl, c.q.score(), Object.assign({}, c.q.render || {}));
      var all = Array.prototype.slice.call(sc.svg.querySelectorAll('.jp-part'));
      var answers = [].concat(c.q.answer || []);
      // Optional: target specific notes by index instead of a part type.
      var noteAnswers = c.q.answerNotes || null;
      sc.onPartClick(function (part, el) {
        if (c.locked() || !el) return;
        c.st.responses[c.q.id] = all.indexOf(el);
        paint();
        c.changed();
      });
      function paint() {
        all.forEach(function (e) { e.classList.remove('is-picked'); });
        var r = c.st.responses[c.q.id];
        if (r !== undefined && all[r]) all[r].classList.add('is-picked');
      }
      paint();
      function isAnswer(el) {
        if (!el) return false;
        if (noteAnswers) {
          return el.getAttribute('data-part') === 'note' && noteAnswers.indexOf(+el.getAttribute('data-i')) >= 0;
        }
        return answers.indexOf(el.getAttribute('data-part')) >= 0;
      }
      function pickedOk() { return isAnswer(all[c.st.responses[c.q.id]]); }
      return {
        complete: function () { return c.st.responses[c.q.id] !== undefined; },
        check: pickedOk,
        reveal: function () {
          var el = all[c.st.responses[c.q.id]];
          all.forEach(function (e) { e.classList.remove('is-picked'); });
          var ok = pickedOk();
          if (el) el.classList.add(ok ? 'is-right' : 'is-wrong');
          if (!ok) all.filter(isAnswer).forEach(function (e) { e.classList.add('is-right'); });
          sc.svg.classList.remove('jp-interactive');
        }
      };
    },

    piano: function (c) {
      c.hint.textContent = t('quiz.pianoHint');
      var LETTERS = { 0: 'C', 2: 'D', 4: 'E', 5: 'F', 7: 'G', 9: 'A', 11: 'B' };
      var pn = MT.W.piano({
        from: c.q.from || 60, octaves: c.q.octaves || 2,
        onKey: function (m) {
          if (c.locked()) return;
          c.st.responses[c.q.id] = m;
          paint();
          c.changed();
        }
      });
      if (c.q.hideNames !== false) pn.el.classList.add('hide-names');
      c.body.appendChild(h('div', { class: 'q-piano' }, pn.el));
      function isAnswer(m) {
        if (m === undefined) return false;
        if (c.q.answerMidi !== undefined) return [].concat(c.q.answerMidi).indexOf(m) >= 0;
        return LETTERS[m % 12] === c.q.answer;
      }
      function paint() {
        Object.keys(pn.keys).forEach(function (k) {
          pn.keys[k].classList.toggle('picked', +k === c.st.responses[c.q.id]);
        });
      }
      paint();
      return {
        complete: function () { return c.st.responses[c.q.id] !== undefined; },
        check: function () { return isAnswer(c.st.responses[c.q.id]); },
        reveal: function () {
          var r = c.st.responses[c.q.id];
          var ok = isAnswer(r);
          pn.el.classList.remove('hide-names');
          Object.keys(pn.keys).forEach(function (k) {
            var m = +k;
            pn.keys[k].classList.remove('picked');
            if (m === r) pn.keys[k].classList.add(ok ? 'right' : 'wrong');
            else if (!ok && isAnswer(m)) pn.keys[k].classList.add('right');
          });
        }
      };
    },

    match: function (c) {
      c.hint.textContent = t('quiz.matchHint');
      var rights = c.txt('right');
      var order = c.st.orders[c.q.id];
      var resp = c.st.responses[c.q.id] || (c.st.responses[c.q.id] = { pairs: {} });
      var selLeft = null;
      var colL = h('div', { class: 'col' });
      var colR = h('div', { class: 'col' });
      var lBtns = c.q.left.map(function (html, i) {
        var b = h('button', { type: 'button', class: 'opt', html: html + '<span class="tag"></span>' });
        b.addEventListener('click', function () { clickLeft(i); });
        colL.appendChild(b);
        return b;
      });
      var rBtns = {};
      order.forEach(function (ri) {
        var b = h('button', { type: 'button', class: 'opt', html: util.richInline(rights[ri]) + '<span class="tag"></span>' });
        b.addEventListener('click', function () { clickRight(ri); });
        colR.appendChild(b);
        rBtns[ri] = b;
      });
      c.body.appendChild(h('div', { class: 'match' }, colL, colR));

      function leftOf(ri) {
        for (var k in resp.pairs) { if (resp.pairs[k] === ri) return +k; }
        return -1;
      }
      function clickLeft(i) {
        if (c.locked()) return;
        if (resp.pairs[i] !== undefined) { delete resp.pairs[i]; selLeft = null; }
        else selLeft = selLeft === i ? null : i;
        paint();
        c.changed();
      }
      function clickRight(ri) {
        if (c.locked()) return;
        var l = leftOf(ri);
        if (l >= 0) { delete resp.pairs[l]; paint(); c.changed(); return; }
        if (selLeft === null) {
          // Be forgiving: pair with the first unpaired item on the left.
          for (var i = 0; i < lBtns.length; i++) { if (resp.pairs[i] === undefined) { selLeft = i; break; } }
          if (selLeft === null) return;
        }
        resp.pairs[selLeft] = ri;
        selLeft = null;
        paint();
        c.changed();
      }
      function paint() {
        lBtns.forEach(function (b, i) {
          var paired = resp.pairs[i] !== undefined;
          b.classList.toggle('paired', paired);
          b.classList.toggle('sel', selLeft === i);
          if (paired) b.style.setProperty('--pair', PAIR_COLORS[i % PAIR_COLORS.length]);
          else b.style.removeProperty('--pair');
        });
        Object.keys(rBtns).forEach(function (k) {
          var l = leftOf(+k);
          rBtns[k].classList.toggle('paired', l >= 0);
          if (l >= 0) rBtns[k].style.setProperty('--pair', PAIR_COLORS[l % PAIR_COLORS.length]);
          else rBtns[k].style.removeProperty('--pair');
        });
      }
      paint();
      return {
        complete: function () { return Object.keys(resp.pairs).length === c.q.left.length; },
        check: function () { return c.q.left.every(function (_, i) { return resp.pairs[i] === i; }); },
        reveal: function () {
          lBtns.forEach(function (b, i) {
            b.disabled = true;
            var ok = resp.pairs[i] === i;
            b.classList.add(ok ? 'right' : 'wrong');
            if (!ok) b.appendChild(h('span', { class: 'small', style: { color: 'var(--ok)', fontWeight: '700' } }, '→ ' + MT.plain(rights[i])));
          });
          Object.keys(rBtns).forEach(function (k) { rBtns[k].disabled = true; });
        }
      };
    }
  };

  /* ------------------------------------------------------------------ */
  /* View                                                                 */
  /* ------------------------------------------------------------------ */

  /**
   * opts.mode: 'quiz' (default) | 'practice'
   */
  function mount(main, lesson, opts) {
    var practice = !!(opts && opts.mode === 'practice');
    var key = String(lesson.id) + (practice ? ':practice' : '');
    var st = sessions[key];
    if (!st || st.phase === 'done') {
      st = practice ? null : (sessions[key] = newState(lesson));
      if (practice) delete sessions[key];
    }
    var root = h('div', { class: 'quiz' + (practice ? ' practice' : '') });
    main.appendChild(root);
    var cleanup = null;

    function startPractice(size) {
      st = sessions[key] = newState(lesson, buildPractice(lesson, size));
      st.size = size;
      render(true);
      window.scrollTo({ top: 0 });
    }

    /** Title with the "⋯" progress menu and (in the quiz) a link to extra practice. */
    function titleRow() {
      var title = practice ? t('quiz.practiceTitle', { n: lesson.code || lesson.id }) : t('quiz.title', { n: lesson.code || lesson.id });
      var row = h('div', { class: 'quiz-title-row' }, h('h2', { class: 'section-title' }, title));
      row.appendChild(h('span', { class: 'spacer' }));
      if (!practice && lesson.practice && lesson.practice.length) {
        row.appendChild(h('a', { class: 'btn btn-sm practice-link', href: '#/lesson/' + lesson.id + '/practice' }, '🎯 ' + t('quiz.practiceLink')));
      }
      var menu = MT.W.Reset.menu(lesson, {
        onQuiz: function () {
          st = practice ? null : (sessions[key] = newState(lesson));
          render(true);
          window.scrollTo({ top: 0 });
        },
        onLesson: function () { location.hash = '#/lesson/' + lesson.id + '/1'; }
      });
      if (menu) row.appendChild(menu);
      return row;
    }

    function render(animate) {
      if (cleanup) { try { cleanup(); } catch (e) { console.error(e); } cleanup = null; }
      MT.audio.stop();
      util.clear(root);
      if (!st) renderSetup(animate);
      else if (st.phase === 'done') renderResults(animate);
      else renderQuestion(animate);
    }

    /* ---------- practice: choose a length ---------- */
    function renderSetup(animate) {
      root.appendChild(titleRow());
      var prog = MT.progress.get(lesson.id);
      var card = h('div', { class: 'quiz-card practice-setup' + (animate ? ' enter' : '') });
      card.appendChild(h('div', { class: 'big-emoji', 'aria-hidden': 'true' }, '🎯'));
      card.appendChild(h('h3', null, t('quiz.practiceSetupTitle')));
      card.appendChild(h('div', { class: 'rich', html: util.rich(t('quiz.practiceSetupBody')) }));
      card.appendChild(h('div', { class: 'level-legend' },
        [1, 2, 3].map(function (lv) { return h('span', { class: 'q-level lv' + lv }, levelDots(lv) + ' ' + t('quiz.level' + lv)); })));
      var sizes = h('div', { class: 'practice-sizes' });
      PRACTICE_SIZES.forEach(function (n) {
        var b = h('button', { type: 'button', class: 'size-btn' + (n === 50 ? ' adv' : ''), 'data-size': n },
          h('b', null, String(n)),
          h('span', null, t('quiz.practiceSize' + n)));
        b.addEventListener('click', function () { startPractice(n); });
        sizes.appendChild(b);
      });
      card.appendChild(sizes);
      if (prog.practiceBest !== undefined) card.appendChild(h('p', { class: 'muted small' }, t('quiz.practiceBest', { n: prog.practiceBest })));
      root.appendChild(card);
    }

    function levelDots(lv) { return lv === 1 ? '●' : lv === 2 ? '●●' : '●●●'; }

    function renderQuestion(animate) {
      var qs = st.questions;
      var q = qs[st.idx];
      var txt = function (field) { return qt(lesson, q, field); };

      root.appendChild(titleRow());
      if (st.idx === 0 && st.phase === 'answer') root.appendChild(h('p', { class: 'muted' }, t(practice ? 'quiz.practiceIntro' : 'quiz.intro', { total: qs.length })));
      root.appendChild(h('div', { class: 'quiz-head' },
        h('div', { class: 'progress' }, h('i', { style: { width: (st.idx / qs.length * 100) + '%' } })),
        h('div', { class: 'count muted small' }, t('quiz.progress', { n: st.idx + 1, total: qs.length }))));

      var card = h('div', { class: 'quiz-card' + (animate ? ' enter' : '') });
      var top = h('div', { class: 'q-top' }, h('div', { class: 'q-type' }, (TYPE_ICON[q.type] || '') + ' ' + t('quiz.types.' + q.type)));
      if (practice && q.level) top.appendChild(h('span', { class: 'q-level lv' + q.level, title: t('quiz.level' + q.level) }, levelDots(q.level) + ' ' + t('quiz.level' + q.level)));
      card.appendChild(top);
      card.appendChild(h('div', { class: 'q-prompt rich', html: util.rich(txt('prompt')) }));
      var body = h('div', { class: 'q-body' });
      var fbBox = h('div', { 'aria-live': 'polite' });
      var hint = h('span', { class: 'muted small spacer' });
      var btn = h('button', { type: 'button', class: 'btn btn-primary btn-lg' });
      card.appendChild(body);
      card.appendChild(fbBox);
      card.appendChild(h('div', { class: 'q-actions' }, hint, btn));
      root.appendChild(card);

      var ctl;
      // Generated questions may draw something (e.g. a score) above the answer options.
      if (q.visual) { var vis = h('div', { class: 'q-visual' }); body.appendChild(vis); q.visual(vis); }
      ctl = TYPES[q.type]({
        body: body, q: q, st: st, lesson: lesson, hint: hint, txt: txt,
        changed: paintBtn,
        locked: function () { return st.phase !== 'answer'; }
      });
      cleanup = ctl.destroy || null;

      function paintBtn() {
        if (st.phase === 'answer') {
          btn.textContent = t('quiz.check');
          btn.disabled = !ctl.complete();
        } else {
          btn.textContent = st.idx === qs.length - 1 ? t('quiz.finish') : t('quiz.next');
          btn.disabled = false;
        }
      }
      function showFeedback(ok) {
        hint.textContent = '';
        util.clear(fbBox);
        fbBox.appendChild(h('div', { class: 'q-feedback ' + (ok ? 'ok' : 'bad') },
          h('div', { class: 'big', 'aria-hidden': 'true' }, ok ? '✅' : '💡'),
          h('div', null,
            h('div', { class: 'title' }, ok ? t('quiz.correct') : t('quiz.incorrect')),
            h('div', { class: 'rich', html: util.rich(txt('explain')) }))));
      }
      btn.addEventListener('click', function () {
        if (st.phase === 'answer') {
          if (!ctl.complete()) return;
          var ok = ctl.check();
          st.results[q.id] = ok;
          st.phase = 'feedback';
          MT.audio.stop();
          MT.audio.sfx(ok ? 'correct' : 'wrong');
          ctl.reveal();
          showFeedback(ok);
          paintBtn();
          btn.focus();
        } else {
          st.idx++;
          if (st.idx >= qs.length) { st.phase = 'done'; finish(); }
          else st.phase = 'answer';
          render(true);
          window.scrollTo({ top: 0, behavior: util.reducedMotion ? 'auto' : 'smooth' });
        }
      });

      if (st.phase === 'feedback') { ctl.reveal(); showFeedback(!!st.results[q.id]); }
      paintBtn();
    }

    function finish() {
      var qs = st.questions;
      var n = qs.filter(function (q) { return st.results[q.id]; }).length;
      var pct = Math.round(n / qs.length * 100);
      var prev = MT.progress.get(lesson.id);
      var bestKey = practice ? 'practiceBest' : 'quizBest';
      st.score = {
        n: n, total: qs.length, pct: pct,
        newBest: prev[bestKey] !== undefined && pct > prev[bestKey],
        best: Math.max(prev[bestKey] || 0, pct),
        celebrated: false
      };
      if (practice) {
        // Practice never changes whether the lesson counts as completed.
        MT.progress.save(lesson.id, { practiceBest: st.score.best, practiceLast: pct });
      } else {
        MT.progress.save(lesson.id, {
          quizBest: st.score.best, quizLast: pct,
          completed: !!prev.completed || pct >= 60
        });
      }
    }

    function renderResults(animate) {
      var sc = st.score;
      var qs = st.questions;
      root.appendChild(titleRow());
      var card = h('div', { class: 'quiz-card results' + (animate ? ' enter' : '') });

      var R = 70, C = 2 * Math.PI * R;
      var val = S('circle', { class: 'val', cx: 85, cy: 85, r: R, 'stroke-dasharray': C.toFixed(1), 'stroke-dashoffset': C.toFixed(1) });
      if (sc.pct < 60) val.style.stroke = 'var(--c-tempo)';
      var ring = h('div', { class: 'ring' },
        S('svg', { viewBox: '0 0 170 170' }, S('circle', { class: 'track', cx: 85, cy: 85, r: R }), val),
        h('div', { class: 'txt' }, h('b', null, sc.pct + '%'), h('span', null, t('quiz.score', { n: sc.n, total: sc.total }))));
      requestAnimationFrame(function () {
        requestAnimationFrame(function () { val.setAttribute('stroke-dashoffset', (C * (1 - sc.pct / 100)).toFixed(1)); });
      });

      var stars = sc.pct >= 90 ? 3 : sc.pct >= 70 ? 2 : sc.pct >= 40 ? 1 : 0;
      var starEl = h('div', { class: 'stars', 'aria-label': stars + ' / 3' });
      for (var i = 0; i < 3; i++) starEl.appendChild(h('span', { class: i < stars ? '' : 'off' }, '⭐'));
      var tier = sc.pct === 100 ? 'perfect' : sc.pct >= 75 ? 'great' : sc.pct >= 50 ? 'ok' : 'low';

      card.appendChild(h('h3', { style: { margin: '0 0 4px', fontSize: '24px' } }, t('quiz.resultsTitle')));
      card.appendChild(ring);
      card.appendChild(starEl);
      card.appendChild(h('p', { style: { fontSize: '17px', margin: '4px 0' } }, t((practice ? 'quiz.practiceMsg.' : 'quiz.msg.') + tier)));
      card.appendChild(h('p', { class: 'muted small' },
        sc.newBest ? '🏆 ' + t('quiz.newBest') : t('quiz.best', { n: sc.best })));

      // Practice: score by difficulty level.
      if (practice) {
        var byLevel = h('div', { class: 'level-legend results-levels' });
        [1, 2, 3].forEach(function (lv) {
          var inLv = qs.filter(function (q) { return q.level === lv; });
          if (!inLv.length) return;
          var ok = inLv.filter(function (q) { return st.results[q.id]; }).length;
          byLevel.appendChild(h('span', { class: 'q-level lv' + lv }, levelDots(lv) + ' ' + t('quiz.level' + lv) + '  ' + ok + ' / ' + inLv.length));
        });
        card.appendChild(byLevel);
      }

      // Review list: every question for the quiz. Practice shows only the mistakes by
      // default, with a toggle to see every question (and re-read explanations of lucky guesses).
      var showAll = !practice;
      var listHead = h('div', { class: 'review-head' });
      var listBox = h('div');
      function paintReview() {
        util.clear(listHead);
        util.clear(listBox);
        var wrong = qs.filter(function (q) { return !st.results[q.id]; });
        var shown = showAll ? qs : wrong;
        listHead.appendChild(h('h4', null, practice && !showAll ? t('quiz.practiceReview', { n: wrong.length }) : t('quiz.yourAnswers')));
        if (practice) {
          var toggle = h('button', { type: 'button', class: 'btn btn-ghost btn-sm review-toggle', 'aria-pressed': String(showAll) },
            showAll ? t('quiz.showMistakes') : t('quiz.showAll'));
          toggle.addEventListener('click', function () { showAll = !showAll; paintReview(); });
          listHead.appendChild(h('span', { class: 'spacer' }));
          listHead.appendChild(toggle);
        }
        if (!shown.length) {
          listBox.appendChild(h('p', { class: 'muted', style: { textAlign: 'left' } }, t('quiz.practiceNoMistakes')));
          return;
        }
        var list = h('ul', { class: 'review-list', 'aria-label': t('quiz.yourAnswers') });
        shown.forEach(function (q) {
          var ok = !!st.results[q.id];
          var txt = MT.plain(qt(lesson, q, 'prompt'));
          if (txt.length > 90) txt = txt.slice(0, 88) + '…';
          list.appendChild(h('li', { class: ok ? 'ok' : 'bad' },
            h('span', { class: 'mark', 'aria-hidden': 'true' }, ok ? '✓' : '✗'),
            h('span', { class: 'muted' }, (qs.indexOf(q) + 1) + '.'),
            h('span', null, txt)));
        });
        listBox.appendChild(list);
      }
      paintReview();
      card.appendChild(listHead);
      card.appendChild(listBox);

      var retry = h('button', { type: 'button', class: 'btn btn-primary' }, '↻ ' + t(practice ? 'quiz.practiceAgain' : 'quiz.retry'));
      retry.addEventListener('click', function () {
        if (practice) { startPractice(st.size || qs.length); return; }
        st = sessions[key] = newState(lesson);
        render(true);
        window.scrollTo({ top: 0 });
      });
      // Next available lesson in the curriculum (if any).
      var next = null;
      if (MT.catalog) {
        var at = -1;
        MT.catalog.forEach(function (l, i) { if (l.id === String(lesson.id)) at = i; });
        for (var ni = at + 1; at >= 0 && ni < MT.catalog.length; ni++) {
          if (!MT.catalog[ni].soon) { next = MT.catalog[ni]; break; }
        }
      }
      if (next) retry.className = 'btn';
      var row = h('div', { class: 'row center' },
        next ? h('a', { class: 'btn btn-primary', href: '#/lesson/' + next.id + '/1' }, t('quiz.nextLesson', { code: next.code }) + ' →') : null,
        retry);
      if (practice) {
        var change = h('button', { type: 'button', class: 'btn' }, t('quiz.practiceChange'));
        change.addEventListener('click', function () { st = null; delete sessions[key]; render(true); });
        row.appendChild(change);
      } else if (lesson.practice && lesson.practice.length) {
        row.appendChild(h('a', { class: 'btn', href: '#/lesson/' + lesson.id + '/practice' }, '🎯 ' + t('quiz.practiceLink')));
      }
      row.appendChild(h('a', { class: 'btn', href: '#/lesson/' + lesson.id + '/1' }, '📖 ' + t('quiz.review')));
      row.appendChild(h('a', { class: 'btn btn-ghost', href: '#/' }, t('quiz.home')));
      card.appendChild(row);
      root.appendChild(card);

      if (animate && !sc.celebrated) {
        sc.celebrated = true;
        MT.audio.sfx('done');
        if (sc.pct >= 70) util.confetti();
      }
    }

    render(true);

    return {
      relang: function () { render(false); },
      destroy: function () {
        if (cleanup) cleanup();
        MT.audio.stop();
        root.remove();
      }
    };
  }

  MT.Practice = P;
  MT.QuizView = {
    mount: mount,
    buildPractice: buildPractice,
    /** For automated tests: the current attempt ('quiz' | 'practice'). */
    inspect: function (id, mode) { return sessions[String(id) + (mode === 'practice' ? ':practice' : '')] || null; },
    /** Forget in-progress attempts (quiz and practice) for a lesson (id), or every attempt (null). */
    resetSession: function (id) {
      if (id === null || id === undefined) { sessions = {}; return; }
      delete sessions[String(id)];
      delete sessions[String(id) + ':practice'];
    },
    /** Is there an unfinished attempt (quiz or practice) with at least one answer? */
    hasSession: function (id) {
      return [String(id), String(id) + ':practice'].some(function (k) {
        var s = sessions[k];
        return !!s && s.phase !== 'done' && (s.idx > 0 || Object.keys(s.responses).length > 0);
      });
    }
  };
})();
