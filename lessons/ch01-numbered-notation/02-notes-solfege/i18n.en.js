/*
 * Lesson 1.2 texts — English.
 * Markup: **bold**, *italic*, `symbol`, [[part|coloured term]], blank line = new
 * paragraph, "- " = bullet. {{x}} = value filled in by code.
 * Arrays must keep the same order in every language (quiz answers are given by index).
 */
MT.i18n.add('en', {
  l1_2: {
    solfege: ['do', 're', 'mi', 'fa', 'sol', 'la', 'ti'],

    slides: {
      intro: {
        kicker: 'Lesson 1.2 · Welcome',
        title: 'Seven notes, seven names',
        body: [
          'In Lesson 1.1 you met the numbers **1–7**. Each number is a [[note|note]], and each one also has a **singing name**: **do re mi fa sol la ti**. These names are called **solfège**.',
          'Singing the names instead of the words is the fastest way to learn how a melody moves. On the right, the lyrics have been swapped for solfège. Press **Sing along** and follow!',
          'Switch between **Solfège** and **Words** to compare.'
        ],
        try: 'Sing along in solfège',
        sing: 'Sing along',
        modeSolfege: 'Solfège',
        modeWords: 'Words'
      },

      scale: {
        kicker: 'The scale',
        title: 'A staircase of sound',
        body: [
          'Played in order, **1 2 3 4 5 6 7** climb up like a staircase. This is called a **scale**.',
          'After **7 (ti)** the stairs keep going: the next note is **do** again, only higher. In numbered notation it’s written as `1` with a **dot above** it, called “high do”.',
          '- Going **up** the stairs → the sound gets **higher**\n- Going **down** → the sound gets **lower**',
          'Tap each step (or each number in the score), or play the whole scale up and down.'
        ],
        try: 'Play the scale up and down',
        up: 'Play up',
        down: 'Play down',
        highDo: 'high do'
      },

      names: {
        kicker: 'Memorize',
        title: 'Number ↔ name',
        body: [
          'Each number always keeps the same singing name:',
          '- `1` do · `2` re · `3` mi · `4` fa\n- `5` sol · `6` la · `7` ti',
          'Tap the cards to hear them, then try the **name drill**: a number appears, and you tap its name as fast as you can. Can you get a streak of 7?'
        ],
        try: 'Build a streak of 7',
        drillTitle: 'Name drill',
        drillPrompt: 'How do you sing this number?',
        streak: 'Streak: {{n}}',
        best: 'Best: {{n}}',
        wrong: 'Not quite: **{{n}}** is sung **{{name}}**.',
        perfect: '🔥 7 in a row! You know all the names.'
      },

      keyboard: {
        kicker: 'The keyboard',
        title: 'Meet the piano keyboard',
        body: [
          'Letter names live on the piano keyboard. Once you can find them, the next pages will make much more sense.',
          '- **White keys** are named with 7 letters, `C D E F G A B`, repeating over and over.\n- **Black keys** come in groups of **2** and **3**. That pattern is your map!\n- **C** is always just left of the **2** black keys; **F** is just left of the **3**.',
          'Watch the guided tour (or step through it), then switch to **Find the key** and test yourself.'
        ],
        try: 'Find 7 keys in a row',
        modeTour: 'Explore',
        modeFind: 'Find the key',
        intro: 'Press **Guided tour** or **Next step** to begin. You can tap any key to hear it.',
        steps: [
          'A piano has long **white keys** and shorter **black keys** that sit between some of them.',
          'The black keys come in groups: there are groups of **2**…',
          '…and groups of **3**. This **2-3 pattern** repeats along the whole keyboard.',
          '**C** is always the white key just left of the **2 black keys**. Find the 2 black keys, and you’ve found C!',
          'Starting from C, the white keys are named **C D E F G A B**, and then **C** comes again.',
          '**F** is the white key just left of the **3 black keys**. That’s another handy landmark.',
          'From one C up to the next C is an **octave**: 12 keys in all (7 white + 5 black). Then the same pattern repeats, higher.',
          'Notice: between **E–F** and **B–C** there is **no black key**. Remember this, because it matters on the next page!'
        ],
        pressedWhite: 'You pressed **{{name}}**.',
        pressedBlack: 'That’s a black key: **{{name}}**. Black keys are named after their white neighbours; you’ll learn how in Chapter 2.',
        findPrompt: 'Find this key:',
        right: '✓ Yes, that’s **{{name}}**!',
        wrong: '✗ That’s **{{name}}**. Tip: C is left of the 2 black keys, F is left of the 3.',
        wrongBlack: '✗ That’s a black key. Look for a white key.',
        perfect: '🎉 7 in a row! You can find any white key.'
      },

      steps: {
        kicker: 'Look closer',
        title: 'Not all steps are equal',
        body: [
          'Look at the staircase again. This time, the height of each step shows the **real distance** between the notes.',
          'Most neighbours are a **whole step** apart: on the piano, a black key sits between them. But two pairs are only a **half step** apart. They’re the **E–F** and **B–C** keys you just met, with no black key in between:',
          '- `3 → 4` (mi → fa, E → F on the piano)\n- `7 → 1̇` (ti → high do, B → C)',
          'Tap each pair to hear and see the difference.'
        ],
        try: 'Find the two half steps',
        whole: 'whole',
        half: 'half',
        wholeFb: '**{{a}} → {{b}}** ({{la}} → {{lb}} on the piano) is a **whole step**: there’s a black key in between.',
        halfFb: '**{{a}} → {{b}}** ({{la}} → {{lb}} on the piano) is a **half step**: the keys sit right next to each other!',
        playScale: 'Play the scale'
      },

      home: {
        kicker: 'Feel it',
        title: '1 (do) feels like home',
        body: [
          'Melodies love to **end on 1 (do)**. It sounds settled and complete, like coming home.',
          'Ending on another note leaves the music **hanging**, as if it’s asking a question.',
          'Here is the first line of *Ode to Joy*. Choose the last note and listen: which ending sounds finished?'
        ],
        try: 'Try different endings',
        play: 'Play',
        endingLabel: 'Last note:',
        feel: {
          '1': '🏠 Finished! Ending on **1 (do)** sounds like coming home.',
          '2': '❓ Hanging… it sounds like a question waiting for an answer. (Beethoven really does end this line on 2, and the next line answers with 1!)',
          '3': '🤔 Pleasant, but not quite finished. It wants to keep going.',
          '5': '⏳ It feels open, like a pause before something else.'
        }
      },

      contour: {
        kicker: 'Listen',
        title: 'Up, down or the same?',
        body: [
          'Reading a melody starts with its **direction**:',
          '- Numbers getting **bigger** → the melody goes **up** ↗\n- Numbers getting **smaller** → it goes **down** ↘\n- **Repeated** numbers → it **stays the same** →',
          'Tap the cards to hear each shape, then play the **mystery melody** game: listen and choose the direction.'
        ],
        try: 'Guess the direction by ear',
        up: 'Up',
        down: 'Down',
        same: 'Same',
        gameTitle: 'Mystery melody',
        newMelody: 'New mystery melody',
        replay: 'Replay',
        pickFirst: 'Press “New mystery melody” first.',
        right: '✓ Yes! It was `{{pattern}}`.',
        wrong: '✗ It went **{{kind}}**: `{{pattern}}`.',
        streak: 'Streak: {{n}}'
      },

      compose: {
        kicker: 'Create',
        title: 'Write your own melody',
        body: [
          'Now you’re the composer! Tap the pads to add notes, up to **8 notes** (two bars of 4/4). `0` adds a one-beat rest.',
          'Your melody appears in numbered notation as you go. Press **Play** to hear it.',
          'Tip: end on **1 (do)** to make it sound finished.'
        ],
        try: 'Compose 8 notes ending on do',
        empty: 'Tap the pads below to start your melody…',
        count: '{{n}} / 8 notes',
        undo: 'Undo',
        clear: 'Clear',
        rest: 'rest',
        full: 'Your melody is full. Press Play, or Undo to change it.',
        hint: 'Keep going: add {{n}} more.',
        home: '🏠 Lovely! Your melody comes home on do.',
        notHome: 'Nice! Now try changing the last note to **1** and hear how it sounds finished.'
      },

      echo: {
        kicker: 'Practice',
        title: 'Echo: which melody did you hear?',
        body: [
          'Train your eyes and ears together. Press **Play**, listen carefully, then pick the numbered notation that matches.',
          'Hint: follow the **direction** first (up, down, same), then check the details.'
        ],
        try: 'Get 3 out of 3',
        round: 'Round {{n}} / {{total}}',
        play: 'Play the melody',
        right: '✓ Correct!',
        wrong: '✗ Not that one. The green one is what you heard.',
        next: 'Next round',
        result: 'You got **{{n}} / {{total}}**!',
        again: 'Play again'
      },

      summary: {
        kicker: 'Summary',
        title: 'You can sing the seven notes!',
        body: [
          'Here’s what you learned in this lesson.',
          'When you’re ready, take the quiz.'
        ],
        points: [
          '`1 2 3 4 5 6 7` are sung **do re mi fa sol la ti**. These names are called solfège.',
          'Played in order, they form a **scale**: a staircase of sound.',
          'After `7` comes **high do**, written as `1` with a dot above.',
          'On the piano, black keys come in groups of **2** and **3**; **C** is just left of the 2 black keys.',
          '`3 → 4` and `7 → 1̇` are **half steps**; the other neighbours are **whole steps**.',
          '**1 (do)** feels like home, so melodies often end there.',
          'Bigger numbers go **up**, smaller go **down**, repeated ones stay **the same**.'
        ],
        cta: 'Take the quiz'
      }
    },

    quiz: {
      q1: {
        prompt: 'How do you sing the number `5`?',
        options: ['sol', 'la', 'mi', 'fa'],
        explain: '`5` is sung **sol**: do(1) re(2) mi(3) fa(4) **sol(5)**.'
      },
      q2: {
        prompt: 'Which number is sung **mi**?',
        options: ['3', '2', '4', '6'],
        explain: '**mi** is the third note, so it’s written `3`.'
      },
      q3: {
        prompt: 'Match each number with its singing name.',
        right: ['do', 'fa', 'la', 'ti'],
        explain: '`1` do · `4` fa · `6` la · `7` ti.'
      },
      kb1: {
        prompt: 'Tap any **C** key on the keyboard.',
        explain: 'C is the white key just left of each group of **2** black keys.'
      },
      kb2: {
        prompt: 'How are the black keys arranged on a piano?',
        options: ['In alternating groups of 2 and 3', 'Evenly spaced, one between every two white keys', 'In groups of 4', 'In one long row'],
        explain: 'Black keys alternate in groups of **2** and **3**. There is no black key between **E–F** or **B–C**.'
      },
      q4: {
        prompt: 'The distance from `3` to `4` is the same as the distance from `1` to `2`.',
        explain: 'False! `1 → 2` is a whole step, but `3 → 4` (mi → fa) is only a **half step**.'
      },
      q5: {
        prompt: 'Which pairs of neighbouring notes are **half steps**?',
        options: ['`3 → 4` (mi → fa)', '`7 → 1̇` (ti → high do)', '`1 → 2` (do → re)', '`5 → 6` (sol → la)'],
        explain: 'Only **mi → fa** and **ti → high do** are half steps. All the other neighbours are whole steps.'
      },
      q6: {
        prompt: 'Listen: does this melody go **up**, **down**, or stay **the same**?',
        options: ['↗ Up', '↘ Down', '→ Same'],
        explain: 'It was `5 4 3 2 1`. The numbers get smaller, so the melody goes **down**.'
      },
      q7: {
        prompt: 'Listen: which melody did you hear?',
        options: ['`1 2 3 4`', '`1 3 5 1̇`', '`5 3 1 5`'],
        explain: 'It was `1 3 5 1̇`: do, mi, sol, then high do.'
      },
      q8: {
        prompt: 'Which note usually makes a melody sound **finished**?',
        options: ['1 (do)', '2 (re)', '4 (fa)', '7 (ti)'],
        explain: '**1 (do)** is the home note. Ending there sounds settled and complete.'
      },
      q9: {
        prompt: 'Tap the note that is sung **la**.',
        explain: '**la** is `6`, the sixth note of the scale.'
      },
      q10: {
        prompt: 'Going up the scale from `7` (ti), which note comes next?',
        options: ['High do: `1` with a dot above', '`8`', '`0`', 'Low do: `1` with a dot below'],
        explain: 'Numbered notation only uses 1–7. After `7` comes **do** again, one octave higher, written as `1` with a dot above.'
      }
    },
    practice: {
      numToSolf: 'How do you sing `{{n}}`?',
      numToSolfExplain: '`{{n}}` is sung **{{s}}**.',
      solfToNum: 'Which number is sung **{{s}}**?',
      solfToNumExplain: '**{{s}}** is written `{{n}}`.',
      higher: 'Which note is **higher**?',
      higherExplain: 'Bigger numbers are higher, and high do (`1̇`) is above all of `1`–`7`. So **{{ans}}** is higher.',
      pianoFind: 'Tap any **{{L}}** key.',
      pianoWhere: [
        'C is just left of each group of 2 black keys.',
        'D sits between the 2 black keys.',
        'E is just right of the 2 black keys.',
        'F is just left of each group of 3 black keys.',
        'G is in the first gap of the 3 black keys.',
        'A is in the second gap of the 3 black keys.',
        'B is just right of the 3 black keys.'
      ],
      tapNote: 'Tap the note sung **{{s}}**.',
      tapNoteExplain: '**{{s}}** is {{n}}.',
      step: 'Is {{a}} → {{b}} a whole step or a half step?',
      stepOptions: ['A whole step', 'A half step'],
      stepWhole: '{{a}} → {{b}} ({{la}} → {{lb}} on the piano) is a **whole step**: there’s a black key in between.',
      stepHalf: '{{a}} → {{b}} ({{la}} → {{lb}} on the piano) is a **half step**: the two keys are right next to each other.',
      listenHigher: 'Listen to the two notes. Is the second note higher, lower, or the same?',
      hlOptions: ['Higher', 'Lower', 'The same'],
      listenHigherExplain: 'You heard {{a}} then {{b}}: **{{ans}}**.',
      contour: 'Listen: does this melody go up, down, or stay the same?',
      contourOptions: ['↗ Up', '↘ Down', '→ Same'],
      contourExplain: 'It was {{m}}.',
      match: 'Match each number with its singing name.',
      matchExplain: '`1` do · `2` re · `3` mi · `4` fa · `5` sol · `6` la · `7` ti.',
      halfCount: 'How many half steps is it from {{a}} up to {{b}}?',
      halfCountExplain: 'Count every key on the way, black keys too: {{la}} → {{lb}} is **{{n}}** half steps. (A whole step is 2 half steps; mi → fa and ti → do are 1 each.)',
      echo: 'Listen: which melody did you hear?',
      echoExplain: 'It was {{m}}.',
      home: 'Listen to the whole phrase. Does it sound **finished**?',
      homeOptions: ['Yes, it comes home', 'No, it’s left hanging'],
      homeYes: 'It ends on **1 (do)**, the home note, so it sounds finished.',
      homeNo: 'It ends on `{{n}}` ({{s}}), not on do, so it sounds unfinished.',
      tf: [
        { s: '`5` is sung sol.', e: 'True: do re mi fa **sol**.' },
        { s: '`3 → 4` (mi → fa) is a whole step.', e: 'False: mi → fa is a **half step**; there’s no black key between E and F.' },
        { s: 'High do is written as `1` with a dot above it.', e: 'True: `1̇`.' },
        { s: 'C is just left of the group of 3 black keys.', e: 'False: C is just left of the group of **2** black keys. F is left of the 3.' },
        { s: 'There is no black key between E and F.', e: 'True: that’s why E → F (mi → fa) is a half step.' },
        { s: 'One octave, from C up to the next C, has 12 keys (7 white + 5 black).', e: 'True.' },
        { s: 'Melodies usually sound finished when they end on `5` (sol).', e: 'False: they sound finished on **1 (do)**, the home note.' },
        { s: 'From `1` to `7`, bigger numbers sound higher.', e: 'True.' },
        { s: '`7 → 1̇` (ti → high do) is a half step.', e: 'True: B and C have no black key between them.' },
        { s: 'Black keys come in groups of 2 and 3.', e: 'True: that pattern is your map of the keyboard.' },
        { s: '`6` is sung mi.', e: 'False: `6` is sung **la**; mi is `3`.' },
        { s: 'Repeated numbers mean the melody goes up.', e: 'False: repeated numbers mean the pitch stays the same.' }
      ]
    }
  }
});
