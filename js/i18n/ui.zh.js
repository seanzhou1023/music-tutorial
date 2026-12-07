/* 界面文字 —— 简体中文。键名需与 ui.en.js 保持一致。 */
MT.i18n.add('zh', {
  ui: {
    appName: '乐理入门',
    skip: '跳到正文',
    sound: '声音开 / 关',
    language: '语言',
    home: '首页',
    chapter: '第 {{n}} 章',
    lesson: '第 {{n}} 课',
    prev: '上一页',
    next: '下一页',
    startQuiz: '开始测验',
    quiz: '测验',
    play: '播放',
    stop: '停止',
    replay: '重播',
    listen: '试听',
    reset: '重来',
    zoomIn: '放大',
    zoomOut: '缩小',
    tour: '自动讲解',
    prevStep: '上一步',
    nextStep: '下一步',
    scoreElement: '乐谱元素',
    loading: '加载中…',
    loadError: '抱歉，课程加载失败。',
    notFound: '页面不存在。',
    comingSoon: '即将推出',
    correct: '答对了！',
    tryAgain: '不太对，再试一次。',
    slow: '慢速',
    normal: '正常',
    cancel: '取消',
    confirm: '确定'
  },
  reset: {
    menu: '进度选项',
    lesson: '重新开始本课',
    quiz: '清除测验成绩',
    chapter: '重置本章',
    course: '重置全部进度',
    confirm: '重置',
    done: '进度已清除。',
    yourProgress: '我的进度',
    summary: '已完成 {{done}} / {{total}} 节已开放的课程。进度只保存在当前浏览器中。',
    nothing: '你还没有开始任何课程。进度只保存在当前浏览器中。',
    lessonTitle: '重新开始第 {{code}} 课？',
    lessonMsg: '这会清除**《{{title}}》**的学习进度和测验成绩。',
    quizTitle: '清除第 {{code}} 课的测验成绩？',
    quizMsg: '**《{{title}}》**的测验最高分和最近一次成绩会被清除，学习进度保留。',
    chapterTitle: '重置第 {{n}} 章？',
    chapterMsg: '这会清除**《{{title}}》**中每一课的学习进度和测验成绩。',
    courseTitle: '重置全部进度？',
    courseMsg: '这会清除整个课程所有课的学习进度和测验成绩。语言和声音设置会保留。'
  },
  home: {
    title: '零基础，轻松学**乐理**',
    lead: '动画讲解 + 声音示范 + 动手练习，一步一步掌握识谱、节奏、音程、音阶与和弦，不需要任何音乐基础。每课结束都有小测验，帮你检验学习成果。',
    start: '开始第 1 章',
    resume: '继续第 {{code}} 课（第 {{n}} 页）',
    badges: ['🎬 动画讲解', '🔊 每个例子都能听', '👆 边学边练', '✅ 每课都有测验', '🌐 中文 / English'],
    curriculumTitle: '课程体系',
    upcomingChapters: '后续章节预告',
    best: '测验最高分 {{n}}%',
    notStarted: '未开始',
    inProgress: '学习中',
    completed: '已完成',
    pages: '{{n}} 页 + 测验',
    howTitle: '每一课怎么学',
    how: [
      ['1 · 看动画、听声音', '动画幻灯片一次只讲一个知识点，还配有声音示范。'],
      ['2 · 动手试一试', '点一点、选一选、听一听——每一页都有互动练习。'],
      ['3 · 做测验检验', '课程最后的小测验，帮你确认真正学会了。']
    ]
  },
  chapters: {
    ch1: {
      title: '简谱入门',
      desc: '用最直观的数字 1–7 快速上手识谱——认识乐谱结构、音高、节拍并唱会第一首歌。'
    },
    ch2: {
      title: '五线谱入门',
      desc: '认识五线谱、高音与低音谱号、音符时值、休止符以及升降记号。'
    },
    ch3: {
      title: '音程与音阶',
      desc: '理解半音与全音、音程距离、大小调音阶以及五度圈的规律。'
    },
    ch4: {
      title: '和弦与和声',
      desc: '学会构成大三、小三和弦，听懂流行歌常用和弦进行，尝试给旋律配和弦。'
    }
  },
  catalog: {
    l1_1: { title: '认识简谱：一份简谱的构成', desc: '标题、出处、音名与唱名、调号、拍号、速度、音符、小节线和歌词——简谱上每个部分都在告诉你什么。' },
    l1_2: { title: '音符与唱名', desc: '把 1–7 唱成 do re mi fa sol la si，听听它们之间的关系。' },
    l1_3: { title: '高音与低音：八度点', desc: '数字上方、下方的小圆点，让音升高或降低一个八度。' },
    l1_4: { title: '音有多长：时值', desc: '增时线、减时线和附点——让音变长、变短。' },
    l1_5: { title: '节拍与节奏', desc: '感受强拍和弱拍，拍出你的第一条节奏。' },
    l1_6: { title: '唱会第一首歌', desc: '综合运用所学，看着简谱完整唱出一首歌。' },
    l2_1: { title: '五线谱与谱号', desc: '五条线、四个间，以及高音谱号和低音谱号如何定位音高。' },
    l2_2: { title: '线与间上的音高', desc: '把五线谱上的位置和钢琴键、音名对应起来。' },
    l2_3: { title: '音符时值与休止符', desc: '全音符、二分、四分、八分音符及对应的休止符。' },
    l2_4: { title: '变音记号：升、降、还原', desc: '用 ♯、♭、♮ 将音升高或降低半音。' },
    l3_1: { title: '半音与全音', desc: '键盘上最基本的音高距离单位。' },
    l3_2: { title: '音程：两个音的距离', desc: '看懂并听出二度、三度、五度、八度等音程。' },
    l3_3: { title: '大调与小调音阶', desc: '为什么大调听起来明亮，小调听起来柔和忧伤。' },
    l3_4: { title: '调号与五度圈', desc: '升降号如何串联起全部十二个调。' },
    l4_1: { title: '三和弦：大三与小三', desc: '把三度叠加起来，搭出你的第一批和弦。' },
    l4_2: { title: '常见和弦进行', desc: '听懂支撑无数歌曲的 I–V–vi–IV 等经典套路。' },
    l4_3: { title: '给旋律配和弦', desc: '为一段简单旋律挑出好听的伴奏和弦。' }
  },
  quiz: {
    title: '第 {{n}} 课 测验',
    intro: '来看看你记住了多少！一共 {{total}} 道小题。',
    progress: '第 {{n}} 题 / 共 {{total}} 题',
    check: '提交',
    next: '下一题',
    finish: '查看成绩',
    correct: '回答正确！',
    incorrect: '答错了',
    types: {
      choice: '单选题', multi: '多选题', truefalse: '判断题',
      hotspot: '在乐谱上点选', listen: '听一听', match: '连一连', piano: '在键盘上点选'
    },
    tf: ['对', '错'],
    listenPlay: '播放',
    listenHint: '可以反复听。',
    hotspotHint: '在乐谱上点选一个位置，然后点“提交”。',
    pianoHint: '在键盘上点一个琴键，然后点“提交”。',
    matchHint: '先点左边的一项，再点右边和它对应的一项。',
    multiHint: '选出所有正确答案，然后点“提交”。',
    resultsTitle: '测验完成！',
    score: '答对 {{n}} / {{total}} 题',
    msg: {
      perfect: '满分！这一课的内容你已经完全掌握了。',
      great: '很棒！只有一两个地方需要再看看。',
      ok: '不错的开始！复习一下本课，再测一次就更牢固了。',
      low: '继续加油！把本课再过一遍，你一定能掌握。'
    },
    best: '最高分：{{n}}%',
    newBest: '刷新最高分！',
    retry: '再测一次',
    nextLesson: '下一课：第 {{code}} 课',
    review: '复习本课',
    home: '返回课程目录',
    yourAnswers: '答题回顾'
  }
});
