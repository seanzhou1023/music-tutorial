/*
 * i18n.js — language registry, dictionary lookup and switching.
 *
 * Adding a language:
 *   1. add an entry to LANGUAGES below,
 *   2. create js/i18n/ui.<code>.js and lessons/<lesson>/i18n.<code>.js,
 *   3. list the new lesson file in lessons/catalog.js.
 * Missing keys fall back to English, so a partial translation still works.
 */
(function () {
  'use strict';
  var MT = window.MT;
  var util = MT.util;

  var LANGUAGES = [
    { code: 'en', label: 'EN', name: 'English', htmlLang: 'en' },
    { code: 'zh', label: '中文', name: '简体中文', htmlLang: 'zh-CN' }
  ];
  var FALLBACK = 'en';

  var dict = {};
  var events = util.emitter();
  var current = detect();

  function detect() {
    var fromUrl = (location.search.match(/[?&]lang=([a-z]{2})/) || [])[1];
    if (fromUrl && isSupported(fromUrl)) return fromUrl;
    var saved = util.store.get('lang');
    if (saved && isSupported(saved)) return saved;
    var nav = (navigator.languages && navigator.languages[0]) || navigator.language || 'en';
    nav = nav.toLowerCase().slice(0, 2);
    return isSupported(nav) ? nav : FALLBACK;
  }

  function isSupported(code) {
    return LANGUAGES.some(function (l) { return l.code === code; });
  }

  /** Deep-merge a dictionary fragment for a language. */
  function add(lang, obj) {
    dict[lang] = merge(dict[lang] || {}, obj);
  }

  function merge(target, src) {
    Object.keys(src).forEach(function (k) {
      var v = src[k];
      if (v && typeof v === 'object' && !Array.isArray(v)) {
        target[k] = merge(target[k] && typeof target[k] === 'object' ? target[k] : {}, v);
      } else {
        target[k] = v;
      }
    });
    return target;
  }

  function lookup(lang, key) {
    var node = dict[lang];
    var parts = key.split('.');
    for (var i = 0; i < parts.length; i++) {
      if (node === undefined || node === null) return undefined;
      node = node[parts[i]];
    }
    return node;
  }

  /**
   * t('ui.next')                 -> string (or array/object if that's what is stored)
   * t('quiz.progress', {n: 2})   -> replaces {{n}}
   */
  function t(key, params) {
    var v = lookup(current, key);
    if (v === undefined) v = lookup(FALLBACK, key);
    if (v === undefined) {
      if (window.console) console.warn('[i18n] missing key:', key);
      return key;
    }
    if (typeof v === 'string' && params) {
      v = v.replace(/\{\{(\w+)\}\}/g, function (m, name) {
        return params[name] !== undefined ? params[name] : m;
      });
    }
    return v;
  }

  function has(key) {
    return lookup(current, key) !== undefined || lookup(FALLBACK, key) !== undefined;
  }

  function setLang(code) {
    if (!isSupported(code) || code === current) return;
    current = code;
    util.store.set('lang', code);
    applyStatic(document);
    events.emit('change', code);
  }

  /** Fill elements that carry data-i18n / data-i18n-attr attributes. */
  function applyStatic(root) {
    var info = LANGUAGES.filter(function (l) { return l.code === current; })[0];
    document.documentElement.lang = info ? info.htmlLang : current;
    root.querySelectorAll('[data-i18n]').forEach(function (el) {
      el.textContent = t(el.getAttribute('data-i18n'));
    });
    root.querySelectorAll('[data-i18n-attr]').forEach(function (el) {
      el.getAttribute('data-i18n-attr').split(',').forEach(function (pair) {
        var bits = pair.split(':');
        el.setAttribute(bits[0].trim(), t(bits[1].trim()));
      });
    });
  }

  MT.i18n = {
    languages: LANGUAGES,
    add: add,
    t: t,
    has: has,
    setLang: setLang,
    applyStatic: applyStatic,
    get lang() { return current; },
    onChange: function (fn) { return events.on('change', fn); }
  };
  MT.t = t;
})();
