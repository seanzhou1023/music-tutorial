/*
 * catalog.js — the list of lessons shown on the home page.
 *
 * To add a lesson: create lessons/<NN-name>/ with lesson.js plus one
 * i18n.<lang>.js per language, then add an entry here (remove `soon`).
 * Lesson files are loaded on demand the first time the lesson is opened.
 */
(function () {
  'use strict';
  var MT = window.MT;

  MT.lessons = {};
  MT.registerLesson = function (lesson) { MT.lessons[lesson.id] = lesson; };

  MT.catalog = [
    { id: 1, key: 'l1', dir: 'lessons/01-score-anatomy/', pages: 12 },
    { id: 2, key: 'l2', soon: true },
    { id: 3, key: 'l3', soon: true },
    { id: 4, key: 'l4', soon: true },
    { id: 5, key: 'l5', soon: true },
    { id: 6, key: 'l6', soon: true }
  ];
})();
