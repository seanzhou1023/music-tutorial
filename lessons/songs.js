/*
 * songs.js — shared song library (melodies only). Titles, credits, tempo
 * words and lyrics live in songs.<lang>.js so they can be translated.
 * All melodies here are in the public domain.
 *
 * MT.song(id, overrides) returns a ready-to-render score object in the
 * current language.
 */
(function () {
  'use strict';
  var MT = window.MT;

  MT.songs = {
    // Twinkle, Twinkle, Little Star — French folk melody, words by Jane Taylor (1806)
    twinkle: {
      key: 'C', time: [4, 4], bpm: 96,
      music: [
        '1 1 5 5 | 6 6 5 - | 4 4 3 3 | 2 2 1 - |',
        '5 5 4 4 | 3 3 2 - | 5 5 4 4 | 3 3 2 - |',
        '1 1 5 5 | 6 6 5 - | 4 4 3 3 | 2 2 1 - |]'
      ].join('\n')
    },
    // Jingle Bells — J. Pierpont (1857), chorus
    jingle: {
      key: 'F', time: [4, 4], playBpm: 132,
      music: [
        '3 3 3 - | 3 3 3 - | 3 5 1. 2_ | 3 - - - |',
        '4 4 4. 4_ | 4 3 3 3_ 3_ | 3 2 2 3 | 2 - 5 - |]'
      ].join('\n')
    },
    // Ode to Joy — L. van Beethoven, Symphony No. 9 (1824)
    ode: {
      key: 'D', time: [4, 4], bpm: 100,
      music: [
        '3 3 4 5 | 5 4 3 2 | 1 1 2 3 | 3. 2_ 2 - |',
        '3 3 4 5 | 5 4 3 2 | 1 1 2 3 | 2. 1_ 1 - |]'
      ].join('\n')
    },
    // Mary Had a Little Lamb — American nursery rhyme (1830)
    mary: {
      key: 'G', time: [4, 4], playBpm: 112,
      music: [
        '3 2 1 2 | 3 3 3 - | 2 2 2 - | 3 5 5 - |',
        '3 2 1 2 | 3 3 3 3 | 2 2 3 2 | 1 - - - |]'
      ].join('\n')
    },
    // Frère Jacques / Two Tigers — French folk song
    tigers: {
      key: 'F', time: [4, 4], playBpm: 120,
      music: [
        '1 2 3 1 | 1 2 3 1 | 3 4 5 - | 3 4 5 - |',
        '5_ 6_ 5_ 4_ 3 1 | 5_ 6_ 5_ 4_ 3 1 | 1 5, 1 - | 1 5, 1 - |]'
      ].join('\n')
    }
  };

  MT.song = function (id, overrides) {
    var d = MT.songs[id];
    var t = MT.t;
    var has = MT.i18n.has;
    var base = 'songs.' + id + '.';
    var score = {
      id: id,
      key: d.key,
      time: d.time,
      music: d.music,
      playBpm: d.playBpm || d.bpm || 100,
      title: t(base + 'title'),
      source: has(base + 'source') ? t(base + 'source') : null,
      tempo: { text: has(base + 'tempo') ? t(base + 'tempo') : '', bpm: d.bpm || null },
      lyrics: has(base + 'lyrics') ? t(base + 'lyrics') : null
    };
    return Object.assign(score, overrides || {});
  };
})();
