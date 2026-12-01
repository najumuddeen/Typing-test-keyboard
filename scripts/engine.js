// Pure typing measurement & analytics calculations.

export function getActiveElapsedMs(state, nowMs = performance.now()) {
  if (!state.startTimeMs) return 0;
  if (state.status === "paused" && state.pausedAtMs) {
    return Math.max(0, state.pausedAtMs - state.startTimeMs - state.totalPausedMs);
  }
  return Math.max(0, nowMs - state.startTimeMs - state.totalPausedMs);
}

export function countCharacterMatches(promptText, typedText) {
  let correct = 0;
  let incorrect = 0;
  const len = Math.min(promptText.length, typedText.length);

  for (let i = 0; i < len; i += 1) {
    if (typedText[i] === promptText[i]) {
      correct += 1;
    } else {
      incorrect += 1;
    }
  }

  return { correct, incorrect, typedLength: typedText.length };
}

export function calculateLiveMetrics(state, nowMs = performance.now()) {
  const elapsedMs = getActiveElapsedMs(state, nowMs);
  const elapsedMinutes = Math.max(elapsedMs / 60000, 1 / 60); // avoid extreme spikes in first 1s
  const { correct, incorrect, typedLength } = countCharacterMatches(state.promptText, state.typedText);

  const rawWpm = Math.round((typedLength / 5) / elapsedMinutes);
  const netWpm = Math.max(0, Math.round((correct / 5) / elapsedMinutes));

  const accuracy = state.totalKeystrokes > 0
    ? Math.max(0, Math.min(100, Math.round(((state.totalKeystrokes - state.errorKeystrokes) / state.totalKeystrokes) * 100)))
    : 100;

  const elapsedSec = elapsedMs / 1000;
  const remainingSec = state.prefs.mode === "time"
    ? Math.max(0, Math.ceil(state.prefs.timeLimit - elapsedSec))
    : Math.floor(elapsedSec);

  const progressPct = state.prefs.mode === "time"
    ? Math.min(100, (elapsedSec / state.prefs.timeLimit) * 100)
    : Math.min(100, (typedLength / Math.max(1, state.promptText.length)) * 100);

  return {
    netWpm: state.startTimeMs ? netWpm : 0,
    rawWpm: state.startTimeMs ? rawWpm : 0,
    accuracy,
    errors: incorrect,
    elapsedSec,
    remainingSec,
    progressPct
  };
}

export function calculateConsistency(wpmSamples) {
  if (!wpmSamples || wpmSamples.length < 2) return 100;
  const values = wpmSamples.map((s) => s.rawWpm);
  const mean = values.reduce((acc, v) => acc + v, 0) / values.length;
  if (mean <= 0) return 100;
  const variance = values.reduce((acc, v) => acc + (v - mean) ** 2, 0) / values.length;
  const stdDev = Math.sqrt(variance);
  const cv = (stdDev / mean) * 100;
  return Math.max(0, Math.min(100, Math.round(100 - cv)));
}

export function buildWeakKeysBreakdown(charAttempts, charErrors) {
  const entries = Object.keys(charErrors)
    .map((ch) => {
      const errors = charErrors[ch] || 0;
      const attempts = Math.max(errors, charAttempts[ch] || 0);
      const errorRate = Math.round((errors / attempts) * 100);
      return {
        char: ch,
        errors,
        attempts,
        errorRate
      };
    })
    .filter((item) => item.errors > 0)
    .sort((a, b) => b.errors - a.errors || b.errorRate - a.errorRate);

  return entries.slice(0, 5);
}

export function calculateFinalSummary(state, nowMs = performance.now()) {
  const elapsedMs = Math.max(1000, getActiveElapsedMs(state, nowMs));
  const durationSec = Math.round((elapsedMs / 1000) * 10) / 10;
  const elapsedMinutes = elapsedMs / 60000;
  const { correct, incorrect, typedLength } = countCharacterMatches(state.promptText, state.typedText);

  const rawWpm = Math.round((typedLength / 5) / elapsedMinutes);
  const netWpm = Math.max(0, Math.round((correct / 5) / elapsedMinutes));
  const accuracy = state.totalKeystrokes > 0
    ? Math.max(0, Math.min(100, Math.round(((state.totalKeystrokes - state.errorKeystrokes) / state.totalKeystrokes) * 100)))
    : 100;

  const consistency = calculateConsistency(state.wpmSamples);
  const weakKeys = buildWeakKeysBreakdown(state.charAttempts, state.charErrors);

  return {
    id: `sess-${Date.now()}`,
    timestamp: Date.now(),
    mode: state.prefs.mode,
    label: state.promptLabel,
    netWpm,
    rawWpm,
    accuracy,
    consistency,
    correctChars: correct,
    incorrectChars: incorrect,
    totalKeystrokes: state.totalKeystrokes,
    durationSec,
    wpmSamples: [...state.wpmSamples],
    weakKeys
  };
}
