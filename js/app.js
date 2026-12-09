/*
 * app.js — boots the app: top bar (language switch, sound), hash router,
 * lazy loading of lessons.
 *
 * Routes:  #/                   home (chapters & lessons)
 *          #/lesson/1-1         chapter 1, lesson 1 (resumes where you left off)
 *          #/lesson/1-1/3       chapter 1, lesson 1, page 3
 *          #/lesson/1-1/quiz    chapter 1, lesson 1 quiz
 *          #/lesson/1-1/practice  extra practice (generated questions)
 *          (#/lesson/1/... still works via legacy alias -> 1-1)
 */
(function () {
  'use strict';
  var MT = window.MT;
  var util = MT.util;
  var h = util.h;
  var t = MT.t;

  var main = document.getElementById('main');
  var crumbs = document.getElementById('crumbs');
  var langBox = document.getElementById('langSwitch');
  var muteBtn = document.getElementById('muteBtn');

  var current = null;
  var lastRoute = null;
  var token = 0;

  function parseHash() {
    var parts = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean);
    if (!parts.length) return { name: 'home' };
    if (parts[0] === 'lesson' && parts[1]) {
      var id = MT.normalizeLessonId(parts[1]);
      if (parts[2] === 'quiz') return { name: 'quiz', id: id };
      if (parts[2] === 'practice') return { name: 'practice', id: id };
      return { name: 'lesson', id: id, slide: parts[2] ? Math.max(0, parseInt(parts[2], 10) - 1 || 0) : null };
    }
    return { name: 'notfound' };
  }

  function catalogEntry(id) {
    return MT.findLesson(id);
  }

  /** Load a lesson's translation files (one per language) and its lesson.js. */
  function loadLesson(id) {
    if (MT.lessons[id]) return Promise.resolve(MT.lessons[id]);
    var entry = catalogEntry(id);
    if (!entry) return Promise.reject(new Error('Unknown lesson ' + id));
    var i18nFiles = MT.i18n.languages.map(function (l) { return entry.dir + 'i18n.' + l.code + '.js'; });
    // A missing translation must not break the lesson: English is the fallback.
    return Promise.all(i18nFiles.map(function (f) {
      return util.loadScripts([f]).catch(function (e) { console.warn(e.message); });
    })).then(function () {
      return util.loadScripts([entry.dir + 'lesson.js']);
    }).then(function () {
      if (!MT.lessons[id]) throw new Error('Lesson ' + id + ' did not register');
      return MT.lessons[id];
    });
  }

  function teardown() {
    if (current && current.view && current.view.destroy) current.view.destroy();
    current = null;
    util.clear(main);
  }

  function message(text) {
    return h('div', { class: 'boot-msg' }, text, h('p', null, h('a', { class: 'btn', href: '#/' }, t('ui.home'))));
  }

  function route() {
    var r = parseHash();
    var my = ++token;
    MT.audio.stop();
    lastRoute = r;

    if (r.name === 'lesson' && current && current.type === 'lesson' && current.id === r.id) {
      current.view.show(r.slide !== null ? r.slide : 0);
      renderCrumbs();
      return;
    }

    teardown();
    renderCrumbs();
    window.scrollTo(0, 0);

    if (r.name === 'home') {
      current = { type: 'home', view: MT.HomeView.mount(main) };
      return;
    }
    if (r.name === 'lesson' || r.name === 'quiz' || r.name === 'practice') {
      main.appendChild(h('div', { class: 'boot-msg' }, t('ui.loading')));
      loadLesson(r.id).then(function (lesson) {
        if (my !== token) return;
        util.clear(main);
        if (r.name === 'lesson') {
          var start = r.slide;
          if (start === null) start = MT.progress.get(r.id).slide || 0;
          current = { type: 'lesson', id: r.id, view: MT.LessonView.mount(main, lesson, start) };
        } else {
          current = { type: r.name, id: r.id, view: MT.QuizView.mount(main, lesson, { mode: r.name }) };
        }
        main.focus({ preventScroll: true });
      }).catch(function (e) {
        console.error(e);
        if (my !== token) return;
        util.clear(main);
        main.appendChild(message(t('ui.loadError')));
      });
      return;
    }
    main.appendChild(message(t('ui.notFound')));
  }

  function renderCrumbs() {
    var r = lastRoute;
    util.clear(crumbs);
    if (!r || r.name === 'home' || r.name === 'notfound') return;
    crumbs.appendChild(h('a', { href: '#/' }, t('ui.home')));
    var entry = catalogEntry(r.id);
    if (entry) {
      if (entry.chapter) {
        crumbs.appendChild(h('span', { class: 'sep', 'aria-hidden': 'true' }, '›'));
        crumbs.appendChild(h('a', { href: '#/' },
          t('ui.chapter', { n: entry.chapter.id }) + ' · ' + t('chapters.' + entry.chapter.key + '.title')));
      }
      crumbs.appendChild(h('span', { class: 'sep', 'aria-hidden': 'true' }, '›'));
      crumbs.appendChild(h('a', { href: '#/lesson/' + r.id + '/1' },
        entry.code + ' ' + t('catalog.' + entry.key + '.title')));
    }
    if (r.name === 'quiz' || r.name === 'practice') {
      crumbs.appendChild(h('span', { class: 'sep', 'aria-hidden': 'true' }, '›'));
      crumbs.appendChild(h('span', null, r.name === 'practice' ? t('quiz.practiceLink') : t('ui.quiz')));
    }
  }

  function renderLangSwitch() {
    util.clear(langBox);
    MT.i18n.languages.forEach(function (l) {
      var b = h('button', {
        type: 'button', lang: l.htmlLang, title: l.name,
        'aria-pressed': String(l.code === MT.i18n.lang)
      }, l.label);
      b.addEventListener('click', function () { MT.i18n.setLang(l.code); });
      langBox.appendChild(b);
    });
  }

  function paintTitle() {
    document.title = MT.i18n.lang === 'zh' ? '乐理入门' : 'Music Theory Basics';
  }

  function paintMute() { muteBtn.setAttribute('aria-pressed', String(MT.audio.muted)); }

  MT.i18n.onChange(function () {
    renderLangSwitch();
    renderCrumbs();
    paintTitle();
    MT.audio.stop();
    if (current && current.view && current.view.relang) current.view.relang();
  });

  muteBtn.addEventListener('click', function () {
    MT.audio.setMuted(!MT.audio.muted);
    paintMute();
    if (!MT.audio.muted) MT.audio.sfx('tap');
  });

  // Pause sound when the tab is hidden.
  document.addEventListener('visibilitychange', function () { if (document.hidden) MT.audio.stop(); });

  // Scores use a narrower layout on small screens; re-render when crossing the breakpoint.
  var wasNarrow = window.innerWidth < 640;
  var resizeTimer = 0;
  window.addEventListener('resize', function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () {
      var narrow = window.innerWidth < 640;
      if (narrow === wasNarrow) return;
      wasNarrow = narrow;
      MT.audio.stop();
      if (current && current.view && current.view.relang) current.view.relang();
    }, 200);
  });

  // Boot.
  MT.i18n.applyStatic(document);
  renderLangSwitch();
  paintMute();
  paintTitle();
  window.addEventListener('hashchange', route);
  route();
})();
