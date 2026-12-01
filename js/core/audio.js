/*
 * audio.js — a tiny Web Audio synthesizer: a soft piano-like voice, a
 * metronome click, quiz sound effects and a sequence player that calls back
 * on every note so the UI can highlight notes in sync with the sound.
 * No audio files are needed, so the site stays small and works offline.
 */
(function () {
  'use strict';
  var MT = window.MT;
  var util = MT.util;

  var ctx = null;
  var master = null;
  var wave = null;
  var muted = !!util.store.get('muted', false);
  var events = util.emitter();
  var current = null; // the active sequence handle

  // Semitone of the tonic ("1") for every key we support, in octave 4 (C4 = MIDI 60).
  var KEY_BASE = {
    'C': 60, '#C': 61, 'bD': 61, 'D': 62, 'bE': 63, 'E': 64, 'F': 65, '#F': 66,
    'bG': 66, 'G': 67, 'bA': 68, 'A': 69, 'bB': 70, 'B': 71
  };
  // Semitone offsets of the major scale degrees 1..7 (index 0 unused).
  var DEGREE = [0, 0, 2, 4, 5, 7, 9, 11];

  function degreeToMidi(degree, octave, key) {
    var base = KEY_BASE[key] !== undefined ? KEY_BASE[key] : 60;
    return base + DEGREE[degree] + 12 * (octave || 0);
  }

  function midiToFreq(m) { return 440 * Math.pow(2, (m - 69) / 12); }

  function unlock() {
    if (!ctx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      var comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -14;
      comp.ratio.value = 4;
      master = ctx.createGain();
      master.gain.value = muted ? 0 : 0.8;
      master.connect(comp);
      comp.connect(ctx.destination);
      // Harmonic recipe for a mellow, slightly bell-like piano tone.
      var imag = new Float32Array([0, 1, 0.45, 0.2, 0.14, 0.06, 0.04, 0.02, 0.01]);
      var real = new Float32Array(imag.length);
      wave = ctx.createPeriodicWave(real, imag);
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  /** Schedule one note. Returns the nodes so they can be stopped early. */
  function voice(midi, start, dur, vel) {
    var f = midiToFreq(midi);
    var peak = 0.32 * (vel === undefined ? 1 : vel);
    var osc = ctx.createOscillator();
    osc.setPeriodicWave(wave);
    osc.frequency.value = f;

    var filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.value = 0.6;
    filter.frequency.setValueAtTime(Math.min(12000, f * 9), start);
    filter.frequency.exponentialRampToValueAtTime(Math.min(9000, f * 3), start + 0.6);

    var g = ctx.createGain();
    var attackEnd = start + 0.008;
    var decayEnd = start + Math.max(0.02, Math.min(0.3, dur * 0.8));
    var end = start + Math.max(0.03, dur);
    g.gain.setValueAtTime(0.0001, start);
    g.gain.exponentialRampToValueAtTime(peak, attackEnd);
    g.gain.exponentialRampToValueAtTime(peak * 0.45, decayEnd);
    g.gain.setTargetAtTime(peak * 0.12, decayEnd, 0.9);
    g.gain.setTargetAtTime(0.0001, end, 0.06);

    osc.connect(filter);
    filter.connect(g);
    g.connect(master);
    osc.start(start);
    osc.stop(end + 0.5);
    return [osc, g];
  }

  /** Metronome click. level: 2 = strong, 1 = medium, 0 = weak. */
  function clickAt(start, level) {
    var freq = level === 2 ? 1760 : level === 1 ? 1320 : 1000;
    var vol = level === 2 ? 0.55 : level === 1 ? 0.32 : 0.2;
    var osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.value = freq;
    var g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, start);
    g.gain.exponentialRampToValueAtTime(vol, start + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0001, start + 0.06);
    osc.connect(g);
    g.connect(master);
    osc.start(start);
    osc.stop(start + 0.08);
    return [osc, g];
  }

  /**
   * Play a list of events:
   *   { t: startInBeats, d: durationInBeats, midi: 60 | null, click: 0|1|2, vel }
   * opts: { bpm, onEvent(ev, index), onEnd({stopped}), loop }
   * Returns a handle with stop().
   */
  function play(list, opts) {
    opts = opts || {};
    stop();
    if (!unlock()) { if (opts.onEnd) opts.onEnd({ stopped: true }); return { stop: function () {} }; }
    var spb = 60 / (opts.bpm || 100);
    var nodes = [];
    var t0 = ctx.currentTime + 0.08;
    var totalBeats = 0;
    list.forEach(function (ev) {
      totalBeats = Math.max(totalBeats, ev.t + (ev.d || 0));
    });
    if (opts.totalBeats) totalBeats = opts.totalBeats;

    function scheduleFrom(base) {
      list.forEach(function (ev) {
        var st = base + ev.t * spb;
        if (ev.midi !== null && ev.midi !== undefined) {
          nodes.push.apply(nodes, voice(ev.midi, st, (ev.d || 1) * spb * 0.94, ev.vel));
        }
        if (ev.click !== undefined && ev.click !== null) nodes.push.apply(nodes, clickAt(st, ev.click));
      });
    }
    scheduleFrom(t0);

    var next = 0;
    var loopBase = t0;
    var nextScheduled = false; // (loop mode) has the following round been queued yet?
    var raf = 0;
    var finished = false;
    var handle = {
      stop: function () { finish(true); },
      get playing() { return !finished; }
    };

    function frame() {
      if (finished) return;
      var now = ctx.currentTime;
      while (next < list.length && loopBase + list[next].t * spb <= now + 0.015) {
        if (opts.onEvent) opts.onEvent(list[next], next);
        next++;
      }
      var end = loopBase + totalBeats * spb;
      if (opts.loop && !nextScheduled && now >= end - 0.3) {
        // Queue the next round slightly ahead of time so the downbeat is sample-accurate.
        nodes = nodes.slice(-96);
        scheduleFrom(end);
        nextScheduled = true;
      }
      if (now >= end) {
        if (opts.loop) {
          loopBase = end;
          next = 0;
          nextScheduled = false;
          if (opts.onLoop) opts.onLoop();
        } else {
          finish(false);
          return;
        }
      }
      raf = requestAnimationFrame(frame);
    }

    function finish(stopped) {
      if (finished) return;
      finished = true;
      cancelAnimationFrame(raf);
      if (stopped) {
        var now = ctx.currentTime;
        nodes.forEach(function (n) {
          try {
            if (n.gain) { n.gain.cancelScheduledValues(now); n.gain.setTargetAtTime(0.0001, now, 0.02); }
            else if (n.stop) n.stop(now + 0.1);
          } catch (e) { /* node already stopped */ }
        });
      }
      if (current === handle) current = null;
      if (opts.onEnd) opts.onEnd({ stopped: stopped });
    }

    current = handle;
    raf = requestAnimationFrame(frame);
    return handle;
  }

  function stop() {
    if (current) current.stop();
    current = null;
  }

  /** Play a single note immediately (for piano keys, note buttons…). */
  function note(midi, dur) {
    if (!unlock()) return;
    voice(midi, ctx.currentTime + 0.01, dur || 0.6, 0.9);
  }

  function sfx(kind) {
    if (!unlock()) return;
    var t = ctx.currentTime + 0.01;
    if (kind === 'correct') {
      voice(76, t, 0.12, 0.7);
      voice(83, t + 0.1, 0.35, 0.8);
    } else if (kind === 'wrong') {
      voice(52, t, 0.16, 0.6);
      voice(49, t + 0.14, 0.3, 0.6);
    } else if (kind === 'done') {
      [72, 76, 79, 84].forEach(function (m, i) { voice(m, t + i * 0.11, 0.5, 0.75); });
    } else {
      clickAt(t, 1);
    }
  }

  function setMuted(v) {
    muted = !!v;
    util.store.set('muted', muted);
    if (master) master.gain.setTargetAtTime(muted ? 0 : 0.8, ctx.currentTime, 0.02);
    events.emit('mute', muted);
  }

  MT.audio = {
    KEY_BASE: KEY_BASE,
    degreeToMidi: degreeToMidi,
    unlock: unlock,
    play: play,
    stop: stop,
    note: note,
    sfx: sfx,
    get muted() { return muted; },
    setMuted: setMuted,
    onMute: function (fn) { return events.on('mute', fn); },
    get isPlaying() { return !!current; }
  };
})();
