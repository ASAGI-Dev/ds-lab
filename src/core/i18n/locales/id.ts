import type { TranslationDictionary } from "./en";

/**
 * Starter Bahasa Indonesia locale for DS-Lab.
 * Feel free to edit any phrase here — TypeScript enforces that every key from `en.ts` exists!
 */
export const id: TranslationDictionary = {
  // Brand & Header
  "brand.subtitle": "ASAGI-Dev · Lab CS Sumber Terbuka",
  "header.soundOn": "Suara: Aktif (klik untuk bisukan)",
  "header.soundOff": "Suara: Bisu (klik untuk aktifkan)",
  "header.shortcutsTitle":
    "Pintasan keyboard: Spasi untuk putar/jeda, Kiri/Kanan untuk langkah, Shift+Panah untuk lompat operasi",
  "header.languageLabel": "Bahasa",

  // Navigation Tabs
  "nav.bst-avl": "BST / AVL",
  "nav.lru-cache": "Cache LRU",
  "nav.binary-heap": "Heap / PQ",
  "nav.trie": "Trie",
  "nav.union-find": "Disjoint Set",
  "nav.sorting": "Pengurutan",
  "nav.race-mode": "Mode Balap",

  // Player & Execution Transcript
  "player.prevOp": "Operasi sebelumnya (Shift + ←)",
  "player.stepBack": "Mundur 1 langkah (←)",
  "player.play": "Putar (Spasi)",
  "player.pause": "Jeda (Spasi)",
  "player.stepForward": "Maju 1 langkah (→)",
  "player.nextOp": "Operasi berikutnya (Shift + →)",
  "player.transcript": "Transkrip",
  "player.toggleTranscript": "Buka/tutup transkrip eksekusi langkah demi langkah",

  "transcript.title": "Transkrip Eksekusi",
  "transcript.stepSummary": "Langkah {current} / {total} · klik untuk lompat",
  "transcript.initialState": "Keadaan Awal",
  "transcript.stepSingular": "langkah",
  "transcript.stepPlural": "langkah",
  "transcript.dock": "Sematkan ke tata letak utama",
  "transcript.float": "Ubah ke panel mengambang",

  // Viewport Controls
  "viewport.hint": "Geser · Ctrl+Scroll",
  "viewport.fit": "Pas",

  // Footer & Lab Notebook
  "footer.whyBuilt": "Mengapa modul ini dibuat",
  "footer.suggestedExperiment": "Eksperimen yang Disarankan",
  "footer.colophon": "Studio Belajar Sumber Terbuka ASAGI-Dev",
  "footer.free": "100% Gratis & Tanpa Iklan",
  "footer.feedback": "Saran Ide / Masukan",

  // Common Lab Controls
  "controls.algorithm": "Algoritma",
  "controls.datasetActions": "Aksi Data",
  "controls.newRandom": "Acak Baru",
  "controls.replay": "Putar Ulang",
  "controls.guidedPresets": "Preset Terpandu",
  "controls.sessionHistory": "Riwayat Sesi",
  "controls.clear": "Hapus",
};
