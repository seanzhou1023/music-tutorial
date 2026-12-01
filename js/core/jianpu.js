/*
 * jianpu.js — parses a compact text format for jianpu (numbered musical
 * notation) and renders it as an interactive, animatable SVG.
 *
 * Music text format (tokens separated by spaces):
 *   1..7   notes (do re mi fa sol la ti)       0     rest
 *   -      dash: hold the previous note 1 beat
 *   '      high-octave dot (1' = high do)      ,     low-octave dot (5, = low sol)
 *   .      augmentation dot (3. = dotted)      _     underline: halves the length (2_ = eighth, 2__ = 16th)
 *   #4 b7  sharp / flat
 *   |  bar line    ||  double bar line    |]  final bar line    |: :|  repeats
 *   A line break in the text starts a new line in the score (otherwise
 *   `barsPerLine` bars are placed on each line).
 *
 * Score object:
 *   { title, source: 'text' | ['line 1', 'line 2'], key: 'C' | 'bB' | ...,
 *     time: [4, 4], tempo: { text: '中速', bpm: 96 }, music: '1 1 5 5 | ...',
 *     lyrics: ['Twin-', 'kle', ...] | '一闪一闪亮晶晶', barsPerLine: 4 }
 *
 * Every drawn element is wrapped in <g class="jp-part" data-part="...">, with
 * part names: title, source, key, time, tempo, note, rest, dash, barline,
 * final, lyrics. Lessons use those names to highlight, zoom and quiz.
 */
(function () {
  'use strict';
  var MT = window.MT;
  var util = MT.util;
  var h = util.h;
  var s = util.s;

  var W = 800;
  var MARGIN = 34;
  var NOTE_FONT = 28;
  var BAR_TOKENS = { '|': 'single', '||': 'double', '|]': 'final', ':|': 'repeat-end', '|:': 'repeat-start' };

  function keyLabel(key) {
    return String(key).replace(/^b/, '\u266D').replace(/^#/, '\u266F');
  }

  function isCjk(str) { return /[\u3400-\u9fff\uff00-\uffef]/.test(str || ''); }

  /* ------------------------------------------------------------------ */
  /* Parsing                                                              */
  /* ------------------------------------------------------------------ */

  function parse(music, opts) {
    opts = opts || {};
    var barsPerLine = opts.barsPerLine || 4;
    var bars = [];
    var cur = null;
    var noteCount = 0;
    var lastSound = null;
    var textLines = String(music || '').replace(/\r/g, '').split('\n')
      .map(function (l) { return l.trim(); })
      .filter(function (l) { return l.length; });
    var explicitLines = textLines.length > 1;

    function startBar(lineNo) {
      return { tokens: [], beats: 0, end: null, startRepeat: false, textLine: lineNo };
    }

    textLines.forEach(function (textLine, lineNo) {
      textLine.split(/\s+/).forEach(function (tok) {
        if (BAR_TOKENS[tok]) {
          if (tok === '|:') {
            if (cur && cur.tokens.length) { cur.end = 'single'; bars.push(cur); }
            cur = startBar(lineNo);
            cur.startRepeat = true;
            return;
          }
          if (!cur) return; // stray leading bar line
          cur.end = BAR_TOKENS[tok];
          bars.push(cur);
          cur = null;
          return;
        }
        if (!cur) cur = startBar(lineNo);
        if (tok === '-') {
          var dash = { type: 'dash', start: cur.beats, dur: 1 };
          if (lastSound) { lastSound.sounding += 1; dash.of = lastSound; }
          cur.tokens.push(dash);
          cur.beats += 1;
          return;
        }
        var m = tok.match(/^([#b]?)([0-7])([',._]*)$/);
        if (!m) { if (window.console) console.warn('[jianpu] unknown token:', tok); return; }
        var degree = +m[2];
        var octave = 0, dots = 0, under = 0;
        m[3].split('').forEach(function (c) {
          if (c === "'") octave++;
          else if (c === ',') octave--;
          else if (c === '.') dots++;
          else if (c === '_') under++;
        });
        var base = 1 / Math.pow(2, under);
        var dur = base * (2 - 1 / Math.pow(2, dots));
        var t = {
          type: degree === 0 ? 'rest' : 'note', degree: degree, octave: octave,
          dots: dots, under: under, acc: m[1] || '', start: cur.beats, dur: dur, sounding: dur
        };
        if (t.type === 'note') t.index = noteCount++;
        cur.tokens.push(t);
        cur.beats += dur;
        lastSound = t;
      });
    });
    if (cur && cur.tokens.length) { cur.end = 'none'; bars.push(cur); }

    var line = 0;
    bars.forEach(function (bar, i) {
      if (explicitLines) {
        bar.line = bar.textLine;
      } else {
        bar.line = Math.floor(i / barsPerLine);
      }
      bar.index = i;
      line = bar.line;
    });
    // Renumber explicit lines so they are consecutive.
    if (explicitLines) {
      var map = {}, n = 0;
      bars.forEach(function (b) { if (map[b.line] === undefined) map[b.line] = n++; b.line = map[b.line]; });
    }
    var lineCount = bars.length ? bars[bars.length - 1].line + 1 : 0;
    return { bars: bars, noteCount: noteCount, lineCount: lineCount, explicitLines: explicitLines };
  }

  /**
   * Turn a parsed model into audio events for MT.audio.play().
   * opts: { key: 'C', octave: 0, beats: true (add metronome clicks), timeTop: 4 }
   */
  function toEvents(model, opts) {
    opts = opts || {};
    var key = opts.key || 'C';
    var list = [];
    var barStart = 0;
    model.bars.forEach(function (bar, bi) {
      bar.tokens.forEach(function (tok) {
        if (tok.type === 'note') {
          var midi = MT.audio.degreeToMidi(tok.degree, tok.octave + (opts.octave || 0), key);
          if (tok.acc === '#') midi += 1;
          if (tok.acc === 'b') midi -= 1;
          list.push({ t: barStart + tok.start, d: tok.sounding, midi: midi, i: tok.index, bar: bi });
        } else if (tok.type === 'rest') {
          list.push({ t: barStart + tok.start, d: tok.sounding, midi: null, rest: true, bar: bi });
        }
      });
      if (opts.beats) {
        var top = opts.timeTop || Math.round(bar.beats);
        for (var b = 0; b < Math.round(bar.beats); b++) {
          list.push({ t: barStart + b, d: 1, midi: null, click: accentLevel(b, top), beat: b, bar: bi });
        }
      }
      barStart += bar.beats;
    });
    list.sort(function (a, b) {
      return (a.t - b.t) || ((b.click !== undefined) - (a.click !== undefined));
    });
    return list;
  }

  /** Strong / medium / weak pattern for common time signatures. */
  function accentLevel(beat, top) {
    if (beat === 0) return 2;
    if (top === 4 && beat === 2) return 1;
    if (top === 6 && beat === 3) return 1;
    return 0;
  }

  function splitLyrics(lyrics) {
    if (!lyrics) return [];
    if (Array.isArray(lyrics)) return lyrics;
    var str = String(lyrics).trim();
    if (/\s/.test(str)) return str.split(/\s+/);
    return Array.from(str);
  }

  /* ------------------------------------------------------------------ */
  /* Rendering                                                            */
  /* ------------------------------------------------------------------ */

  function render(container, score, opts) {
    opts = Object.assign({
      header: true, body: true, lines: null, barsPerLine: score.barsPerLine || 4,
      width: W, animate: false, interactive: false, colorParts: false, compact: false
    }, opts || {});

    var model = parse(score.music, { barsPerLine: opts.barsPerLine });
    // Narrow screens: a narrower canvas with at most 2 bars per line keeps the
    // digits big enough to read and tap. `lines` still refers to source lines.
    var narrow = opts.narrow !== undefined ? opts.narrow : (window.innerWidth < 640);
    model.bars.forEach(function (b) { b.srcLine = b.line; });
    if (narrow) {
      opts.width = Math.min(opts.width, 460);
      var ln = -1, inLine = 0, prevSrc = null;
      model.bars.forEach(function (b) {
        if (b.srcLine !== prevSrc || inLine >= 2) { ln++; inLine = 0; prevSrc = b.srcLine; }
        b.line = ln;
        inLine++;
      });
      model.explicitLines = true;
      model.lineCount = ln + 1;
    }
    var width = opts.width;
    var lyrics = splitLyrics(score.lyrics);
    var hasLyrics = lyrics.length > 0 && opts.lyrics !== false;
    var svg = s('svg', {
      class: 'jp' + (narrow ? ' jp-narrow' : '') + (opts.colorParts ? ' jp-colored' : '') + (opts.interactive ? ' jp-interactive' : ''),
      xmlns: 'http://www.w3.org/2000/svg', role: 'img',
      'aria-label': score.title || 'jianpu'
    });
    var barLayer = s('g', { class: 'jp-bar-layer' });
    var hlLayer = s('g', { class: 'jp-hl-layer' });
    var content = s('g', { class: 'jp-content' });
    svg.appendChild(barLayer);
    svg.appendChild(hlLayer);
    svg.appendChild(content);

    var delay = 0;
    function part(name, attrs, d) {
      var g = s('g', Object.assign({ class: 'jp-part', 'data-part': name }, attrs || {}));
      g.style.setProperty('--d', (d !== undefined ? d : delay).toFixed(2) + 's');
      content.appendChild(g);
      return g;
    }

    var y = opts.compact ? 6 : 14;

    /* ---- header ---- */
    if (opts.header) {
      var titleY = 50;
      if (score.title) {
        var tg = part('title', null, 0);
        tg.appendChild(s('text', {
          x: width / 2, y: titleY, class: 'jp-title' + (isCjk(score.title) ? ' cjk' : ''),
          'text-anchor': 'middle'
        }, score.title));
      }
      var sources = score.source ? (Array.isArray(score.source) ? score.source : [score.source]) : [];
      var srcY = 90;
      if (sources.length) {
        var sg = part('source', null, 0.35);
        sources.forEach(function (line, i) {
          sg.appendChild(s('text', {
            x: width - MARGIN, y: srcY + i * 22, class: 'jp-source', 'text-anchor': 'end'
          }, line));
        });
      }
      var lastSrc = sources.length ? srcY + (sources.length - 1) * 22 : 0;
      var keyY = Math.max(sources.length ? 112 : 100, lastSrc);
      var keyEnd = MARGIN;
      if (score.key) {
        var kg = part('key', null, 0.7);
        var label = '1 = ' + keyLabel(score.key);
        kg.appendChild(s('text', { x: MARGIN, y: keyY, class: 'jp-key' }, label));
        keyEnd = MARGIN + 44 + 14 * keyLabel(score.key).length;
      }
      if (score.time) {
        var tmg = part('time', null, 0.95);
        var cx = keyEnd + 24;
        tmg.appendChild(s('text', { x: cx, y: keyY - 11, class: 'jp-time', 'text-anchor': 'middle' }, String(score.time[0])));
        tmg.appendChild(s('line', { x1: cx - 9, x2: cx + 9, y1: keyY - 6.5, y2: keyY - 6.5, class: 'jp-stroke', 'stroke-width': 1.6 }));
        tmg.appendChild(s('text', { x: cx, y: keyY + 9, class: 'jp-time', 'text-anchor': 'middle' }, String(score.time[1])));
      }
      var bottom = keyY + 14;
      if (score.tempo && (score.tempo.text || score.tempo.bpm)) {
        var tempoY = keyY + 34;
        var tpg = part('tempo', null, 1.2);
        var txt = [score.tempo.text || '', score.tempo.bpm ? '\u2669= ' + score.tempo.bpm : ''].join('  ').trim();
        tpg.appendChild(s('text', { x: MARGIN, y: tempoY, class: 'jp-tempo' }, txt));
        bottom = tempoY + 8;
      }
      y = bottom + 18;
      delay = 1.55;
    }

    /* ---- body ---- */
    var noteEls = {};
    var lyricEls = {};
    var barRects = {};
    if (opts.body && model.bars.length) {
      var lineSel = null;
      if (Array.isArray(opts.lines)) lineSel = opts.lines;
      else if (typeof opts.lines === 'number') {
        lineSel = [];
        for (var li = 0; li < opts.lines; li++) lineSel.push(li);
      }
      var lineH = hasLyrics ? 96 : 66;
      var usableW = width - MARGIN * 2;
      var maxBarsInLine = opts.barsPerLine;
      if (model.explicitLines) {
        var counts = {};
        model.bars.forEach(function (b) { counts[b.line] = (counts[b.line] || 0) + 1; });
        maxBarsInLine = Math.max.apply(null, Object.keys(counts).map(function (k) { return counts[k]; }));
      }
      var barW = usableW / maxBarsInLine;
      var rendered = 0;
      var lineOrder = {};
      var lineSlot = 0;
      var stagger = model.noteCount > 40 ? 0.022 : 0.04;

      model.bars.forEach(function (bar) {
        if (lineSel && lineSel.indexOf(bar.srcLine) === -1) return;
        if (lineOrder[bar.line] === undefined) { lineOrder[bar.line] = { slot: lineSlot++, pos: 0 }; }
        var lo = lineOrder[bar.line];
        var top = y + lo.slot * lineH;
        var base = top + 34;          // baseline of the digits
        var bx = MARGIN + lo.pos * barW;
        lo.pos++;
        rendered++;

        // Bar region (used for bar highlighting / counting games).
        var rect = s('rect', {
          class: 'jp-bar', 'data-bar': bar.index, x: bx + 3, y: top + 2, width: barW - 6,
          height: (hasLyrics ? 74 : 52), rx: 10
        });
        barLayer.appendChild(rect);
        barRects[bar.index] = rect;

        var padL = 12, padR = 12;
        var innerX = bx + padL;
        var nominal = Math.max(bar.beats, score.time ? score.time[0] * 4 / score.time[1] : 0) || 1;
        var bw = (barW - padL - padR) / nominal;

        var groups = []; // underline beams, grouped per beat
        bar.tokens.forEach(function (tok) {
          var cx = innerX + (tok.start + Math.min(tok.dur, 1) / 2) * bw;
          tok.cx = cx;
          if (tok.type === 'dash') {
            var dg = part('dash', { 'data-bar': bar.index });
            dg.appendChild(s('line', { x1: cx - 8, x2: cx + 8, y1: base - 9, y2: base - 9, class: 'jp-stroke', 'stroke-width': 2.4, 'stroke-linecap': 'round' }));
            delay += stagger;
            return;
          }
          var name = tok.type === 'rest' ? 'rest' : 'note';
          var attrs = { 'data-bar': bar.index };
          if (tok.type === 'note') attrs['data-i'] = tok.index;
          var ng = part(name, attrs);
          if (tok.acc) {
            ng.appendChild(s('text', { x: cx - 12, y: base - 12, class: 'jp-acc', 'text-anchor': 'middle' }, tok.acc === '#' ? '\u266F' : '\u266D'));
          }
          ng.appendChild(s('text', { x: cx, y: base, class: 'jp-note', 'text-anchor': 'middle' }, String(tok.degree)));
          for (var k = 0; k < tok.dots; k++) {
            ng.appendChild(s('circle', { cx: cx + 13 + k * 7, cy: base - 9, r: 2.4, class: 'jp-fill' }));
          }
          for (var o = 0; o < Math.abs(tok.octave); o++) {
            var dy = tok.octave > 0 ? base - 27 - o * 6 : base + 7 + tok.under * 4.5 + 3 + o * 6;
            ng.appendChild(s('circle', { cx: cx, cy: dy, r: 2.4, class: 'jp-fill' }));
          }
          if (tok.type === 'note') noteEls[tok.index] = ng;
          if (tok.under > 0) {
            var beat = Math.floor(tok.start + 1e-6);
            var g = groups[groups.length - 1];
            if (!g || g.beat !== beat || g.lastEnd < tok.start - 1e-6) {
              g = { beat: beat, toks: [] };
              groups.push(g);
            }
            g.toks.push(tok);
            g.lastEnd = tok.start + tok.dur;
          }
          // Lyrics under sounding notes.
          if (tok.type === 'note' && hasLyrics) {
            var syl = lyrics[tok.index];
            if (syl && syl !== '_') {
              var lg = part('lyrics', { 'data-i': tok.index, 'data-bar': bar.index });
              lg.appendChild(s('text', {
                x: cx, y: base + 38, class: 'jp-lyric' + (isCjk(syl) ? ' cjk' : ''), 'text-anchor': 'middle'
              }, syl));
              lyricEls[tok.index] = lg;
            }
          }
          delay += stagger;
        });

        // Underline beams (one line per halving; joined within a beat).
        groups.forEach(function (g) {
          var bg = s('g', { class: 'jp-beam' });
          bg.style.setProperty('--d', delay.toFixed(2) + 's');
          var levels = Math.max.apply(null, g.toks.map(function (t) { return t.under; }));
          for (var lv = 1; lv <= levels; lv++) {
            var run = [];
            var flush = function () {
              if (!run.length) return;
              var x1 = run[0].cx - 9;
              var last = run[run.length - 1];
              var x2 = last.cx + 9 + (last.dots ? 8 : 0);
              bg.appendChild(s('line', { x1: x1, x2: x2, y1: base + 6 + (lv - 1) * 4.5, y2: base + 6 + (lv - 1) * 4.5, class: 'jp-stroke', 'stroke-width': 1.8 }));
              run = [];
            };
            g.toks.forEach(function (t) { if (t.under >= lv) run.push(t); else flush(); });
            flush();
          }
          // Attach the beam to the first note's group so it highlights with it.
          var host = g.toks[0].type === 'note' ? noteEls[g.toks[0].index] : null;
          (host || content).appendChild(bg);
        });

        // Bar line at the end of the bar.
        var xEnd = bx + barW;
        var y1 = base - 27, y2 = base + 9;
        if (bar.end === 'final') {
          var fg = part('final', { 'data-bar': bar.index });
          fg.appendChild(s('line', { x1: xEnd - 8, x2: xEnd - 8, y1: y1, y2: y2, class: 'jp-stroke', 'stroke-width': 1.6 }));
          fg.appendChild(s('rect', { x: xEnd - 4.5, y: y1, width: 4.5, height: y2 - y1, class: 'jp-fill' }));
        } else if (bar.end === 'double') {
          var dbg = part('barline', { 'data-bar': bar.index });
          dbg.appendChild(s('line', { x1: xEnd - 5, x2: xEnd - 5, y1: y1, y2: y2, class: 'jp-stroke', 'stroke-width': 1.6 }));
          dbg.appendChild(s('line', { x1: xEnd, x2: xEnd, y1: y1, y2: y2, class: 'jp-stroke', 'stroke-width': 1.6 }));
        } else if (bar.end === 'repeat-end') {
          var rg = part('barline', { 'data-bar': bar.index });
          rg.appendChild(s('circle', { cx: xEnd - 15, cy: base - 15, r: 2.4, class: 'jp-fill' }));
          rg.appendChild(s('circle', { cx: xEnd - 15, cy: base - 3, r: 2.4, class: 'jp-fill' }));
          rg.appendChild(s('line', { x1: xEnd - 8, x2: xEnd - 8, y1: y1, y2: y2, class: 'jp-stroke', 'stroke-width': 1.6 }));
          rg.appendChild(s('rect', { x: xEnd - 4.5, y: y1, width: 4.5, height: y2 - y1, class: 'jp-fill' }));
        } else if (bar.end !== 'none') {
          var blg = part('barline', { 'data-bar': bar.index });
          blg.appendChild(s('line', { x1: xEnd, x2: xEnd, y1: y1, y2: y2, class: 'jp-stroke', 'stroke-width': 1.6 }));
        }
        if (bar.startRepeat) {
          var srg = part('barline', { 'data-bar': bar.index });
          srg.appendChild(s('rect', { x: bx, y: y1, width: 4.5, height: y2 - y1, class: 'jp-fill' }));
          srg.appendChild(s('line', { x1: bx + 8.5, x2: bx + 8.5, y1: y1, y2: y2, class: 'jp-stroke', 'stroke-width': 1.6 }));
          srg.appendChild(s('circle', { cx: bx + 15, cy: base - 15, r: 2.4, class: 'jp-fill' }));
          srg.appendChild(s('circle', { cx: bx + 15, cy: base - 3, r: 2.4, class: 'jp-fill' }));
        }
        delay += stagger;
      });
      y += lineSlot * lineH - (hasLyrics ? 6 : 4);
    }

    var height = Math.ceil(y + (opts.compact ? 4 : 10));
    svg.setAttribute('viewBox', '0 0 ' + width + ' ' + height);
    svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');

    var wrap = h('div', { class: 'jp-wrap', style: { aspectRatio: width + ' / ' + height } });
    wrap.appendChild(svg);
    if (container) container.appendChild(wrap);

    return createApi(svg, wrap, model, score, opts, { width: width, height: height, noteEls: noteEls, lyricEls: lyricEls, barRects: barRects, hlLayer: hlLayer });
  }

  /* ------------------------------------------------------------------ */
  /* Instance API                                                         */
  /* ------------------------------------------------------------------ */

  function createApi(svg, wrap, model, score, opts, st) {
    var base = { x: 0, y: 0, w: st.width, h: st.height };
    var view = Object.assign({}, base);
    var zoomRaf = 0;
    var activeNote = -1;
    var activeBar = -1;
    var hitDone = false;
    var clickHandlers = [];

    function sel(names) {
      if (!names) return [];
      if (typeof names === 'string') names = [names];
      var out = [];
      names.forEach(function (n) {
        svg.querySelectorAll('.jp-part[data-part="' + n + '"]').forEach(function (el) { out.push(el); });
      });
      return out;
    }

    function bbox(el) {
      try {
        var b = el.getBBox();
        if (!b.width && !b.height) return null;
        return { x: b.x, y: b.y, w: b.width, h: b.height };
      } catch (e) { return null; }
    }

    function union(els) {
      var r = null;
      els.forEach(function (el) {
        var b = bbox(el);
        if (!b) return;
        if (!r) { r = Object.assign({}, b); return; }
        var x2 = Math.max(r.x + r.w, b.x + b.w), y2 = Math.max(r.y + r.h, b.y + b.h);
        r.x = Math.min(r.x, b.x); r.y = Math.min(r.y, b.y);
        r.w = x2 - r.x; r.h = y2 - r.y;
      });
      return r;
    }

    function clearFocus() {
      svg.classList.remove('has-focus');
      svg.querySelectorAll('.is-focus').forEach(function (el) { el.classList.remove('is-focus'); });
      util.clear(st.hlLayer);
    }

    /** Dim everything except the given parts, and draw soft boxes behind them. */
    function focus(names, o) {
      o = o || {};
      clearFocus();
      var els = sel(names);
      if (!els.length) return;
      svg.classList.add('has-focus');
      els.forEach(function (el) {
        el.classList.add('is-focus');
        if (o.box === false) return;
        var b = bbox(el);
        if (!b) return;
        var pad = o.pad !== undefined ? o.pad : 6;
        st.hlLayer.appendChild(s('rect', {
          class: 'jp-hl' + (o.pulse === false ? '' : ' pulse'), 'data-part': el.getAttribute('data-part'),
          x: b.x - pad, y: b.y - pad, width: b.w + pad * 2, height: b.h + pad * 2, rx: 8
        }));
      });
    }

    function setActive(i) {
      if (activeNote >= 0) {
        if (st.noteEls[activeNote]) st.noteEls[activeNote].classList.remove('is-active');
        if (st.lyricEls[activeNote]) st.lyricEls[activeNote].classList.remove('is-active');
      }
      activeNote = i;
      if (i >= 0) {
        if (st.noteEls[i]) st.noteEls[i].classList.add('is-active');
        if (st.lyricEls[i]) st.lyricEls[i].classList.add('is-active');
      }
    }

    function setActiveBar(b) {
      if (activeBar >= 0 && st.barRects[activeBar]) st.barRects[activeBar].classList.remove('is-active');
      activeBar = b;
      if (b >= 0 && st.barRects[b]) st.barRects[b].classList.add('is-active');
    }

    function setView(v) {
      view = v;
      svg.setAttribute('viewBox', [v.x, v.y, v.w, v.h].map(function (n) { return n.toFixed(2); }).join(' '));
    }

    function animateView(target, ms) {
      cancelAnimationFrame(zoomRaf);
      if (util.reducedMotion || !ms) { setView(target); return Promise.resolve(); }
      var from = Object.assign({}, view);
      var t0 = performance.now();
      return new Promise(function (resolve) {
        function step(now) {
          var p = Math.min(1, (now - t0) / ms);
          var e = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
          setView({
            x: from.x + (target.x - from.x) * e, y: from.y + (target.y - from.y) * e,
            w: from.w + (target.w - from.w) * e, h: from.h + (target.h - from.h) * e
          });
          if (p < 1) zoomRaf = requestAnimationFrame(step); else resolve();
        }
        zoomRaf = requestAnimationFrame(step);
      });
    }

    /** Smoothly zoom the "camera" onto some parts (keeps the aspect ratio). */
    function zoomTo(names, o) {
      o = o || {};
      var r = Array.isArray(names) || typeof names === 'string' ? union(sel(names)) : names;
      if (!r) return Promise.resolve();
      var pad = o.pad !== undefined ? o.pad : 40;
      var maxScale = o.maxScale || 2.6;
      var w = Math.max(r.w + pad * 2, base.w / maxScale);
      var hgt = Math.max(r.h + pad * 2, base.h / maxScale);
      var aspect = base.w / base.h;
      if (w / hgt > aspect) hgt = w / aspect; else w = hgt * aspect;
      var cx = r.x + r.w / 2, cy = r.y + r.h / 2;
      var x = Math.min(Math.max(cx - w / 2, base.x - pad), base.x + base.w - w + pad);
      var y = Math.min(Math.max(cy - hgt / 2, base.y - pad), base.y + base.h - hgt + pad);
      return animateView({ x: x, y: y, w: w, h: hgt }, o.duration !== undefined ? o.duration : 900);
    }

    function zoomReset(o) {
      return animateView(base, (o && o.duration !== undefined) ? o.duration : 800);
    }

    /** Add generous invisible hit areas so thin bar lines etc. are easy to tap. */
    function ensureHitAreas() {
      if (hitDone) return;
      hitDone = true;
      svg.querySelectorAll('.jp-part').forEach(function (el) {
        var b = bbox(el);
        if (!b) return;
        var minW = 22, minH = 30;
        var w = Math.max(b.w + 10, minW), hh = Math.max(b.h + 10, minH);
        var r = s('rect', { class: 'jp-hit', x: b.x + b.w / 2 - w / 2, y: b.y + b.h / 2 - hh / 2, width: w, height: hh, rx: 6 });
        el.insertBefore(r, el.firstChild);
      });
    }

    function onPartClick(fn) {
      ensureHitAreas();
      svg.classList.add('jp-interactive');
      clickHandlers.push(fn);
      if (clickHandlers.length > 1) return;
      svg.querySelectorAll('.jp-part').forEach(function (el, i) {
        el.setAttribute('tabindex', '0');
        el.setAttribute('role', 'button');
        el.setAttribute('aria-label', (MT.t ? MT.t('ui.scoreElement') : 'Score element') + ' ' + (i + 1));
      });
      function fire(target, ev) {
        var el = target && target.closest ? target.closest('.jp-part') : null;
        var barEl = target && target.closest ? target.closest('[data-bar]') : null;
        var barIdx = barEl ? +barEl.getAttribute('data-bar') : -1;
        if (!el && barIdx < 0) return;
        clickHandlers.forEach(function (f) {
          f(el ? el.getAttribute('data-part') : 'bar', el, { bar: barIdx, event: ev });
        });
      }
      svg.addEventListener('click', function (ev) { fire(ev.target, ev); });
      svg.addEventListener('keydown', function (ev) {
        if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); fire(ev.target, ev); }
      });
    }

    function replay() {
      svg.classList.remove('jp-anim');
      void svg.getBoundingClientRect();
      svg.classList.add('jp-anim');
    }

    if (opts.animate && !util.reducedMotion) svg.classList.add('jp-anim');

    return {
      svg: svg, el: wrap, model: model, score: score,
      parts: sel, bboxOf: function (names) { return union(sel(names)); },
      focus: focus, clearFocus: clearFocus,
      setActive: setActive, setActiveBar: setActiveBar,
      zoomTo: zoomTo, zoomReset: zoomReset,
      onPartClick: onPartClick, ensureHitAreas: ensureHitAreas,
      replay: replay,
      events: function (o) {
        o = o || {};
        return toEvents(model, {
          key: o.key || score.key || 'C',
          octave: o.octave || 0,
          beats: !!o.beats,
          timeTop: score.time ? score.time[0] : 4
        });
      },
      bbox: bbox,
      /** Convert an SVG-space rect to pixel coordinates relative to `host`. */
      toPixels: function (r, host) {
        var box = svg.getBoundingClientRect();
        var hb = host.getBoundingClientRect();
        var sx = box.width / view.w, sy = box.height / view.h;
        var scale = Math.min(sx, sy);
        var offX = (box.width - view.w * scale) / 2, offY = (box.height - view.h * scale) / 2;
        return {
          x: box.left - hb.left + offX + (r.x - view.x) * scale,
          y: box.top - hb.top + offY + (r.y - view.y) * scale,
          w: r.w * scale, h: r.h * scale
        };
      },
      destroy: function () { cancelAnimationFrame(zoomRaf); if (wrap.parentNode) wrap.parentNode.removeChild(wrap); }
    };
  }

  MT.Jianpu = {
    parse: parse,
    render: render,
    toEvents: toEvents,
    keyLabel: keyLabel,
    accentLevel: accentLevel,
    PARTS: ['title', 'source', 'key', 'time', 'tempo', 'note', 'rest', 'dash', 'barline', 'final', 'lyrics']
  };
})();
