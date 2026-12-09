/*
 * widgets.js — reusable interactive building blocks for lessons and quizzes.
 */
(function () {
  'use strict';
  var MT = window.MT;
  var util = MT.util;
  var h = util.h;
  var t = MT.t;

  /**
   * A Play/Stop toggle button.
   * o.start(onEnd) must start playback (usually via MT.audio.play) and return its handle.
   */
  function playToggle(o) {
    var btn = h('button', { type: 'button', class: 'btn ' + (o.className || '') });
    var handle = null;
    function paint(playing) {
      btn.classList.toggle('is-playing', playing);
      util.clear(btn);
      btn.appendChild(h('span', { class: 'ico', 'aria-hidden': 'true' }, playing ? '■' : (o.icon || '▶')));
      btn.appendChild(h('span', { class: 'lbl' }, playing ? (o.stopLabel || t('ui.stop')) : (o.label || t('ui.play'))));
    }
    btn.addEventListener('click', function () {
      if (handle && handle.playing) { handle.stop(); return; }
      MT.audio.unlock();
      if (o.onStart) o.onStart();
      handle = o.start(function (res) {
        handle = null;
        paint(false);
        if (o.onEnd) o.onEnd(res || {});
      });
      paint(!!(handle && handle.playing !== false));
    });
    paint(false);
    return {
      el: btn,
      stop: function () { if (handle && handle.playing) handle.stop(); },
      /** If currently playing, start again (e.g. after a setting changed). */
      restart: function () {
        if (handle && handle.playing) { handle.stop(); btn.click(); }
      },
      get playing() { return !!(handle && handle.playing); },
      relabel: function (label) { o.label = label; paint(!!(handle && handle.playing)); }
    };
  }

  /**
   * Play a rendered score, lighting up each note (and its lyric) as it sounds.
   * o: { bpm, key, beats (metronome clicks), bars (highlight current bar), onEvent, onEnd }
   */
  function playScore(sc, o) {
    o = o || {};
    var list = sc.events({ key: o.key, beats: o.beats });
    var bpm = o.bpm || sc.score.playBpm || (sc.score.tempo && sc.score.tempo.bpm) || 100;
    return MT.audio.play(list, {
      bpm: bpm,
      onEvent: function (ev, i) {
        if (ev.i !== undefined) sc.setActive(ev.i);
        else if (ev.rest) sc.setActive(-1);
        if (o.bars && ev.bar !== undefined) sc.setActiveBar(ev.bar);
        if (o.onEvent) o.onEvent(ev, i);
      },
      onEnd: function (r) {
        sc.setActive(-1);
        sc.setActiveBar(-1);
        if (o.onEnd) o.onEnd(r);
      }
    });
  }

  /** Segmented button group. items: [{value, label}] */
  function segmented(items, value, onChange, o) {
    o = o || {};
    var el = h('div', { class: 'seg', role: 'group' });
    if (o.pc) el.style.setProperty('--pc', o.pc);
    var buttons = items.map(function (it) {
      var b = h('button', { type: 'button', 'aria-pressed': String(it.value === value) }, it.label);
      b.addEventListener('click', function () { set(it.value); onChange(it.value); });
      el.appendChild(b);
      return b;
    });
    function set(v) {
      value = v;
      items.forEach(function (it, i) { buttons[i].setAttribute('aria-pressed', String(it.value === v)); });
    }
    return { el: el, set: set, get value() { return value; } };
  }

  /**
   * Two-octave piano keyboard (C4..B5 by default).
   * o.onKey(midi) is called when a key is pressed (the note is played automatically).
   */
  function piano(o) {
    o = o || {};
    var from = o.from || 60;
    var octaves = o.octaves || 2;
    var el = h('div', { class: 'piano', role: 'group', 'aria-label': 'piano' });
    var keys = {};
    var whiteNames = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
    var whiteSemis = [0, 2, 4, 5, 7, 9, 11];
    var blackAfter = { 0: 1, 1: 3, 3: 6, 4: 8, 5: 10 }; // white index -> black semitone
    var whiteCount = 7 * octaves;
    var ww = 100 / whiteCount;
    for (var oc = 0; oc < octaves; oc++) {
      for (var wi = 0; wi < 7; wi++) {
        var idx = oc * 7 + wi;
        var midi = from + oc * 12 + whiteSemis[wi];
        var wk = h('button', {
          type: 'button', class: 'wk', 'data-midi': midi, 'aria-label': whiteNames[wi] + (4 + oc),
          style: { left: (idx * ww) + '%', width: ww + '%' }
        }, h('span', { class: 'lbl name' }, whiteNames[wi]));
        el.appendChild(wk);
        keys[midi] = wk;
        if (blackAfter[wi] !== undefined) {
          var bm = from + oc * 12 + blackAfter[wi];
          var bk = h('button', {
            type: 'button', class: 'bk', 'data-midi': bm, 'aria-label': whiteNames[wi] + '♯' + (4 + oc),
            style: { left: ((idx + 1) * ww - ww * 0.32) + '%', width: (ww * 0.64) + '%' }
          });
          el.appendChild(bk);
          keys[bm] = bk;
        }
      }
    }
    el.addEventListener('pointerdown', function (ev) {
      var k = ev.target.closest('[data-midi]');
      if (!k) return;
      var m = +k.getAttribute('data-midi');
      MT.audio.note(m, 0.7);
      press(m, 260);
      if (o.onKey) o.onKey(m);
    });
    el.addEventListener('keydown', function (ev) {
      if (ev.key !== 'Enter' && ev.key !== ' ') return;
      var k = ev.target.closest('[data-midi]');
      if (!k) return;
      ev.preventDefault();
      var m = +k.getAttribute('data-midi');
      MT.audio.note(m, 0.7);
      press(m, 260);
      if (o.onKey) o.onKey(m);
    });
    var timers = {};
    function press(m, ms) {
      var k = keys[m];
      if (!k) return;
      k.classList.add('down');
      clearTimeout(timers[m]);
      timers[m] = setTimeout(function () { k.classList.remove('down'); }, ms || 300);
    }
    /** labels: { midi: {text, tonic, high} } */
    function mark(labels) {
      Object.keys(keys).forEach(function (m) {
        var k = keys[m];
        k.classList.remove('in-scale', 'is-tonic');
        var old = k.querySelector('.lbl.deg');
        if (old) old.remove();
        var info = labels[m];
        if (!info) return;
        k.classList.add('in-scale');
        if (info.tonic) k.classList.add('is-tonic');
        var lbl = h('span', { class: 'lbl deg' });
        if (info.high) lbl.appendChild(h('i', { class: 'hdot' }));
        lbl.appendChild(document.createTextNode(info.text));
        k.appendChild(lbl);
      });
    }
    return { el: el, press: press, mark: mark, keys: keys };
  }

  /**
   * Small inline multiple-choice check with instant feedback.
   * o: { question, options: [{label, correct}], right, wrong, onDone, lockOnWrong }
   */
  function miniChoice(o) {
    var el = h('div', { class: 'mini-q' });
    if (o.question) el.appendChild(h('div', { class: 'q', html: util.richInline(o.question) }));
    var opts = h('div', { class: 'opts' });
    var fb = h('div', { class: 'feedback-line', role: 'status', 'aria-live': 'polite' });
    var done = false;
    o.options.forEach(function (opt) {
      var b = h('button', { type: 'button', class: 'opt', html: util.richInline(opt.label) });
      b.addEventListener('click', function () {
        if (done) return;
        if (opt.correct) {
          done = true;
          b.classList.add('right');
          opts.querySelectorAll('.opt').forEach(function (x) { x.disabled = true; });
          fb.className = 'feedback-line ok';
          fb.innerHTML = '✓ ' + util.richInline(o.right || t('ui.correct'));
          MT.audio.sfx('correct');
          if (o.onDone) o.onDone(true);
        } else {
          b.classList.remove('wrong');
          void b.offsetWidth;
          b.classList.add('wrong');
          fb.className = 'feedback-line bad';
          fb.innerHTML = '✗ ' + util.richInline(o.wrong || t('ui.tryAgain'));
          MT.audio.sfx('wrong');
        }
      });
      opts.appendChild(b);
    });
    el.appendChild(opts);
    el.appendChild(fb);
    return { el: el };
  }

  /** A panel holding a rendered score; returns {panel, host, sc, tools}. */
  function scorePanel(parent, score, renderOpts, o) {
    o = o || {};
    var panel = h('div', { class: 'panel paper' + (o.className ? ' ' + o.className : '') });
    if (o.title) panel.appendChild(h('h4', null, o.title));
    var host = h('div', { class: 'score-host' });
    panel.appendChild(host);
    parent.appendChild(panel);
    var sc = MT.Jianpu.render(host, score, renderOpts);
    var tools = h('div', { class: 'panel-tools' });
    panel.appendChild(tools);
    return { panel: panel, host: host, sc: sc, tools: tools };
  }

  /** Tooltip anchored on an SVG-space rect of a score. */
  function tip(host, sc, rect, content, o) {
    o = o || {};
    clearTips(host);
    if (!rect) return null;
    var px = sc.toPixels(rect, host);
    var below = px.y < 70;
    var el = h('div', { class: 'tip' + (below ? ' below' : ''), role: 'status' });
    if (o.part) el.setAttribute('data-part', o.part);
    el.innerHTML = content;
    var hostW = host.clientWidth;
    var x = px.x + px.w / 2;
    x = Math.max(130, Math.min(hostW - 130, x));
    el.style.left = x + 'px';
    el.style.top = (below ? px.y + px.h : px.y) + 'px';
    host.appendChild(el);
    return el;
  }

  function clearTips(host) {
    host.querySelectorAll('.tip').forEach(function (el) { el.remove(); });
  }

  /** Coloured label pinned to an SVG-space rect. place: 'above' (default) | 'below' | 'right' */
  function pin(host, sc, rect, text, part, place) {
    if (!rect) return null;
    if (place === true) place = 'below';
    place = place || 'above';
    var px = sc.toPixels(rect, host);
    var el = h('div', { class: 'pin pin-' + place, 'data-part': part }, text);
    if (place === 'right') {
      el.style.left = (px.x + px.w + 8) + 'px';
      el.style.top = (px.y + px.h / 2) + 'px';
    } else {
      el.style.left = (px.x + px.w / 2) + 'px';
      el.style.top = (place === 'below' ? px.y + px.h + 6 : px.y - 6) + 'px';
    }
    host.appendChild(el);
    return el;
  }

  function button(label, onClick, cls, icon) {
    var b = h('button', { type: 'button', class: 'btn ' + (cls || '') });
    if (icon) b.appendChild(h('span', { class: 'ico', 'aria-hidden': 'true' }, icon));
    b.appendChild(h('span', { class: 'lbl' }, label));
    b.addEventListener('click', onClick);
    return b;
  }

  /**
   * Guided-tour controls: [▶ Guided tour / ■ Stop] [‹ Prev step] [Next step ›] [n / N].
   * The step buttons are disabled while the automatic tour is running.
   * o: { count, show(i, fromTour), duration(i) -> ms (default 2800), start: initial index (-1 = not started) }
   * Returns { el, start(), stop(), go(i), index, running }.
   */
  function tour(o) {
    var idx = o.start !== undefined ? o.start : -1;
    var timer = null;
    var running = false;
    var tourBtn = button(t('ui.tour'), function () { if (running) stop(); else start(); }, 'btn-primary btn-sm', '▶');
    var prevBtn = button(t('ui.prevStep'), function () { go(idx - 1); }, 'btn-sm', '‹');
    var nextBtn = button(t('ui.nextStep'), function () { go(idx < 0 ? 0 : idx + 1); }, 'btn-sm', '›');
    nextBtn.appendChild(nextBtn.querySelector('.ico')); // icon on the right
    var counter = h('span', { class: 'muted small tour-count' });

    function sync() {
      prevBtn.disabled = running || idx <= 0;
      nextBtn.disabled = running || idx >= o.count - 1;
      tourBtn.querySelector('.ico').textContent = running ? '■' : '▶';
      tourBtn.querySelector('.lbl').textContent = running ? t('ui.stop') : t('ui.tour');
      counter.textContent = idx >= 0 ? (idx + 1) + ' / ' + o.count : '';
    }
    function show(i, fromTour) {
      idx = i;
      o.show(i, !!fromTour);
      sync();
    }
    function go(i) {
      if (running || i < 0 || i >= o.count) return;
      show(i, false);
    }
    function start() {
      if (running) return;
      running = true;
      var i = (idx >= 0 && idx < o.count - 1) ? idx + 1 : 0;
      (function tick() {
        show(i, true);
        var ms = o.duration ? o.duration(i) : 2800;
        i++;
        timer = setTimeout(i < o.count ? tick : stop, ms);
      })();
    }
    function stop() {
      clearTimeout(timer);
      timer = null;
      running = false;
      sync();
    }
    sync();
    return {
      el: h('div', { class: 'row tour-row' }, tourBtn, prevBtn, nextBtn, counter),
      start: start, stop: stop, go: go,
      get index() { return idx; },
      get running() { return running; }
    };
  }

  /**
   * Confirmation dialog. Returns a Promise<boolean>.
   * o: { title, message, confirmLabel, cancelLabel, danger }
   * Esc, the backdrop and Cancel all cancel; focus starts on Cancel (safer for destructive actions).
   */
  function confirmDialog(o) {
    return new Promise(function (resolve) {
      var opener = document.activeElement;
      var titleId = 'dlg-' + Date.now();
      var cancel = h('button', { type: 'button', class: 'btn' }, o.cancelLabel || t('ui.cancel'));
      var ok = h('button', { type: 'button', class: 'btn ' + (o.danger ? 'btn-danger' : 'btn-primary') }, o.confirmLabel || t('ui.confirm'));
      var box = h('div', { class: 'modal', role: 'alertdialog', 'aria-modal': 'true', 'aria-labelledby': titleId },
        h('h3', { id: titleId }, o.title),
        o.message ? h('div', { class: 'rich', html: util.rich(o.message) }) : null,
        h('div', { class: 'modal-actions' }, cancel, ok));
      var backdrop = h('div', { class: 'modal-backdrop' }, box);
      function close(result) {
        document.removeEventListener('keydown', onKey, true);
        backdrop.classList.add('closing');
        setTimeout(function () { backdrop.remove(); }, util.reducedMotion ? 0 : 160);
        if (opener && opener.focus && document.contains(opener)) opener.focus();
        resolve(result);
      }
      function onKey(ev) {
        if (ev.key === 'Escape') { ev.preventDefault(); close(false); }
        if (ev.key === 'Tab') { // keep focus inside the dialog
          var f = [cancel, ok];
          var i = f.indexOf(document.activeElement);
          ev.preventDefault();
          f[(i + (ev.shiftKey ? f.length - 1 : 1)) % f.length].focus();
        }
      }
      cancel.addEventListener('click', function () { close(false); });
      ok.addEventListener('click', function () { close(true); });
      backdrop.addEventListener('click', function (ev) { if (ev.target === backdrop) close(false); });
      document.addEventListener('keydown', onKey, true);
      document.body.appendChild(backdrop);
      cancel.focus();
    });
  }

  /**
   * Small popover menu attached to a trigger button.
   * items: [{ label, icon, danger, disabled, note, onSelect }], or a function returning them
   * (called each time the menu opens, so states are always current).
   * Closes on outside click, Esc or selection.
   */
  function popMenu(trigger, items) {
    var menu = h('div', { class: 'pop-menu', role: 'menu' });
    var open = false;
    function build() {
      util.clear(menu);
      (typeof items === 'function' ? items() : items).forEach(function (it) {
        var b = h('button', {
          type: 'button', role: 'menuitem', class: 'pop-item' + (it.danger ? ' danger' : ''),
          disabled: !!it.disabled, 'aria-disabled': it.disabled ? 'true' : null
        },
        it.icon ? h('span', { class: 'ico', 'aria-hidden': 'true' }, it.icon) : null,
        h('span', { class: 'pop-text' }, it.label, it.note ? h('small', null, it.note) : null));
        b.addEventListener('click', function (ev) {
          ev.preventDefault(); ev.stopPropagation();
          if (it.disabled) return;
          hide();
          it.onSelect();
        });
        menu.appendChild(b);
      });
    }
    function onDoc(ev) { if (!menu.contains(ev.target) && ev.target !== trigger) hide(); }
    function onKey(ev) { if (ev.key === 'Escape') { hide(); trigger.focus(); } }
    function show() {
      build();
      open = true;
      menu.classList.add('open');
      trigger.setAttribute('aria-expanded', 'true');
      document.addEventListener('click', onDoc, true);
      document.addEventListener('keydown', onKey);
      var first = menu.querySelector('button:not([disabled])');
      if (first) first.focus();
    }
    function hide() {
      if (!open) return;
      open = false;
      menu.classList.remove('open');
      trigger.setAttribute('aria-expanded', 'false');
      document.removeEventListener('click', onDoc, true);
      document.removeEventListener('keydown', onKey);
    }
    trigger.setAttribute('aria-haspopup', 'menu');
    trigger.setAttribute('aria-expanded', 'false');
    trigger.addEventListener('click', function (ev) { ev.preventDefault(); ev.stopPropagation(); if (open) hide(); else show(); });
    return { el: menu, hide: hide };
  }

  /* ------------------------------------------------------------------ */
  /* Reset actions, shared by the home, lesson and quiz pages.            */
  /* Each one asks for confirmation, clears, shows a toast, then onDone(). */
  /* ------------------------------------------------------------------ */

  // Titles live in the catalog (keyed by catalog key); a lesson's own text key can differ.
  function lessonTitle(l) {
    var entry = (MT.findLesson && MT.findLesson(l.id)) || l;
    return t('catalog.' + entry.key + '.title');
  }

  /** Does this lesson offer Extra practice? (catalog flag, or the loaded lesson's generators) */
  function hasPractice(l) {
    var entry = MT.findLesson && MT.findLesson(l.id);
    return !!((entry && entry.practice) || (l.practice && l.practice.length));
  }

  function askReset(title, message, doClear, onDone) {
    return confirmDialog({ title: title, message: message, confirmLabel: t('reset.confirm'), danger: true })
      .then(function (yes) {
        if (!yes) return false;
        doClear();
        util.toast(t('reset.done'), 'ok');
        if (onDone) onDone();
        return true;
      });
  }

  var Reset = {
    lesson: function (l, onDone) {
      return askReset(t('reset.lessonTitle', { code: l.code }), t('reset.lessonMsg', { title: lessonTitle(l) }),
        function () { MT.progress.clear([l.id], 'all'); }, onDone);
    },
    quiz: function (l, onDone) {
      var both = hasPractice(l);
      return askReset(t(both ? 'reset.quizPracticeTitle' : 'reset.quizTitle', { code: l.code }),
        t(both ? 'reset.quizPracticeMsg' : 'reset.quizMsg', { title: lessonTitle(l) }),
        function () { MT.progress.clear([l.id], 'quiz'); }, onDone);
    },
    chapter: function (ch, onDone) {
      var ids = ch.lessons.filter(function (l) { return !l.soon; }).map(function (l) { return l.id; });
      return askReset(t('reset.chapterTitle', { n: ch.id }), t('reset.chapterMsg', { title: t('chapters.' + ch.key + '.title') }),
        function () { MT.progress.clear(ids, 'all'); }, onDone);
    },
    course: function (onDone) {
      return askReset(t('reset.courseTitle'), t('reset.courseMsg'), function () { MT.progress.clear(null, 'all'); }, onDone);
    },
    /**
     * "⋯" progress menu for one lesson: Restart lesson + Clear quiz score
     * ("Clear quiz & practice scores" when the lesson has Extra practice).
     * The second item is always listed, greyed out when there's no score yet.
     * o: { onLesson, onQuiz } run after the matching reset. Returns null when there's nothing to reset.
     */
    menu: function (l, o) {
      o = o || {};
      if (!MT.progress.has(l.id)) return null;
      var both = hasPractice(l);
      var trigger = h('button', { type: 'button', class: 'card-menu-btn', title: t('reset.menu'), 'aria-label': t('reset.menu') + ': ' + l.code }, '⋯');
      var menu = popMenu(trigger, function () {
        var hasQuiz = MT.progress.has(l.id, 'quiz');
        return [
          { label: t('reset.lesson'), icon: '↺', danger: true, onSelect: function () { Reset.lesson(l, o.onLesson); } },
          { label: t(both ? 'reset.quizPractice' : 'reset.quiz'), icon: '✎', disabled: !hasQuiz,
            note: hasQuiz ? null : t(both ? 'reset.noScores' : 'reset.noQuiz'),
            onSelect: function () { Reset.quiz(l, o.onQuiz); } }
        ];
      });
      return h('span', { class: 'menu-anchor' }, trigger, menu.el);
    }
  };

  MT.W = {
    confirm: confirmDialog,
    popMenu: popMenu,
    Reset: Reset,
    playToggle: playToggle,
    playScore: playScore,
    segmented: segmented,
    piano: piano,
    miniChoice: miniChoice,
    scorePanel: scorePanel,
    tip: tip,
    clearTips: clearTips,
    pin: pin,
    button: button,
    tour: tour
  };
})();
