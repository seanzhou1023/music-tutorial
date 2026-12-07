/*
 * home.js — landing page: hero, chapter-grouped curriculum, upcoming chapters, how it works.
 */
(function () {
  'use strict';
  var MT = window.MT;
  var util = MT.util;
  var h = util.h;
  var t = MT.t;

  function mount(main) {
    var root = h('div', { class: 'home' });
    main.appendChild(root);

    function render() {
      util.clear(root);
      var first = MT.firstActiveLesson();
      var prog = MT.progress.get(first.id);
      var resume = prog.slide > 0 && !prog.completed;
      var href = '#/lesson/' + first.id + '/' + (resume ? prog.slide + 1 : 1);

      var art = h('div', { class: 'hero-art', 'aria-hidden': 'true' });
      root.appendChild(h('section', { class: 'hero' },
        h('div', null,
          h('h1', { html: util.richInline(t('home.title')) }),
          h('p', { class: 'lead' }, t('home.lead')),
          h('a', { class: 'btn btn-primary btn-lg', href: href },
            resume ? t('home.resume', { code: first.code, n: prog.slide + 1 }) : t('home.start'),
            h('span', { class: 'ico', 'aria-hidden': 'true' }, '→')),
          h('ul', { class: 'hero-badges' }, t('home.badges').map(function (b) { return h('li', null, b); }))),
        art));
      MT.Jianpu.render(art, MT.song('twinkle'), { lines: 1, animate: true });

      // Active chapters (expanded with full lesson cards)
      var activeChapters = MT.chapters.filter(function (ch) { return !ch.soon; });
      var upcomingChapters = MT.chapters.filter(function (ch) { return !!ch.soon; });

      activeChapters.forEach(function (ch) {
        root.appendChild(chapterSection(ch));
      });

      // Upcoming chapters (compact roadmap grid)
      if (upcomingChapters.length) {
        root.appendChild(h('h2', { class: 'section-title' }, t('home.upcomingChapters')));
        var road = h('div', { class: 'chapter-roadmap' });
        upcomingChapters.forEach(function (ch) { road.appendChild(upcomingCard(ch)); });
        root.appendChild(road);
      }

      root.appendChild(h('h2', { class: 'section-title' }, t('home.howTitle')));
      root.appendChild(h('div', { class: 'how', style: { marginTop: '0' } }, t('home.how').map(function (x) {
        return h('div', null, h('b', null, x[0]), h('span', null, x[1]));
      })));

      root.appendChild(progressFooter());
    }

    /* ---------- resetting progress ---------- */

    function activeLessons(ch) {
      var list = ch ? ch.lessons : MT.catalog;
      return list.filter(function (l) { return !l.soon; });
    }
    function anyProgress(lessons) {
      return lessons.some(function (l) { return MT.progress.has(l.id); });
    }
    function lessonTitle(l) { return t('catalog.' + l.key + '.title'); }

    /** Ask first, then clear, re-render and confirm with a toast. */
    function confirmReset(o, doClear) {
      MT.W.confirm({ title: o.title, message: o.message, confirmLabel: t('reset.confirm'), danger: true })
        .then(function (yes) {
          if (!yes) return;
          doClear();
          render();
          util.toast(t('reset.done'), 'ok');
        });
    }
    function resetLesson(l) {
      confirmReset({ title: t('reset.lessonTitle', { code: l.code }), message: t('reset.lessonMsg', { title: lessonTitle(l) }) },
        function () { MT.progress.clear([l.id], 'all'); });
    }
    function resetQuiz(l) {
      confirmReset({ title: t('reset.quizTitle', { code: l.code }), message: t('reset.quizMsg', { title: lessonTitle(l) }) },
        function () { MT.progress.clear([l.id], 'quiz'); });
    }
    function resetChapter(ch) {
      confirmReset({
        title: t('reset.chapterTitle', { n: ch.id }),
        message: t('reset.chapterMsg', { title: t('chapters.' + ch.key + '.title') })
      }, function () { MT.progress.clear(activeLessons(ch).map(function (l) { return l.id; }), 'all'); });
    }
    function resetCourse() {
      confirmReset({ title: t('reset.courseTitle'), message: t('reset.courseMsg') },
        function () { MT.progress.clear(null, 'all'); });
    }

    /** "Your progress" summary with the whole-course reset button. */
    function progressFooter() {
      var lessons = activeLessons();
      var done = lessons.filter(function (l) { return MT.progress.get(l.id).completed; }).length;
      var started = anyProgress(lessons);
      var box = h('section', { class: 'progress-footer' },
        h('div', null,
          h('h2', { class: 'section-title', style: { margin: '0 0 4px' } }, t('reset.yourProgress')),
          h('p', { class: 'muted', style: { margin: '0' } },
            started ? t('reset.summary', { done: done, total: lessons.length }) : t('reset.nothing'))),
        h('span', { class: 'spacer' }));
      if (started) {
        box.appendChild(MT.W.button(t('reset.course'), resetCourse, 'btn-danger-ghost btn-sm reset-course', '↺'));
      }
      return box;
    }

    function chapterSection(ch) {
      var section = h('section', { class: 'chapter-block', style: { '--ch-color': ch.accent || 'var(--primary)' } });
      var head = h('div', { class: 'chapter-head' },
        h('span', { class: 'chapter-pill' }, t('ui.chapter', { n: ch.id })),
        h('h2', null, t('chapters.' + ch.key + '.title')));
      if (anyProgress(activeLessons(ch))) {
        head.appendChild(h('span', { class: 'spacer' }));
        head.appendChild(MT.W.button(t('reset.chapter'), function () { resetChapter(ch); }, 'btn-ghost btn-sm reset-chapter', '↺'));
      }
      head.appendChild(h('p', { class: 'chapter-desc' }, t('chapters.' + ch.key + '.desc')));
      var grid = h('div', { class: 'lesson-grid' });
      ch.lessons.forEach(function (l) { grid.appendChild(lessonCard(l, ch)); });
      section.appendChild(head);
      section.appendChild(grid);
      return section;
    }

    function upcomingCard(ch) {
      var list = h('ul', { class: 'roadmap-list' }, ch.lessons.map(function (l) {
        return h('li', null,
          h('span', { class: 'code' }, l.code),
          h('span', null, t('catalog.' + l.key + '.title')));
      }));
      return h('div', { class: 'chapter-soon', style: { '--ch-color': ch.accent || 'var(--muted)' } },
        h('div', { class: 'row' },
          h('span', { class: 'chapter-pill' }, t('ui.chapter', { n: ch.id })),
          h('span', { class: 'spacer' }),
          h('span', { class: 'badge' }, t('ui.comingSoon'))),
        h('h3', null, t('chapters.' + ch.key + '.title')),
        h('p', null, t('chapters.' + ch.key + '.desc')),
        list);
    }

    function lessonCard(c, ch) {
      var title = t('catalog.' + c.key + '.title');
      var desc = t('catalog.' + c.key + '.desc');
      if (c.soon) {
        return h('div', { class: 'lesson-card soon' },
          h('div', { class: 'row' }, h('div', { class: 'num' }, c.code), h('span', { class: 'spacer' }),
            h('span', { class: 'badge' }, t('ui.comingSoon'))),
          h('h3', null, title),
          h('p', null, desc));
      }
      var p = MT.progress.get(c.id);
      var started = p.max !== undefined;
      var status = p.completed
        ? h('span', { class: 'badge ok' }, '✓ ' + t('home.completed'))
        : started ? h('span', { class: 'badge hot' }, t('home.inProgress')) : h('span', { class: 'badge' }, t('home.notStarted'));
      var pct = p.completed ? 100 : started ? Math.round((p.max + 1) / (c.pages + 1) * 100) : 0;
      var href = '#/lesson/' + c.id + '/' + (started && !p.completed ? (p.slide || 0) + 1 : 1);
      var card = h('a', { class: 'lesson-card', href: href, style: { '--ch-color': ch.accent || 'var(--primary)' } },
        h('div', { class: 'row' }, h('div', { class: 'num' }, c.code), h('span', { class: 'spacer' }), status),
        h('h3', null, title),
        h('p', null, desc),
        h('div', { class: 'meta' },
          h('span', null, t('home.pages', { n: c.pages })),
          p.quizBest !== undefined ? h('span', null, '· ⭐ ' + t('home.best', { n: p.quizBest })) : null),
        h('div', { class: 'progress' }, h('i', { style: { width: pct + '%' } })));
      if (!MT.progress.has(c.id)) return card;

      // "⋯" menu: restart the lesson, or clear only the quiz score.
      var trigger = h('button', { type: 'button', class: 'card-menu-btn', title: t('reset.menu'), 'aria-label': t('reset.menu') + ': ' + c.code }, '⋯');
      var items = [{ label: t('reset.lesson'), icon: '↺', danger: true, onSelect: function () { resetLesson(c); } }];
      if (MT.progress.has(c.id, 'quiz')) items.push({ label: t('reset.quiz'), icon: '✎', onSelect: function () { resetQuiz(c); } });
      var menu = MT.W.popMenu(trigger, items);
      return h('div', { class: 'lesson-card-wrap has-menu' }, card, trigger, menu.el);
    }

    render();
    return { relang: render, destroy: function () { root.remove(); } };
  }

  MT.HomeView = { mount: mount };
})();
