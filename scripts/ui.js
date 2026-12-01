// DOM rendering & lightweight incremental updates for typing stage, keyboard guide, charts, lessons, and history.

import { LESSONS } from "../assets/data/wordlists.js";

const KEYBOARD_ROWS = [
  [
    { code: "Backquote", label: "`", chars: ["`", "~"] },
    { code: "Digit1", label: "1", chars: ["1", "!"] },
    { code: "Digit2", label: "2", chars: ["2", "@"] },
    { code: "Digit3", label: "3", chars: ["3", "#"] },
    { code: "Digit4", label: "4", chars: ["4", "$"] },
    { code: "Digit5", label: "5", chars: ["5", "%"] },
    { code: "Digit6", label: "6", chars: ["6", "^"] },
    { code: "Digit7", label: "7", chars: ["7", "&"] },
    { code: "Digit8", label: "8", chars: ["8", "*"] },
    { code: "Digit9", label: "9", chars: ["9", "("] },
    { code: "Digit0", label: "0", chars: ["0", ")"] },
    { code: "Minus", label: "-", chars: ["-", "_"] },
    { code: "Equal", label: "=", chars: ["=", "+"] },
    { code: "Backspace", label: "Backspace", wide: "wide-2", chars: [] }
  ],
  [
    { code: "Tab", label: "Tab", wide: "wide-1", chars: [] },
    { code: "KeyQ", label: "Q", chars: ["q", "Q"] },
    { code: "KeyW", label: "W", chars: ["w", "W"] },
    { code: "KeyE", label: "E", chars: ["e", "E"] },
    { code: "KeyR", label: "R", chars: ["r", "R"] },
    { code: "KeyT", label: "T", chars: ["t", "T"] },
    { code: "KeyY", label: "Y", chars: ["y", "Y"] },
    { code: "KeyU", label: "U", chars: ["u", "U"] },
    { code: "KeyI", label: "I", chars: ["i", "I"] },
    { code: "KeyO", label: "O", chars: ["o", "O"] },
    { code: "KeyP", label: "P", chars: ["p", "P"] },
    { code: "BracketLeft", label: "[", chars: ["[", "{"] },
    { code: "BracketRight", label: "]", chars: ["]", "}"] },
    { code: "Backslash", label: "\\", chars: ["\\", "|"] }
  ],
  [
    { code: "CapsLock", label: "Caps", wide: "wide-2", chars: [] },
    { code: "KeyA", label: "A", chars: ["a", "A"] },
    { code: "KeyS", label: "S", chars: ["s", "S"] },
    { code: "KeyD", label: "D", chars: ["d", "D"] },
    { code: "KeyF", label: "F", home: true, chars: ["f", "F"] },
    { code: "KeyG", label: "G", chars: ["g", "G"] },
    { code: "KeyH", label: "H", chars: ["h", "H"] },
    { code: "KeyJ", label: "J", home: true, chars: ["j", "J"] },
    { code: "KeyK", label: "K", chars: ["k", "K"] },
    { code: "KeyL", label: "L", chars: ["l", "L"] },
    { code: "Semicolon", label: ";", chars: [";", ":"] },
    { code: "Quote", label: "'", chars: ["'", '"'] },
    { code: "Enter", label: "Enter", wide: "wide-2", chars: [] }
  ],
  [
    { code: "ShiftLeft", label: "Shift", wide: "wide-3", chars: [] },
    { code: "KeyZ", label: "Z", chars: ["z", "Z"] },
    { code: "KeyX", label: "X", chars: ["x", "X"] },
    { code: "KeyC", label: "C", chars: ["c", "C"] },
    { code: "KeyV", label: "V", chars: ["v", "V"] },
    { code: "KeyB", label: "B", chars: ["b", "B"] },
    { code: "KeyN", label: "N", chars: ["n", "N"] },
    { code: "KeyM", label: "M", chars: ["m", "M"] },
    { code: "Comma", label: ",", chars: [",", "<"] },
    { code: "Period", label: ".", chars: [".", ">"] },
    { code: "Slash", label: "/", chars: ["/", "?"] },
    { code: "ShiftRight", label: "Shift", wide: "wide-3", chars: [] }
  ],
  [
    { code: "Space", label: "Space", wide: "space", chars: [" "] }
  ]
];

const SHIFTED_CHARS = new Set('~!@#$%^&*()_+{}|:"<>?ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split(""));

let charSpans = [];
const keyElementMap = new Map();
const charToKeyCodeMap = new Map();

export function buildKeyboardGuide(containerEl) {
  containerEl.innerHTML = "";
  keyElementMap.clear();
  charToKeyCodeMap.clear();

  for (const row of KEYBOARD_ROWS) {
    const rowEl = document.createElement("div");
    rowEl.className = "kb-row";

    for (const keyDef of row) {
      const keyEl = document.createElement("div");
      keyEl.className = "kb-key";
      if (keyDef.wide) keyEl.classList.add(`kb-key--${keyDef.wide}`);
      if (keyDef.home) keyEl.classList.add("kb-key--home");
      keyEl.textContent = keyDef.label;
      keyEl.dataset.code = keyDef.code;

      rowEl.appendChild(keyEl);
      keyElementMap.set(keyDef.code, keyEl);

      for (const ch of keyDef.chars) {
        charToKeyCodeMap.set(ch, keyDef.code);
      }
    }

    containerEl.appendChild(rowEl);
  }
}

export function highlightTargetKey(expectedChar) {
  for (const el of keyElementMap.values()) {
    el.classList.remove("is-target");
  }
  if (!expectedChar) return;

  const code = charToKeyCodeMap.get(expectedChar);
  if (code && keyElementMap.has(code)) {
    keyElementMap.get(code).classList.add("is-target");
  }

  if (SHIFTED_CHARS.has(expectedChar)) {
    keyElementMap.get("ShiftLeft")?.classList.add("is-target");
    keyElementMap.get("ShiftRight")?.classList.add("is-target");
  }
}

export function flashPressedKey(code, isError = false) {
  const el = keyElementMap.get(code);
  if (!el) return;
  const cls = isError ? "is-pressed-error" : "is-pressed";
  el.classList.add(cls);
  window.setTimeout(() => {
    el.classList.remove("is-pressed", "is-pressed-error");
  }, 110);
}

export function renderPromptStream(streamEl, promptText) {
  streamEl.innerHTML = "";
  streamEl.style.transform = "translateY(0px)";
  const fragment = document.createDocumentFragment();
  charSpans = new Array(promptText.length);

  for (let i = 0; i < promptText.length; i += 1) {
    const span = document.createElement("span");
    span.className = i === 0 ? "char char--current" : "char";
    span.textContent = promptText[i];
    charSpans[i] = span;
    fragment.appendChild(span);
  }

  streamEl.appendChild(fragment);
}

export function syncPromptDisplay(streamEl, viewportEl, promptText, typedText) {
  const cursorIdx = typedText.length;

  for (let i = 0; i < charSpans.length; i += 1) {
    const span = charSpans[i];
    if (i < cursorIdx) {
      if (typedText[i] === promptText[i]) {
        span.className = "char char--correct";
      } else {
        span.className = "char char--incorrect";
      }
    } else if (i === cursorIdx) {
      span.className = "char char--current";
    } else {
      span.className = "char";
    }
  }

  // Smooth line scroll: keep current character on line 1 or 2 of the 4-line viewport
  const currentSpan = charSpans[Math.min(cursorIdx, charSpans.length - 1)];
  if (currentSpan && viewportEl) {
    const lineHeight = parseFloat(getComputedStyle(viewportEl).lineHeight) || 42;
    const offsetLines = Math.floor(currentSpan.offsetTop / lineHeight);
    const shiftLines = Math.max(0, offsetLines - 1);
    streamEl.style.transform = `translateY(${-shiftLines * lineHeight}px)`;
  }

  const nextExpected = promptText[cursorIdx] || null;
  highlightTargetKey(nextExpected);
}

export function updateLiveMetricsDom(els, metrics, mode) {
  els.wpm.textContent = String(metrics.netWpm);
  els.accuracy.textContent = `${metrics.accuracy}%`;
  els.errors.textContent = String(metrics.errors);

  if (mode === "time") {
    els.timer.textContent = `${metrics.remainingSec}s`;
    els.timerLabel.textContent = "Remaining";
  } else {
    els.timer.textContent = `${Math.floor(metrics.elapsedSec)}s`;
    els.timerLabel.textContent = "Elapsed";
  }

  els.progressFill.style.width = `${metrics.progressPct.toFixed(1)}%`;
}

export function renderWpmChart(containerEl, wpmSamples) {
  if (!wpmSamples || wpmSamples.length < 2) {
    containerEl.innerHTML = `<div class="empty-state" style="padding: 44px 12px;">Complete a slightly longer run (3+ seconds) to view second-by-second pace.</div>`;
    return;
  }

  const width = 560;
  const height = 150;
  const padLeft = 34;
  const padRight = 14;
  const padTop = 14;
  const padBottom = 24;

  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const maxRaw = Math.max(...wpmSamples.map((s) => Math.max(s.netWpm, s.rawWpm)), 40);
  const maxY = Math.ceil(maxRaw / 20) * 20;
  const maxSec = Math.max(1, wpmSamples[wpmSamples.length - 1].sec);

  const toX = (sec) => padLeft + (sec / maxSec) * plotW;
  const toY = (val) => padTop + plotH - (val / maxY) * plotH;

  const netPoints = wpmSamples.map((s) => `${toX(s.sec).toFixed(1)},${toY(s.netWpm).toFixed(1)}`).join(" ");
  const rawPoints = wpmSamples.map((s) => `${toX(s.sec).toFixed(1)},${toY(s.rawWpm).toFixed(1)}`).join(" ");

  const firstX = toX(wpmSamples[0].sec).toFixed(1);
  const lastX = toX(wpmSamples[wpmSamples.length - 1].sec).toFixed(1);
  const baseY = (padTop + plotH).toFixed(1);
  const areaPoints = `${firstX},${baseY} ${netPoints} ${lastX},${baseY}`;

  const errorMarkers = wpmSamples
    .filter((s) => s.errors > 0)
    .map((s) => `<circle cx="${toX(s.sec).toFixed(1)}" cy="${toY(s.netWpm).toFixed(1)}" r="3.5" fill="var(--status-error)" />`)
    .join("");

  const midY = Math.round(maxY / 2);

  containerEl.innerHTML = `
    <svg class="wpm-chart-svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="Words per minute over session duration">
      <line x1="${padLeft}" y1="${padTop}" x2="${width - padRight}" y2="${padTop}" stroke="var(--border-subtle)" stroke-dasharray="3 3" />
      <line x1="${padLeft}" y1="${toY(midY).toFixed(1)}" x2="${width - padRight}" y2="${toY(midY).toFixed(1)}" stroke="var(--border-subtle)" stroke-dasharray="3 3" />
      <line x1="${padLeft}" y1="${baseY}" x2="${width - padRight}" y2="${baseY}" stroke="var(--border-strong)" />

      <text x="${padLeft - 6}" y="${padTop + 4}" text-anchor="end" fill="var(--text-muted)" font-size="10" font-family="var(--font-mono)">${maxY}</text>
      <text x="${padLeft - 6}" y="${toY(midY).toFixed(1)}" dy="3" text-anchor="end" fill="var(--text-muted)" font-size="10" font-family="var(--font-mono)">${midY}</text>
      <text x="${padLeft - 6}" y="${baseY}" dy="3" text-anchor="end" fill="var(--text-muted)" font-size="10" font-family="var(--font-mono)">0</text>

      <text x="${padLeft}" y="${height - 5}" text-anchor="start" fill="var(--text-muted)" font-size="10" font-family="var(--font-mono)">0s</text>
      <text x="${width - padRight}" y="${height - 5}" text-anchor="end" fill="var(--text-muted)" font-size="10" font-family="var(--font-mono)">${maxSec}s</text>

      <polygon points="${areaPoints}" fill="var(--accent-soft)" />
      <polyline points="${rawPoints}" fill="none" stroke="var(--border-strong)" stroke-width="1.5" stroke-dasharray="4 3" />
      <polyline points="${netPoints}" fill="none" stroke="var(--accent)" stroke-width="2.25" stroke-linejoin="round" stroke-linecap="round" />
      ${errorMarkers}
    </svg>
  `;
}

export function renderWeakKeysList(containerEl, drillBtn, weakKeys) {
  containerEl.innerHTML = "";
  if (!weakKeys || weakKeys.length === 0) {
    drillBtn.hidden = true;
    const okMsg = document.createElement("div");
    okMsg.className = "weak-key-row";
    okMsg.textContent = "Zero missed keys in this session.";
    containerEl.appendChild(okMsg);
    return;
  }

  drillBtn.hidden = false;
  for (const item of weakKeys) {
    const row = document.createElement("div");
    row.className = "weak-key-row";

    const keyBadge = document.createElement("span");
    keyBadge.className = "weak-key-char";
    keyBadge.textContent = item.char === " " ? "Space" : item.char;

    const meta = document.createElement("span");
    meta.className = "weak-key-meta";
    meta.textContent = `${item.errors} miss${item.errors === 1 ? "" : "es"} · ${item.errorRate}% err`;

    row.appendChild(keyBadge);
    row.appendChild(meta);
    containerEl.appendChild(row);
  }
}

export function renderLessonsGrid(gridEl, onSelectLesson) {
  gridEl.innerHTML = "";
  for (const lesson of LESSONS) {
    const card = document.createElement("button");
    card.type = "button";
    card.className = "lesson-card";

    const top = document.createElement("div");
    const title = document.createElement("h3");
    title.className = "lesson-title";
    title.textContent = `${lesson.number}. ${lesson.title}`;

    const summary = document.createElement("p");
    summary.className = "lesson-summary";
    summary.textContent = lesson.summary;

    top.appendChild(title);
    top.appendChild(summary);

    const keys = document.createElement("div");
    keys.className = "lesson-keys";
    keys.textContent = `Focus keys: ${lesson.focusKeys}`;

    card.appendChild(top);
    card.appendChild(keys);

    card.addEventListener("click", () => onSelectLesson(lesson));
    gridEl.appendChild(card);
  }
}

export function renderHistoryView(summaryEl, tbodyEl, emptyEl, tableWrapEl, history) {
  if (!history || history.length === 0) {
    summaryEl.innerHTML = `
      <div class="summary-tile"><div class="summary-tile-label">Sessions Completed</div><div class="summary-tile-value">0</div></div>
      <div class="summary-tile"><div class="summary-tile-label">Best Net WPM</div><div class="summary-tile-value">—</div></div>
      <div class="summary-tile"><div class="summary-tile-label">Average WPM</div><div class="summary-tile-value">—</div></div>
      <div class="summary-tile"><div class="summary-tile-label">Average Accuracy</div><div class="summary-tile-value">—</div></div>
    `;
    tableWrapEl.hidden = true;
    emptyEl.hidden = false;
    return;
  }

  tableWrapEl.hidden = false;
  emptyEl.hidden = true;

  const bestWpm = Math.max(...history.map((h) => h.netWpm));
  const avgWpm = Math.round(history.reduce((sum, h) => sum + h.netWpm, 0) / history.length);
  const avgAcc = Math.round(history.reduce((sum, h) => sum + h.accuracy, 0) / history.length);

  summaryEl.innerHTML = `
    <div class="summary-tile"><div class="summary-tile-label">Sessions Completed</div><div class="summary-tile-value">${history.length}</div></div>
    <div class="summary-tile"><div class="summary-tile-label">Best Net WPM</div><div class="summary-tile-value">${bestWpm}</div></div>
    <div class="summary-tile"><div class="summary-tile-label">Average WPM</div><div class="summary-tile-value">${avgWpm}</div></div>
    <div class="summary-tile"><div class="summary-tile-label">Average Accuracy</div><div class="summary-tile-value">${avgAcc}%</div></div>
  `;

  tbodyEl.innerHTML = "";
  for (const row of history) {
    const tr = document.createElement("tr");

    const dateTd = document.createElement("td");
    dateTd.textContent = new Date(row.timestamp).toLocaleString(undefined, {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    });

    const modeTd = document.createElement("td");
    modeTd.textContent = row.label || row.mode;

    const wpmTd = document.createElement("td");
    wpmTd.className = "num-cell";
    wpmTd.textContent = `${row.netWpm} (${row.rawWpm})`;

    const accTd = document.createElement("td");
    accTd.className = "num-cell";
    accTd.textContent = `${row.accuracy}%`;

    const consTd = document.createElement("td");
    consTd.className = "num-cell";
    consTd.textContent = `${row.consistency}%`;

    const durTd = document.createElement("td");
    durTd.className = "num-cell";
    durTd.textContent = `${row.durationSec}s`;

    tr.append(dateTd, modeTd, wpmTd, accTd, consTd, durTd);
    tbodyEl.appendChild(tr);
  }
}
