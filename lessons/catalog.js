/*
 * catalog.js — curriculum structure: Chapters -> Lessons.
 *
 * To add a lesson:
 *   1. Create lessons/ch<NN-chapter>/<NN-lesson>/ with lesson.js plus one
 *      i18n.<lang>.js per language.
 *   2. Add its entry under the corresponding chapter below (with `dir` and
 *      `pages`, and without `soon: true`). Add `practice: true` when the lesson
 *      has Extra practice generators (used before the lesson's files are loaded).
 *   3. Add its title & description to js/i18n/ui.<lang>.js under `catalog.<key>`.
 *
 * Lesson files are lazy-loaded on demand the first time the lesson is opened.
 */
(function () {
  'use strict';
  var MT = window.MT;

  MT.lessons = {};
  MT.registerLesson = function (lesson) { MT.lessons[String(lesson.id)] = lesson; };

  // Legacy lesson IDs (from the single-chapter prototype) -> current IDs.
  var ALIASES = { '1': '1-1' };

  MT.chapters = [
    {
      id: 1,
      key: 'ch1',
      accent: '#e4572e',
      lessons: [
        { id: '1-1', code: '1.1', key: 'l1_1', dir: 'lessons/ch01-numbered-notation/01-score-anatomy/', pages: 13, practice: true },
        { id: '1-2', code: '1.2', key: 'l1_2', dir: 'lessons/ch01-numbered-notation/02-notes-solfege/', pages: 10, practice: true },
        { id: '1-3', code: '1.3', key: 'l1_3', soon: true },
        { id: '1-4', code: '1.4', key: 'l1_4', soon: true },
        { id: '1-5', code: '1.5', key: 'l1_5', soon: true },
        { id: '1-6', code: '1.6', key: 'l1_6', soon: true }
      ]
    },
    {
      id: 2,
      key: 'ch2',
      accent: '#2f80ed',
      soon: true,
      lessons: [
        { id: '2-1', code: '2.1', key: 'l2_1', soon: true },
        { id: '2-2', code: '2.2', key: 'l2_2', soon: true },
        { id: '2-3', code: '2.3', key: 'l2_3', soon: true },
        { id: '2-4', code: '2.4', key: 'l2_4', soon: true }
      ]
    },
    {
      id: 3,
      key: 'ch3',
      accent: '#1e9e5a',
      soon: true,
      lessons: [
        { id: '3-1', code: '3.1', key: 'l3_1', soon: true },
        { id: '3-2', code: '3.2', key: 'l3_2', soon: true },
        { id: '3-3', code: '3.3', key: 'l3_3', soon: true },
        { id: '3-4', code: '3.4', key: 'l3_4', soon: true }
      ]
    },
    {
      id: 4,
      key: 'ch4',
      accent: '#8e5cd9',
      soon: true,
      lessons: [
        { id: '4-1', code: '4.1', key: 'l4_1', soon: true },
        { id: '4-2', code: '4.2', key: 'l4_2', soon: true },
        { id: '4-3', code: '4.3', key: 'l4_3', soon: true }
      ]
    }
  ];

  // Flat list of all lessons (with back-reference to their parent chapter).
  MT.catalog = [];
  MT.chapters.forEach(function (ch) {
    ch.lessons.forEach(function (l) {
      l.chapter = ch;
      MT.catalog.push(l);
    });
  });

  MT.normalizeLessonId = function (raw) {
    var s = String(raw || '');
    return ALIASES[s] || s;
  };

  MT.findLesson = function (id, includeSoon) {
    var norm = MT.normalizeLessonId(id);
    return MT.catalog.filter(function (l) {
      return l.id === norm && (includeSoon || !l.soon);
    })[0] || null;
  };

  MT.firstActiveLesson = function () {
    return MT.catalog.filter(function (l) { return !l.soon; })[0] || MT.catalog[0];
  };
})();
