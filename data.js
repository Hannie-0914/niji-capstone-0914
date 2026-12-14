// 24-Hour UTC Audience Weights (0–23 UTC) grounded in your Stream_Log dataset
const UTC_WEIGHTS = [
  94.3, 90.9, 90.9, 93.6, 90.9, 90.9,
  90.9, 90.9, 86.0, 100.0, 90.9, 94.3,
  91.5, 92.0, 95.0, 93.0, 91.5, 88.0,
  85.5, 84.0, 86.5, 89.0, 91.5, 93.0
];

// All 28 Active NIJISANJI EN Livers with Signature Hex Colors & Home Time Zones
const LIVERS = [
  { id: "elira", name: "Elira Pendora", wave: "LazuLight", color: "#95C8D8", offset: -5, tzLabel: "EST (UTC-5)", sleepStart: 2 },
  { id: "finana", name: "Finana Ryugu", wave: "LazuLight", color: "#79CFB8", offset: -8, tzLabel: "PST (UTC-8)", sleepStart: 2 },
  { id: "petra", name: "Petra Gurin", wave: "OBSYDIA", color: "#FFAE42", offset: 9, tzLabel: "JST (UTC+9)", sleepStart: 3 },
  { id: "enna", name: "Enna Alouette", wave: "Ethyria", color: "#858ED1", offset: -5, tzLabel: "EST (UTC-5)", sleepStart: 2 },
  { id: "millie", name: "Millie Parfait", wave: "Ethyria", color: "#FEBC87", offset: -5, tzLabel: "EST (UTC-5)", sleepStart: 2 },
  { id: "luca", name: "Luca Kaneshiro", wave: "Luxiem", color: "#D4AF37", offset: 11, tzLabel: "AEDT (UTC+11)", sleepStart: 2 },
  { id: "shu", name: "Shu Yamino", wave: "Luxiem", color: "#A660A7", offset: -5, tzLabel: "EST (UTC-5)", sleepStart: 1 },
  { id: "vox", name: "Vox Akuma", wave: "Luxiem", color: "#960018", offset: 0, tzLabel: "GMT (UTC+0)", sleepStart: 2 },
  { id: "alban", name: "Alban Knox", wave: "Noctyx", color: "#FF5F00", offset: 9, tzLabel: "JST (UTC+9)", sleepStart: 3 },
  { id: "sonny", name: "Sonny Brisko", wave: "Noctyx", color: "#FFF321", offset: 11, tzLabel: "AEDT (UTC+11)", sleepStart: 2 },
  { id: "uki", name: "Uki Violeta", wave: "Noctyx", color: "#B600FF", offset: -8, tzLabel: "PST (UTC-8)", sleepStart: 2 },
  { id: "aia", name: "Aia Amare", wave: "ILUNA", color: "#FFFEF7", offset: -5, tzLabel: "EST (UTC-5)", sleepStart: 1 },
  { id: "maria", name: "Maria Marionette", wave: "ILUNA", color: "#E55A9B", offset: 11, tzLabel: "AEDT (UTC+11)", sleepStart: 2 },
  { id: "ren", name: "Ren Zotto", wave: "ILUNA", color: "#429B76", offset: 11, tzLabel: "AEDT (UTC+11)", sleepStart: 2 },
  { id: "scarle", name: "Scarle Yonaguni", wave: "ILUNA", color: "#E60012", offset: -8, tzLabel: "PST (UTC-8)", sleepStart: 3 },
  { id: "doppio", name: "Doppio Dropscythe", wave: "XSOLEIL", color: "#A50082", offset: -5, tzLabel: "EST (UTC-5)", sleepStart: 2 },
  { id: "meloco", name: "Meloco Kyoran", wave: "XSOLEIL", color: "#A09BD8", offset: 9, tzLabel: "JST (UTC+9)", sleepStart: 3 },
  { id: "ver", name: "Ver Vermillion", wave: "XSOLEIL", color: "#D5345E", offset: -5, tzLabel: "EST (UTC-5)", sleepStart: 1 },
  { id: "vantacrow", name: "Vantacrow Bringer", wave: "Krisis", color: "#8728E1", offset: -5, tzLabel: "EST (UTC-5)", sleepStart: 2 },
  { id: "vezalius", name: "Vezalius Bandage", wave: "Krisis", color: "#C34196", offset: 1, tzLabel: "CET (UTC+1)", sleepStart: 2 },
  { id: "wilson", name: "Yu Q. Wilson", wave: "Krisis", color: "#F5EB28", offset: -5, tzLabel: "EST (UTC-5)", sleepStart: 2 },
  { id: "claude", name: "Claude Clawmark", wave: "TTT", color: "#7D3CAF", offset: -5, tzLabel: "EST (UTC-5)", sleepStart: 2 },
  { id: "klara", name: "Klara Charmwood", wave: "Denauth", color: "#DFCDBF", offset: 0, tzLabel: "GMT (UTC+0)", sleepStart: 1 },
  { id: "ryoma", name: "Ryoma Barrenwort", wave: "Denauth", color: "#952D22", offset: -8, tzLabel: "PST (UTC-8)", sleepStart: 2 },
  { id: "freodore", name: "Freodore", wave: "BY THE BEAT", color: "#AA0037", offset: -5, tzLabel: "EST (UTC-5)", sleepStart: 2 },
  { id: "kaelix", name: "Kaelix Debonair", wave: "BY THE BEAT", color: "#CDCD00", offset: -5, tzLabel: "EST (UTC-5)", sleepStart: 2 },
  { id: "seible", name: "Seible", wave: "BY THE BEAT", color: "#0A44AA", offset: -8, tzLabel: "PST (UTC-8)", sleepStart: 2 },
  { id: "zeal", name: "Zeal Ginjoka", wave: "BY THE BEAT", color: "#007328", offset: -5, tzLabel: "EST (UTC-5)", sleepStart: 2 }
];