// Local-only persistence using browser localStorage.
// No network calls or external storage.

const PREFS_KEY = "keybed_prefs_v1";
const HISTORY_KEY = "keybed_history_v1";
const MAX_HISTORY_ITEMS = 100;

export const DEFAULT_PREFS = {
  theme: null, // null = follow OS preference until toggled
  mode: "time", // "time" | "words" | "quote" | "custom" | "lesson"
  timeLimit: 30,
  wordLimit: 30,
  includePunctuation: false,
  includeNumbers: false,
  soundEnabled: false,
  showKeyboard: true
};

export function loadPrefs() {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return { ...DEFAULT_PREFS };
    return { ...DEFAULT_PREFS, ...JSON.parse(raw) };
  } catch {
    return { ...DEFAULT_PREFS };
  }
}

export function savePrefs(prefs) {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore quota/storage errors in private browsing modes
  }
}

export function loadHistory() {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function appendHistoryRecord(record) {
  const list = loadHistory();
  list.unshift(record);
  if (list.length > MAX_HISTORY_ITEMS) {
    list.length = MAX_HISTORY_ITEMS;
  }
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(list));
  } catch {
    // Ignore storage errors
  }
  return list;
}

export function clearHistoryRecords() {
  try {
    localStorage.removeItem(HISTORY_KEY);
  } catch {
    // Ignore
  }
  return [];
}

export function exportHistoryAsCsv(history) {
  const headers = ["Date", "Mode", "Detail", "Net WPM", "Raw WPM", "Accuracy %", "Consistency %", "Duration (s)"];
  const rows = history.map((item) => [
    new Date(item.timestamp).toISOString(),
    item.mode,
    `"${String(item.label || "").replace(/"/g, '""')}"`,
    item.netWpm,
    item.rawWpm,
    item.accuracy,
    item.consistency,
    item.durationSec
  ]);
  const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `keybed-history-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
