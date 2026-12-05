/*
 * quiz.js — end-of-lesson quiz engine.
 *
 * Question types (defined in a lesson's `quiz` array; texts in <key>.quiz.<id>.*):
 *   choice     { answer: index into options }               texts: prompt, options[], explain
 *   truefalse  { answer: true | false }                      texts: prompt, explain
 *   multi      { answers: [indices] }                        texts: prompt, options[], explain
 *   listen     { answer, play(onEnd) -> handle }             texts: prompt, options[], explain
 *   hotspot    { score() -> score, render: {...}, answer: 'part' | ['parts'] }   texts: prompt, explain
 *   match      { left: [html…] } (left[i] pairs with right[i]) texts: prompt, right[], explain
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

  function range(n) { var a = []; for (var i = 0; i < n; i++) a.push(i); return a; }

  function newState(lesson) {
    var st = { idx: 0, phase: 'answer', responses: {}, results: {}, orders: {}, score: null };
    lesson.quiz.forEach(function (q) {
      var base = lesson.key + '.quiz.' + q.id;
      if (q.type === 'choice' || q.type === 'multi' || q.type === 'listen') {
        var n = (t(base + '.options') || []).length;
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
      return single(c, t(c.base + '.options'), c.st.orders[c.q.id], c.q.answer);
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
        if (MT.narrator && MT.narrator.state === 'playing') MT.narrator.stop({ keepSession: true });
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
      var ctl = single(c, t(c.base + '.options'), c.st.orders[c.q.id], c.q.answer);
      ctl.destroy = function () { if (handle) handle.stop(); };
      return ctl;
    },

    multi: function (c) {
      var labels = t(c.base + '.options');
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
      var rights = t(c.base + '.right');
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

  function mount(main, lesson) {
    var st = sessions[lesson.id];
    if (!st || st.phase === 'done') st = sessions[lesson.id] = newState(lesson);
    var root = h('div', { class: 'quiz' });
    main.appendChild(root);
    var cleanup = null;
    var narr = null;

    function render(animate) {
      if (cleanup) { try { cleanup(); } catch (e) { console.error(e); } cleanup = null; }
      if (narr) { narr.destroy(); narr = null; }
      MT.audio.stop();
      util.clear(root);
      if (st.phase === 'done') renderResults(animate);
      else renderQuestion(animate);
    }

    function renderQuestion(animate) {
      var qs = lesson.quiz;
      var q = qs[st.idx];
      var base = lesson.key + '.quiz.' + q.id;

      root.appendChild(h('h2', { class: 'section-title' }, t('quiz.title', { n: lesson.code || lesson.id })));
      if (st.idx === 0 && st.phase === 'answer') root.appendChild(h('p', { class: 'muted' }, t('quiz.intro', { total: qs.length })));
      root.appendChild(h('div', { class: 'quiz-head' },
        h('div', { class: 'progress' }, h('i', { style: { width: (st.idx / qs.length * 100) + '%' } })),
        h('div', { class: 'count muted small' }, t('quiz.progress', { n: st.idx + 1, total: qs.length }))));

      var card = h('div', { class: 'quiz-card' + (animate ? ' enter' : '') });
      var promptEl = h('div', { class: 'q-prompt rich', html: util.rich(t(base + '.prompt')) });
      var top = h('div', { class: 'q-top' }, h('div', { class: 'q-type' }, (TYPE_ICON[q.type] || '') + ' ' + t('quiz.types.' + q.type)));
      card.appendChild(top);
      card.appendChild(promptEl);
      var body = h('div', { class: 'q-body' });
      var fbBox = h('div', { 'aria-live': 'polite' });
      var hint = h('span', { class: 'muted small spacer' });
      var btn = h('button', { type: 'button', class: 'btn btn-primary btn-lg' });
      card.appendChild(body);
      card.appendChild(fbBox);
      card.appendChild(h('div', { class: 'q-actions' }, hint, btn));
      root.appendChild(card);

      var ctl = TYPES[q.type]({
        body: body, q: q, base: base, st: st, lesson: lesson, hint: hint,
        changed: paintBtn,
        locked: function () { return st.phase !== 'answer'; }
      });
      cleanup = ctl.destroy || null;

      // Read-aloud: the question and its options; after checking, the explanation.
      function questionBlocks() {
        var blocks = MT.narrator.blocksFrom([promptEl]);
        body.querySelectorAll('.opts .opt').forEach(function (o) {
          var letter = o.getAttribute('data-letter');
          var text = MT.narrator.textOf(o);
          if (text) blocks.push({ el: o, text: (letter ? letter + (MT.i18n.lang === 'zh' ? '，' : ', ') : '') + text + (/[.。!?！？]$/.test(text) ? '' : '.') });
        });
        return blocks;
      }
      function feedbackBlocks() {
        var fbEl = fbBox.querySelector('.q-feedback');
        return fbEl ? MT.narrator.blocksFrom([fbEl.querySelector('.title'), fbEl.querySelector('.rich')]) : [];
      }
      if (MT.narrator) {
        narr = MT.narrator.controls(function () { return st.phase === 'feedback' ? feedbackBlocks() : questionBlocks(); });
        top.appendChild(h('span', { class: 'spacer' }));
        top.appendChild(narr.el);
      }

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
            h('div', { class: 'rich', html: util.rich(t(base + '.explain')) }))));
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
          if (narr && MT.narrator.session) narr.say(feedbackBlocks());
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
      if (narr) narr.autoStart();
    }

    function finish() {
      var qs = lesson.quiz;
      var n = qs.filter(function (q) { return st.results[q.id]; }).length;
      var pct = Math.round(n / qs.length * 100);
      var prev = MT.progress.get(lesson.id);
      st.score = {
        n: n, total: qs.length, pct: pct,
        newBest: prev.quizBest !== undefined && pct > prev.quizBest,
        best: Math.max(prev.quizBest || 0, pct),
        celebrated: false
      };
      MT.progress.save(lesson.id, {
        quizBest: st.score.best, quizLast: pct,
        completed: !!prev.completed || pct >= 60
      });
    }

    function renderResults(animate) {
      var sc = st.score;
      var qs = lesson.quiz;
      root.appendChild(h('h2', { class: 'section-title' }, t('quiz.title', { n: lesson.code || lesson.id })));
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
      card.appendChild(h('p', { style: { fontSize: '17px', margin: '4px 0' } }, t('quiz.msg.' + tier)));
      card.appendChild(h('p', { class: 'muted small' },
        sc.newBest ? '🏆 ' + t('quiz.newBest') : t('quiz.best', { n: sc.best })));

      var list = h('ul', { class: 'review-list', 'aria-label': t('quiz.yourAnswers') });
      qs.forEach(function (q, idx) {
        var ok = !!st.results[q.id];
        var txt = MT.plain(t(lesson.key + '.quiz.' + q.id + '.prompt'));
        if (txt.length > 90) txt = txt.slice(0, 88) + '…';
        list.appendChild(h('li', { class: ok ? 'ok' : 'bad' },
          h('span', { class: 'mark', 'aria-hidden': 'true' }, ok ? '✓' : '✗'),
          h('span', { class: 'muted' }, (idx + 1) + '.'),
          h('span', null, txt)));
      });
      card.appendChild(h('h4', { style: { textAlign: 'left', margin: '18px 0 0' } }, t('quiz.yourAnswers')));
      card.appendChild(list);

      var retry = h('button', { type: 'button', class: 'btn btn-primary' }, '↻ ' + t('quiz.retry'));
      retry.addEventListener('click', function () {
        st = sessions[lesson.id] = newState(lesson);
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
      if (next) {
        retry.className = 'btn';
      }
      card.appendChild(h('div', { class: 'row center' },
        next ? h('a', { class: 'btn btn-primary', href: '#/lesson/' + next.id + '/1' },
          t('quiz.nextLesson', { code: next.code }) + ' →') : null,
        retry,
        h('a', { class: 'btn', href: '#/lesson/' + lesson.id + '/1' }, '📖 ' + t('quiz.review')),
        h('a', { class: 'btn btn-ghost', href: '#/' }, t('quiz.home'))));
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
        if (narr) { narr.destroy(); narr = null; }
        MT.audio.stop();
        root.remove();
      }
    };
  }

  MT.QuizView = { mount: mount };
})();
