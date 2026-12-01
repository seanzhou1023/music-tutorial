/*
 * util.js — tiny helpers shared by everything else.
 * Everything hangs off the global `MT` (Music Tutorial) namespace so the site
 * needs no bundler and runs from file:// as well as from GitHub Pages.
 */
(function () {
  'use strict';
  var MT = (window.MT = window.MT || {});

  var SVG_NS = 'http://www.w3.org/2000/svg';

  /** Create an HTML element: h('div', {class: 'x', onclick: fn}, child, 'text', [more]) */
  function h(tag, attrs) {
    var el = document.createElement(tag);
    applyAttrs(el, attrs);
    for (var i = 2; i < arguments.length; i++) append(el, arguments[i]);
    return el;
  }

  /** Create an SVG element with the same calling convention as h(). */
  function s(tag, attrs) {
    var el = document.createElementNS(SVG_NS, tag);
    applyAttrs(el, attrs, true);
    for (var i = 2; i < arguments.length; i++) append(el, arguments[i]);
    return el;
  }

  function applyAttrs(el, attrs, isSvg) {
    if (!attrs) return;
    Object.keys(attrs).forEach(function (k) {
      var v = attrs[k];
      if (v === undefined || v === null || v === false) return;
      if (k.slice(0, 2) === 'on' && typeof v === 'function') {
        el.addEventListener(k.slice(2).toLowerCase(), v);
      } else if (k === 'class' || k === 'className') {
        el.setAttribute('class', v);
      } else if (k === 'style' && typeof v === 'object') {
        Object.keys(v).forEach(function (p) {
          if (p.indexOf('--') === 0) el.style.setProperty(p, v[p]);
          else el.style[p] = v[p];
        });
      } else if (k === 'html') {
        el.innerHTML = v;
      } else if (k === 'text') {
        el.textContent = v;
      } else if (k === 'dataset') {
        Object.keys(v).forEach(function (d) { el.dataset[d] = v[d]; });
      } else if (v === true) {
        el.setAttribute(k, '');
      } else {
        el.setAttribute(k, v);
      }
    });
  }

  function append(el, child) {
    if (child === undefined || child === null || child === false) return;
    if (Array.isArray(child)) { child.forEach(function (c) { append(el, c); }); return; }
    if (typeof child === 'string' || typeof child === 'number') {
      el.appendChild(document.createTextNode(String(child)));
    } else {
      el.appendChild(child);
    }
  }

  function clear(el) { while (el.firstChild) el.removeChild(el.firstChild); return el; }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  /**
   * Very small markup language used by the translation files, so translators
   * never have to write HTML:
   *   **bold**            -> <strong>
   *   `1 = C`             -> notation symbol pill
   *   [[key|调号]]         -> colour-coded term linked to a part of the score
   *   blank line          -> new paragraph;  lines starting with "- " -> bullet list
   */
  function rich(str) {
    if (str === undefined || str === null) return '';
    if (Array.isArray(str)) str = str.join('\n\n');
    var blocks = String(str).replace(/\r/g, '').trim().split(/\n\s*\n/);
    return blocks.map(function (block) {
      var lines = block.split('\n');
      var isList = lines.every(function (l) { return /^\s*- /.test(l); });
      if (isList) {
        return '<ul>' + lines.map(function (l) {
          return '<li>' + inline(l.replace(/^\s*- /, '')) + '</li>';
        }).join('') + '</ul>';
      }
      return '<p>' + lines.map(inline).join('<br>') + '</p>';
    }).join('');
  }

  function inline(text) {
    var out = escapeHtml(text);
    out = out.replace(/`([^`]+)`/g, '<code class="sym">$1</code>');
    out = out.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    out = out.replace(/\*([^*\s][^*]*)\*/g, '<em>$1</em>');
    // "1̇" (digit + combining dot above) -> digit with a CSS-drawn high-octave dot.
    out = out.replace(/([0-7])\u0307/g, '<span class="hd">$1</span>');
    out = out.replace(/\[\[([a-z0-9_-]+)\|([^\]]+)\]\]/g, function (_, part, label) {
      return '<span class="term" tabindex="0" data-part="' + part + '">' + label + '</span>';
    });
    return out;
  }

  /** Fisher–Yates shuffle (returns a new array). */
  function shuffle(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  /** localStorage wrapper that never throws (private mode, disabled storage…). */
  var store = {
    get: function (key, fallback) {
      try {
        var raw = window.localStorage.getItem('mt.' + key);
        return raw === null ? fallback : JSON.parse(raw);
      } catch (e) { return fallback; }
    },
    set: function (key, value) {
      try { window.localStorage.setItem('mt.' + key, JSON.stringify(value)); } catch (e) { /* ignore */ }
    }
  };

  /** Load classic scripts in order (works on file:// unlike fetch/ES modules). */
  var loaded = {};
  function loadScripts(paths) {
    return paths.reduce(function (p, src) {
      return p.then(function () {
        if (loaded[src]) return loaded[src];
        loaded[src] = new Promise(function (resolve, reject) {
          var el = document.createElement('script');
          el.src = src;
          el.onload = function () { resolve(); };
          el.onerror = function () { delete loaded[src]; reject(new Error('Failed to load ' + src)); };
          document.head.appendChild(el);
        });
        return loaded[src];
      });
    }, Promise.resolve());
  }

  /** Minimal event emitter. */
  function emitter() {
    var handlers = {};
    return {
      on: function (name, fn) {
        (handlers[name] = handlers[name] || []).push(fn);
        return function off() {
          handlers[name] = (handlers[name] || []).filter(function (f) { return f !== fn; });
        };
      },
      emit: function (name, payload) {
        (handlers[name] || []).slice().forEach(function (fn) { fn(payload); });
      }
    };
  }

  /** Small "cleanup bag": collects teardown functions and runs them once. */
  function disposer() {
    var fns = [];
    return {
      add: function (fn) { if (typeof fn === 'function') fns.push(fn); return fn; },
      timeout: function (fn, ms) { var id = setTimeout(fn, ms); fns.push(function () { clearTimeout(id); }); return id; },
      interval: function (fn, ms) { var id = setInterval(fn, ms); fns.push(function () { clearInterval(id); }); return id; },
      listen: function (target, type, fn, opts) {
        target.addEventListener(type, fn, opts);
        fns.push(function () { target.removeEventListener(type, fn, opts); });
      },
      run: function () { var list = fns; fns = []; list.reverse().forEach(function (f) { try { f(); } catch (e) { console.error(e); } }); }
    };
  }

  var reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /** Short-lived toast message at the bottom of the screen. */
  var toastTimer = null;
  function toast(msg, kind) {
    var el = document.getElementById('mt-toast');
    if (!el) {
      el = h('div', { id: 'mt-toast', class: 'toast', role: 'status', 'aria-live': 'polite' });
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.className = 'toast show ' + (kind || '');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.className = 'toast ' + (kind || ''); }, 2200);
  }

  /** Lightweight confetti burst (pure DOM, removed after the animation). */
  function confetti(target) {
    if (reducedMotion) return;
    var host = h('div', { class: 'confetti', 'aria-hidden': 'true' });
    var colors = ['#e4572e', '#2f80ed', '#27ae60', '#f2c94c', '#8e5cd9', '#d6457a', '#16a085'];
    for (var i = 0; i < 70; i++) {
      host.appendChild(h('i', {
        style: {
          left: (Math.random() * 100) + '%',
          background: colors[i % colors.length],
          '--dx': (Math.random() * 2 - 1) * 120 + 'px',
          '--rot': (Math.random() * 720 - 360) + 'deg',
          animationDelay: (Math.random() * 0.35) + 's',
          animationDuration: (1.4 + Math.random() * 1.2) + 's'
        }
      }));
    }
    (target || document.body).appendChild(host);
    setTimeout(function () { host.remove(); }, 3200);
  }

  MT.util = {
    h: h, s: s, clear: clear, escapeHtml: escapeHtml, rich: rich, richInline: inline, shuffle: shuffle,
    store: store, loadScripts: loadScripts, emitter: emitter, disposer: disposer,
    reducedMotion: reducedMotion, toast: toast, confetti: confetti
  };
})();
