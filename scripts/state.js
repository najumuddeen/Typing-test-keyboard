// Central client-side state & deterministic prompt generators.

import { COMMON_WORDS, QUOTES } from "../assets/data/wordlists.js";

const PUNCTUATION_MARKS = [",", ".", ",", ".", ";", "?", "!"];

export function createInitialState(prefs) {
  return {
    view: "practice", // "practice" | "lessons" | "history"
    prefs: { ...prefs },
    customText: "The quick brown fox jumps over the lazy dog while practicing steady rhythm and clean accuracy.",
    activeLesson: null,
    activeQuote: null,
    promptText: "",
    promptLabel: "",
    typedText: "",
    status: "idle", // "idle" | "running" | "paused" | "finished"
    startTimeMs: null,
    pausedAtMs: null,
    totalPausedMs: 0,
    totalKeystrokes: 0,
    errorKeystrokes: 0,
    charErrors: {}, // { [expectedChar]: count }
    charAttempts: {}, // { [expectedChar]: count }
    wpmSamples: [], // Array<{ sec: number, netWpm: number, rawWpm: number, errors: number }>
    lastSampleSecond: 0,
    errorsInCurrentSecond: 0
  };
}

function randomItem(list) {
  return list[Math.floor(Math.random() * list.length)];
}

export function generateWordStream(count, { includePunctuation = false, includeNumbers = false } = {}) {
  const words = [];
  let prev = "";
  let capitalizeNext = includePunctuation;

  for (let i = 0; i < count; i += 1) {
    if (includeNumbers && i > 0 && Math.random() < 0.14) {
      const num = String(Math.floor(10 + Math.random() * 890));
      words.push(num);
      continue;
    }

    let word = randomItem(COMMON_WORDS);
    while (word === prev) {
      word = randomItem(COMMON_WORDS);
    }
    prev = word;

    if (capitalizeNext) {
      word = word.charAt(0).toUpperCase() + word.slice(1);
      capitalizeNext = false;
    }

    if (includePunctuation && i < count - 1 && Math.random() < 0.2) {
      const mark = randomItem(PUNCTUATION_MARKS);
      word += mark;
      if (mark === "." || mark === "?" || mark === "!") {
        capitalizeNext = true;
      }
    } else if (includePunctuation && i === count - 1) {
      word += ".";
    }

    words.push(word);
  }

  return words.join(" ");
}

export function generateWeakKeyDrill(weakKeys) {
  const targets = weakKeys.map((item) => item.char.toLowerCase()).filter((c) => c.trim().length === 1);
  if (targets.length === 0) {
    return generateWordStream(30);
  }

  const matching = COMMON_WORDS.filter((w) => targets.some((t) => w.includes(t)));
  const pool = matching.length >= 8 ? matching : COMMON_WORDS;
  const words = [];
  for (let i = 0; i < 32; i += 1) {
    words.push(randomItem(pool));
  }
  return words.join(" ");
}

export function pickRandomQuote(excludeId = null) {
  const candidates = excludeId ? QUOTES.filter((q) => q.id !== excludeId) : QUOTES;
  return randomItem(candidates.length > 0 ? candidates : QUOTES);
}
