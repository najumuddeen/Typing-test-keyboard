// Main application controller: wires state, engine, audio, storage, and DOM events.

import {
  createInitialState,
  generateWeakKeyDrill,
  generateWordStream,
  pickRandomQuote
} from "./state.js";
import { calculateFinalSummary, calculateLiveMetrics } from "./engine.js";
import {
  appendHistoryRecord,
  clearHistoryRecords,
  exportHistoryAsCsv,
  loadHistory,
  loadPrefs,
  savePrefs
} from "./storage.js";
import { playKeySound } from "./audio.js";
import {
  buildKeyboardGuide,
  flashPressedKey,
  renderHistoryView,
  renderLessonsGrid,
  renderPromptStream,
  renderWeakKeysList,
  renderWpmChart,
  syncPromptDisplay,
  updateLiveMetricsDom
} from "./ui.js";

const prefs = loadPrefs();
const state = createInitialState(prefs);
let history = loadHistory();
let timerIntervalId = null;
let lastSummary = null;

// DOM Elements
const dom = {
  brandHomeLink: document.getElementById("brand-home-link"),
  themeToggleBtn: document.getElementById("theme-toggle-btn"),
  navLinks: Array.from(document.querySelectorAll(".nav-link")),
  views: {
    practice: document.getElementById("view-practice"),
    lessons: document.getElementById("view-lessons"),
    history: document.getElementById("view-history")
  },
  modeButtons: Array.from(document.querySelectorAll("[data-mode]")),
  subOptionsContainer: document.getElementById("sub-options-group"),
  punctuationBtn: document.getElementById("toggle-punctuation"),
  numbersBtn: document.getElementById("toggle-numbers"),
  soundBtn: document.getElementById("toggle-sound"),
  keyboardBtn: document.getElementById("toggle-keyboard"),
  restartBtn: document.getElementById("restart-btn"),

  customTextPanel: document.getElementById("custom-text-panel"),
  customTextarea: document.getElementById("custom-textarea"),
  applyCustomTextBtn: document.getElementById("apply-custom-text-btn"),

  practiceWorkspace: document.getElementById("practice-workspace"),
  typingStage: document.getElementById("typing-stage"),
  typingInput: document.getElementById("typing-input"),
  promptViewport: document.getElementById("prompt-viewport"),
  promptStream: document.getElementById("prompt-stream"),
  promptContextLabel: document.getElementById("prompt-context-label"),
  keyboardGuide: document.getElementById("keyboard-guide"),
  metrics: {
    wpm: document.getElementById("live-wpm"),
    accuracy: document.getElementById("live-accuracy"),
    errors: document.getElementById("live-errors"),
    timer: document.getElementById("live-timer"),
    timerLabel: document.getElementById("live-timer-label"),
    progressFill: document.getElementById("stage-progress-fill")
  },

  resultsPanel: document.getElementById("results-panel"),
  resultsKicker: document.getElementById("results-kicker"),
  resNetWpm: document.getElementById("res-net-wpm"),
  resRawWpm: document.getElementById("res-raw-wpm"),
  resAccuracy: document.getElementById("res-accuracy"),
  resConsistency: document.getElementById("res-consistency"),
  resChars: document.getElementById("res-chars"),
  resDuration: document.getElementById("res-duration"),
  wpmChartBox: document.getElementById("wpm-chart-box"),
  weakKeysList: document.getElementById("weak-keys-list"),
  drillWeakBtn: document.getElementById("drill-weak-btn"),
  repeatTestBtn: document.getElementById("repeat-test-btn"),
  nextTestBtn: document.getElementById("next-test-btn"),

  lessonsGrid: document.getElementById("lessons-grid"),

  historySummary: document.getElementById("history-summary"),
  historyTableWrap: document.getElementById("history-table-wrap"),
  historyBody: document.getElementById("history-tbody"),
  historyEmpty: document.getElementById("history-empty"),
  exportCsvBtn: document.getElementById("export-csv-btn"),
  clearHistoryBtn: document.getElementById("clear-history-btn"),
  confirmClearBar: document.getElementById("confirm-clear-bar"),
  confirmClearYesBtn: document.getElementById("confirm-clear-yes"),
  confirmClearNoBtn: document.getElementById("confirm-clear-no")
};

function applyTheme(themePref) {
  const prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
  const resolved = themePref || (prefersDark ? "dark" : "light");
  document.documentElement.classList.toggle("dark", resolved === "dark");
  dom.themeToggleBtn.textContent = resolved === "dark" ? "Light Theme" : "Dark Theme";
}

function stopTimer() {
  if (timerIntervalId !== null) {
    window.clearInterval(timerIntervalId);
    timerIntervalId = null;
  }
}

function startTimer() {
  stopTimer();
  timerIntervalId = window.setInterval(() => {
    if (state.status !== "running") return;

    const now = performance.now();
    const metrics = calculateLiveMetrics(state, now);
    updateLiveMetricsDom(dom.metrics, metrics, state.prefs.mode);

    const wholeSec = Math.floor(metrics.elapsedSec);
    if (wholeSec > state.lastSampleSecond) {
      state.lastSampleSecond = wholeSec;
      state.wpmSamples.push({
        sec: wholeSec,
        netWpm: metrics.netWpm,
        rawWpm: metrics.rawWpm,
        errors: state.errorsInCurrentSecond
      });
      state.errorsInCurrentSecond = 0;
    }

    if (state.prefs.mode === "time" && metrics.elapsedSec >= state.prefs.timeLimit) {
      finishSession();
    }
  }, 100);
}

function resetSessionMetrics() {
  stopTimer();
  state.typedText = "";
  state.status = "idle";
  state.startTimeMs = null;
  state.pausedAtMs = null;
  state.totalPausedMs = 0;
  state.totalKeystrokes = 0;
  state.errorKeystrokes = 0;
  state.charErrors = {};
  state.charAttempts = {};
  state.wpmSamples = [];
  state.lastSampleSecond = 0;
  state.errorsInCurrentSecond = 0;
  dom.typingInput.value = "";
  dom.typingStage.classList.add("is-idle");
  dom.typingStage.classList.remove("is-paused");
}

function buildPromptForCurrentMode({ keepSamePrompt = false } = {}) {
  const mode = state.prefs.mode;

  if (keepSamePrompt && state.promptText) {
    return;
  }

  if (mode === "time") {
    const wordTarget = Math.max(60, Math.round(state.prefs.timeLimit * 2.4));
    state.promptText = generateWordStream(wordTarget, {
      includePunctuation: state.prefs.includePunctuation,
      includeNumbers: state.prefs.includeNumbers
    });
    state.promptLabel = `Time · ${state.prefs.timeLimit}s`;
  } else if (mode === "words") {
    state.promptText = generateWordStream(state.prefs.wordLimit, {
      includePunctuation: state.prefs.includePunctuation,
      includeNumbers: state.prefs.includeNumbers
    });
    state.promptLabel = `Words · ${state.prefs.wordLimit}`;
  } else if (mode === "quote") {
    const quote = pickRandomQuote(state.activeQuote?.id);
    state.activeQuote = quote;
    state.promptText = quote.text;
    state.promptLabel = `Quote · ${quote.author}`;
  } else if (mode === "custom") {
    const clean = state.customText.trim().replace(/\s+/g, " ");
    state.promptText = clean || "Paste or enter your own practice passage above, then click Apply.";
    state.promptLabel = "Custom Text";
  } else if (mode === "lesson" && state.activeLesson) {
    state.promptText = state.activeLesson.text;
    state.promptLabel = `Lesson ${state.activeLesson.number} · ${state.activeLesson.title}`;
  }
}

function startNewSession({ keepSamePrompt = false, focusInput = true } = {}) {
  resetSessionMetrics();
  buildPromptForCurrentMode({ keepSamePrompt });

  dom.practiceWorkspace.hidden = false;
  dom.resultsPanel.hidden = true;
  dom.customTextPanel.hidden = state.prefs.mode !== "custom";
  dom.promptContextLabel.textContent = state.promptLabel;

  renderPromptStream(dom.promptStream, state.promptText);
  syncPromptDisplay(dom.promptStream, dom.promptViewport, state.promptText, "");

  const metrics = calculateLiveMetrics(state);
  updateLiveMetricsDom(dom.metrics, metrics, state.prefs.mode);

  if (focusInput && state.view === "practice" && state.prefs.mode !== "custom") {
    dom.typingInput.focus();
  }
}

function renderSubOptions() {
  const mode = state.prefs.mode;
  dom.subOptionsContainer.innerHTML = "";

  const isWordsOrTime = mode === "time" || mode === "words";
  dom.punctuationBtn.hidden = !isWordsOrTime;
  dom.numbersBtn.hidden = !isWordsOrTime;

  if (mode === "time") {
    const options = [15, 30, 60, 120];
    dom.subOptionsContainer.hidden = false;
    for (const sec of options) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "seg-btn";
      btn.textContent = `${sec}s`;
      btn.setAttribute("aria-pressed", String(state.prefs.timeLimit === sec));
      btn.addEventListener("click", () => {
        state.prefs.timeLimit = sec;
        savePrefs(state.prefs);
        renderSubOptions();
        startNewSession();
      });
      dom.subOptionsContainer.appendChild(btn);
    }
  } else if (mode === "words") {
    const options = [15, 30, 50, 100];
    dom.subOptionsContainer.hidden = false;
    for (const count of options) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "seg-btn";
      btn.textContent = `${count}`;
      btn.setAttribute("aria-pressed", String(state.prefs.wordLimit === count));
      btn.addEventListener("click", () => {
        state.prefs.wordLimit = count;
        savePrefs(state.prefs);
        renderSubOptions();
        startNewSession();
      });
      dom.subOptionsContainer.appendChild(btn);
    }
  } else {
    dom.subOptionsContainer.hidden = true;
  }
}

function syncToolbarState() {
  for (const btn of dom.modeButtons) {
    const active = btn.dataset.mode === state.prefs.mode;
    btn.setAttribute("aria-pressed", String(active));
  }

  dom.punctuationBtn.setAttribute("aria-pressed", String(state.prefs.includePunctuation));
  dom.numbersBtn.setAttribute("aria-pressed", String(state.prefs.includeNumbers));
  dom.soundBtn.setAttribute("aria-pressed", String(state.prefs.soundEnabled));
  dom.keyboardBtn.setAttribute("aria-pressed", String(state.prefs.showKeyboard));
  dom.keyboardGuide.hidden = !state.prefs.showKeyboard;

  renderSubOptions();
}

function finishSession() {
  stopTimer();
  state.status = "finished";

  const now = performance.now();
  const finalMetrics = calculateLiveMetrics(state, now);
  const wholeSec = Math.max(1, Math.round(finalMetrics.elapsedSec));
  if (state.wpmSamples.length === 0 || state.wpmSamples[state.wpmSamples.length - 1].sec < wholeSec) {
    state.wpmSamples.push({
      sec: wholeSec,
      netWpm: finalMetrics.netWpm,
      rawWpm: finalMetrics.rawWpm,
      errors: state.errorsInCurrentSecond
    });
  }

  const summary = calculateFinalSummary(state, now);
  lastSummary = summary;

  history = appendHistoryRecord({
    id: summary.id,
    timestamp: summary.timestamp,
    mode: summary.mode,
    label: summary.label,
    netWpm: summary.netWpm,
    rawWpm: summary.rawWpm,
    accuracy: summary.accuracy,
    consistency: summary.consistency,
    durationSec: summary.durationSec
  });

  dom.practiceWorkspace.hidden = true;
  dom.resultsPanel.hidden = false;

  dom.resultsKicker.textContent = summary.label;
  dom.resNetWpm.textContent = String(summary.netWpm);
  dom.resRawWpm.textContent = String(summary.rawWpm);
  dom.resAccuracy.textContent = `${summary.accuracy}%`;
  dom.resConsistency.textContent = `${summary.consistency}%`;
  dom.resChars.textContent = `${summary.correctChars} correct / ${summary.incorrectChars} missed`;
  dom.resDuration.textContent = `${summary.durationSec}s elapsed · ${summary.totalKeystrokes} keys`;

  renderWpmChart(dom.wpmChartBox, summary.wpmSamples);
  renderWeakKeysList(dom.weakKeysList, dom.drillWeakBtn, summary.weakKeys);
  renderHistoryView(dom.historySummary, dom.historyBody, dom.historyEmpty, dom.historyTableWrap, history);
}

function switchView(viewName) {
  state.view = viewName;
  for (const link of dom.navLinks) {
    const isCurrent = link.dataset.view === viewName;
    if (isCurrent) {
      link.setAttribute("aria-current", "page");
    } else {
      link.removeAttribute("aria-current");
    }
  }

  for (const [key, panel] of Object.entries(dom.views)) {
    panel.hidden = key !== viewName;
  }

  if (viewName === "history") {
    dom.exportCsvBtn.disabled = history.length === 0;
    dom.clearHistoryBtn.disabled = history.length === 0;
    renderHistoryView(dom.historySummary, dom.historyBody, dom.historyEmpty, dom.historyTableWrap, history);
  } else if (viewName === "practice" && state.status !== "finished") {
    window.requestAnimationFrame(() => dom.typingInput.focus());
  }
}

function handleTypingInput() {
  if (state.view !== "practice" || state.status === "finished") return;

  const newValue = dom.typingInput.value;
  const oldValue = state.typedText;

  // Handle start or resume
  if (state.status === "idle" && newValue.length > 0) {
    state.status = "running";
    state.startTimeMs = performance.now();
    dom.typingStage.classList.remove("is-idle");
    startTimer();
  } else if (state.status === "paused") {
    resumeFromPause();
  }

  // Clamp to prompt length
  const clamped = newValue.slice(0, state.promptText.length);
  if (clamped !== newValue) {
    dom.typingInput.value = clamped;
  }

  // Track newly typed characters
  if (clamped.length > oldValue.length) {
    for (let i = oldValue.length; i < clamped.length; i += 1) {
      const typedChar = clamped[i];
      const expectedChar = state.promptText[i];
      state.totalKeystrokes += 1;
      state.charAttempts[expectedChar] = (state.charAttempts[expectedChar] || 0) + 1;

      const isErr = typedChar !== expectedChar;
      if (isErr) {
        state.errorKeystrokes += 1;
        state.errorsInCurrentSecond += 1;
        state.charErrors[expectedChar] = (state.charErrors[expectedChar] || 0) + 1;
      }

      if (state.prefs.soundEnabled) {
        playKeySound(isErr);
      }
    }
  }

  state.typedText = clamped;
  syncPromptDisplay(dom.promptStream, dom.promptViewport, state.promptText, state.typedText);

  const metrics = calculateLiveMetrics(state);
  updateLiveMetricsDom(dom.metrics, metrics, state.prefs.mode);

  // Append more words seamlessly in time mode if user reaches near end
  if (state.prefs.mode === "time" && state.typedText.length >= state.promptText.length - 15) {
    const extra = " " + generateWordStream(35, {
      includePunctuation: state.prefs.includePunctuation,
      includeNumbers: state.prefs.includeNumbers
    });
    state.promptText += extra;
    const savedTyped = state.typedText;
    renderPromptStream(dom.promptStream, state.promptText);
    syncPromptDisplay(dom.promptStream, dom.promptViewport, state.promptText, savedTyped);
  }

  // Finish non-time modes upon completing prompt
  if (state.prefs.mode !== "time" && state.typedText.length >= state.promptText.length) {
    finishSession();
  }
}

function pauseIfRunning() {
  if (state.status === "running") {
    state.status = "paused";
    state.pausedAtMs = performance.now();
    dom.typingStage.classList.add("is-paused");
    dom.typingStage.classList.remove("is-focused");
  }
}

function resumeFromPause() {
  if (state.status === "paused" && state.pausedAtMs !== null) {
    state.totalPausedMs += performance.now() - state.pausedAtMs;
    state.pausedAtMs = null;
    state.status = "running";
    dom.typingStage.classList.remove("is-paused");
    dom.typingStage.classList.add("is-focused");
  }
}

function wireEvents() {
  // Theme Toggle
  dom.themeToggleBtn.addEventListener("click", () => {
    const isDark = document.documentElement.classList.contains("dark");
    state.prefs.theme = isDark ? "light" : "dark";
    savePrefs(state.prefs);
    applyTheme(state.prefs.theme);
  });

  // Top Navigation
  dom.brandHomeLink.addEventListener("click", (e) => {
    e.preventDefault();
    switchView("practice");
  });

  for (const link of dom.navLinks) {
    link.addEventListener("click", (e) => {
      e.preventDefault();
      switchView(link.dataset.view);
    });
  }

  // Mode Selection
  for (const btn of dom.modeButtons) {
    btn.addEventListener("click", () => {
      const nextMode = btn.dataset.mode;
      state.prefs.mode = nextMode;
      savePrefs(state.prefs);
      syncToolbarState();
      startNewSession({ focusInput: nextMode !== "custom" });
      if (nextMode === "custom") {
        dom.customTextarea.value = state.customText;
        dom.customTextarea.focus();
      }
    });
  }

  // Modifiers & Settings Toggles
  dom.punctuationBtn.addEventListener("click", () => {
    state.prefs.includePunctuation = !state.prefs.includePunctuation;
    savePrefs(state.prefs);
    syncToolbarState();
    startNewSession();
  });

  dom.numbersBtn.addEventListener("click", () => {
    state.prefs.includeNumbers = !state.prefs.includeNumbers;
    savePrefs(state.prefs);
    syncToolbarState();
    startNewSession();
  });

  dom.soundBtn.addEventListener("click", () => {
    state.prefs.soundEnabled = !state.prefs.soundEnabled;
    savePrefs(state.prefs);
    syncToolbarState();
    if (state.prefs.soundEnabled) playKeySound(false);
    dom.typingInput.focus();
  });

  dom.keyboardBtn.addEventListener("click", () => {
    state.prefs.showKeyboard = !state.prefs.showKeyboard;
    savePrefs(state.prefs);
    syncToolbarState();
    dom.typingInput.focus();
  });

  dom.restartBtn.addEventListener("click", () => {
    startNewSession();
  });

  // Custom Text Apply
  dom.applyCustomTextBtn.addEventListener("click", () => {
    state.customText = dom.customTextarea.value;
    state.prefs.mode = "custom";
    savePrefs(state.prefs);
    syncToolbarState();
    startNewSession({ focusInput: true });
  });

  // Typing Stage Focus & Input
  dom.typingStage.addEventListener("click", () => {
    dom.typingInput.focus();
    resumeFromPause();
  });

  dom.typingInput.addEventListener("focus", () => {
    dom.typingStage.classList.add("is-focused");
    resumeFromPause();
  });

  dom.typingInput.addEventListener("blur", () => {
    dom.typingStage.classList.remove("is-focused");
    pauseIfRunning();
  });

  dom.typingInput.addEventListener("input", handleTypingInput);

  // Visual keyboard flash & shortcuts
  document.addEventListener("keydown", (e) => {
    // Tab restarts the test quickly when in practice view (unless inside custom textarea)
    if (e.key === "Tab" && state.view === "practice" && document.activeElement !== dom.customTextarea) {
      e.preventDefault();
      startNewSession({ keepSamePrompt: e.shiftKey });
      return;
    }

    // Start typing immediately if user presses a printable key while stage isn't focused
    if (
      state.view === "practice" &&
      state.status !== "finished" &&
      document.activeElement !== dom.typingInput &&
      document.activeElement !== dom.customTextarea &&
      !e.ctrlKey &&
      !e.metaKey &&
      !e.altKey &&
      e.key.length === 1
    ) {
      dom.typingInput.focus();
    }

    if (state.view === "practice" && state.prefs.showKeyboard && state.status !== "finished") {
      const expected = state.promptText[state.typedText.length];
      const isErr = e.key.length === 1 && expected && e.key !== expected;
      flashPressedKey(e.code, isErr);
    }
  });

  // Results Actions
  dom.repeatTestBtn.addEventListener("click", () => {
    startNewSession({ keepSamePrompt: true });
  });

  dom.nextTestBtn.addEventListener("click", () => {
    startNewSession({ keepSamePrompt: false });
  });

  dom.drillWeakBtn.addEventListener("click", () => {
    if (!lastSummary || !lastSummary.weakKeys.length) return;
    const drillText = generateWeakKeyDrill(lastSummary.weakKeys);
    state.customText = drillText;
    state.prefs.mode = "words";
    syncToolbarState();
    resetSessionMetrics();
    state.promptText = drillText;
    state.promptLabel = `Weak-Key Drill · ${lastSummary.weakKeys.map((k) => (k.char === " " ? "Space" : k.char)).join(" ")}`;
    dom.practiceWorkspace.hidden = false;
    dom.resultsPanel.hidden = true;
    dom.customTextPanel.hidden = true;
    dom.promptContextLabel.textContent = state.promptLabel;
    renderPromptStream(dom.promptStream, state.promptText);
    syncPromptDisplay(dom.promptStream, dom.promptViewport, state.promptText, "");
    updateLiveMetricsDom(dom.metrics, calculateLiveMetrics(state), state.prefs.mode);
    dom.typingInput.focus();
  });

  // History Export & Inline Clear Confirmation
  dom.exportCsvBtn.addEventListener("click", () => {
    if (history.length > 0) {
      exportHistoryAsCsv(history);
    }
  });

  dom.clearHistoryBtn.addEventListener("click", () => {
    dom.clearHistoryBtn.hidden = true;
    dom.confirmClearBar.hidden = false;
  });

  dom.confirmClearNoBtn.addEventListener("click", () => {
    dom.confirmClearBar.hidden = true;
    dom.clearHistoryBtn.hidden = false;
  });

  dom.confirmClearYesBtn.addEventListener("click", () => {
    history = clearHistoryRecords();
    dom.confirmClearBar.hidden = true;
    dom.clearHistoryBtn.hidden = false;
    dom.exportCsvBtn.disabled = true;
    dom.clearHistoryBtn.disabled = true;
    renderHistoryView(dom.historySummary, dom.historyBody, dom.historyEmpty, dom.historyTableWrap, history);
  });
}

function init() {
  applyTheme(state.prefs.theme);
  buildKeyboardGuide(dom.keyboardGuide);

  renderLessonsGrid(dom.lessonsGrid, (lesson) => {
    state.activeLesson = lesson;
    state.prefs.mode = "lesson";
    savePrefs(state.prefs);
    syncToolbarState();
    switchView("practice");
    startNewSession({ focusInput: true });
  });

  syncToolbarState();
  wireEvents();
  startNewSession({ focusInput: false });
}

init();
