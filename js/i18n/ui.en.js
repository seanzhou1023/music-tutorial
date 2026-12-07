/* UI strings — English. Keys must mirror ui.zh.js. */
MT.i18n.add('en', {
  ui: {
    appName: 'Music Theory Basics',
    skip: 'Skip to content',
    sound: 'Sound on / off',
    language: 'Language',
    home: 'Home',
    chapter: 'Chapter {{n}}',
    lesson: 'Lesson {{n}}',
    prev: 'Back',
    next: 'Next',
    startQuiz: 'Take the quiz',
    quiz: 'Quiz',
    play: 'Play',
    stop: 'Stop',
    replay: 'Replay',
    listen: 'Listen',
    reset: 'Reset',
    zoomIn: 'Zoom in',
    zoomOut: 'Zoom out',
    tour: 'Guided tour',
    prevStep: 'Prev step',
    nextStep: 'Next step',
    scoreElement: 'Score element',
    loading: 'Loading…',
    loadError: 'Sorry — this lesson could not be loaded.',
    notFound: 'Page not found.',
    comingSoon: 'Coming soon',
    correct: 'Correct!',
    tryAgain: 'Not quite — try again.',
    slow: 'Slow',
    normal: 'Normal',
    cancel: 'Cancel',
    confirm: 'OK'
  },
  reset: {
    menu: 'Progress options',
    lesson: 'Restart lesson',
    quiz: 'Clear quiz score',
    chapter: 'Reset chapter',
    course: 'Reset all progress',
    confirm: 'Reset',
    done: 'Progress cleared.',
    yourProgress: 'Your progress',
    summary: '{{done}} of {{total}} available lessons completed. Progress is saved in this browser only.',
    nothing: 'You haven’t started any lessons yet. Progress is saved in this browser only.',
    lessonTitle: 'Restart Lesson {{code}}?',
    lessonMsg: 'This clears your page progress and quiz score for **{{title}}**.',
    quizTitle: 'Clear the Lesson {{code}} quiz score?',
    quizMsg: 'Your best and last quiz scores for **{{title}}** will be removed. Your page progress is kept.',
    chapterTitle: 'Reset Chapter {{n}}?',
    chapterMsg: 'This clears page progress and quiz scores for every lesson in **{{title}}**.',
    courseTitle: 'Reset all progress?',
    courseMsg: 'This clears page progress and quiz scores for every lesson in the course. Your language and sound settings are kept.'
  },
  home: {
    title: 'Learn **music theory** from zero',
    lead: 'Short, animated lessons with sound and hands-on practice — master notation, rhythm, scales, intervals and chords step by step with no background needed. Every lesson ends with a quiz.',
    start: 'Start Chapter 1',
    resume: 'Continue Lesson {{code}} (page {{n}})',
    badges: ['🎬 Animated lessons', '🔊 Hear every example', '👆 Hands-on practice', '✅ A quiz after each lesson', '🌐 Multiple languages'],
    curriculumTitle: 'Curriculum',
    upcomingChapters: 'Upcoming chapters',
    best: 'Best quiz score {{n}}%',
    notStarted: 'Not started',
    inProgress: 'In progress',
    completed: 'Completed',
    pages: '{{n}} pages + quiz',
    howTitle: 'How each lesson works',
    how: [
      ['1 · Watch & listen', 'Animated slides walk you through one idea at a time — with sound.'],
      ['2 · Try it yourself', 'Tap, choose and play: every page has something to interact with.'],
      ['3 · Check with a quiz', 'A short quiz at the end shows what you’ve mastered.']
    ]
  },
  chapters: {
    ch1: {
      title: 'Numbered Notation',
      desc: 'Start reading real music right away using numbers 1–7 — pitches, rhythm, bars and complete songs.'
    },
    ch2: {
      title: 'Staff Notation',
      desc: 'Read the five-line staff, treble & bass clefs, note values, rests and accidentals.'
    },
    ch3: {
      title: 'Intervals & Scales',
      desc: 'Understand half steps, whole steps, intervals, major & minor scales and the circle of fifths.'
    },
    ch4: {
      title: 'Chords & Harmony',
      desc: 'Build major & minor triads, hear common progressions and harmonize a melody.'
    }
  },
  catalog: {
    l1_1: { title: 'Anatomy of a Numbered Score', desc: 'Title, credits, letter names & solfège, key signature, time signature, tempo, notes, bar lines and lyrics.' },
    l1_2: { title: 'Notes & Solfège', desc: 'Sing 1–7 as do re mi fa sol la ti and hear how the notes relate.' },
    l1_3: { title: 'High & Low: Octave Dots', desc: 'Dots above or below a number move it up or down an octave.' },
    l1_4: { title: 'How Long? Note Lengths', desc: 'Dashes, underlines and dots — holding, halving and stretching notes.' },
    l1_5: { title: 'Beat & Rhythm', desc: 'Feel strong and weak beats and clap your first rhythms.' },
    l1_6: { title: 'Your First Song', desc: 'Put it all together and sing a complete song from numbered notation.' },
    l2_1: { title: 'The Staff & Clefs', desc: 'Five lines, four spaces, and how treble & bass clefs anchor pitch.' },
    l2_2: { title: 'Reading Pitches on the Staff', desc: 'Connect staff positions to piano keys and letter names.' },
    l2_3: { title: 'Note Values & Rests', desc: 'Whole, half, quarter and eighth notes — and their matching rests.' },
    l2_4: { title: 'Sharps, Flats & Naturals', desc: 'Raise or lower notes by a half step using accidentals.' },
    l3_1: { title: 'Half Steps & Whole Steps', desc: 'The smallest building blocks of pitch distance on a keyboard.' },
    l3_2: { title: 'Intervals: Distance Between Notes', desc: 'See and hear 2nds, 3rds, 5ths and octaves.' },
    l3_3: { title: 'Major & Minor Scales', desc: 'Why major sounds bright and minor sounds tender.' },
    l3_4: { title: 'Key Signatures & Circle of Fifths', desc: 'How sharps and flats organize all twelve keys.' },
    l4_1: { title: 'Major & Minor Triads', desc: 'Stack thirds to build your first three-note chords.' },
    l4_2: { title: 'Common Chord Progressions', desc: 'Hear I–V–vi–IV and other progressions behind thousands of songs.' },
    l4_3: { title: 'Harmonizing a Melody', desc: 'Choose chords that support and color a simple tune.' }
  },
  quiz: {
    title: 'Lesson {{n}} quiz',
    intro: 'Let’s see what you remember! {{total}} quick questions.',
    progress: 'Question {{n}} of {{total}}',
    check: 'Check',
    next: 'Next question',
    finish: 'See my results',
    correct: 'Correct!',
    incorrect: 'Not quite',
    types: {
      choice: 'Choose one', multi: 'Choose all that apply', truefalse: 'True or false',
      hotspot: 'Tap the score', listen: 'Listen', match: 'Match', piano: 'Tap the keyboard'
    },
    tf: ['True', 'False'],
    listenPlay: 'Play',
    listenHint: 'Listen as many times as you like.',
    hotspotHint: 'Tap something on the score, then press Check.',
    pianoHint: 'Tap a key on the keyboard, then press Check.',
    matchHint: 'Tap an item on the left, then its partner on the right.',
    multiHint: 'Select every correct answer, then press Check.',
    resultsTitle: 'Quiz complete!',
    score: '{{n}} of {{total}} correct',
    msg: {
      perfect: 'Perfect score! You’ve mastered every part of this lesson.',
      great: 'Great job! Just a thing or two to review.',
      ok: 'Good start! Review the lesson, then try again to lock it in.',
      low: 'Keep going! Walk through the lesson once more — you’ll get it.'
    },
    best: 'Best score: {{n}}%',
    newBest: 'New best score!',
    retry: 'Try again',
    nextLesson: 'Next: Lesson {{code}}',
    review: 'Review the lesson',
    home: 'Back to curriculum',
    yourAnswers: 'Your answers'
  }
});
