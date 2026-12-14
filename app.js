// PASTE YOUR PUBLISHED GOOGLE SHEETS "Liver_Scores" .CSV LINK INSIDE THE QUOTES BELOW:
const LIVE_SHEET_CSV_URL = "https://docs.google.com/spreadsheets/d/e/2PACX-1vSpvrd7kNoDs2y-org9xJq75KrL0PXvKk-rVNX30VIuDKBlySus-Gw8tePlIX-nwsgk8aXE5yxb1KO7/pub?gid=1939695666&single=true&output=csv";

const SHOP_HATS = [
  { id: "none", name: "Classic Owl", price: 0, desc: "Clean default mascot look" },
  { id: "headset", name: "Gaming Headset", price: 80, desc: "Neon earcups + stream mic" },
  { id: "halo", name: "Angel Halo", price: 140, desc: "Floating golden glow ring" },
  { id: "catears", name: "Neon Cat Ears", price: 180, desc: "Cute accented ear headband" },
  { id: "crown", name: "Royal Crown", price: 250, desc: "Gold crown with liver jewel" },
  { id: "wizard", name: "Starry Wizard Hat", price: 320, desc: "Mystical pointed cosmic hat" }
];

const SHOP_TRAILS = [
  { id: "glow", name: "Hex Dust", price: 0, desc: "Soft glowing liver-colored aura" },
  { id: "stars", name: "Starlight Sparkles", price: 100, desc: "Twinkling gold & white 4-point stars" },
  { id: "rainbow", name: "Rainbow Comet", price: 200, desc: "Shifting pastel & neon color trail" },
  { id: "hearts", name: "Cyber Hearts", price: 280, desc: "Floating mini hearts behind your Owl" }
];

let state = {
  selectedLiverId: "elira",
  tzOverride: "official",
  customSleepStart: 23,
  sleepDuration: Number(localStorage.getItem("nts_sleepDuration") || 8),
  theme: localStorage.getItem("nts_theme") || "dark",
  use24Hour: localStorage.getItem("nts_use24Hour") === "true",
  glowEnabled: localStorage.getItem("nts_glow") !== "false",
  chimeEnabled: localStorage.getItem("nts_chime") === "true",
  customOwlImg: localStorage.getItem("nts_owlImg") || null,
  activeMode: "creator", // "creator" | "fan" | "games"
  activeGame: "catcher", // "catcher" | "skyhop" | "dodge"
  gameDifficulty: localStorage.getItem("nts_gameDifficulty") || "normal",
  arcadeSfx: localStorage.getItem("nts_arcadeSfx") !== "false",
  arcadeBgm: localStorage.getItem("nts_arcadeBgm") !== "false",
  coins: Number(localStorage.getItem("nts_coins") ?? 100),
  ownedHats: JSON.parse(localStorage.getItem("nts_ownedHats") || '["none"]'),
  equippedHat: localStorage.getItem("nts_equippedHat") || "none",
  ownedTrails: JSON.parse(localStorage.getItem("nts_ownedTrails") || '["glow"]'),
  equippedTrail: localStorage.getItem("nts_equippedTrail") || "glow",
  highScores: JSON.parse(localStorage.getItem("nts_highScores") || "{}"),
  collabMode: false,
  collabIds: [],
  partnerSleepPrefs: {},
  categoryMultiplier: 1.0,
  categoryLabel: "Gaming / Chat",
  liveLiverScores: {},
  lastSyncDate: null,
  topSlotCache: null,
  safeHoursCache: [],
  lastPlanUndo: null,
  schedule: JSON.parse(localStorage.getItem("nts_schedule") || "{}"),
  todos: JSON.parse(localStorage.getItem("nts_todos") || '["Test mic & audio levels","Post waiting room","Set sleep alarm"]'),
  oshis: JSON.parse(localStorage.getItem("nts_oshis") || '["elira","shu"]'),
  fanWatchlist: JSON.parse(localStorage.getItem("nts_fanWatchlist") || "[]"),
  expandedFanLiverId: null,
  fanSearch: "",
  fanWave: "all",
  fanStatus: "all"
};

let toastTimer = null;

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

const SLEEP_START_HOURS = [
  20, 21, 22, 23, 0, 1, 2, 3, 4, 5, 6, 7,
  8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19
];

const TIMEZONE_OPTIONS = [
  { id: "official", label: "Official Zone" },
  { id: "pst", offset: -8, shortCode: "PST", label: "PST (UTC-8) — LA" },
  { id: "mst", offset: -7, shortCode: "MST", label: "MST (UTC-7) — Denver" },
  { id: "cst", offset: -6, shortCode: "CST", label: "CST (UTC-6) — Chicago" },
  { id: "est", offset: -5, shortCode: "EST", label: "EST (UTC-5) — NYC" },
  { id: "brt", offset: -3, shortCode: "BRT", label: "BRT (UTC-3) — Sao Paulo" },
  { id: "utc", offset: 0, shortCode: "UTC", label: "UTC (UTC+0) — London" },
  { id: "cet", offset: 1, shortCode: "CET", label: "CET (UTC+1) — Berlin" },
  { id: "ict", offset: 7, shortCode: "ICT", label: "ICT (UTC+7) — Jakarta" },
  { id: "sgt", offset: 8, shortCode: "SGT", label: "SGT (UTC+8) — Singapore" },
  { id: "jst", offset: 9, shortCode: "JST", label: "JST (UTC+9) — Tokyo" },
  { id: "aest", offset: 10, shortCode: "AEST", label: "AEST (UTC+10) — Sydney" }
];

function mod24(n) {
  return ((n % 24) + 24) % 24;
}

function formatHour(h24) {
  const h = mod24(h24);
  if (state.use24Hour) {
    return `${String(h).padStart(2, "0")}:00`;
  }
  const suffix = h >= 12 ? "PM" : "AM";
  const hr = h % 12 === 0 ? 12 : h % 12;
  return `${hr}:00 ${suffix}`;
}

function formatDurationHMS(totalSeconds) {
  const hrs = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;
  return `${String(hrs).padStart(2, "0")}h ${String(mins).padStart(2, "0")}m ${String(secs).padStart(2, "0")}s`;
}

function formatLiveClockAtOffset(offsetHours) {
  const now = new Date();
  const utcMs = now.getTime() + now.getTimezoneOffset() * 60000;
  const targetDate = new Date(utcMs + offsetHours * 3600000);
  return targetDate.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    hour12: !state.use24Hour
  });
}

function getVisitorOffset() {
  return Math.round(-new Date().getTimezoneOffset() / 60);
}

function getActiveZone(liver) {
  if (state.tzOverride === "official") {
    return {
      offset: liver.offset,
      label: liver.tzLabel,
      shortCode: liver.tzLabel.split(" ")[0],
      isTravel: false
    };
  }
  const found = TIMEZONE_OPTIONS.find(tz => tz.id === state.tzOverride);
  return {
    offset: found.offset,
    label: found.label,
    shortCode: found.shortCode,
    isTravel: true
  };
}

function getNormalizedScores(liver, applyMultiplier = true) {
  const key = liver.name.toLowerCase().trim();
  const raw = (state.liveLiverScores[key] && state.liveLiverScores[key].length === 24)
    ? state.liveLiverScores[key]
    : (typeof UTC_WEIGHTS !== "undefined" ? UTC_WEIGHTS : new Array(24).fill(75));

  const minVal = Math.min(...raw);
  const maxVal = Math.max(...raw);
  const spread = maxVal - minVal;
  const mult = applyMultiplier ? state.categoryMultiplier : 1.0;

  return raw.map(val => {
    const ratio = spread > 0 ? (val - minVal) / spread : 0.5;
    const base = 58 + ratio * 36;
    const scaled = Math.round(base * (0.85 + 0.15 * mult));
    return Math.max(50, Math.min(98, scaled));
  });
}

function getAutoOfflineStartLocal(liver) {
  const scores = getNormalizedScores(liver, false);
  let lowestSum = Infinity;
  let bestStartUtc = 0;

  for (let startUtc = 0; startUtc < 24; startUtc++) {
    let sum = 0;
    for (let i = 0; i < state.sleepDuration; i++) {
      sum += scores[mod24(startUtc + i)];
    }
    if (sum < lowestSum) {
      lowestSum = sum;
      bestStartUtc = startUtc;
    }
  }
  return mod24(bestStartUtc + liver.offset);
}

function isPartnerSleepBlocked(utcHour, partner) {
  const pref = state.partnerSleepPrefs[partner.id] || "auto";
  if (pref === "ignore") return false;
  const startLocal = pref === "auto" ? getAutoOfflineStartLocal(partner) : Number(pref);
  return isSleepBlocked(utcHour, partner.offset, startLocal);
}

function normalizeScheduleEntry(raw) {
  if (!raw) return null;
  if (typeof raw === "object" && raw.time) {
    return {
      time: raw.time,
      utc: raw.utc || "",
      category: raw.category || "Gaming / Chat"
    };
  }
  const str = String(raw);
  const parts = str.split(" (");
  return {
    time: parts[0],
    utc: parts[1] ? parts[1].replace(")", "") : "",
    category: "Gaming / Chat"
  };
}

async function syncLiveSheetData() {
  if (!LIVE_SHEET_CSV_URL || !LIVE_SHEET_CSV_URL.startsWith("http")) return;
  try {
    const res = await fetch(LIVE_SHEET_CSV_URL);
    if (!res.ok) return;
    const csvText = await res.text();
    const lines = csvText.trim().split(/\r?\n/);
    if (lines.length < 2) return;

    const parsed = {};
    let syncedStamp = null;

    for (let i = 1; i < lines.length; i++) {
      const cols = lines[i].split(",").map(c => c.replace(/^"|"$/g, "").trim());
      if (cols.length >= 25) {
        const liverKey = cols[0].toLowerCase();
        const scores = cols.slice(1, 25).map(val => Number(val) || 75);
        parsed[liverKey] = scores;
        if (cols[25]) syncedStamp = cols[25];
      }
    }

    if (Object.keys(parsed).length > 0) {
      state.liveLiverScores = parsed;
      state.lastSyncDate = syncedStamp || "Synced";
      renderAll();
    }
  } catch (err) {
    console.warn("Using local data.js:", err);
  }
}

function hexToRgb(hex) {
  const c = hex.replace("#", "");
  return {
    r: parseInt(c.substr(0, 2), 16),
    g: parseInt(c.substr(2, 2), 16),
    b: parseInt(c.substr(4, 2), 16)
  };
}

function hexToHsl(hex) {
  const { r: r255, g: g255, b: b255 } = hexToRgb(hex);
  const r = r255 / 255, g = g255 / 255, b = b255 / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h = 0, s = 0;
  const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
  }
  return { h: Math.round(h), s: Math.round(s * 100), l: Math.round(l * 100) };
}

function computeOwlFilterString(targetHex) {
  const target = hexToHsl(targetHex);
  const hueDiff = target.h - 275;
  const satPct = Math.max(35, Math.min(220, Math.round((target.s / 65) * 100)));
  const brightPct = Math.max(72, Math.min(155, Math.round(100 + (target.l - 52) * 0.85)));
  return `hue-rotate(${hueDiff}deg) saturate(${satPct}%) brightness(${brightPct}%)`;
}

function getContrastText(hex) {
  const { r, g, b } = hexToRgb(hex);
  const brightness = (r * 299 + g * 587 + b * 114) / 1000;
  return brightness > 155 ? "#0f172a" : "#ffffff";
}

function applyLiverPalette(hex) {
  const { r, g, b } = hexToRgb(hex);
  const root = document.documentElement;
  root.style.setProperty("--accent", hex);
  root.style.setProperty("--accent-text", getContrastText(hex));
  root.style.setProperty("--accent-soft", `rgba(${r}, ${g}, ${b}, 0.5)`);
  root.style.setProperty("--accent-tint", `rgba(${r}, ${g}, ${b}, 0.14)`);

  const darkR = Math.round(r * 0.42);
  const darkG = Math.round(g * 0.42);
  const darkB = Math.round(b * 0.42);
  root.style.setProperty("--accent-dark", `rgb(${darkR}, ${darkG}, ${darkB})`);
  root.style.setProperty("--accent-dark-bg", `rgba(${darkR}, ${darkG}, ${darkB}, 0.34)`);

  if (state.theme === "light") {
    root.style.setProperty("--accent-dark-label", `rgb(${Math.round(r * 0.36)}, ${Math.round(g * 0.36)}, ${Math.round(b * 0.36)})`);
  } else {
    root.style.setProperty("--accent-dark-label", `rgb(${Math.min(255, Math.round(r * 0.68 + 30))}, ${Math.min(255, Math.round(g * 0.68 + 30))}, ${Math.min(255, Math.round(b * 0.68 + 30))})`);
  }
}

function isSleepBlocked(utcHour, offset, sleepStartLocal) {
  const localHour = mod24(utcHour + offset);
  for (let i = 0; i < state.sleepDuration; i++) {
    if (mod24(sleepStartLocal + i) === localHour) return true;
  }
  return false;
}

function playSoftWindDownChime() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const notes = [523.25, 659.25, 783.99];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = freq;
      const startTime = ctx.currentTime + idx * 0.22;
      gain.gain.setValueAtTime(0.001, startTime);
      gain.gain.exponentialRampToValueAtTime(0.08, startTime + 0.06);
      gain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.9);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(startTime);
      osc.stop(startTime + 0.95);
    });
  } catch (e) {
    console.warn("Audio blocked until user interaction:", e);
  }
}

function updateSleepCountdown() {
  const clockEl = document.getElementById("sleepCountdownDisplay");
  const subEl = document.getElementById("sleepCountdownSub");
  const badgeEl = document.getElementById("sleepPhaseBadge");
  if (!clockEl || !subEl || !badgeEl) return;

  const liver = LIVERS.find(l => l.id === state.selectedLiverId) || LIVERS[0];
  const activeZone = getActiveZone(liver);

  const now = new Date();
  const utcSecondsToday = now.getUTCHours() * 3600 + now.getUTCMinutes() * 60 + now.getUTCSeconds();
  const offsetSeconds = Math.round(activeZone.offset * 3600);
  const localSecondsToday = ((utcSecondsToday + offsetSeconds) % 86400 + 86400) % 86400;

  const sleepStartSec = state.customSleepStart * 3600;
  const sleepDurSec = state.sleepDuration * 3600;
  const elapsedSinceSleep = ((localSecondsToday - sleepStartSec) % 86400 + 86400) % 86400;

  if (elapsedSinceSleep < sleepDurSec) {
    const remainingSleep = sleepDurSec - elapsedSinceSleep;
    badgeEl.textContent = "Sleep Active";
    badgeEl.className = "status-pill sleeping";
    clockEl.textContent = formatDurationHMS(remainingSleep);
    subEl.textContent = `Remaining until wake-up (${formatHour(state.customSleepStart + state.sleepDuration)} ${activeZone.shortCode})`;
  } else {
    const remainingAwake = 86400 - elapsedSinceSleep;
    badgeEl.textContent = "Awake Window";
    badgeEl.className = "status-pill awake";
    clockEl.textContent = formatDurationHMS(remainingAwake);
    subEl.textContent = `Remaining until bedtime cutoff (${formatHour(state.customSleepStart)} ${activeZone.shortCode})`;
  }

  if (state.chimeEnabled && elapsedSinceSleep === 0) {
    playSoftWindDownChime();
  }
}

function exportSchedulePng() {
  const liver = LIVERS.find(l => l.id === state.selectedLiverId) || LIVERS[0];
  const activeZone = getActiveZone(liver);

  const canvas = document.createElement("canvas");
  canvas.width = 1200;
  canvas.height = 675;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#090d16";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const grad = ctx.createRadialGradient(600, 0, 20, 600, 0, 650);
  grad.addColorStop(0, liver.color + "44");
  grad.addColorStop(1, "transparent");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = liver.color;
  ctx.lineWidth = 4;
  ctx.strokeRect(24, 24, canvas.width - 48, canvas.height - 48);

  ctx.fillStyle = liver.color;
  ctx.fillRect(24, 24, 14, 110);

  ctx.fillStyle = "#f8fafc";
  ctx.font = "bold 40px sans-serif";
  ctx.fillText(`${liver.name} — Weekly Stream Schedule`, 60, 76);

  const sleepStartStr = formatHour(state.customSleepStart);
  const sleepEndStr = formatHour(state.customSleepStart + state.sleepDuration);
  ctx.fillStyle = "#94a3b8";
  ctx.font = "600 20px monospace";
  ctx.fillText(
    `${liver.wave}  |  Zone: ${activeZone.shortCode}  |  Sleep Guardrail: ${sleepStartStr} - ${sleepEndStr}`,
    60,
    114
  );

  DAYS.forEach((day, idx) => {
    const y = 160 + idx * 64;
    const entry = normalizeScheduleEntry(state.schedule[day]);

    ctx.fillStyle = entry ? "#141a28" : "#0f1522";
    ctx.fillRect(60, y, canvas.width - 120, 52);

    ctx.strokeStyle = entry ? liver.color : "rgba(255,255,255,0.08)";
    ctx.lineWidth = entry ? 2 : 1;
    ctx.strokeRect(60, y, canvas.width - 120, 52);

    ctx.fillStyle = "#f8fafc";
    ctx.font = "bold 22px sans-serif";
    ctx.fillText(day, 84, y + 34);

    if (entry) {
      ctx.font = "bold 15px monospace";
      const tagText = entry.category.toUpperCase();
      const tagWidth = ctx.measureText(tagText).width + 22;
      const tagX = 255;
      ctx.fillStyle = liver.color + "28";
      ctx.fillRect(tagX, y + 13, tagWidth, 26);
      ctx.strokeStyle = liver.color;
      ctx.lineWidth = 1;
      ctx.strokeRect(tagX, y + 13, tagWidth, 26);
      ctx.fillStyle = liver.color;
      ctx.fillText(tagText, tagX + 11, y + 31);

      const fullLabel = entry.utc ? `${entry.time} (${entry.utc})` : entry.time;
      ctx.fillStyle = liver.color;
      ctx.font = "bold 21px monospace";
      ctx.textAlign = "right";
      ctx.fillText(fullLabel, canvas.width - 84, y + 34);
      ctx.textAlign = "left";
    } else {
      ctx.fillStyle = "#64748b";
      ctx.font = "600 20px sans-serif";
      ctx.textAlign = "right";
      ctx.fillText("Rest / Offline", canvas.width - 84, y + 34);
      ctx.textAlign = "left";
    }
  });

  ctx.fillStyle = "#64748b";
  ctx.font = "600 16px sans-serif";
  ctx.fillText("Generated by NijiTimeSync • Burnout-Safe Stream Scheduler", 60, 632);

  const link = document.createElement("a");
  link.download = `${liver.name.replace(/\s+/g, "_")}_Schedule.png`;
  link.href = canvas.toDataURL("image/png");
  link.click();
}

function updateTabFavicon(dataUrl) {
  let link = document.querySelector("link[rel*='icon']");
  if (!link) {
    link = document.createElement("link");
    link.rel = "icon";
    document.head.appendChild(link);
  }
  link.href = dataUrl;
}

function buildColoredOwlSvg(hex) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
    <circle cx="32" cy="35" r="24" fill="${hex}"/>
    <polygon points="14,18 22,8 26,20" fill="${hex}"/>
    <polygon points="50,18 42,8 38,20" fill="${hex}"/>
    <circle cx="24" cy="31" r="7.5" fill="#ffffff"/>
    <circle cx="40" cy="31" r="7.5" fill="#ffffff"/>
    <circle cx="24" cy="31" r="3.8" fill="#0f172a"/>
    <circle cx="40" cy="31" r="3.8" fill="#0f172a"/>
    <polygon points="28,38 36,38 32,45" fill="#f59e0b"/>
  </svg>`;
  return "data:image/svg+xml," + encodeURIComponent(svg);
}

// Draws any equipped Hat/Accessory centered at (x, y) scaled to Owl radius
function drawOwlAccessory(ctx, x, y, radius, hex, hatId) {
  if (!hatId || hatId === "none") return;
  ctx.save();
  ctx.translate(x, y);

  if (hatId === "headset") {
    // Headband arc
    ctx.strokeStyle = "#1e293b";
    ctx.lineWidth = Math.max(3, radius * 0.16);
    ctx.beginPath();
    ctx.arc(0, -radius * 0.08, radius * 0.96, Math.PI * 1.12, Math.PI * 1.88);
    ctx.stroke();

    ctx.strokeStyle = hex;
    ctx.lineWidth = Math.max(1.5, radius * 0.06);
    ctx.beginPath();
    ctx.arc(0, -radius * 0.08, radius * 0.96, Math.PI * 1.18, Math.PI * 1.82);
    ctx.stroke();

    // Left & Right Earcups
    ctx.fillStyle = "#0f172a";
    ctx.strokeStyle = hex;
    ctx.lineWidth = Math.max(1.5, radius * 0.07);
    const cupW = radius * 0.34;
    const cupH = radius * 0.56;
    ctx.beginPath();
    ctx.roundRect(-radius * 1.08, -radius * 0.25, cupW, cupH, 6);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.roundRect(radius * 0.74, -radius * 0.25, cupW, cupH, 6);
    ctx.fill();
    ctx.stroke();

    // Mic boom
    ctx.strokeStyle = "#94a3b8";
    ctx.lineWidth = Math.max(1.5, radius * 0.06);
    ctx.beginPath();
    ctx.moveTo(-radius * 0.9, radius * 0.2);
    ctx.quadraticCurveTo(-radius * 0.85, radius * 0.58, -radius * 0.35, radius * 0.55);
    ctx.stroke();

    ctx.fillStyle = hex;
    ctx.beginPath();
    ctx.arc(-radius * 0.32, radius * 0.55, radius * 0.11, 0, Math.PI * 2);
    ctx.fill();
  } else if (hatId === "halo") {
    ctx.save();
    ctx.translate(0, -radius * 1.06);
    ctx.strokeStyle = "#fde047";
    ctx.lineWidth = Math.max(2.5, radius * 0.12);
    ctx.shadowColor = "#facc15";
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.ellipse(0, 0, radius * 0.58, radius * 0.18, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  } else if (hatId === "catears") {
    const drawEar = (dir) => {
      ctx.save();
      ctx.translate(dir * radius * 0.52, -radius * 0.75);
      ctx.rotate(dir * 0.25);
      ctx.fillStyle = "#1e293b";
      ctx.strokeStyle = hex;
      ctx.lineWidth = Math.max(1.5, radius * 0.06);
      ctx.beginPath();
      ctx.moveTo(-radius * 0.26, radius * 0.18);
      ctx.lineTo(0, -radius * 0.36);
      ctx.lineTo(radius * 0.26, radius * 0.18);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = hex;
      ctx.beginPath();
      ctx.moveTo(-radius * 0.13, radius * 0.1);
      ctx.lineTo(0, -radius * 0.2);
      ctx.lineTo(radius * 0.13, radius * 0.1);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };
    drawEar(-1);
    drawEar(1);
  } else if (hatId === "crown") {
    ctx.save();
    ctx.translate(0, -radius * 0.85);
    ctx.fillStyle = "#facc15";
    ctx.strokeStyle = "#b45309";
    ctx.lineWidth = Math.max(1.5, radius * 0.05);
    ctx.beginPath();
    ctx.moveTo(-radius * 0.52, radius * 0.12);
    ctx.lineTo(-radius * 0.56, -radius * 0.34);
    ctx.lineTo(-radius * 0.24, -radius * 0.08);
    ctx.lineTo(0, -radius * 0.45);
    ctx.lineTo(radius * 0.24, -radius * 0.08);
    ctx.lineTo(radius * 0.56, -radius * 0.34);
    ctx.lineTo(radius * 0.52, radius * 0.12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Center jewel in liver hex color
    ctx.fillStyle = hex;
    ctx.beginPath();
    ctx.arc(0, -radius * 0.06, radius * 0.11, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else if (hatId === "wizard") {
    ctx.save();
    ctx.translate(0, -radius * 0.82);
    // Brim
    ctx.fillStyle = "#1e1b4b";
    ctx.strokeStyle = hex;
    ctx.lineWidth = Math.max(1.5, radius * 0.05);
    ctx.beginPath();
    ctx.ellipse(0, radius * 0.08, radius * 0.88, radius * 0.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Cone
    ctx.beginPath();
    ctx.moveTo(-radius * 0.54, radius * 0.05);
    ctx.quadraticCurveTo(-radius * 0.1, -radius * 0.55, radius * 0.28, -radius * 0.92);
    ctx.quadraticCurveTo(radius * 0.35, -radius * 0.4, radius * 0.54, radius * 0.05);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Ribbon & Star
    ctx.fillStyle = hex;
    ctx.fillRect(-radius * 0.46, -radius * 0.08, radius * 0.92, radius * 0.11);
    ctx.fillStyle = "#fde047";
    ctx.beginPath();
    ctx.arc(-radius * 0.08, -radius * 0.36, radius * 0.09, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();
}

function renderOwlMascot(targetHex) {
  const headerCanvas = document.getElementById("owlCanvas");
  const img = document.getElementById("sourceOwlImg");
  if (!headerCanvas || !img) return;

  const bakeSprite = () => {
    const sprite = document.createElement("canvas");
    sprite.width = 256;
    sprite.height = 256;
    const sCtx = sprite.getContext("2d");
    sCtx.clearRect(0, 0, 256, 256);
    sCtx.drawImage(img, 0, 0, 256, 256);

    let usedPixelTint = false;
    try {
      const imgData = sCtx.getImageData(0, 0, 256, 256);
      const data = imgData.data;
      const target = hexToRgb(targetHex);

      for (let i = 0; i < data.length; i += 4) {
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        const a = data[i + 3];

        if (a > 20 && b - g > 30 && r - g > 15) {
          const shade = b / 255;
          data[i] = Math.min(255, Math.round(target.r * shade));
          data[i + 1] = Math.min(255, Math.round(target.g * shade));
          data[i + 2] = Math.min(255, Math.round(target.b * shade));
        }
      }
      sCtx.putImageData(imgData, 0, 0);
      usedPixelTint = true;
    } catch (e) {
      sCtx.clearRect(0, 0, 256, 256);
      sCtx.filter = computeOwlFilterString(targetHex);
      sCtx.drawImage(img, 0, 0, 256, 256);
      sCtx.filter = "none";
    }

    arcade.owlSprite = sprite;

    // Draw into visible header canvas + equipped Hat!
    const hCtx = headerCanvas.getContext("2d");
    hCtx.clearRect(0, 0, headerCanvas.width, headerCanvas.height);
    hCtx.drawImage(sprite, 36, 56, 440, 440);
    drawOwlAccessory(hCtx, 256, 276, 175, targetHex, state.equippedHat);
    headerCanvas.style.filter = "none";

    if (usedPixelTint) {
      try {
        const iconCanvas = document.createElement("canvas");
        iconCanvas.width = 64;
        iconCanvas.height = 64;
        iconCanvas.getContext("2d").drawImage(sprite, 0, 0, 64, 64);
        updateTabFavicon(iconCanvas.toDataURL("image/png"));
      } catch (err) {
        updateTabFavicon(buildColoredOwlSvg(targetHex));
      }
    } else {
      updateTabFavicon(buildColoredOwlSvg(targetHex));
    }

    if (state.activeMode === "games" && !arcade.running) {
      drawArcadeIdlePreview();
    }
  };

  const desiredSrc = state.customOwlImg || "owl.png";
  if (img.getAttribute("src") !== desiredSrc) {
    img.onload = bakeSprite;
    img.src = desiredSrc;
  } else if (img.complete && img.naturalWidth > 0) {
    bakeSprite();
  } else {
    img.onload = bakeSprite;
  }
}

function populateSleepOptions() {
  const sleepSelect = document.getElementById("sleepStartSelect");
  if (!sleepSelect) return;
  sleepSelect.innerHTML = "";
  SLEEP_START_HOURS.forEach(start => {
    const opt = document.createElement("option");
    opt.value = String(start);
    const end = mod24(start + state.sleepDuration);
    opt.textContent = `${formatHour(start)} - ${formatHour(end)}`;
    if (start === state.customSleepStart) opt.selected = true;
    sleepSelect.appendChild(opt);
  });
}

function updateCoinDisplays() {
  const topEl = document.getElementById("shopCoinCountTop");
  const hudEl = document.getElementById("gameCoinPill");
  const modEl = document.getElementById("shopModalCoins");
  if (topEl) topEl.textContent = String(state.coins);
  if (hudEl) hudEl.textContent = `Coins: ${state.coins}`;
  if (modEl) modEl.textContent = `Coins: ${state.coins}`;
}

function applySettingsToUI() {
  document.documentElement.setAttribute("data-theme", state.theme);
  document.documentElement.style.setProperty(
    "--glow-opacity",
    state.glowEnabled ? (state.theme === "dark" ? "0.24" : "0.16") : "0"
  );

  const darkBtn = document.getElementById("themeDarkBtn");
  const lightBtn = document.getElementById("themeLightBtn");
  const c12Btn = document.getElementById("clock12Btn");
  const c24Btn = document.getElementById("clock24Btn");
  const durSel = document.getElementById("sleepDurationSelect");
  const glowTog = document.getElementById("glowToggle");
  const chimeBtn = document.getElementById("toggleChimeBtn");
  const sfxBtn = document.getElementById("toggleSfxBtn");
  const bgmBtn = document.getElementById("toggleBgmBtn");
  const diffSel = document.getElementById("gameDifficultySelect");

  if (darkBtn) darkBtn.classList.toggle("active", state.theme === "dark");
  if (lightBtn) lightBtn.classList.toggle("active", state.theme === "light");
  if (c12Btn) c12Btn.classList.toggle("active", !state.use24Hour);
  if (c24Btn) c24Btn.classList.toggle("active", state.use24Hour);
  if (durSel) durSel.value = String(state.sleepDuration);
  if (glowTog) glowTog.checked = state.glowEnabled;
  if (chimeBtn) {
    chimeBtn.classList.toggle("active", state.chimeEnabled);
    chimeBtn.textContent = `Bedtime Chime: ${state.chimeEnabled ? "On" : "Off"}`;
  }
  if (sfxBtn) {
    sfxBtn.classList.toggle("active", state.arcadeSfx);
    sfxBtn.textContent = `SFX: ${state.arcadeSfx ? "On" : "Off"}`;
  }
  if (bgmBtn) {
    bgmBtn.classList.toggle("active", state.arcadeBgm);
    bgmBtn.textContent = `BGM: ${state.arcadeBgm ? "On" : "Off"}`;
  }
  if (diffSel) diffSel.value = state.gameDifficulty;

  updateCoinDisplays();
  populateSleepOptions();
}

function updateLiveClock() {
  const pill = document.getElementById("liveClockPill");
  if (!pill) return;
  const now = new Date();
  const timeStr = now.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    hour12: !state.use24Hour
  });
  const syncLabel = state.lastSyncDate ? ` | Sync: ${state.lastSyncDate}` : "";
  pill.textContent = `Local: ${timeStr}${syncLabel}`;
}

function hidePlanToast() {
  const toast = document.getElementById("planToast");
  if (toast) toast.classList.add("hidden");
  if (toastTimer) {
    clearTimeout(toastTimer);
    toastTimer = null;
  }
}

function showPlanToast(titleText, subtitleText, undoCallback) {
  const toast = document.getElementById("planToast");
  const titleEl = document.getElementById("toastTitle");
  const subEl = document.getElementById("toastSubtitle");
  if (!toast || !titleEl || !subEl) return;

  state.lastPlanUndo = undoCallback;
  titleEl.textContent = titleText;
  subEl.textContent = subtitleText;
  toast.classList.remove("hidden");

  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(hidePlanToast, 8000);
}

function setActiveMode(newMode) {
  state.activeMode = newMode;
  const liverModeBtn = document.getElementById("liverModeBtn");
  const fanModeBtn = document.getElementById("fanModeBtn");
  const gamesModeBtn = document.getElementById("gamesModeBtn");

  if (liverModeBtn) liverModeBtn.classList.toggle("active", newMode === "creator");
  if (fanModeBtn) fanModeBtn.classList.toggle("active", newMode === "fan");
  if (gamesModeBtn) gamesModeBtn.classList.toggle("active", newMode === "games");

  if (newMode !== "games") {
    stopArcadeLoop();
  }
  renderAll();
}

function init() {
  ["catcher", "skyhop", "dodge"].forEach(g => {
    if (typeof state.highScores[g] === "number" && state.highScores[g] > 0) {
      if (!state.highScores[`${g}_normal`]) {
        state.highScores[`${g}_normal`] = state.highScores[g];
      }
      delete state.highScores[g];
      localStorage.setItem("nts_highScores", JSON.stringify(state.highScores));
    }
  });

  const select = document.getElementById("liverSelect");
  const gameLiverSelect = document.getElementById("gameLiverSelect");
  const tzSelect = document.getElementById("tzOverrideSelect");
  const waveFilter = document.getElementById("fanWaveFilter");

  if (select) {
    LIVERS.forEach(liver => {
      const opt = document.createElement("option");
      opt.value = liver.id;
      opt.textContent = `${liver.name} (${liver.wave})`;
      select.appendChild(opt);
    });

    select.addEventListener("change", e => {
      state.selectedLiverId = e.target.value;
      state.tzOverride = "official";
      if (tzSelect) tzSelect.value = "official";
      if (gameLiverSelect) gameLiverSelect.value = state.selectedLiverId;
      state.collabIds = state.collabIds.filter(id => id !== state.selectedLiverId);
      renderAll();
    });
  }

  if (gameLiverSelect) {
    LIVERS.forEach(liver => {
      const opt = document.createElement("option");
      opt.value = liver.id;
      opt.textContent = liver.name;
      gameLiverSelect.appendChild(opt);
    });

    gameLiverSelect.addEventListener("change", e => {
      state.selectedLiverId = e.target.value;
      if (select) select.value = state.selectedLiverId;
      const liver = LIVERS.find(l => l.id === state.selectedLiverId) || LIVERS[0];
      applyLiverPalette(liver.color);
      renderOwlMascot(liver.color);
    });
  }

  const gameDifficultySelect = document.getElementById("gameDifficultySelect");
  if (gameDifficultySelect) {
    gameDifficultySelect.addEventListener("change", e => {
      state.gameDifficulty = e.target.value;
      localStorage.setItem("nts_gameDifficulty", state.gameDifficulty);
      selectMiniGame(state.activeGame);
    });
  }

  const toggleSfxBtn = document.getElementById("toggleSfxBtn");
  if (toggleSfxBtn) {
    toggleSfxBtn.addEventListener("click", () => {
      state.arcadeSfx = !state.arcadeSfx;
      localStorage.setItem("nts_arcadeSfx", String(state.arcadeSfx));
      applySettingsToUI();
      if (state.arcadeSfx) playArcadeSfx("powerup");
    });
  }

  const toggleBgmBtn = document.getElementById("toggleBgmBtn");
  if (toggleBgmBtn) {
    toggleBgmBtn.addEventListener("click", () => {
      state.arcadeBgm = !state.arcadeBgm;
      localStorage.setItem("nts_arcadeBgm", String(state.arcadeBgm));
      applySettingsToUI();
      if (state.arcadeBgm && arcade.running) {
        startChiptuneBgm();
      } else {
        stopChiptuneBgm();
      }
    });
  }

  if (waveFilter) {
    const waves = [...new Set(LIVERS.map(l => l.wave))];
    waves.forEach(w => {
      const opt = document.createElement("option");
      opt.value = w;
      opt.textContent = w;
      waveFilter.appendChild(opt);
    });
    waveFilter.addEventListener("change", e => {
      state.fanWave = e.target.value;
      renderFanDashboard();
    });
  }

  const fanSearchInput = document.getElementById("fanSearchInput");
  if (fanSearchInput) {
    fanSearchInput.addEventListener("input", e => {
      state.fanSearch = e.target.value.toLowerCase().trim();
      renderFanDashboard();
    });
  }

  const fanStatusFilter = document.getElementById("fanStatusFilter");
  if (fanStatusFilter) {
    fanStatusFilter.addEventListener("change", e => {
      state.fanStatus = e.target.value;
      renderFanDashboard();
    });
  }

  if (tzSelect) {
    TIMEZONE_OPTIONS.forEach(tz => {
      const opt = document.createElement("option");
      opt.value = tz.id;
      opt.textContent = tz.label;
      tzSelect.appendChild(opt);
    });

    tzSelect.addEventListener("change", e => {
      state.tzOverride = e.target.value;
      renderAll();
    });
  }

  const sleepStartSelect = document.getElementById("sleepStartSelect");
  if (sleepStartSelect) {
    sleepStartSelect.addEventListener("change", e => {
      state.customSleepStart = Number(e.target.value);
      renderAll();
    });
  }

  const liverModeBtn = document.getElementById("liverModeBtn");
  const fanModeBtn = document.getElementById("fanModeBtn");
  const gamesModeBtn = document.getElementById("gamesModeBtn");
  if (liverModeBtn) liverModeBtn.addEventListener("click", () => setActiveMode("creator"));
  if (fanModeBtn) fanModeBtn.addEventListener("click", () => setActiveMode("fan"));
  if (gamesModeBtn) gamesModeBtn.addEventListener("click", () => setActiveMode("games"));

  document.querySelectorAll("#creatorView .tab-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("#creatorView .tab-btn").forEach(b => b.classList.remove("active"));
      document.querySelectorAll("#creatorView .tab-panel").forEach(p => p.classList.remove("active"));
      btn.classList.add("active");
      const panel = document.getElementById(btn.dataset.tab);
      if (panel) panel.classList.add("active");
    });
  });

  document.querySelectorAll(".fan-tab-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".fan-tab-btn").forEach(b => b.classList.remove("active"));
      document.querySelectorAll(".fan-panel").forEach(p => p.classList.remove("active"));
      btn.classList.add("active");
      const panel = document.getElementById(btn.dataset.fantab);
      if (panel) panel.classList.add("active");
    });
  });

  document.querySelectorAll(".game-tab-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".game-tab-btn").forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      selectMiniGame(btn.dataset.game);
    });
  });

  const soloBtn = document.getElementById("soloViewBtn");
  const collabBtn = document.getElementById("collabViewBtn");
  const collabPicker = document.getElementById("collabPicker");
  if (soloBtn && collabBtn && collabPicker) {
    soloBtn.addEventListener("click", () => {
      state.collabMode = false;
      soloBtn.classList.add("active");
      collabBtn.classList.remove("active");
      collabPicker.classList.add("hidden");
      renderAll();
    });

    collabBtn.addEventListener("click", () => {
      state.collabMode = true;
      collabBtn.classList.add("active");
      soloBtn.classList.remove("active");
      collabPicker.classList.remove("hidden");
      renderAll();
    });
  }

  document.querySelectorAll(".cat-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".cat-btn").forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      state.categoryMultiplier = Number(btn.dataset.mult);
      state.categoryLabel = btn.dataset.cat || "Gaming / Chat";
      renderAll();
    });
  });

  const autoFillBtn1 = document.getElementById("autoFillWeekBtn");
  const autoFillBtn2 = document.getElementById("autoFillWeekBtn2");
  if (autoFillBtn1) autoFillBtn1.addEventListener("click", autoFillBurnoutSafeWeek);
  if (autoFillBtn2) autoFillBtn2.addEventListener("click", autoFillBurnoutSafeWeek);

  const exportPngBtn = document.getElementById("exportPngBtn");
  if (exportPngBtn) {
    exportPngBtn.addEventListener("click", exportSchedulePng);
  }

  const clearScheduleBtn = document.getElementById("clearScheduleBtn");
  if (clearScheduleBtn) {
    clearScheduleBtn.addEventListener("click", () => {
      state.schedule = {};
      localStorage.setItem("nts_schedule", JSON.stringify(state.schedule));
      renderAll();
    });
  }

  const toastOkBtn = document.getElementById("toastOkBtn");
  if (toastOkBtn) {
    toastOkBtn.addEventListener("click", hidePlanToast);
  }

  const toastUndoBtn = document.getElementById("toastUndoBtn");
  if (toastUndoBtn) {
    toastUndoBtn.addEventListener("click", () => {
      if (typeof state.lastPlanUndo === "function") {
        state.lastPlanUndo();
        state.lastPlanUndo = null;
      }
      hidePlanToast();
    });
  }

  const toggleChimeBtn = document.getElementById("toggleChimeBtn");
  if (toggleChimeBtn) {
    toggleChimeBtn.addEventListener("click", () => {
      state.chimeEnabled = !state.chimeEnabled;
      localStorage.setItem("nts_chime", String(state.chimeEnabled));
      if (state.chimeEnabled) playSoftWindDownChime();
      applySettingsToUI();
    });
  }

  const testChimeBtn = document.getElementById("testChimeBtn");
  if (testChimeBtn) {
    testChimeBtn.addEventListener("click", playSoftWindDownChime);
  }

  const clearWatchlistBtn = document.getElementById("clearWatchlistBtn");
  if (clearWatchlistBtn) {
    clearWatchlistBtn.addEventListener("click", () => {
      state.fanWatchlist = [];
      localStorage.setItem("nts_fanWatchlist", JSON.stringify(state.fanWatchlist));
      renderFanDashboard();
    });
  }

  const todoForm = document.getElementById("todoForm");
  if (todoForm) {
    todoForm.addEventListener("submit", e => {
      e.preventDefault();
      const input = document.getElementById("todoInput");
      if (!input || !input.value.trim()) return;
      state.todos.push(input.value.trim());
      input.value = "";
      localStorage.setItem("nts_todos", JSON.stringify(state.todos));
      renderTodos();
    });
  }

  // Owl Shop Modal Controls
  const shopModal = document.getElementById("shopModal");
  const openShopBtn = document.getElementById("openShopBtn");
  const overlayShopBtn = document.getElementById("overlayShopBtn");
  const closeShopBtn = document.getElementById("closeShopBtn");
  const doneShopBtn = document.getElementById("doneShopBtn");

  const openOwlShop = () => {
    stopArcadeLoop();
    renderOwlShop();
    if (shopModal) shopModal.classList.remove("hidden");
  };

  if (openShopBtn) openShopBtn.addEventListener("click", openOwlShop);
  if (overlayShopBtn) overlayShopBtn.addEventListener("click", openOwlShop);
  if (closeShopBtn) closeShopBtn.addEventListener("click", () => shopModal.classList.add("hidden"));
  if (doneShopBtn) doneShopBtn.addEventListener("click", () => shopModal.classList.add("hidden"));
  if (shopModal) {
    shopModal.addEventListener("click", e => {
      if (e.target === shopModal) shopModal.classList.add("hidden");
    });
  }

  // APHG Geo Insights Modal Controls
  const geoModal = document.getElementById("geoModal");
  const openGeoBtn = document.getElementById("openGeoBtn");
  const closeGeoBtn = document.getElementById("closeGeoBtn");
  const doneGeoBtn = document.getElementById("doneGeoBtn");

  if (openGeoBtn && geoModal) {
    openGeoBtn.addEventListener("click", () => {
      renderGeoInsightsBanner();
      geoModal.classList.remove("hidden");
    });
    if (closeGeoBtn) closeGeoBtn.addEventListener("click", () => geoModal.classList.add("hidden"));
    if (doneGeoBtn) doneGeoBtn.addEventListener("click", () => geoModal.classList.add("hidden"));
    geoModal.addEventListener("click", e => {
      if (e.target === geoModal) geoModal.classList.add("hidden");
    });
  }

  // Settings Modal Controls
  const modal = document.getElementById("settingsModal");
  const openSettingsBtn = document.getElementById("openSettingsBtn");
  const closeSettingsBtn = document.getElementById("closeSettingsBtn");
  const doneSettingsBtn = document.getElementById("doneSettingsBtn");
  if (modal && openSettingsBtn) {
    openSettingsBtn.addEventListener("click", () => modal.classList.remove("hidden"));
    if (closeSettingsBtn) closeSettingsBtn.addEventListener("click", () => modal.classList.add("hidden"));
    if (doneSettingsBtn) doneSettingsBtn.addEventListener("click", () => modal.classList.add("hidden"));
    modal.addEventListener("click", e => {
      if (e.target === modal) modal.classList.add("hidden");
    });
  }

  const themeDarkBtn = document.getElementById("themeDarkBtn");
  if (themeDarkBtn) {
    themeDarkBtn.addEventListener("click", () => {
      state.theme = "dark";
      localStorage.setItem("nts_theme", "dark");
      renderAll();
    });
  }

  const themeLightBtn = document.getElementById("themeLightBtn");
  if (themeLightBtn) {
    themeLightBtn.addEventListener("click", () => {
      state.theme = "light";
      localStorage.setItem("nts_theme", "light");
      renderAll();
    });
  }

  const clock12Btn = document.getElementById("clock12Btn");
  if (clock12Btn) {
    clock12Btn.addEventListener("click", () => {
      state.use24Hour = false;
      localStorage.setItem("nts_use24Hour", "false");
      renderAll();
    });
  }

  const clock24Btn = document.getElementById("clock24Btn");
  if (clock24Btn) {
    clock24Btn.addEventListener("click", () => {
      state.use24Hour = true;
      localStorage.setItem("nts_use24Hour", "true");
      renderAll();
    });
  }

  const sleepDurationSelect = document.getElementById("sleepDurationSelect");
  if (sleepDurationSelect) {
    sleepDurationSelect.addEventListener("change", e => {
      state.sleepDuration = Number(e.target.value);
      localStorage.setItem("nts_sleepDuration", String(state.sleepDuration));
      renderAll();
    });
  }

  const glowToggle = document.getElementById("glowToggle");
  if (glowToggle) {
    glowToggle.addEventListener("change", e => {
      state.glowEnabled = e.target.checked;
      localStorage.setItem("nts_glow", String(state.glowEnabled));
      applySettingsToUI();
    });
  }

  const owlFileInput = document.getElementById("owlFileInput");
  if (owlFileInput) {
    owlFileInput.addEventListener("change", e => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          state.customOwlImg = reader.result;
          localStorage.setItem("nts_owlImg", reader.result);
          renderAll();
        } catch (err) {
          alert("Image too large. Try a smaller PNG or JPG.");
        }
      };
      reader.readAsDataURL(file);
    });
  }

  const resetOwlBtn = document.getElementById("resetOwlBtn");
  if (resetOwlBtn) {
    resetOwlBtn.addEventListener("click", () => {
      state.customOwlImg = null;
      localStorage.removeItem("nts_owlImg");
      renderAll();
    });
  }

  const resetAllDataBtn = document.getElementById("resetAllDataBtn");
  if (resetAllDataBtn) {
    resetAllDataBtn.addEventListener("click", () => {
      if (confirm("Reset all saved data?")) {
        localStorage.clear();
        location.reload();
      }
    });
  }

  initArcadeControls();
  updateLiveClock();
  updateSleepCountdown();
  setInterval(updateLiveClock, 15000);
  setInterval(updateSleepCountdown, 1000);
  renderAll();
  syncLiveSheetData();
}

function renderGeoInsightsBanner() {
  const banner = document.getElementById("geoLiveBanner");
  if (!banner) return;
  const liver = LIVERS.find(l => l.id === state.selectedLiverId) || LIVERS[0];
  const zone = getActiveZone(liver);
  const sign = zone.offset >= 0 ? `+${zone.offset}` : `${zone.offset}`;
  banner.innerHTML = `<strong>Active Spatial Case Study:</strong> ${liver.name} (${liver.wave}) operating at <strong>UTC${sign} (${zone.shortCode})</strong> with an 8-hour protected rest zone (${formatHour(state.customSleepStart)} – ${formatHour(state.customSleepStart + state.sleepDuration)}).`;
}

function renderAll() {
  const liver = LIVERS.find(l => l.id === state.selectedLiverId) || LIVERS[0];
  const activeZone = getActiveZone(liver);

  const creatorView = document.getElementById("creatorView");
  const fanView = document.getElementById("fanView");
  const gamesView = document.getElementById("gamesView");
  const headerSub = document.getElementById("headerSubtitle");
  const modeBadge = document.getElementById("modeBadgeLabel");
  const owlMsg = document.getElementById("owlMessage");

  applySettingsToUI();
  updateLiveClock();
  updateSleepCountdown();

  if (creatorView) creatorView.classList.toggle("hidden", state.activeMode !== "creator");
  if (fanView) fanView.classList.toggle("hidden", state.activeMode !== "fan");
  if (gamesView) gamesView.classList.toggle("hidden", state.activeMode !== "games");

  if (state.activeMode === "games") {
    if (headerSub) headerSub.textContent = "Owl Arcade & Customization Shop";
    if (modeBadge) modeBadge.textContent = "Owl Arcade";
    const gameLiverSelect = document.getElementById("gameLiverSelect");
    if (gameLiverSelect) gameLiverSelect.value = liver.id;

    applyLiverPalette(liver.color);
    renderOwlMascot(liver.color);

    if (owlMsg) {
      owlMsg.innerHTML = `Playing as <strong>${liver.name}'s Owl</strong>! You have <strong>${state.coins} Coins</strong> — visit the <strong>Owl Shop</strong> to unlock hats &amp; trails.`;
    }
    selectMiniGame(state.activeGame);
    return;
  }

  if (state.activeMode === "fan") {
    if (headerSub) headerSub.textContent = "Fan Watch Hub & Live Roster";
    if (modeBadge) modeBadge.textContent = "Fan Watch Hub";

    const focusLiver = LIVERS.find(l => l.id === state.expandedFanLiverId)
      || LIVERS.find(l => state.oshis.includes(l.id))
      || LIVERS[0];
    applyLiverPalette(focusLiver.color);
    renderOwlMascot(focusLiver.color);

    if (owlMsg) {
      owlMsg.innerHTML = `Tracking <strong>28 NIJISANJI EN livers</strong> in your local time. Click any liver row to inspect their 24-hour local watch radar.`;
    }

    renderFanDashboard();
    return;
  }

  if (headerSub) headerSub.textContent = "Burnout-Safe Stream Scheduler";
  if (modeBadge) modeBadge.textContent = "Creator Guardrail";

  applyLiverPalette(liver.color);
  renderOwlMascot(liver.color);

  const colorDot = document.getElementById("colorDot");
  const metaWave = document.getElementById("metaWave");
  const metaTz = document.getElementById("metaTz");
  if (colorDot) colorDot.style.background = liver.color;
  if (metaWave) metaWave.textContent = `${liver.name} • ${liver.wave}`;
  if (metaTz) {
    metaTz.innerHTML = activeZone.isTravel
      ? `${activeZone.shortCode} <span class="travel-tag">Travel</span>`
      : `${activeZone.label} • ${liver.color}`;
  }

  const sleepStartStr = formatHour(state.customSleepStart);
  const sleepEndStr = formatHour(state.customSleepStart + state.sleepDuration);
  if (owlMsg) {
    owlMsg.innerHTML =
      `<strong>${liver.name}</strong> • Sleep locked <strong>${sleepStartStr} – ${sleepEndStr} ${activeZone.shortCode}</strong> (${state.sleepDuration}h).`;
  }

  renderCollabCheckboxes(liver);
  renderFinder(liver, activeZone);
  renderSchedule();
  renderGuardrail(liver, activeZone);
  renderTodos();
}

function renderCollabCheckboxes(primaryLiver) {
  const box = document.getElementById("collabCheckboxes");
  if (!box) return;
  box.innerHTML = "";

  LIVERS.filter(l => l.id !== primaryLiver.id).forEach(l => {
    const isChecked = state.collabIds.includes(l.id);
    const wrap = document.createElement("div");
    wrap.className = `collab-item ${isChecked ? "selected" : ""}`;

    const leftLabel = document.createElement("label");
    leftLabel.className = "collab-left";
    const cb = document.createElement("input");
    cb.type = "checkbox";
    cb.checked = isChecked;
    cb.addEventListener("change", () => {
      if (cb.checked && state.collabIds.length < 3) {
        state.collabIds.push(l.id);
      } else {
        cb.checked = false;
        state.collabIds = state.collabIds.filter(id => id !== l.id);
      }
      renderCollabCheckboxes(primaryLiver);
      renderFinder(primaryLiver, getActiveZone(primaryLiver));
    });

    const tzShort = l.tzLabel.split(" ")[0];
    leftLabel.appendChild(cb);
    leftLabel.appendChild(document.createTextNode(`${l.name} (${tzShort})`));
    wrap.appendChild(leftLabel);

    if (isChecked) {
      const prefSel = document.createElement("select");
      prefSel.className = "partner-sleep-select";
      const autoStart = formatHour(getAutoOfflineStartLocal(l));
      const options = [
        { val: "auto", text: `Auto (${autoStart})` },
        { val: "21", text: "9 PM Rest" },
        { val: "23", text: "11 PM Rest" },
        { val: "2", text: "2 AM Rest" },
        { val: "ignore", text: "Flexible" }
      ];
      const currentPref = state.partnerSleepPrefs[l.id] || "auto";
      options.forEach(o => {
        const opt = document.createElement("option");
        opt.value = o.val;
        opt.textContent = o.text;
        if (o.val === currentPref) opt.selected = true;
        prefSel.appendChild(opt);
      });
      prefSel.addEventListener("change", e => {
        state.partnerSleepPrefs[l.id] = e.target.value;
        renderFinder(primaryLiver, getActiveZone(primaryLiver));
      });
      wrap.appendChild(prefSel);
    }

    box.appendChild(wrap);
  });
}

function renderFinder(primaryLiver, activeZone) {
  const partners = state.collabMode
    ? state.collabIds.map(id => LIVERS.find(l => l.id === id))
    : [];

  const primaryScores = getNormalizedScores(primaryLiver, true);

  const hourlyData = [];
  for (let utc = 0; utc < 24; utc++) {
    let blocked = isSleepBlocked(utc, activeZone.offset, state.customSleepStart);
    let combinedScore = primaryScores[utc];

    partners.forEach(p => {
      if (isPartnerSleepBlocked(utc, p)) blocked = true;
      combinedScore += getNormalizedScores(p, true)[utc];
    });

    const avgScore = Math.round(combinedScore / (1 + partners.length));
    hourlyData.push({ utc, score: avgScore, blocked });
  }

  const safeHours = hourlyData
    .filter(h => !h.blocked)
    .sort((a, b) => b.score - a.score)
    .slice(0, 4);

  state.safeHoursCache = safeHours.map(slot => ({
    time: `${formatHour(slot.utc + activeZone.offset)} ${activeZone.shortCode}`,
    utc: `UTC ${String(slot.utc).padStart(2, "0")}:00`,
    category: state.categoryLabel
  }));

  state.topSlotCache = state.safeHoursCache.length > 0 ? state.safeHoursCache[0] : null;

  const defaultDay = DAYS.find(d => !state.schedule[d]) || "Monday";

  const grid = document.getElementById("topWindowsGrid");
  if (grid) {
    grid.innerHTML = "";
    if (safeHours.length === 0) {
      grid.innerHTML = "<p>No shared awake bridge found. Try setting a partner to Flexible or picking fewer partners.</p>";
    } else {
      safeHours.forEach((slot, idx) => {
        const liverTime = formatHour(slot.utc + activeZone.offset);
        const timeStr = `${liverTime} ${activeZone.shortCode}`;
        const utcStr = `UTC ${String(slot.utc).padStart(2, "0")}:00`;

        const card = document.createElement("div");
        card.className = "win-card";

        const topDiv = document.createElement("div");
        topDiv.innerHTML = `
          <span class="win-score">#${idx + 1} • ${slot.score}% Match</span>
          <div class="win-time">${timeStr}</div>
          <div class="win-sub">${utcStr} • ${state.categoryLabel}</div>
        `;

        const addRow = document.createElement("div");
        addRow.className = "win-add-row";

        const daySelect = document.createElement("select");
        daySelect.className = "day-pick-select";
        DAYS.forEach(d => {
          const opt = document.createElement("option");
          opt.value = d;
          opt.textContent = d.slice(0, 3);
          if (d === defaultDay) opt.selected = true;
          daySelect.appendChild(opt);
        });

        const addBtn = document.createElement("button");
        addBtn.className = "accent-btn";
        addBtn.textContent = "+ Add";
        addBtn.addEventListener("click", () => {
          addToSpecificDay(daySelect.value, {
            time: timeStr,
            utc: utcStr,
            category: state.categoryLabel
          });
        });

        addRow.appendChild(daySelect);
        addRow.appendChild(addBtn);

        card.appendChild(topDiv);
        card.appendChild(addRow);
        grid.appendChild(card);
      });
    }
  }

  const timeline = document.getElementById("utcTimeline");
  if (timeline) {
    timeline.innerHTML = "";
    hourlyData.forEach(h => {
      const status = h.blocked ? "sleep" : h.score >= 86 ? "peak" : "awake";
      const localStr = formatHour(h.utc + activeZone.offset);
      const row = document.createElement("div");
      row.className = `utc-row ${status}`;
      row.innerHTML = `
        <span class="utc-mono">UTC ${String(h.utc).padStart(2, "0")}:00</span>
        <span>${localStr} ${activeZone.shortCode}</span>
        <div class="bar-track"><div class="bar-fill" style="width: ${h.blocked ? 100 : h.score}%"></div></div>
        <span class="row-badge ${h.blocked ? "sleep-txt" : ""}">${h.blocked ? "Sleep" : h.score + "%"}</span>
      `;
      timeline.appendChild(row);
    });
  }
}

function autoFillBurnoutSafeWeek() {
  if (!state.safeHoursCache || state.safeHoursCache.length === 0) return;
  const previousSchedule = JSON.parse(JSON.stringify(state.schedule));

  let openDays = DAYS.filter(d => !state.schedule[d]);
  if (openDays.length === 0) {
    openDays = [...DAYS];
  }

  const topPool = state.safeHoursCache.slice(0, 3);
  openDays.forEach((day, idx) => {
    const pick = topPool[idx % topPool.length];
    state.schedule[day] = { ...pick };
  });

  localStorage.setItem("nts_schedule", JSON.stringify(state.schedule));
  renderAll();
  showPlanToast(
    `Auto-Filled ${openDays.length} Days`,
    `Assigned top burnout-safe awake windows`,
    () => {
      state.schedule = previousSchedule;
      localStorage.setItem("nts_schedule", JSON.stringify(state.schedule));
      renderAll();
    }
  );
}

/* ================= FAN MODE LOGIC ================= */

function getBestFanWindowForLiver(liver) {
  const scores = getNormalizedScores(liver, false);
  const autoSleepStart = getAutoOfflineStartLocal(liver);
  let bestUtc = 0;
  let bestScore = -1;

  for (let utc = 0; utc < 24; utc++) {
    const asleep = isSleepBlocked(utc, liver.offset, autoSleepStart);
    if (!asleep && scores[utc] > bestScore) {
      bestScore = scores[utc];
      bestUtc = utc;
    }
  }

  const fanTime = formatHour(bestUtc + getVisitorOffset());
  return { utc: bestUtc, fanTime, score: bestScore };
}

function toggleOshi(liverId) {
  if (state.oshis.includes(liverId)) {
    state.oshis = state.oshis.filter(id => id !== liverId);
  } else {
    state.oshis.push(liverId);
  }
  localStorage.setItem("nts_oshis", JSON.stringify(state.oshis));
  renderFanDashboard();
}

function toggleFanLiverPreview(liverId) {
  state.expandedFanLiverId = state.expandedFanLiverId === liverId ? null : liverId;
  const focusLiver = LIVERS.find(l => l.id === state.expandedFanLiverId)
    || LIVERS.find(l => state.oshis.includes(l.id))
    || LIVERS[0];
  applyLiverPalette(focusLiver.color);
  renderOwlMascot(focusLiver.color);
  renderFanDashboard();
}

function addFanWatchItem(label) {
  if (!state.fanWatchlist.includes(label)) {
    state.fanWatchlist.push(label);
    localStorage.setItem("nts_fanWatchlist", JSON.stringify(state.fanWatchlist));
  }
  renderFanDashboard();
}

function removeFanWatchItem(index) {
  state.fanWatchlist.splice(index, 1);
  localStorage.setItem("nts_fanWatchlist", JSON.stringify(state.fanWatchlist));
  renderFanDashboard();
}

function buildFan24HourDrawer(liver, visitorOffset) {
  const scores = getNormalizedScores(liver, false);
  const autoSleepStart = getAutoOfflineStartLocal(liver);
  const hoursList = [];

  for (let fanHr = 0; fanHr < 24; fanHr++) {
    const utc = mod24(fanHr - visitorOffset);
    const asleep = isSleepBlocked(utc, liver.offset, autoSleepStart);
    hoursList.push({
      fanHr,
      utc,
      score: scores[utc],
      asleep
    });
  }

  const top3Awake = [...hoursList]
    .filter(h => !h.asleep)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);

  const drawer = document.createElement("div");
  drawer.className = "fan-preview-drawer";

  const head = document.createElement("div");
  head.className = "fan-preview-head";
  head.innerHTML = `
    <span class="small-label">${liver.name} — 24-Hour Radar (Your Local Time)</span>
    <span class="win-sub">Click any awake bar or time below to save</span>
  `;
  drawer.appendChild(head);

  const barsGrid = document.createElement("div");
  barsGrid.className = "mini-bars-grid";

  hoursList.forEach(h => {
    const col = document.createElement("div");
    col.className = "mini-bar-col";
    const timeStr = formatHour(h.fanHr);
    col.title = h.asleep
      ? `${timeStr} (Your Time) — Off-Hours`
      : `${timeStr} (Your Time) — ${h.score}% Activity (Click to Save)`;

    const stick = document.createElement("div");
    stick.className = "mini-bar-stick";
    stick.style.height = h.asleep ? "22%" : `${Math.max(30, h.score)}%`;
    stick.style.background = h.asleep ? "rgba(148, 163, 184, 0.25)" : liver.color;
    stick.style.opacity = h.asleep ? "0.45" : (h.score >= 86 ? "1" : "0.65");

    if (!h.asleep) {
      col.addEventListener("click", () => {
        addFanWatchItem(`${liver.name} — ${timeStr} (Your Local)`);
      });
    }

    col.appendChild(stick);
    barsGrid.appendChild(col);
  });
  drawer.appendChild(barsGrid);

  const axis = document.createElement("div");
  axis.className = "mini-axis";
  axis.innerHTML = `
    <span>${formatHour(0)}</span>
    <span>${formatHour(6)}</span>
    <span>${formatHour(12)}</span>
    <span>${formatHour(18)}</span>
    <span>${formatHour(23)}</span>
  `;
  drawer.appendChild(axis);

  const quickRow = document.createElement("div");
  quickRow.className = "fan-quick-slots";
  const lbl = document.createElement("span");
  lbl.className = "small-label";
  lbl.textContent = "Top Local Times:";
  quickRow.appendChild(lbl);

  top3Awake.forEach(slot => {
    const timeStr = formatHour(slot.fanHr);
    const btn = document.createElement("button");
    btn.className = "ghost-btn quick-watch-btn";
    btn.style.borderColor = liver.color;
    btn.textContent = `+ ${timeStr} (${slot.score}%)`;
    btn.addEventListener("click", () => {
      addFanWatchItem(`${liver.name} — ${timeStr} (Your Local)`);
    });
    quickRow.appendChild(btn);
  });

  drawer.appendChild(quickRow);
  return drawer;
}

function renderFanDashboard() {
  const nowUtcHour = new Date().getUTCHours();
  const visitorOffset = getVisitorOffset();
  const countEl = document.getElementById("watchlistCount");
  if (countEl) countEl.textContent = String(state.fanWatchlist.length);

  const oshiGrid = document.getElementById("oshiCardsGrid");
  if (oshiGrid) {
    oshiGrid.innerHTML = "";
    const pinnedLivers = LIVERS.filter(l => state.oshis.includes(l.id));

    if (pinnedLivers.length === 0) {
      oshiGrid.innerHTML = "<p>Pin any liver below to track their best local watch times here.</p>";
    } else {
      pinnedLivers.forEach(l => {
        const autoSleepStart = getAutoOfflineStartLocal(l);
        const asleep = isSleepBlocked(nowUtcHour, l.offset, autoSleepStart);
        const best = getBestFanWindowForLiver(l);
        const watchLabel = `${l.name} — ${best.fanTime} (Your Local)`;

        const card = document.createElement("div");
        card.className = "win-card";
        card.style.borderTopColor = l.color;
        card.innerHTML = `
          <div>
            <div class="win-top-row">
              <span class="status-pill ${asleep ? "sleeping" : "awake"}">${asleep ? "Off-Hours" : "Awake Now"}</span>
              <button class="star-btn starred" onclick="toggleOshi('${l.id}')">Pinned</button>
            </div>
            <div class="win-time">${l.name}</div>
            <div class="win-sub">Prime for You: <strong>${best.fanTime}</strong> • ${best.score}%</div>
          </div>
          <button class="accent-btn" style="background:${l.color};border-color:${l.color};color:${getContrastText(l.color)}" onclick="addFanWatchItem('${watchLabel}')">+ Save to Watchlist</button>
        `;
        oshiGrid.appendChild(card);
      });
    }
  }

  const rosterList = document.getElementById("fanRosterList");
  if (rosterList) {
    rosterList.innerHTML = "";
    LIVERS.forEach(l => {
      const autoSleepStart = getAutoOfflineStartLocal(l);
      const asleep = isSleepBlocked(nowUtcHour, l.offset, autoSleepStart);

      if (state.fanWave !== "all" && l.wave !== state.fanWave) return;
      if (state.fanSearch && !l.name.toLowerCase().includes(state.fanSearch)) return;
      if (state.fanStatus === "awake" && asleep) return;
      if (state.fanStatus === "sleeping" && !asleep) return;

      const isOshi = state.oshis.includes(l.id);
      const isExpanded = state.expandedFanLiverId === l.id;
      const best = getBestFanWindowForLiver(l);
      const liverNowStr = formatLiveClockAtOffset(l.offset);
      const tzShort = l.tzLabel.split(" ")[0];

      const card = document.createElement("div");
      card.className = `fan-row-card ${isExpanded ? "expanded" : ""}`;
      if (isExpanded) card.style.borderColor = l.color;

      const row = document.createElement("div");
      row.className = "fan-row";

      const left = document.createElement("div");
      left.className = "fan-row-left";
      left.innerHTML = `
        <span class="mini-dot" style="background:${l.color}"></span>
        <div>
          <strong>${l.name}</strong> <small style="color:var(--muted)">• ${l.wave}</small><br/>
          <small class="win-sub">Their Clock: ${liverNowStr} ${tzShort} • Best for You: ${best.fanTime}</small>
        </div>
      `;
      left.addEventListener("click", () => toggleFanLiverPreview(l.id));

      const right = document.createElement("div");
      right.className = "fan-row-right";

      const statusSpan = document.createElement("span");
      statusSpan.className = `status-pill ${asleep ? "sleeping" : "awake"}`;
      statusSpan.textContent = asleep ? "Off-Hours" : "Awake";

      const radarBtn = document.createElement("button");
      radarBtn.className = `ghost-btn ${isExpanded ? "active" : ""}`;
      if (isExpanded) {
        radarBtn.style.background = l.color;
        radarBtn.style.borderColor = l.color;
        radarBtn.style.color = getContrastText(l.color);
      }
      radarBtn.textContent = isExpanded ? "Hide 24h" : "24h Radar";
      radarBtn.addEventListener("click", () => toggleFanLiverPreview(l.id));

      const pinBtn = document.createElement("button");
      pinBtn.className = `star-btn ${isOshi ? "starred" : ""}`;
      pinBtn.textContent = isOshi ? "Pinned" : "Pin";
      pinBtn.addEventListener("click", () => toggleOshi(l.id));

      right.appendChild(statusSpan);
      right.appendChild(radarBtn);
      right.appendChild(pinBtn);

      row.appendChild(left);
      row.appendChild(right);
      card.appendChild(row);

      if (isExpanded) {
        card.appendChild(buildFan24HourDrawer(l, visitorOffset));
      }

      rosterList.appendChild(card);
    });
  }

  const watchRows = document.getElementById("fanWatchlistRows");
  if (watchRows) {
    watchRows.innerHTML = "";
    if (state.fanWatchlist.length === 0) {
      watchRows.innerHTML = `<div class="day-row"><span>No saved stream times yet.</span></div>`;
    } else {
      state.fanWatchlist.forEach((item, idx) => {
        const row = document.createElement("div");
        row.className = "day-row";
        row.innerHTML = `
          <strong>${item}</strong>
          <button class="ghost-btn" onclick="removeFanWatchItem(${idx})">Remove</button>
        `;
        watchRows.appendChild(row);
      });
    }
  }
}

/* ================= CALENDAR WEEKLY SCHEDULE & PREP ================= */

function addToSpecificDay(day, slotObj) {
  const prevValue = state.schedule[day] || null;
  state.schedule[day] = slotObj;
  localStorage.setItem("nts_schedule", JSON.stringify(state.schedule));
  renderAll();
  showPlanToast(`Added to ${day}`, `${slotObj.time} • ${slotObj.category}`, () => {
    if (prevValue) state.schedule[day] = prevValue;
    else delete state.schedule[day];
    localStorage.setItem("nts_schedule", JSON.stringify(state.schedule));
    renderAll();
  });
}

function assignTopSlotToDay(day) {
  if (!state.topSlotCache) return;
  addToSpecificDay(day, { ...state.topSlotCache });
}

function renderSchedule() {
  const liver = LIVERS.find(l => l.id === state.selectedLiverId);
  const titleEl = document.getElementById("scheduleTitle");
  if (titleEl && liver) titleEl.textContent = `${liver.name} — Weekly Calendar`;
  const grid = document.getElementById("weekList");
  if (!grid) return;
  grid.innerHTML = "";

  DAYS.forEach(day => {
    const entry = normalizeScheduleEntry(state.schedule[day]);
    const box = document.createElement("div");
    box.className = `cal-box ${entry ? "has-stream" : ""}`;

    if (entry) {
      box.innerHTML = `
        <div class="cal-head">
          <span class="cal-day-name">${day}</span>
          <span class="cal-tag">Stream</span>
        </div>
        <div class="cal-body">
          <div>
            <span class="cal-cat-pill">${entry.category}</span>
            <div class="cal-slot-time">${entry.time}</div>
            <div class="cal-slot-utc">${entry.utc ? "(" + entry.utc + ")" : ""}</div>
          </div>
          <button class="ghost-btn cal-btn-sm" onclick="removeDay('${day}')">Delete</button>
        </div>
      `;
    } else {
      box.innerHTML = `
        <div class="cal-head">
          <span class="cal-day-name">${day}</span>
          <span class="cal-tag">Open</span>
        </div>
        <div class="cal-body">
          <div class="cal-empty">Rest / Offline</div>
          <button class="ghost-btn cal-btn-sm" onclick="assignTopSlotToDay('${day}')">+ Assign #1 Slot</button>
        </div>
      `;
    }
    grid.appendChild(box);
  });
}

function removeDay(day) {
  delete state.schedule[day];
  localStorage.setItem("nts_schedule", JSON.stringify(state.schedule));
  renderAll();
}

function renderGuardrail(liver, activeZone) {
  const summaryEl = document.getElementById("sleepSummaryText");
  if (!summaryEl) return;
  const start = formatHour(state.customSleepStart);
  const end = formatHour(state.customSleepStart + state.sleepDuration);
  summaryEl.innerHTML = `<strong>${liver.name}</strong> • <strong>${start} – ${end} ${activeZone.shortCode}</strong> (${state.sleepDuration}h blocked).`;
}

function renderTodos() {
  const ul = document.getElementById("todoList");
  if (!ul) return;
  ul.innerHTML = "";
  state.todos.forEach((task, i) => {
    const li = document.createElement("li");
    li.innerHTML = `<span>${task}</span><button class="ghost-btn" onclick="deleteTodo(${i})">Done</button>`;
    ul.appendChild(li);
  });
}

function deleteTodo(index) {
  state.todos.splice(index, 1);
  localStorage.setItem("nts_todos", JSON.stringify(state.todos));
  renderTodos();
}

/* ================= OWL CUSTOMIZATION SHOP ================= */

function renderOwlShop() {
  updateCoinDisplays();
  const hex = getActiveAccentHex();

  const hatsGrid = document.getElementById("shopHatsGrid");
  if (hatsGrid) {
    hatsGrid.innerHTML = "";
    SHOP_HATS.forEach(item => {
      const owned = state.ownedHats.includes(item.id);
      const equipped = state.equippedHat === item.id;

      const card = document.createElement("div");
      card.className = `shop-item-card ${equipped ? "equipped" : ""}`;
      card.innerHTML = `
        <div>
          <div class="shop-item-top">
            <span class="shop-item-name">${item.name}</span>
            <span class="shop-price-tag">${owned ? "Owned" : item.price + " Coins"}</span>
          </div>
          <p class="shop-item-desc">${item.desc}</p>
        </div>
      `;

      const btn = document.createElement("button");
      if (equipped) {
        btn.className = "pill-btn active compact-btn";
        btn.textContent = "Equipped";
      } else if (owned) {
        btn.className = "ghost-btn compact-btn";
        btn.textContent = "Equip";
        btn.addEventListener("click", () => {
          state.equippedHat = item.id;
          localStorage.setItem("nts_equippedHat", item.id);
          playArcadeSfx("catch", 2);
          renderOwlMascot(hex);
          renderOwlShop();
        });
      } else {
        const canAfford = state.coins >= item.price;
        btn.className = canAfford ? "accent-btn compact-btn" : "ghost-btn compact-btn";
        btn.disabled = !canAfford;
        btn.style.opacity = canAfford ? "1" : "0.45";
        btn.textContent = canAfford ? `Buy (${item.price})` : `Need ${item.price}`;
        btn.addEventListener("click", () => {
          if (state.coins >= item.price) {
            state.coins -= item.price;
            state.ownedHats.push(item.id);
            state.equippedHat = item.id;
            localStorage.setItem("nts_coins", String(state.coins));
            localStorage.setItem("nts_ownedHats", JSON.stringify(state.ownedHats));
            localStorage.setItem("nts_equippedHat", item.id);
            playArcadeSfx("powerup");
            renderOwlMascot(hex);
            renderOwlShop();
          }
        });
      }

      card.appendChild(btn);
      hatsGrid.appendChild(card);
    });
  }

  const trailsGrid = document.getElementById("shopTrailsGrid");
  if (trailsGrid) {
    trailsGrid.innerHTML = "";
    SHOP_TRAILS.forEach(item => {
      const owned = state.ownedTrails.includes(item.id);
      const equipped = state.equippedTrail === item.id;

      const card = document.createElement("div");
      card.className = `shop-item-card ${equipped ? "equipped" : ""}`;
      card.innerHTML = `
        <div>
          <div class="shop-item-top">
            <span class="shop-item-name">${item.name}</span>
            <span class="shop-price-tag">${owned ? "Owned" : item.price + " Coins"}</span>
          </div>
          <p class="shop-item-desc">${item.desc}</p>
        </div>
      `;

      const btn = document.createElement("button");
      if (equipped) {
        btn.className = "pill-btn active compact-btn";
        btn.textContent = "Equipped";
      } else if (owned) {
        btn.className = "ghost-btn compact-btn";
        btn.textContent = "Equip";
        btn.addEventListener("click", () => {
          state.equippedTrail = item.id;
          localStorage.setItem("nts_equippedTrail", item.id);
          playArcadeSfx("catch", 2);
          renderOwlShop();
        });
      } else {
        const canAfford = state.coins >= item.price;
        btn.className = canAfford ? "accent-btn compact-btn" : "ghost-btn compact-btn";
        btn.disabled = !canAfford;
        btn.style.opacity = canAfford ? "1" : "0.45";
        btn.textContent = canAfford ? `Buy (${item.price})` : `Need ${item.price}`;
        btn.addEventListener("click", () => {
          if (state.coins >= item.price) {
            state.coins -= item.price;
            state.ownedTrails.push(item.id);
            state.equippedTrail = item.id;
            localStorage.setItem("nts_coins", String(state.coins));
            localStorage.setItem("nts_ownedTrails", JSON.stringify(state.ownedTrails));
            localStorage.setItem("nts_equippedTrail", item.id);
            playArcadeSfx("powerup");
            renderOwlShop();
          }
        });
      }

      card.appendChild(btn);
      trailsGrid.appendChild(card);
    });
  }
}

/* ================= OWL ARCADE MINI-GAMES ENGINE (V2.8) ================= */

const DIFFICULTY_CONFIG = {
  chill: { label: "Chill", speedMult: 0.75, spawnMult: 1.25, scoreMult: 1 },
  normal: { label: "Normal", speedMult: 1.0, spawnMult: 1.0, scoreMult: 1 },
  chaos: { label: "Chaos", speedMult: 1.38, spawnMult: 0.72, scoreMult: 2 }
};

const GAME_META = {
  catcher: {
    title: "Owl Star-Catcher",
    desc: "Catch stars, boba & crowns while dodging storm clouds! Grab Magnet, 2x Fever & Heart Berries.",
    hint: "Controls: Move Mouse / Touch, or A / D / Left & Right Arrows"
  },
  skyhop: {
    title: "Owl Sky-Hop",
    desc: "Flap through glowing neon gates! Grab Mini-Owl Shrink, Bubble Shields & Star Rush orbs.",
    hint: "Controls: Click / Tap Canvas or Press Space / Up Arrow to Flap"
  },
  dodge: {
    title: "Owl Spark-Dodge",
    desc: "Dodge bouncing sparks! Grab Chrono Freeze snowflakes, Shockwave Novas & Bubble Shields.",
    hint: "Controls: Move Mouse / Touch, or WASD / Arrow Keys"
  }
};

const arcade = {
  rafId: null,
  bgmTimer: null,
  bgmStep: 0,
  running: false,
  lastTime: 0,
  score: 0,
  runCoins: 0,
  owlSprite: null,
  audioCtx: null,
  keys: {},
  pointerX: 380,
  pointerY: 220,
  pointerActive: false,
  popups: [],
  particles: [],
  trailTimer: 0,
  hueCycle: 0,
  flashAlpha: 0,
  flashColor: "#ffffff",
  shakeTimer: 0,
  catcher: {
    x: 380,
    prevX: 380,
    lives: 3,
    combo: 1,
    magnetTimer: 0,
    doubleTimer: 0,
    shield: false,
    items: [],
    spawnTimer: 0
  },
  skyhop: {
    y: 220,
    vy: 0,
    shrinkTimer: 0,
    shield: false,
    pipes: [],
    stars: [],
    powerups: [],
    spawnTimer: 0
  },
  dodge: {
    x: 380,
    y: 220,
    shield: true,
    freezeTimer: 0,
    novaWave: 0,
    elapsed: 0,
    bonus: 0,
    sparks: [],
    pickups: [],
    spawnTimer: 0,
    pickupTimer: 0
  }
};

function ensureAudioContext() {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;
  if (!arcade.audioCtx) arcade.audioCtx = new AudioCtx();
  if (arcade.audioCtx.state === "suspended") arcade.audioCtx.resume();
  return arcade.audioCtx;
}

function startChiptuneBgm() {
  stopChiptuneBgm();
  if (!state.arcadeBgm || !arcade.running) return;
  const ctx = ensureAudioContext();
  if (!ctx) return;

  const melodies = {
    catcher: [523.25, 659.25, 783.99, 659.25, 587.33, 698.46, 880.0, 698.46, 523.25, 659.25, 783.99, 1046.5, 987.77, 783.99, 659.25, 587.33],
    skyhop:  [392.0, 493.88, 587.33, 783.99, 659.25, 587.33, 493.88, 587.33, 440.0, 523.25, 659.25, 880.0, 783.99, 659.25, 523.25, 493.88],
    dodge:   [329.63, 392.0, 493.88, 659.25, 587.33, 493.88, 392.0, 329.63, 349.23, 440.0, 523.25, 698.46, 659.25, 523.25, 440.0, 392.0]
  };
  const bassNotes = [130.81, 130.81, 146.83, 146.83, 164.81, 164.81, 196.0, 174.61];

  arcade.bgmStep = 0;
  const tempoMs = state.gameDifficulty === "chaos" ? 145 : 175;

  arcade.bgmTimer = setInterval(() => {
    if (!arcade.running || !state.arcadeBgm) {
      stopChiptuneBgm();
      return;
    }
    try {
      const now = ctx.currentTime;
      const notes = melodies[state.activeGame] || melodies.catcher;
      const leadFreq = notes[arcade.bgmStep % notes.length];

      // Lead square pulse
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "square";
      osc.frequency.setValueAtTime(leadFreq, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(0.022, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.13);

      // Soft triangle bass on even steps
      if (arcade.bgmStep % 2 === 0) {
        const bassFreq = bassNotes[Math.floor(arcade.bgmStep / 2) % bassNotes.length];
        const bOsc = ctx.createOscillator();
        const bGain = ctx.createGain();
        bOsc.type = "triangle";
        bOsc.frequency.setValueAtTime(bassFreq, now);
        bGain.gain.setValueAtTime(0.001, now);
        bGain.gain.exponentialRampToValueAtTime(0.032, now + 0.015);
        bGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
        bOsc.connect(bGain);
        bGain.connect(ctx.destination);
        bOsc.start(now);
        bOsc.stop(now + 0.24);
      }

      arcade.bgmStep++;
    } catch (e) {
      // Ignore audio hiccups
    }
  }, tempoMs);
}

function stopChiptuneBgm() {
  if (arcade.bgmTimer) {
    clearInterval(arcade.bgmTimer);
    arcade.bgmTimer = null;
  }
}

function playArcadeSfx(type, comboBoost = 0) {
  if (!state.arcadeSfx) return;
  try {
    const ctx = ensureAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const tone = (freq, endFreq, dur, wave = "sine", vol = 0.08, delay = 0) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = wave;
      osc.frequency.setValueAtTime(freq, now + delay);
      if (endFreq !== freq) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + delay + dur);
      }
      gain.gain.setValueAtTime(0.001, now + delay);
      gain.gain.exponentialRampToValueAtTime(vol, now + delay + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + delay + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + delay);
      osc.stop(now + delay + dur + 0.02);
    };

    if (type === "catch") {
      const base = 520 + Math.min(320, comboBoost * 35);
      tone(base, base * 1.35, 0.11, "triangle", 0.08, 0);
    } else if (type === "powerup") {
      tone(523.25, 523.25, 0.09, "sine", 0.09, 0);
      tone(659.25, 659.25, 0.09, "sine", 0.09, 0.07);
      tone(783.99, 783.99, 0.09, "sine", 0.09, 0.14);
      tone(1046.5, 1046.5, 0.18, "triangle", 0.1, 0.21);
    } else if (type === "flap") {
      tone(240, 440, 0.08, "sine", 0.07, 0);
    } else if (type === "score") {
      tone(987.77, 987.77, 0.07, "square", 0.045, 0);
      tone(1318.51, 1318.51, 0.16, "square", 0.045, 0.06);
    } else if (type === "shield") {
      tone(360, 680, 0.12, "triangle", 0.09, 0);
      tone(680, 320, 0.14, "triangle", 0.07, 0.1);
    } else if (type === "nova") {
      tone(720, 140, 0.34, "sawtooth", 0.07, 0);
    } else if (type === "hurt") {
      tone(210, 85, 0.24, "sawtooth", 0.09, 0);
    } else if (type === "gameover") {
      tone(440, 415, 0.15, "triangle", 0.08, 0);
      tone(392, 370, 0.15, "triangle", 0.08, 0.15);
      tone(349.23, 330, 0.15, "triangle", 0.08, 0.3);
      tone(261.63, 220, 0.35, "sawtooth", 0.07, 0.45);
    }
  } catch (e) {
    // Ignore audio errors
  }
}

function triggerArcadeFlash(color, shakeSec = 0.14) {
  arcade.flashColor = color;
  arcade.flashAlpha = 0.32;
  arcade.shakeTimer = shakeSec;
}

function spawnTrailParticle(x, y, vx, vy, hex) {
  arcade.hueCycle = (arcade.hueCycle + 14) % 360;
  let color = hex;
  if (state.equippedTrail === "stars") color = Math.random() < 0.5 ? "#fde047" : "#ffffff";
  else if (state.equippedTrail === "rainbow") color = `hsl(${arcade.hueCycle}, 92%, 65%)`;
  else if (state.equippedTrail === "hearts") color = Math.random() < 0.5 ? "#f472b6" : hex;

  arcade.particles.push({
    x: x + (Math.random() - 0.5) * 14,
    y: y + (Math.random() - 0.5) * 14,
    vx,
    vy,
    size: 4 + Math.random() * 4,
    alpha: 0.9,
    color,
    style: state.equippedTrail
  });
}

function updateAndDrawParticles(ctx, dt) {
  for (let i = arcade.particles.length - 1; i >= 0; i--) {
    const p = arcade.particles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.alpha -= 1.8 * dt;
    if (p.alpha <= 0) {
      arcade.particles.splice(i, 1);
      continue;
    }

    ctx.save();
    ctx.globalAlpha = Math.max(0, p.alpha);
    ctx.translate(p.x, p.y);
    ctx.fillStyle = p.color;

    if (p.style === "stars") {
      ctx.beginPath();
      ctx.moveTo(0, -p.size);
      ctx.lineTo(p.size * 0.32, -p.size * 0.32);
      ctx.lineTo(p.size, 0);
      ctx.lineTo(p.size * 0.32, p.size * 0.32);
      ctx.lineTo(0, p.size);
      ctx.lineTo(-p.size * 0.32, p.size * 0.32);
      ctx.lineTo(-p.size, 0);
      ctx.lineTo(-p.size * 0.32, -p.size * 0.32);
      ctx.closePath();
      ctx.fill();
    } else if (p.style === "hearts") {
      const s = p.size * 0.65;
      ctx.beginPath();
      ctx.moveTo(0, s);
      ctx.bezierCurveTo(-s * 1.4, -s * 0.3, -s * 0.6, -s * 1.3, 0, -s * 0.45);
      ctx.bezierCurveTo(s * 0.6, -s * 1.3, s * 1.4, -s * 0.3, 0, s);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.arc(0, 0, p.size * 0.75, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }
}

function stopArcadeLoop() {
  arcade.running = false;
  stopChiptuneBgm();
  if (arcade.rafId) {
    cancelAnimationFrame(arcade.rafId);
    arcade.rafId = null;
  }
}

function getActiveAccentHex() {
  const liver = LIVERS.find(l => l.id === state.selectedLiverId) || LIVERS[0];
  return liver.color;
}

function getHighScoreKey() {
  return `${state.activeGame}_${state.gameDifficulty}`;
}

function updateArcadeHud(extraText) {
  const scorePill = document.getElementById("gameScorePill");
  const bestPill = document.getElementById("gameBestPill");
  const extraPill = document.getElementById("gameExtraPill");
  const best = state.highScores[getHighScoreKey()] || 0;

  if (scorePill) scorePill.textContent = `Score: ${arcade.score}`;
  if (bestPill) bestPill.textContent = `Best: ${best}`;
  if (extraPill && extraText !== undefined) extraPill.textContent = extraText;
  updateCoinDisplays();
}

function updatePowerupHud(statusList) {
  const pill = document.getElementById("gamePowerupPill");
  if (!pill) return;
  if (!statusList || statusList.length === 0) {
    pill.classList.add("hidden");
  } else {
    pill.textContent = statusList.join(" • ");
    pill.classList.remove("hidden");
  }
}

function saveArcadeHighScore() {
  const key = getHighScoreKey();
  if (arcade.score > (state.highScores[key] || 0)) {
    state.highScores[key] = arcade.score;
    localStorage.setItem("nts_highScores", JSON.stringify(state.highScores));
    return true;
  }
  return false;
}

function selectMiniGame(gameKey) {
  stopArcadeLoop();
  state.activeGame = gameKey;
  const meta = GAME_META[gameKey];

  const titleEl = document.getElementById("gameOverlayTitle");
  const descEl = document.getElementById("gameOverlayDesc");
  const resEl = document.getElementById("gameOverlayResult");
  const hintEl = document.getElementById("gameControlsHint");
  const startBtn = document.getElementById("startGameBtn");
  const overlay = document.getElementById("gameOverlay");

  if (titleEl) titleEl.textContent = meta.title;
  if (descEl) descEl.textContent = meta.desc;
  if (hintEl) hintEl.textContent = meta.hint;
  if (resEl) resEl.classList.add("hidden");
  if (startBtn) startBtn.textContent = "Play Game";
  if (overlay) overlay.classList.remove("hidden");

  arcade.score = 0;
  arcade.particles = [];
  updatePowerupHud([]);
  if (gameKey === "catcher") updateArcadeHud("Lives: 3 • Combo: 1x");
  if (gameKey === "skyhop") updateArcadeHud("Score: 0");
  if (gameKey === "dodge") updateArcadeHud("Shield: Ready");

  drawArcadeIdlePreview();
}

function drawArcadeBackground(ctx, hex, freezeTint = false) {
  ctx.fillStyle = freezeTint ? "#071322" : "#080c15";
  ctx.fillRect(0, 0, 760, 440);

  ctx.strokeStyle = freezeTint ? "rgba(56, 189, 248, 0.16)" : (hex + "1a");
  ctx.lineWidth = 1;
  for (let x = 0; x <= 760; x += 40) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 440);
    ctx.stroke();
  }
  for (let y = 0; y <= 440; y += 40) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(760, y);
    ctx.stroke();
  }
}

function drawOwlPlayer(ctx, x, y, radius, hex, angleRad = 0, options = {}) {
  const sprite = arcade.owlSprite || document.getElementById("owlCanvas");
  ctx.save();
  ctx.translate(x, y);
  if (angleRad !== 0) ctx.rotate(angleRad);

  ctx.beginPath();
  ctx.arc(0, 0, radius + 5, 0, Math.PI * 2);
  ctx.fillStyle = options.fever ? "rgba(251, 191, 36, 0.32)" : (hex + "2a");
  ctx.fill();

  if (options.magnet) {
    ctx.beginPath();
    ctx.arc(0, 0, radius + 16, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(168, 85, 247, 0.7)";
    ctx.setLineDash([6, 5]);
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.setLineDash([]);
  }

  if (sprite && sprite.width > 0) {
    const size = radius * 2.15;
    ctx.drawImage(sprite, -size / 2, -size / 2, size, size);
  } else {
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.fillStyle = hex;
    ctx.fill();
  }

  // Equipped Hat / Headwear
  drawOwlAccessory(ctx, 0, 0, radius, hex, state.equippedHat);

  if (options.shield) {
    ctx.beginPath();
    ctx.arc(0, 0, radius + 11, 0, Math.PI * 2);
    ctx.strokeStyle = "#10b981";
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = "rgba(16, 185, 129, 0.15)";
    ctx.fill();
  }

  ctx.restore();
}

function addFloatingPopup(x, y, text, color) {
  arcade.popups.push({ x, y, text, color, alpha: 1.0 });
}

function updateAndDrawPopups(ctx, dt) {
  for (let i = arcade.popups.length - 1; i >= 0; i--) {
    const p = arcade.popups[i];
    p.y -= 38 * dt;
    p.alpha -= 1.2 * dt;
    if (p.alpha <= 0) {
      arcade.popups.splice(i, 1);
      continue;
    }
    ctx.save();
    ctx.globalAlpha = Math.max(0, p.alpha);
    ctx.fillStyle = p.color;
    ctx.font = "bold 17px monospace";
    ctx.textAlign = "center";
    ctx.fillText(p.text, p.x, p.y);
    ctx.restore();
  }
}

function drawArcadeIdlePreview() {
  const canvas = document.getElementById("gameCanvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const hex = getActiveAccentHex();
  drawArcadeBackground(ctx, hex);
  drawOwlPlayer(ctx, 380, 220, 38, hex);
}

function startActiveMiniGame() {
  stopArcadeLoop();
  const overlay = document.getElementById("gameOverlay");
  if (overlay) overlay.classList.add("hidden");

  arcade.score = 0;
  arcade.runCoins = 0;
  arcade.popups = [];
  arcade.particles = [];
  arcade.flashAlpha = 0;
  arcade.shakeTimer = 0;
  arcade.pointerActive = false;
  updatePowerupHud([]);

  if (state.activeGame === "catcher") {
    arcade.catcher = {
      x: 380,
      prevX: 380,
      lives: 3,
      combo: 1,
      magnetTimer: 0,
      doubleTimer: 0,
      shield: false,
      items: [],
      spawnTimer: 0.2
    };
    updateArcadeHud("Lives: 3 • Combo: 1x");
  } else if (state.activeGame === "skyhop") {
    arcade.skyhop = {
      y: 210,
      vy: -5.5,
      shrinkTimer: 0,
      shield: false,
      pipes: [],
      stars: [],
      powerups: [],
      spawnTimer: 0.55
    };
    updateArcadeHud("Score: 0");
    playArcadeSfx("flap");
  } else if (state.activeGame === "dodge") {
    arcade.dodge = {
      x: 380,
      y: 220,
      shield: true,
      freezeTimer: 0,
      novaWave: 0,
      elapsed: 0,
      bonus: 0,
      sparks: [],
      pickups: [],
      spawnTimer: 0.25,
      pickupTimer: 3.0
    };
    updateArcadeHud("Shield: Active!");
  }

  arcade.running = true;
  arcade.lastTime = performance.now();
  startChiptuneBgm();
  arcade.rafId = requestAnimationFrame(arcadeTick);
}

function endActiveMiniGame() {
  stopArcadeLoop();
  playArcadeSfx("gameover");
  const isNewBest = saveArcadeHighScore();

  // Award run coins + score conversion coins
  const scoreCoins = Math.max(5, Math.floor(arcade.score / 15));
  const totalEarned = arcade.runCoins + scoreCoins;
  state.coins += totalEarned;
  localStorage.setItem("nts_coins", String(state.coins));

  updateArcadeHud();
  updatePowerupHud([]);

  const diffLabel = DIFFICULTY_CONFIG[state.gameDifficulty].label;
  const best = state.highScores[getHighScoreKey()] || 0;

  const overlay = document.getElementById("gameOverlay");
  const titleEl = document.getElementById("gameOverlayTitle");
  const descEl = document.getElementById("gameOverlayDesc");
  const resEl = document.getElementById("gameOverlayResult");
  const startBtn = document.getElementById("startGameBtn");

  if (titleEl) titleEl.textContent = isNewBest ? `New ${diffLabel} High Score!` : "Game Over!";
  if (descEl) descEl.textContent = `You earned +${totalEarned} Owl Coins! Spend them in the Owl Shop to unlock hats & trails.`;
  if (resEl) {
    resEl.textContent = `Score: ${arcade.score}  |  Best: ${best}  |  +${totalEarned} Coins`;
    resEl.classList.remove("hidden");
  }
  if (startBtn) startBtn.textContent = "Play Again";
  if (overlay) overlay.classList.remove("hidden");
}

function arcadeTick(now) {
  if (!arcade.running) return;
  const dt = Math.min(0.05, (now - arcade.lastTime) / 1000);
  arcade.lastTime = now;

  const canvas = document.getElementById("gameCanvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const hex = getActiveAccentHex();
  const diff = DIFFICULTY_CONFIG[state.gameDifficulty] || DIFFICULTY_CONFIG.normal;

  ctx.save();
  if (arcade.shakeTimer > 0) {
    arcade.shakeTimer = Math.max(0, arcade.shakeTimer - dt);
    const mag = 5 * (arcade.shakeTimer / 0.18);
    ctx.translate((Math.random() - 0.5) * mag * 2, (Math.random() - 0.5) * mag * 2);
  }

  const isFrozen = state.activeGame === "dodge" && arcade.dodge.freezeTimer > 0;
  drawArcadeBackground(ctx, hex, isFrozen);
  updateAndDrawParticles(ctx, dt);

  if (state.activeGame === "catcher") {
    stepCatcherGame(ctx, dt, hex, diff);
  } else if (state.activeGame === "skyhop") {
    stepSkyHopGame(ctx, dt, hex, diff);
  } else if (state.activeGame === "dodge") {
    stepDodgeGame(ctx, dt, hex, diff);
  }

  updateAndDrawPopups(ctx, dt);

  if (arcade.flashAlpha > 0) {
    ctx.fillStyle = arcade.flashColor;
    ctx.globalAlpha = arcade.flashAlpha;
    ctx.fillRect(0, 0, 760, 440);
    arcade.flashAlpha = Math.max(0, arcade.flashAlpha - dt * 1.4);
  }

  ctx.restore();

  if (arcade.running) {
    arcade.rafId = requestAnimationFrame(arcadeTick);
  }
}

/* --- GAME 1: OWL STAR-CATCHER --- */
function stepCatcherGame(ctx, dt, hex, diff) {
  const c = arcade.catcher;
  const speed = 540;

  if (c.magnetTimer > 0) c.magnetTimer = Math.max(0, c.magnetTimer - dt);
  if (c.doubleTimer > 0) c.doubleTimer = Math.max(0, c.doubleTimer - dt);

  const activePwr = [];
  if (c.magnetTimer > 0) activePwr.push(`Magnet: ${c.magnetTimer.toFixed(1)}s`);
  if (c.doubleTimer > 0) activePwr.push(`2x Fever: ${c.doubleTimer.toFixed(1)}s`);
  if (c.shield) activePwr.push("Shield Ready");
  updatePowerupHud(activePwr);

  c.prevX = c.x;
  if (arcade.keys["ArrowLeft"] || arcade.keys["KeyA"]) {
    arcade.pointerActive = false;
    c.x -= speed * dt;
  }
  if (arcade.keys["ArrowRight"] || arcade.keys["KeyD"]) {
    arcade.pointerActive = false;
    c.x += speed * dt;
  }
  if (arcade.pointerActive) {
    c.x += (arcade.pointerX - c.x) * Math.min(1, 18 * dt);
  }
  c.x = Math.max(36, Math.min(724, c.x));

  arcade.trailTimer -= dt;
  if (Math.abs(c.x - c.prevX) > 1.2 && arcade.trailTimer <= 0) {
    spawnTrailParticle(c.x, 396, -(c.x - c.prevX) * 2, -25, hex);
    arcade.trailTimer = 0.04;
  }

  c.spawnTimer -= dt;
  if (c.spawnTimer <= 0) {
    const roll = Math.random();
    let type = "star";
    if (roll < 0.23) type = "cloud";
    else if (roll < 0.28) type = "magnet";
    else if (roll < 0.33) type = "fever";
    else if (roll < 0.36) type = "heart";
    else if (roll < 0.45) type = "crown";
    else if (roll < 0.66) type = "boba";

    const fallSpeed = (195 + Math.min(250, arcade.score * 0.25) + Math.random() * 55) * diff.speedMult;
    c.items.push({
      x: 35 + Math.random() * 690,
      y: -24,
      vy: fallSpeed,
      type
    });
    c.spawnTimer = Math.max(0.24, (0.68 - arcade.score * 0.0003) * diff.spawnMult);
  }

  for (let i = c.items.length - 1; i >= 0; i--) {
    const it = c.items[i];
    it.y += it.vy * dt;

    if (c.magnetTimer > 0 && it.type !== "cloud") {
      const dx = c.x - it.x;
      const dy = 384 - it.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 290 && dist > 1) {
        it.x += (dx / dist) * 440 * dt;
        it.y += (dy / dist) * 240 * dt;
      }
    }

    drawArcadeItem(ctx, it, hex);

    if (Math.hypot(it.x - c.x, it.y - 384) < 43) {
      c.items.splice(i, 1);

      if (it.type === "cloud") {
        if (c.shield) {
          c.shield = false;
          playArcadeSfx("shield");
          triggerArcadeFlash("#10b981", 0.14);
          addFloatingPopup(it.x, 355, "Shield Block!", "#10b981");
        } else {
          c.lives -= 1;
          c.combo = 1;
          playArcadeSfx("hurt");
          triggerArcadeFlash("#ef4444", 0.2);
          addFloatingPopup(it.x, 355, "-1 Life!", "#ef4444");
          updateArcadeHud(`Lives: ${c.lives} • Combo: ${c.combo}x`);
          if (c.lives <= 0) {
            endActiveMiniGame();
            return;
          }
        }
      } else if (it.type === "magnet") {
        c.magnetTimer = 7.5;
        playArcadeSfx("powerup");
        triggerArcadeFlash("#c084fc", 0.1);
        addFloatingPopup(it.x, 355, "Star Magnet!", "#c084fc");
      } else if (it.type === "fever") {
        c.doubleTimer = 8.0;
        playArcadeSfx("powerup");
        triggerArcadeFlash("#fbbf24", 0.1);
        addFloatingPopup(it.x, 355, "2x Points Fever!", "#fbbf24");
      } else if (it.type === "heart") {
        playArcadeSfx("powerup");
        triggerArcadeFlash("#10b981", 0.1);
        if (c.lives < 5) {
          c.lives += 1;
          addFloatingPopup(it.x, 355, "+1 Heart!", "#10b981");
        } else {
          c.shield = true;
          addFloatingPopup(it.x, 355, "Bonus Shield!", "#10b981");
        }
        updateArcadeHud(`Lives: ${c.lives} • Combo: ${c.combo}x`);
      } else {
        const basePts = it.type === "crown" ? 50 : it.type === "boba" ? 25 : 10;
        const feverMult = c.doubleTimer > 0 ? 2 : 1;
        const gained = basePts * c.combo * diff.scoreMult * feverMult;
        arcade.score += gained;
        if (it.type === "crown") arcade.runCoins += 3;
        else if (it.type === "boba") arcade.runCoins += 1;

        c.combo = Math.min(8, c.combo + (it.type === "crown" ? 2 : 1));
        playArcadeSfx("catch", c.combo);
        addFloatingPopup(it.x, 355, `+${gained}`, c.doubleTimer > 0 ? "#f472b6" : "#fbbf24");
        updateArcadeHud(`Lives: ${c.lives} • Combo: ${c.combo}x`);
      }
      continue;
    }

    if (it.y > 465) {
      c.items.splice(i, 1);
    }
  }

  drawOwlPlayer(ctx, c.x, 384, 30, hex, 0, {
    magnet: c.magnetTimer > 0,
    fever: c.doubleTimer > 0,
    shield: c.shield
  });
}

/* --- GAME 2: OWL SKY-HOP --- */
function flapSkyHopOwl() {
  if (state.activeGame !== "skyhop" || !arcade.running) return;
  arcade.skyhop.vy = -7.3;
  playArcadeSfx("flap");
  const hex = getActiveAccentHex();
  for (let i = 0; i < 4; i++) {
    spawnTrailParticle(150, arcade.skyhop.y + 8, -110 - Math.random() * 60, (Math.random() - 0.5) * 90, hex);
  }
}

function stepSkyHopGame(ctx, dt, hex, diff) {
  const s = arcade.skyhop;
  const pipeSpeed = (240 + Math.min(125, arcade.score * 2.5)) * diff.speedMult;
  const gapHeight = state.gameDifficulty === "chill" ? 164 : (state.gameDifficulty === "chaos" ? 138 : 150);

  if (s.shrinkTimer > 0) s.shrinkTimer = Math.max(0, s.shrinkTimer - dt);

  const activePwr = [];
  if (s.shrinkTimer > 0) activePwr.push(`Mini-Owl: ${s.shrinkTimer.toFixed(1)}s`);
  if (s.shield) activePwr.push("Bubble Shield Ready");
  updatePowerupHud(activePwr);

  s.vy += 21.5 * dt;
  s.y += s.vy * 60 * dt;

  arcade.trailTimer -= dt;
  if (arcade.trailTimer <= 0) {
    spawnTrailParticle(148, s.y, -pipeSpeed * 0.5, (Math.random() - 0.5) * 30, hex);
    arcade.trailTimer = 0.045;
  }

  s.spawnTimer -= dt;
  if (s.spawnTimer <= 0) {
    const gapY = 72 + Math.random() * (440 - 144 - gapHeight);
    s.pipes.push({ x: 790, gapY, gapH: gapHeight, passed: false });

    const roll = Math.random();
    if (roll < 0.16) {
      s.powerups.push({ x: 820, y: gapY + gapHeight / 2, type: "shrink" });
    } else if (roll < 0.30) {
      s.powerups.push({ x: 820, y: gapY + gapHeight / 2, type: "shield" });
    } else if (roll < 0.42) {
      s.powerups.push({ x: 820, y: gapY + gapHeight / 2, type: "starrush" });
    } else if (roll < 0.78) {
      s.stars.push({ x: 820, y: gapY + gapHeight / 2 });
    }
    s.spawnTimer = 1.65 * diff.spawnMult;
  }

  const owlRadius = s.shrinkTimer > 0 ? 17 : 25;
  const hitRadius = s.shrinkTimer > 0 ? 13 : 19;

  for (let i = s.pipes.length - 1; i >= 0; i--) {
    const p = s.pipes[i];
    p.x -= pipeSpeed * dt;

    ctx.fillStyle = hex + "33";
    ctx.strokeStyle = hex;
    ctx.lineWidth = 2.5;

    ctx.fillRect(p.x, 0, 58, p.gapY);
    ctx.strokeRect(p.x, 0, 58, p.gapY);

    const botY = p.gapY + p.gapH;
    ctx.fillRect(p.x, botY, 58, 440 - botY);
    ctx.strokeRect(p.x, botY, 58, 440 - botY);

    if (!p.passed && p.x + 58 < 165) {
      p.passed = true;
      arcade.score += 1 * diff.scoreMult;
      arcade.runCoins += 1;
      playArcadeSfx("score");
      updateArcadeHud(`Score: ${arcade.score}`);
    }

    const withinX = 165 + hitRadius > p.x && 165 - hitRadius < p.x + 58;
    const hitPipe = withinX && (s.y - hitRadius < p.gapY || s.y + hitRadius > botY);
    if (hitPipe) {
      if (s.shield) {
        s.shield = false;
        s.y = p.gapY + p.gapH / 2;
        s.vy = -4.5;
        p.passed = true;
        s.pipes.splice(i, 1);
        playArcadeSfx("shield");
        triggerArcadeFlash("#10b981", 0.16);
        addFloatingPopup(165, s.y - 25, "Bubble Saved!", "#10b981");
        continue;
      } else {
        playArcadeSfx("hurt");
        triggerArcadeFlash("#ef4444", 0.22);
        endActiveMiniGame();
        return;
      }
    }

    if (p.x < -70) s.pipes.splice(i, 1);
  }

  for (let i = s.powerups.length - 1; i >= 0; i--) {
    const pw = s.powerups[i];
    pw.x -= pipeSpeed * dt;
    drawArcadeItem(ctx, pw, hex);

    if (Math.hypot(pw.x - 165, pw.y - s.y) < owlRadius + 16) {
      s.powerups.splice(i, 1);
      playArcadeSfx("powerup");
      triggerArcadeFlash(hex, 0.1);
      if (pw.type === "shrink") {
        s.shrinkTimer = 8.5;
        addFloatingPopup(165, s.y - 28, "Mini-Owl!", "#38bdf8");
      } else if (pw.type === "shield") {
        s.shield = true;
        addFloatingPopup(165, s.y - 28, "Bubble Shield!", "#10b981");
      } else if (pw.type === "starrush") {
        addFloatingPopup(165, s.y - 28, "Star Rush!", "#fbbf24");
        for (let k = 1; k <= 4; k++) {
          s.stars.push({ x: 165 + k * 55, y: Math.max(60, Math.min(380, s.y - k * 14)) });
        }
      }
    } else if (pw.x < -30) {
      s.powerups.splice(i, 1);
    }
  }

  for (let i = s.stars.length - 1; i >= 0; i--) {
    const st = s.stars[i];
    st.x -= pipeSpeed * dt;
    drawArcadeItem(ctx, { x: st.x, y: st.y, type: "star" }, hex);
    if (Math.hypot(st.x - 165, st.y - s.y) < owlRadius + 14) {
      s.stars.splice(i, 1);
      const pts = 2 * diff.scoreMult;
      arcade.score += pts;
      arcade.runCoins += 2;
      playArcadeSfx("catch", 3);
      addFloatingPopup(165, s.y - 28, `+${pts} Star!`, "#fbbf24");
      updateArcadeHud(`Score: ${arcade.score}`);
    } else if (st.x < -30) {
      s.stars.splice(i, 1);
    }
  }

  if (s.y > 418 || s.y < 22) {
    if (s.shield) {
      s.shield = false;
      s.y = 220;
      s.vy = -5.5;
      playArcadeSfx("shield");
      triggerArcadeFlash("#10b981", 0.16);
      addFloatingPopup(165, 200, "Bubble Bounce!", "#10b981");
    } else {
      playArcadeSfx("hurt");
      triggerArcadeFlash("#ef4444", 0.22);
      endActiveMiniGame();
      return;
    }
  }

  const tilt = Math.max(-0.45, Math.min(0.55, s.vy * 0.055));
  drawOwlPlayer(ctx, 165, s.y, owlRadius, hex, tilt, { shield: s.shield });
}

/* --- GAME 3: OWL SPARK-DODGE --- */
function stepDodgeGame(ctx, dt, hex, diff) {
  const d = arcade.dodge;
  const moveSpeed = 370;

  if (d.freezeTimer > 0) d.freezeTimer = Math.max(0, d.freezeTimer - dt);
  if (d.novaWave > 0) d.novaWave = Math.max(0, d.novaWave - dt * 2.4);

  const activePwr = [];
  if (d.freezeTimer > 0) activePwr.push(`Chrono Freeze: ${d.freezeTimer.toFixed(1)}s`);
  if (d.shield) activePwr.push("Shield Active");
  updatePowerupHud(activePwr);

  const prevX = d.x;
  const prevY = d.y;

  let vx = 0;
  let vy = 0;
  if (arcade.keys["ArrowLeft"] || arcade.keys["KeyA"]) vx -= 1;
  if (arcade.keys["ArrowRight"] || arcade.keys["KeyD"]) vx += 1;
  if (arcade.keys["ArrowUp"] || arcade.keys["KeyW"]) vy -= 1;
  if (arcade.keys["ArrowDown"] || arcade.keys["KeyS"]) vy += 1;

  if (vx !== 0 || vy !== 0) {
    arcade.pointerActive = false;
    const len = Math.hypot(vx, vy);
    d.x += (vx / len) * moveSpeed * dt;
    d.y += (vy / len) * moveSpeed * dt;
  } else if (arcade.pointerActive) {
    d.x += (arcade.pointerX - d.x) * Math.min(1, 14 * dt);
    d.y += (arcade.pointerY - d.y) * Math.min(1, 14 * dt);
  }

  d.x = Math.max(28, Math.min(732, d.x));
  d.y = Math.max(28, Math.min(412, d.y));

  arcade.trailTimer -= dt;
  if (Math.hypot(d.x - prevX, d.y - prevY) > 1.2 && arcade.trailTimer <= 0) {
    spawnTrailParticle(d.x, d.y, -(d.x - prevX) * 2, -(d.y - prevY) * 2, hex);
    arcade.trailTimer = 0.045;
  }

  d.elapsed += dt;
  arcade.score = (Math.floor(d.elapsed) + d.bonus) * diff.scoreMult;
  updateArcadeHud(`Shield: ${d.shield ? "Active!" : "None"}`);

  if (d.novaWave > 0) {
    const waveRadius = (1 - d.novaWave) * 320;
    ctx.save();
    ctx.beginPath();
    ctx.arc(d.x, d.y, waveRadius, 0, Math.PI * 2);
    ctx.strokeStyle = hex;
    ctx.lineWidth = 6 * d.novaWave;
    ctx.stroke();
    ctx.restore();
  }

  d.spawnTimer -= dt;
  const maxSparks = state.gameDifficulty === "chaos" ? 20 : 15;
  if (d.spawnTimer <= 0 && d.sparks.length < maxSparks) {
    const side = Math.floor(Math.random() * 4);
    let sx = 0, sy = 0;
    if (side === 0) { sx = Math.random() * 760; sy = 10; }
    else if (side === 1) { sx = 750; sy = Math.random() * 440; }
    else if (side === 2) { sx = Math.random() * 760; sy = 430; }
    else { sx = 10; sy = Math.random() * 440; }

    const angle = Math.atan2(d.y - sy, d.x - sx) + (Math.random() - 0.5) * 0.7;
    const spd = (160 + Math.min(155, d.elapsed * 3.2)) * diff.speedMult;
    d.sparks.push({
      x: sx,
      y: sy,
      vx: Math.cos(angle) * spd,
      vy: Math.sin(angle) * spd,
      life: 9.5
    });
    d.spawnTimer = Math.max(0.55, (1.5 - d.elapsed * 0.02) * diff.spawnMult);
  }

  d.pickupTimer -= dt;
  if (d.pickupTimer <= 0 && d.pickups.length < 3) {
    const roll = Math.random();
    let pType = "star";
    if (!d.shield && roll < 0.35) pType = "shield";
    else if (roll < 0.58) pType = "freeze";
    else if (roll < 0.78) pType = "nova";

    d.pickups.push({
      x: 60 + Math.random() * 640,
      y: 60 + Math.random() * 320,
      type: pType
    });
    d.pickupTimer = 3.8;
  }

  for (let i = d.pickups.length - 1; i >= 0; i--) {
    const pk = d.pickups[i];
    drawArcadeItem(ctx, pk, hex);

    if (Math.hypot(pk.x - d.x, pk.y - d.y) < 38) {
      d.pickups.splice(i, 1);
      if (pk.type === "shield") {
        d.shield = true;
        playArcadeSfx("powerup");
        triggerArcadeFlash("#10b981", 0.08);
        addFloatingPopup(d.x, d.y - 28, "Shield Ready!", "#10b981");
      } else if (pk.type === "freeze") {
        d.freezeTimer = 5.5;
        playArcadeSfx("powerup");
        triggerArcadeFlash("#38bdf8", 0.12);
        addFloatingPopup(d.x, d.y - 28, "Chrono Freeze!", "#38bdf8");
      } else if (pk.type === "nova") {
        d.novaWave = 1.0;
        playArcadeSfx("nova");
        triggerArcadeFlash(hex, 0.2);
        let cleared = 0;
        for (let k = d.sparks.length - 1; k >= 0; k--) {
          if (Math.hypot(d.sparks[k].x - d.x, d.sparks[k].y - d.y) < 280) {
            d.sparks.splice(k, 1);
            cleared++;
          }
        }
        const novaPts = cleared * 3;
        d.bonus += novaPts;
        arcade.runCoins += cleared;
        addFloatingPopup(d.x, d.y - 28, `Nova Blast! +${novaPts * diff.scoreMult}`, hex);
      } else {
        d.bonus += 5;
        arcade.runCoins += 2;
        playArcadeSfx("catch", 2);
        addFloatingPopup(d.x, d.y - 28, `+${5 * diff.scoreMult} Pts!`, "#fbbf24");
      }
    }
  }

  const sparkTimeScale = d.freezeTimer > 0 ? 0.35 : 1.0;
  for (let i = d.sparks.length - 1; i >= 0; i--) {
    const sp = d.sparks[i];
    sp.x += sp.vx * sparkTimeScale * dt;
    sp.y += sp.vy * sparkTimeScale * dt;
    sp.life -= dt;

    if (sp.x < 10 || sp.x > 750) sp.vx *= -1;
    if (sp.y < 10 || sp.y > 430) sp.vy *= -1;

    ctx.beginPath();
    ctx.arc(sp.x, sp.y, 9, 0, Math.PI * 2);
    ctx.fillStyle = d.freezeTimer > 0 ? "#38bdf8" : "#ef4444";
    ctx.fill();
    ctx.beginPath();
    ctx.arc(sp.x, sp.y, 4, 0, Math.PI * 2);
    ctx.fillStyle = d.freezeTimer > 0 ? "#e0f2fe" : "#fef08a";
    ctx.fill();

    if (Math.hypot(sp.x - d.x, sp.y - d.y) < 28) {
      if (d.shield) {
        d.shield = false;
        d.sparks.splice(i, 1);
        playArcadeSfx("shield");
        triggerArcadeFlash("#10b981", 0.16);
        addFloatingPopup(d.x, d.y - 28, "Shield Block!", "#10b981");
        continue;
      } else {
        playArcadeSfx("hurt");
        triggerArcadeFlash("#ef4444", 0.22);
        endActiveMiniGame();
        return;
      }
    }

    if (sp.life <= 0) {
      d.sparks.splice(i, 1);
    }
  }

  drawOwlPlayer(ctx, d.x, d.y, 24, hex, 0, { shield: d.shield });
}

/* --- SHARED ARCADE ITEM & POWER-UP RENDERER --- */
function drawArcadeItem(ctx, it, hex) {
  ctx.save();
  ctx.translate(it.x, it.y);

  if (it.type === "star") {
    ctx.fillStyle = "#fbbf24";
    ctx.beginPath();
    for (let s = 0; s < 5; s++) {
      const a1 = (s * 72 - 90) * Math.PI / 180;
      const a2 = (s * 72 - 54) * Math.PI / 180;
      ctx.lineTo(Math.cos(a1) * 16, Math.sin(a1) * 16);
      ctx.lineTo(Math.cos(a2) * 7, Math.sin(a2) * 7);
    }
    ctx.closePath();
    ctx.fill();
  } else if (it.type === "boba") {
    ctx.fillStyle = hex;
    ctx.fillRect(-10, -10, 20, 22);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(-12, -13, 24, 4);
    ctx.fillRect(2, -21, 4, 9);
    ctx.fillStyle = "#0f172a";
    ctx.beginPath();
    ctx.arc(-4, 6, 2.5, 0, Math.PI * 2);
    ctx.arc(4, 6, 2.5, 0, Math.PI * 2);
    ctx.arc(0, 1, 2.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (it.type === "crown") {
    ctx.fillStyle = "#facc15";
    ctx.beginPath();
    ctx.moveTo(-15, 10);
    ctx.lineTo(-15, -8);
    ctx.lineTo(-6, 1);
    ctx.lineTo(0, -12);
    ctx.lineTo(6, 1);
    ctx.lineTo(15, -8);
    ctx.lineTo(15, 10);
    ctx.closePath();
    ctx.fill();
  } else if (it.type === "cloud") {
    ctx.fillStyle = "#475569";
    ctx.strokeStyle = "#ef4444";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(-9, 2, 11, 0, Math.PI * 2);
    ctx.arc(9, 2, 11, 0, Math.PI * 2);
    ctx.arc(0, -5, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    const styles = {
      magnet: { bg: "rgba(168, 85, 247, 0.28)", stroke: "#c084fc", label: "M" },
      fever: { bg: "rgba(244, 114, 182, 0.28)", stroke: "#f472b6", label: "2X" },
      heart: { bg: "rgba(16, 185, 129, 0.28)", stroke: "#10b981", label: "+1" },
      shield: { bg: "rgba(16, 185, 129, 0.28)", stroke: "#10b981", label: "S" },
      shrink: { bg: "rgba(56, 189, 248, 0.28)", stroke: "#38bdf8", label: "MINI" },
      starrush: { bg: "rgba(251, 191, 36, 0.28)", stroke: "#fbbf24", label: "RUSH" },
      freeze: { bg: "rgba(56, 189, 248, 0.28)", stroke: "#38bdf8", label: "ICE" },
      nova: { bg: hex + "44", stroke: hex, label: "NOVA" }
    };
    const st = styles[it.type] || { bg: "rgba(255,255,255,0.2)", stroke: "#ffffff", label: "!" };

    ctx.beginPath();
    ctx.arc(0, 0, 16, 0, Math.PI * 2);
    ctx.fillStyle = st.bg;
    ctx.fill();
    ctx.strokeStyle = st.stroke;
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 10px monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(st.label, 0, 1);
  }

  ctx.restore();
}

function initArcadeControls() {
  const canvas = document.getElementById("gameCanvas");
  const startBtn = document.getElementById("startGameBtn");
  const restartBtn = document.getElementById("restartGameBtn");

  if (startBtn) startBtn.addEventListener("click", startActiveMiniGame);
  if (restartBtn) restartBtn.addEventListener("click", startActiveMiniGame);

  const updatePointerCoords = (clientX, clientY) => {
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    arcade.pointerX = ((clientX - rect.left) / rect.width) * 760;
    arcade.pointerY = ((clientY - rect.top) / rect.height) * 440;
    arcade.pointerActive = true;
  };

  if (canvas) {
    canvas.addEventListener("mousemove", e => {
      updatePointerCoords(e.clientX, e.clientY);
    });

    canvas.addEventListener("mousedown", e => {
      updatePointerCoords(e.clientX, e.clientY);
      if (state.activeGame === "skyhop") flapSkyHopOwl();
    });

    canvas.addEventListener("touchstart", e => {
      if (e.touches.length > 0) {
        updatePointerCoords(e.touches[0].clientX, e.touches[0].clientY);
        if (state.activeGame === "skyhop") flapSkyHopOwl();
      }
    }, { passive: true });

    canvas.addEventListener("touchmove", e => {
      if (e.touches.length > 0) {
        updatePointerCoords(e.touches[0].clientX, e.touches[0].clientY);
      }
    }, { passive: true });
  }

  window.addEventListener("keydown", e => {
    if (state.activeMode !== "games") return;
    const tag = document.activeElement ? document.activeElement.tagName : "";
    if (tag === "INPUT" || tag === "SELECT") return;

    const shopOpen = document.getElementById("shopModal") && !document.getElementById("shopModal").classList.contains("hidden");
    if (shopOpen) return;

    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code)) {
      e.preventDefault();
    }

    arcade.keys[e.code] = true;

    if (e.code === "Space" || e.code === "ArrowUp" || e.code === "KeyW") {
      if (!arcade.running) {
        startActiveMiniGame();
      } else if (state.activeGame === "skyhop") {
        flapSkyHopOwl();
      }
    }
  });

  window.addEventListener("keyup", e => {
    arcade.keys[e.code] = false;
  });
}

init();