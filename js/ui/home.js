/*
 * home.js — landing page: hero, "what is jianpu", lesson cards, how it works.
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
      var first = MT.catalog[0];
      var prog = MT.progress.get(first.id);
      var resume = prog.slide > 0 && !prog.completed;
      var href = '#/lesson/' + first.id + '/' + (resume ? prog.slide + 1 : 1);

      var art = h('div', { class: 'hero-art', 'aria-hidden': 'true' });
      root.appendChild(h('section', { class: 'hero' },
        h('div', null,
          h('h1', { html: util.richInline(t('home.title')) }),
          h('p', { class: 'lead' }, t('home.lead')),
          h('a', { class: 'btn btn-primary btn-lg', href: href },
            resume ? t('home.resume', { n: prog.slide + 1 }) : t('home.start'),
            h('span', { class: 'ico', 'aria-hidden': 'true' }, '→')),
          h('ul', { class: 'hero-badges' }, t('home.badges').map(function (b) { return h('li', null, b); }))),
        art));
      MT.Jianpu.render(art, MT.song('twinkle'), { lines: 1, animate: true });

      root.appendChild(h('section', { class: 'panel', style: { marginBottom: '8px' } },
        h('h2', { class: 'section-title', style: { marginTop: '0' } }, t('home.whatIs')),
        h('div', { class: 'rich', html: util.rich(t('home.whatIsBody')) })));

      root.appendChild(h('h2', { class: 'section-title' }, t('home.lessonsTitle')));
      var grid = h('div', { class: 'lesson-grid' });
      MT.catalog.forEach(function (c) { grid.appendChild(card(c)); });
      root.appendChild(grid);

      root.appendChild(h('h2', { class: 'section-title' }, t('home.howTitle')));
      root.appendChild(h('div', { class: 'how', style: { marginTop: '0' } }, t('home.how').map(function (x) {
        return h('div', null, h('b', null, x[0]), h('span', null, x[1]));
      })));
    }

    function card(c) {
      var title = t('catalog.' + c.key + '.title');
      var desc = t('catalog.' + c.key + '.desc');
      if (c.soon) {
        return h('div', { class: 'lesson-card soon' },
          h('div', { class: 'row' }, h('div', { class: 'num' }, String(c.id)), h('span', { class: 'spacer' }),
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
      return h('a', { class: 'lesson-card', href: href },
        h('div', { class: 'row' }, h('div', { class: 'num' }, String(c.id)), h('span', { class: 'spacer' }), status),
        h('h3', null, title),
        h('p', null, desc),
        h('div', { class: 'meta' },
          h('span', null, t('home.pages', { n: c.pages })),
          p.quizBest !== undefined ? h('span', null, '· ⭐ ' + t('home.best', { n: p.quizBest })) : null),
        h('div', { class: 'progress' }, h('i', { style: { width: pct + '%' } })));
    }

    render();
    return { relang: render, destroy: function () { root.remove(); } };
  }

  MT.HomeView = { mount: mount };
})();
