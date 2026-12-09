/*
 * Lesson 1 texts — English.
 * Markup: **bold**, `symbol`, [[part|coloured term]] (part = title, source,
 * key, time, tempo, note, rest, dash, barline, bar, final, lyrics, header, body),
 * blank line = new paragraph, "- " = bullet. {{x}} = value filled in by code.
 * Arrays must keep the same order in every language (the first option of a
 * mini-question is the correct one; quiz answers are given by index).
 */
MT.i18n.add('en', {
  l1: {
    common: { listen: 'Listen' },

    parts: {
      title: { name: 'Title', desc: 'The name of the song — top center, biggest text.' },
      source: { name: 'Source / credits', desc: 'Who wrote it, or where it comes from — on the right, under the title.' },
      key: { name: 'Key signature', desc: '`1 = C` tells you the real pitch of 1 (do).' },
      time: { name: 'Time signature', desc: '`4/4`: beats per bar (top) and which note gets one beat (bottom).' },
      tempo: { name: 'Tempo marking', desc: 'How fast to go, and with what feeling.' },
      note: { name: 'Notes', desc: 'The numbers 1–7: do re mi fa sol la ti.' },
      rest: { name: 'Rest', desc: '`0`: one beat of silence.' },
      dash: { name: 'Dash', desc: '`–`: hold the previous note one beat longer.' },
      barline: { name: 'Bar line', desc: 'A thin vertical line that divides the music into bars.' },
      bar: { name: 'Bar', desc: 'The space between two bar lines.' },
      final: { name: 'Final bar line', desc: 'One thin + one thick line: the end of the piece.' },
      lyrics: { name: 'Lyrics', desc: 'The words — one syllable under each note.' }
    },

    slides: {
      intro: {
        kicker: 'Lesson 1.1 · Welcome',
        title: 'What is numbered notation?',
        body: [
          '**Numbered musical notation** writes music using the numbers **1 to 7** instead of dots on five lines. It is easy to learn and lets beginners read melodies right away.',
          'On the right is a complete numbered score of a song you probably know. In this lesson you’ll learn what **every part of the page** is called and what it tells you.',
          'Press **Listen** — each number lights up as it is played.'
        ],
        try: 'Press Listen and watch the numbers'
      },

      map: {
        kicker: 'The big picture',
        title: 'Two areas of a score',
        body: [
          'Every numbered score has two main areas:',
          '- The [[header|header]] at the top tells you **what** the song is and **how** to perform it: title, credits, key, time and tempo.\n- The [[body|body]] below is the music itself: notes, bar lines and lyrics.',
          'Watch the guided tour, or tap any glowing part of the score (or a name below it) to see what it is.'
        ],
        try: 'Tap the parts of the score',
        headerBtn: 'Header',
        bodyBtn: 'Body',
        explored: 'Explored {{n}} / {{total}}',
        allDone: 'You found every part! 🎉'
      },

      title: {
        kicker: 'Header · 1',
        title: 'Title',
        body: [
          'The [[title|title]] is the **name of the song**. It sits at the very top, **centered**, in the **biggest letters** on the page — the first thing your eye lands on.',
          'Some scores also place a smaller subtitle right underneath, such as a movie or album name.'
        ],
        try: 'Find the title in a new score',
        practice: 'Try it: tap the title of this score',
        right: 'Yes! The title is **{{title}}**. Have a listen…',
        wrong: 'That’s the {{part}}. Look for the biggest text, centered at the top.'
      },

      source: {
        kicker: 'Header · 2',
        title: 'Source & credits',
        body: [
          'The [[source|source line]] sits on the **right**, just below the title. It tells you **where the song comes from** and **who wrote it**.',
          'Two roles appear on almost every vocal score:',
          '- **Words / Lyrics** — the person who wrote the text\n- **Music** — the composer who wrote the melody',
          'Flip the cards to see the most common ways credits are written.'
        ],
        try: 'Flip the cards, then answer the question',
        cardsTitle: 'Common credit lines',
        tap: 'Tap to flip ↻',
        cards: [
          { front: 'Words: Alex Kim\nMusic: Sam Patel', gloss: 'Two different writers', back: '**Words** = who wrote the **lyrics**, **Music** = who composed the **melody**. Here, two different people.' },
          { front: 'Words & music: J. Pierpont', gloss: 'Single songwriter', back: '**Words & music** together means the **same person** wrote both the lyrics and the melody.' },
          { front: 'Traditional folk song', gloss: 'No single author', back: 'A **folk song** passed down over generations — with no single known composer.' },
          { front: 'From Symphony No. 9', gloss: 'Excerpt from a larger work', back: '**From …** tells you the tune comes from a larger piece — here Beethoven’s Symphony No. 9.' }
        ],
        q: 'A score says `Words: Alex Kim · Music: Sam Patel`. Who wrote the **melody**?',
        qOptions: ['Sam Patel', 'Alex Kim', 'Both of them together'],
        qRight: 'Right — “Music” credits the composer of the melody, so Sam Patel wrote it.',
        qWrong: 'Remember: Words = lyrics, Music = melody.'
      },

      pitch: {
        kicker: 'Header · Quick prep',
        title: 'Letter names & solfège',
        body: [
          'Before reading a key signature like `1 = C`, it helps to know the **two ways** music names notes:',
          '- **Letter names (`C D E F G A B`)** are **fixed** pitches on a piano — like permanent house numbers that never move.\n- **Solfège (`1–7` · do re mi fa sol la ti)** are the **singing names** — like “1st, 2nd, 3rd…”, which can shift higher or lower together.',
          'Tap any white key or card below to hear the note and see both names side by side.'
        ],
        try: 'Tap the keys to compare both names',
        letterLabel: 'Letter (fixed)',
        solfegeLabel: 'Solfège (singing)',
        playAll: 'Play C → B',
        tableTitle: 'In C major (`1 = C`)',
        hint: 'Next page: see what happens when `1 (do)` moves from **C** to another letter!'
      },

      key: {
        kicker: 'Header · 3',
        title: 'Key signature',
        body: [
          'The [[key|key signature]] sits at the **top left** and looks like `1 = C`. It means: **the note written as 1 (do) is played at the pitch C**. All the other numbers follow from there.',
          'Here’s the magic of numbered notation: change the key and **the numbers stay exactly the same** — but the whole song moves **higher or lower**. That’s how singers pick a key that suits their voice.',
          'Pick a key below, then play the scale or the song and watch the piano.'
        ],
        try: 'Switch keys and listen',
        playScale: 'Play the scale',
        playSong: 'Play the song',
        mapping: 'With `1 = {{key}}`:'
      },

      time: {
        kicker: 'Header · 4',
        title: 'Time signature',
        body: [
          'Right after the key comes the [[time|time signature]], written like a fraction: `4/4` (say “four-four time”).',
          '- The **bottom number** tells you which note gets one beat — 4 means a quarter note.\n- The **top number** tells you how many beats are in each bar.',
          'Music has a pulse of **strong and weak beats**, and the time signature sets the pattern. Pick one and press play — can you feel the difference?'
        ],
        try: 'Compare 2/4, 3/4 and 4/4',
        topAnn: '**{{n}}** beats in every bar',
        botAnn: '**4** → a quarter note (♩) gets one beat',
        labels: { strong: 'Strong', medium: 'Medium', weak: 'Weak' },
        feel: {
          '2': 'Like a march: LEFT-right, LEFT-right',
          '3': 'Like a waltz: OOM-pah-pah',
          '4': 'The most common time: STRONG-weak-medium-weak'
        },
        play: 'Play the beat'
      },

      tempo: {
        kicker: 'Header · 5',
        title: 'Tempo & expression',
        body: [
          'Under the key and time signature you’ll often find a [[tempo|tempo marking]]. It tells you **how fast** to go, and often **with what feeling**.',
          '- Tempo words: `Adagio` (slow), `Moderato` (medium), `Allegro` (fast)\n- A number: `♩= 96` means **96 beats per minute**\n- A mood: `Gently`, `Merrily`, `Expressively`',
          'Drag the slider or pick a preset, then press play. Watch the metronome swing!'
        ],
        try: 'Change the tempo and listen',
        names: ['Adagio', 'Andante', 'Moderato', 'Allegro', 'Presto'],
        desc: ['Adagio · slow', 'Andante · walking pace', 'Moderato · medium', 'Allegro · fast', 'Presto · very fast'],
        bpmUnit: 'beats per minute',
        play: 'Play at this tempo'
      },

      notes: {
        kicker: 'Body · 1',
        title: 'Notes: the numbers 1–7',
        body: [
          'Now for the body of the score. Each number is a [[note|note]]. The seven numbers are the seven steps of a scale, sung **do re mi fa sol la ti**.',
          'Two more symbols you’ll meet right away:',
          '- `0` is a [[rest|rest]] — be **silent** for one beat\n- `–` is a [[dash|dash]] — **hold** the note before it for one more beat',
          'Tap the steps to hear the notes, then compare the three patterns. (Lesson 1.2 is all about notes!)'
        ],
        try: 'Tap the steps, then compare the patterns',
        solfege: ['do', 're', 'mi', 'fa', 'sol', 'la', 'ti'],
        playAll: 'Play 1 → 7',
        demoTitle: 'Hear the difference',
        demos: ['Two notes: sol, sol', 'One note held for 2 beats', 'One note, then 1 beat of silence']
      },

      bars: {
        kicker: 'Body · 2',
        title: 'Bar lines & the final bar line',
        body: [
          'The thin vertical lines are [[barline|bar lines]]. They cut the music into small boxes called [[bar|bars]] (or measures). Each bar holds the number of beats set by the time signature — in `4/4`, **4 beats per bar**.',
          'At the very end there’s one thin and one thick line together: the [[final|final bar line]]. It means **the piece ends here**.',
          'Tap each bar to count them, or press **Play & count** to hear the beats.'
        ],
        try: 'Count the bars',
        playCount: 'Play & count',
        showLines: 'Highlight bar lines',
        counted: 'Counted: {{n}}',
        allCounted: '✓ {{n}} bars — 3 lines of 4 bars each.',
        q: 'How many bars does this song have?',
        qOptions: ['12', '8', '10', '16'],
        qRight: 'Exactly — 12 bars.',
        qWrong: 'Not quite — count the boxes between the bar lines.'
      },

      lyrics: {
        kicker: 'Body · 3',
        title: 'Lyrics',
        body: [
          '[[lyrics|Lyrics]] are written **directly under the notes**. Usually **one syllable goes with one note**, so words and music move together.',
          'When a note is followed by a dash `–`, simply hold that syllable longer.',
          'Press **Sing along** and follow the highlighted words.'
        ],
        try: 'Sing along!',
        sing: 'Sing along'
      },

      label: {
        kicker: 'Practice',
        title: 'Label the score',
        body: [
          'Time to put it all together! Tap a **label**, then tap the **matching part** of the score.',
          'Place all nine labels to finish. Wrong guesses are fine — that’s how you learn.'
        ],
        try: 'Place all 9 labels',
        bankTitle: 'Labels',
        pickFirst: 'First choose a label above.',
        right: '✓ Yes — that’s the {{part}}.',
        wrong: '✗ That’s the {{clicked}}, not the {{part}}. Try again!',
        done: 'Brilliant — every part is labeled!'
      },

      summary: {
        kicker: 'Summary',
        title: 'You can read the parts of a numbered score!',
        body: [
          'Here’s everything from this lesson, colour-coded.',
          'When you’re ready, take the quiz to check what you’ve learned.'
        ],
        headerTitle: 'Header',
        bodyTitle: 'Body',
        cta: 'Take the quiz'
      }
    },

    quiz: {
      q1: {
        prompt: 'Tap the **title** of this score.',
        explain: 'The title is the biggest text, centered at the top: “Mary Had a Little Lamb”.'
      },
      q2: {
        prompt: 'Where is the **source / credits** line usually written?',
        options: ['On the right, just below the title', 'Above the title', 'At the very end of the score', 'Under the lyrics'],
        explain: 'The source line sits on the right-hand side, just below the title.'
      },
      q3: {
        prompt: 'A score says `Words: Alex Kim · Music: Sam Patel`. Who wrote the **melody**?',
        options: ['Sam Patel', 'Alex Kim', 'Both of them together', 'You can’t tell'],
        explain: '“Music” credits the composer of the melody (Sam Patel), while “Words” credits the lyricist (Alex Kim).'
      },
      q4: {
        prompt: 'Tap the **key signature** in this score.',
        explain: 'The key signature is `1 = D`, at the top left.'
      },
      q5: {
        prompt: 'What does `1 = G` mean?',
        options: ['The note written as 1 (do) is played at the pitch G', 'The first note of the song is G', 'Every bar has 1 beat', 'Play the song only once'],
        explain: 'A key signature tells you the real pitch of 1 (do). With `1 = G`, do is G.'
      },
      q6: {
        prompt: 'If a score changes from `1 = C` to `1 = D`, all the numbers in the score must change too.',
        explain: 'False! The numbers stay exactly the same — only the real pitch moves, so the whole song sounds a little higher.'
      },
      q7: {
        prompt: 'What does the time signature `3/4` mean?',
        options: ['A quarter note gets one beat, and each bar has 3 beats', 'A third note gets one beat, and each bar has 4 beats', 'Each bar has 4 beats and beat 3 is strong', 'The song lasts 3–4 minutes'],
        explain: 'Bottom number 4: a quarter note gets one beat. Top number 3: three beats in every bar.'
      },
      q8: {
        prompt: 'Press play and listen to the **strong and weak beats**. Which time signature is it?',
        options: ['2/4', '3/4', '4/4'],
        explain: 'You heard STRONG-weak-weak, STRONG-weak-weak… That’s `3/4`, the waltz pattern.'
      },
      q9: {
        prompt: 'In a tempo marking, what does `♩= 120` mean?',
        options: ['120 beats per minute', 'The song has 120 notes', 'The song lasts 120 seconds', 'The song has 120 bars'],
        explain: '`♩= 120` means 120 beats per minute — quite a lively tempo.'
      },
      q10: {
        prompt: 'Tap the symbol that tells you **the piece ends here**.',
        explain: 'The final bar line — one thin plus one thick line — marks the end of the piece.'
      },
      q11: {
        prompt: 'Which of these belong to the **header**, above the music?',
        options: ['Title', 'Key signature', 'Time signature', 'Lyrics', 'Bar lines', 'Tempo marking'],
        explain: 'Title, key signature, time signature and tempo marking are in the header. Lyrics and bar lines belong to the body.'
      },
      q12: {
        prompt: 'Match each symbol with its name.',
        right: ['Key signature', 'Time signature', 'Tempo marking', 'Final bar line'],
        explain: '`1 = D` is a key signature, `2/4` a time signature, `♩= 88` a tempo marking, and one thin + one thick line is the final bar line.'
      }
    },
    practice: {
      tapPart: 'Tap the **{{part}}** of this score.',
      zone: 'Where does the **{{part}}** belong?',
      zoneOptions: ['In the header (above the music)', 'In the body (the music itself)'],
      zoneHeader: 'The {{part}} is part of the **header**, above the music.',
      zoneBody: 'The {{part}} is part of the **body**, the music itself.',
      keyDo: 'In `1 = {{key}}`, which pitch is sung as **1 (do)**?',
      keyDoExplain: '`1 = {{key}}` means 1 (do) is played at the pitch **{{key}}**.',
      keyMap: 'With `1 = {{key}}`, which pitch is `{{deg}}` (**{{solf}}**)?',
      keyMapReverse: 'With `1 = {{key}}`, which number is the pitch **{{letter}}**?',
      keyMapExplain: 'With `1 = {{key}}`, the numbers 1–7 are **{{scale}}**, so `{{deg}}` is **{{ans}}**.',
      beats: 'In `{{a}}/4` time, how many beats are in each bar?',
      beatsExplain: 'The top number tells you the beats per bar: **{{a}}**.',
      beatNote: 'In `{{a}}/4` time, which note gets one beat?',
      beatNoteOptions: ['A quarter note ♩', 'A half note', 'A whole note', 'An eighth note'],
      beatNoteExplain: 'The bottom number **4** means a quarter note gets one beat.',
      meter: 'Listen to the strong and weak beats. Which time signature is it?',
      meterExplain: 'A strong beat came every **{{a}}** beats, so it is `{{a}}/4`.',
      bpm: 'What does `♩= {{bpm}}` mean?',
      bpmOptions: ['{{bpm}} beats per minute', 'The song has {{bpm}} notes', 'The song lasts {{bpm}} seconds', 'The song has {{bpm}} bars'],
      bpmExplain: '`♩= {{bpm}}` means **{{bpm}} beats per minute**.',
      faster: 'Which tempo is **faster**?',
      fasterExplain: 'More beats per minute is faster: `♩= {{fast}}` is faster than `♩= {{slow}}`.',
      tempoWord: 'Which tempo word means **{{meaning}}**?',
      tempoWords: ['Adagio', 'Andante', 'Moderato', 'Allegro', 'Presto'],
      tempoMeaning: ['slow', 'at a walking pace', 'at a medium speed', 'fast', 'very fast'],
      tempoWordExplain: '**{{word}}** means {{meaning}}.',
      credits: 'A score says `Words: {{a}} · Music: {{b}}`. Who wrote the **{{role}}**?',
      roleMelody: 'melody',
      roleWords: 'lyrics',
      creditsBoth: 'Both of them together',
      creditsNone: 'You can’t tell',
      creditsExplain: '“Words” credits the lyricist (**{{a}}**); “Music” credits the composer of the melody (**{{b}}**).',
      names: ['Alex Kim', 'Sam Patel', 'Maria Lopez', 'Chen Wei', 'Lena Novak', 'Omar Haddad'],
      bars: 'How many bars does this melody have?',
      barsExplain: 'Count the boxes between the bar lines (the last one ends with the final bar line): **{{n}}** bars.',
      match: 'Match each symbol with its name.',
      matchExplain: '`1 = …` is a key signature, `…/4` a time signature, `♩= …` a tempo marking, `0` a rest, `–` a dash, and one thin + one thick line is the final bar line.',
      tf: [
        { s: 'The title is usually written at the bottom of the score.', e: 'False: the title is at the very top, centered.' },
        { s: '`0` means one beat of silence.', e: 'True: `0` is a rest.' },
        { s: 'A dash `–` holds the previous note for one more beat.', e: 'True: that’s what a dash does.' },
        { s: 'Changing `1 = C` to `1 = G` changes all the numbers in the score.', e: 'False: the numbers stay the same; only the real pitch moves.' },
        { s: 'The key signature is written at the top left.', e: 'True: for example `1 = C`, at the top left.' },
        { s: 'The final bar line is made of two thin lines.', e: 'False: it is one thin line and one thick line.' },
        { s: 'Lyrics are written under the notes.', e: 'True: usually one syllable under each note.' },
        { s: 'In `3/4` time, each bar has 3 beats.', e: 'True: the top number is the number of beats per bar.' },
        { s: '`♩= 60` is faster than `♩= 120`.', e: 'False: 120 beats per minute is twice as fast as 60.' },
        { s: 'The source line is usually on the right, below the title.', e: 'True.' },
        { s: 'Bar lines divide the music into bars.', e: 'True: each bar holds the beats set by the time signature.' },
        { s: 'The tempo marking tells you which note the song starts on.', e: 'False: it tells you how fast to go, and often with what feeling.' }
      ]
    }
  }
});
