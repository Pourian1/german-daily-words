// Variables used by Scriptable.
// These must be at the very top of the file. Do not edit.
// icon-color: blue; icon-glyph: book-open;

// German Word of the Day — Auto-Sync + Offline Cache Widget for iOS (Scriptable)
// Source: https://raw.githubusercontent.com/Pourian1/german-daily-words/main/words.json

const REMOTE_URL = "https://raw.githubusercontent.com/Pourian1/german-daily-words/main/words.json";
const CACHE_TTL_MS = 6 * 60 * 60 * 1000; // check GitHub at most once every 6 hours

const fm = FileManager.local();
const docsDir = fm.documentsDirectory();
const cachePath = fm.joinPath(docsDir, "german_daily_words_cache.json");
const metaPath = fm.joinPath(docsDir, "german_daily_words_meta.json");

const FALLBACK_WORDS = [
  { w: "ruhig", f: "ruhiger · am ruhigsten", t: "adj", e: "calm / quiet", ex: "Bleib ganz ruhig, alles ist gut.", exE: "Stay calm, everything is fine." },
  { w: "die Erfahrung", f: "Pl. Erfahrungen", t: "die", e: "experience", ex: "Er hat viel Erfahrung als Krankenpfleger.", exE: "He has a lot of experience as a nurse." },
  { w: "der Termin", f: "Pl. Termine", t: "der", e: "appointment", ex: "Ich habe morgen um zehn einen Termin.", exE: "I have an appointment tomorrow at ten." },
  { w: "das Ergebnis", f: "Pl. Ergebnisse", t: "das", e: "result", ex: "Das Ergebnis kommt heute Nachmittag.", exE: "The result arrives this afternoon." },
  { w: "erklären", f: "hat erklärt", t: "verb", e: "to explain", ex: "Können Sie das bitte kurz erklären?", exE: "Could you briefly explain that?" }
];

function readLocalCache() {
  try {
    if (fm.fileExists(cachePath)) {
      const parsed = JSON.parse(fm.readString(cachePath));
      if (parsed && Array.isArray(parsed.words) && parsed.words.length > 0) {
        return parsed;
      }
    }
  } catch (_) {}
  return null;
}

function shouldFetchRemote(hasCache) {
  if (!hasCache) return true;
  try {
    if (fm.fileExists(metaPath)) {
      const m = JSON.parse(fm.readString(metaPath));
      if (m && typeof m.lastChecked === "number") {
        return (Date.now() - m.lastChecked) > CACHE_TTL_MS;
      }
    }
  } catch (_) {}
  return true;
}

async function loadWords() {
  let data = readLocalCache();
  const forceCheck = !config.runsInWidget; // always check when manually opened inside Scriptable

  if (forceCheck || shouldFetchRemote(!!data)) {
    try {
      const req = new Request(REMOTE_URL);
      req.timeoutInterval = 5;
      const remote = await req.loadJSON();
      if (remote && Array.isArray(remote.words) && remote.words.length > 0) {
        fm.writeString(cachePath, JSON.stringify(remote));
        data = remote;
      }
      fm.writeString(metaPath, JSON.stringify({ lastChecked: Date.now() }));
    } catch (_) {
      // Offline or GitHub unreachable — silently keep using cached copy
    }
  }

  return data ? data.words : FALLBACK_WORDS;
}

const words = await loadWords();

// 2 words per day: slot 1 (00:00–13:59) and slot 2 (14:00–23:59)
const now = new Date();
const localDayNumber = Math.floor(
  Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000
);
const isSecondSlot = now.getHours() >= 14;
const slotIndex = (localDayNumber * 2) + (isSecondSlot ? 1 : 0);
const entry = words[((slotIndex % words.length) + words.length) % words.length];

// Color palette by word type (auto Light / Dark mode)
const TYPE_META = {
  der:  { label: "DER · NOUN",   color: Color.dynamic(new Color("#1D4ED8"), new Color("#60A5FA")), bg: Color.dynamic(new Color("#EFF6FF"), new Color("#172554")) },
  die:  { label: "DIE · NOUN",   color: Color.dynamic(new Color("#BE123C"), new Color("#FB7185")), bg: Color.dynamic(new Color("#FFF1F2"), new Color("#4C0519")) },
  das:  { label: "DAS · NOUN",   color: Color.dynamic(new Color("#047857"), new Color("#34D399")), bg: Color.dynamic(new Color("#ECFDF5"), new Color("#022C22")) },
  verb: { label: "VERB",         color: Color.dynamic(new Color("#B45309"), new Color("#FBBF24")), bg: Color.dynamic(new Color("#FFFBEB"), new Color("#451A03")) },
  adj:  { label: "ADJ / ADV",    color: Color.dynamic(new Color("#6D28D9"), new Color("#A78BFA")), bg: Color.dynamic(new Color("#F5F3FF"), new Color("#2E1065")) }
};

const meta = TYPE_META[entry.t] || TYPE_META.adj;
const cardBg = Color.dynamic(new Color("#FFFFFF"), new Color("#111827"));
const mainText = Color.dynamic(new Color("#0F172A"), new Color("#F8FAFC"));
const mutedText = Color.dynamic(new Color("#64748B"), new Color("#94A3B8"));
const dividerColor = Color.dynamic(new Color("#E2E8F0"), new Color("#1E293B"));

const isMedium = config.widgetFamily === "medium" || !config.runsInWidget;

function buildWidget() {
  const w = new ListWidget();
  w.backgroundColor = cardBg;
  w.setPadding(isMedium ? 16 : 14, isMedium ? 16 : 14, isMedium ? 14 : 12, isMedium ? 16 : 14);

  const topRow = w.addStack();
  topRow.layoutHorizontally();
  topRow.centerAlignContent();

  const badge = topRow.addStack();
  badge.backgroundColor = meta.bg;
  badge.cornerRadius = 6;
  badge.setPadding(3, 7, 3, 7);
  const badgeText = badge.addText(meta.label);
  badgeText.font = Font.boldSystemFont(9);
  badgeText.textColor = meta.color;

  topRow.addSpacer();

  const df = new DateFormatter();
  df.dateFormat = "d MMM";
  const slotTag = isSecondSlot ? "2/2" : "1/2";
  const infoText = topRow.addText(`${df.string(now).toUpperCase()} · ${slotTag} · ${words.length}w`);
  infoText.font = Font.mediumSystemFont(9);
  infoText.textColor = mutedText;

  w.addSpacer(isMedium ? 10 : 8);

  const wordText = w.addText(entry.w);
  wordText.font = Font.boldSystemFont(isMedium ? 26 : 20);
  wordText.textColor = meta.color;
  wordText.minimumScaleFactor = 0.7;
  wordText.lineLimit = 1;

  if (entry.f && entry.f !== "adj" && entry.f !== "adv") {
    w.addSpacer(2);
    const formText = w.addText(entry.f);
    formText.font = Font.mediumSystemFont(10.5);
    formText.textColor = mutedText;
    formText.lineLimit = 1;
  }

  w.addSpacer(isMedium ? 5 : 4);

  const meaningText = w.addText(entry.e);
  meaningText.font = Font.semiboldSystemFont(isMedium ? 15 : 13.5);
  meaningText.textColor = mainText;
  meaningText.lineLimit = 2;
  meaningText.minimumScaleFactor = 0.8;

  if (isMedium && entry.ex) {
    w.addSpacer(9);
    const line = w.addStack();
    line.backgroundColor = dividerColor;
    line.size = new Size(0, 1);
    w.addSpacer(7);

    const exDe = w.addText(entry.ex);
    exDe.font = Font.mediumSystemFont(11.5);
    exDe.textColor = mainText;
    exDe.lineLimit = 2;
    exDe.minimumScaleFactor = 0.85;

    w.addSpacer(2);

    const exEn = w.addText(entry.exE);
    exEn.font = Font.regularSystemFont(10.5);
    exEn.textColor = mutedText;
    exEn.lineLimit = 1;
    exEn.minimumScaleFactor = 0.85;
  }

  w.addSpacer();

  // Refresh at next slot boundary: 14:01 today or 00:01 tomorrow
  const nextRefresh = isSecondSlot
    ? new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 1, 0)
    : new Date(now.getFullYear(), now.getMonth(), now.getDate(), 14, 1, 0);
  w.refreshAfterDate = nextRefresh;

  return w;
}

const widget = buildWidget();

if (config.runsInWidget) {
  Script.setWidget(widget);
} else {
  await widget.presentMedium();
}

Script.complete();
