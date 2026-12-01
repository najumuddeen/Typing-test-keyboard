// Offline corpus: word banks, literary/technical quotes, and progressive lessons.
// Zero network dependencies — everything runs locally on your device.

export const COMMON_WORDS = [
  "the", "be", "to", "of", "and", "a", "in", "that", "have", "it",
  "for", "not", "on", "with", "he", "as", "you", "do", "at", "this",
  "but", "his", "by", "from", "they", "we", "say", "her", "she", "or",
  "an", "will", "my", "one", "all", "would", "there", "their", "what", "so",
  "up", "out", "if", "about", "who", "get", "which", "go", "me", "when",
  "make", "can", "like", "time", "no", "just", "him", "know", "take", "people",
  "into", "year", "your", "good", "some", "could", "them", "see", "other", "than",
  "then", "now", "look", "only", "come", "its", "over", "think", "also", "back",
  "after", "use", "two", "how", "our", "work", "first", "well", "way", "even",
  "new", "want", "because", "any", "these", "give", "day", "most", "us", "write",
  "word", "line", "turn", "hand", "part", "place", "case", "week", "system", "program",
  "number", "group", "always", "never", "still", "should", "around", "another", "between", "under",
  "every", "found", "great", "small", "large", "right", "left", "long", "short", "high",
  "light", "sound", "water", "paper", "story", "study", "learn", "build", "focus", "clear",
  "steady", "rhythm", "motion", "speed", "finger", "letter", "space", "enter", "shift", "key",
  "quiet", "simple", "direct", "clean", "local", "craft", "sharp", "quick", "smooth", "fresh",
  "morning", "evening", "window", "table", "chair", "screen", "frame", "clock", "minute", "second",
  "record", "memory", "signal", "pattern", "detail", "method", "reason", "result", "change", "finish",
  "before", "during", "while", "through", "across", "toward", "within", "without", "though", "since",
  "often", "almost", "early", "later", "today", "night", "world", "house", "point", "thing",
  "value", "power", "order", "level", "state", "shape", "color", "voice", "sense", "mind"
];

export const QUOTES = [
  {
    id: "quote-simplicity",
    author: "Edsger W. Dijkstra",
    text: "Simplicity is prerequisite for reliability. When a tool stays out of your way, your attention remains entirely on the craft in front of you."
  },
  {
    id: "quote-typing-rhythm",
    author: "Practice Note",
    text: "Speed arrives quietly as a byproduct of clean accuracy. Keep your wrists relaxed, let each finger return to the home row, and read two words ahead."
  },
  {
    id: "quote-unix",
    author: "Doug McIlroy",
    text: "Write programs that do one thing and do it well. Write programs to work together, and keep every interface clear, plain, and predictable."
  },
  {
    id: "quote-typography",
    author: "Robert Bringhurst",
    text: "Typography exists to honor content. Well-proportioned letterforms and generous margins invite the eye to move effortlessly across the page."
  },
  {
    id: "quote-code-sample",
    author: "JavaScript Snippet",
    text: "const measure = (chars, ms) => Math.round((chars / 5) / (ms / 60000)); return items.filter((item) => item.valid && item.score >= 95);"
  },
  {
    id: "quote-focus",
    author: "Cal Newport",
    text: "Clarity about what matters provides clarity about what does not. Deliberate practice builds lasting skill far faster than mindless repetition."
  }
];

export const LESSONS = [
  {
    id: "lesson-home-row",
    number: "01",
    title: "Home Row Foundation",
    summary: "Anchor your index fingers on F and J tactile bumps while keeping wrists level.",
    focusKeys: "a s d f j k l ;",
    text: "asdf jkl; asdf jkl; dad fad lad sad ask fall; flask; salad; all falls; a sad lad asks a dad; half a glass; a glad lass;"
  },
  {
    id: "lesson-home-reach",
    number: "02",
    title: "Center Reach (G & H)",
    summary: "Extend left and right index fingers inward to G and H without shifting your palm.",
    focusKeys: "g h a s d f j k l",
    text: "gash dash half hall flag glad flash glass; a glad lad had a half glass; she shall dash; ash falls; had a flag; high hall;"
  },
  {
    id: "lesson-top-row",
    number: "03",
    title: "Top Row Fluency",
    summary: "Reach smoothly upward to Q W E R T and Y U I O P, returning to home position.",
    focusKeys: "q w e r t y u i o p",
    text: "were your trip quiet power write type poetry; true story for you; quit early to write pure prose; two white paper kites fly;"
  },
  {
    id: "lesson-bottom-row",
    number: "04",
    title: "Bottom Row & Punctuation",
    summary: "Curl fingers down cleanly to Z X C V B N M and common sentence punctuation.",
    focusKeys: "z x c v b n m , .",
    text: "calm wind, bronze moon, exact move. seven brave men climb, examine, and map the cave. zero mix, vivid rhythm, clean balance."
  },
  {
    id: "lesson-bigrams",
    number: "05",
    title: "High-Frequency Bigrams",
    summary: "Build roll-over speed on the most common English letter pairs: th, he, in, er, an.",
    focusKeys: "th he in er an re on",
    text: "there then their other another; here where when enter inner; reason season person nation; running turning morning learning;"
  },
  {
    id: "lesson-numbers-symbols",
    number: "06",
    title: "Numbers & Code Syntax",
    summary: "Drill top-row digits, brackets, quotes, and operators used in daily programming.",
    focusKeys: "0-9 ( ) { } [ ] => ;",
    text: "let count = 42; const rate = (100 - 15) / 5; if (items[0] !== null) { return { ok: true, id: 809 }; }"
  }
];
