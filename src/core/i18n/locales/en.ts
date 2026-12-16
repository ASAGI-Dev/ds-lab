/**
 * Source-of-truth English dictionary for DS-Lab.
 * Every other locale file (e.g. id.ts, ja.ts) is typed against `TranslationDictionary`,
 * so TypeScript guarantees zero missing or mistyped translation keys!
 */
export const en = {
  // Brand & Header
  "brand.subtitle": "ASAGI-Dev · Open-Source CS Lab",
  "header.soundOn": "Sound: On (click to mute)",
  "header.soundOff": "Sound: Off (click to unmute)",
  "header.shortcutsTitle":
    "Keyboard shortcuts: Space to play/pause, Left/Right to step, Shift+Arrow to jump operations",
  "header.languageLabel": "Language",

  // Navigation Tabs
  "nav.bst-avl": "BST / AVL",
  "nav.lru-cache": "LRU Cache",
  "nav.binary-heap": "Heap / PQ",
  "nav.trie": "Trie",
  "nav.union-find": "Disjoint Set",
  "nav.sorting": "Sorting",
  "nav.race-mode": "Race Mode",

  // Player & Execution Transcript
  "player.prevOp": "Previous operation (Shift + ←)",
  "player.stepBack": "Step back (←)",
  "player.play": "Play (Space)",
  "player.pause": "Pause (Space)",
  "player.stepForward": "Step forward (→)",
  "player.nextOp": "Next operation (Shift + →)",
  "player.transcript": "Transcript",
  "player.toggleTranscript": "Toggle step-by-step execution transcript",

  "transcript.title": "Execution Transcript",
  "transcript.stepSummary": "Step {current} / {total} · click to jump",
  "transcript.initialState": "Initial State",
  "transcript.stepSingular": "step",
  "transcript.stepPlural": "steps",
  "transcript.dock": "Dock into main page layout",
  "transcript.float": "Switch to floating overlay",

  // Viewport Controls
  "viewport.hint": "Drag · Ctrl+Wheel",
  "viewport.fit": "Fit",

  // Footer & Lab Notebook
  "footer.whyBuilt": "Why we built this module",
  "footer.suggestedExperiment": "Suggested Experiment",
  "footer.colophon": "ASAGI-Dev Open-Source Learning Studio",
  "footer.free": "100% Free & Ad-Free",
  "footer.feedback": "Suggest an Idea / Feedback",

  // Common Lab Controls
  "controls.algorithm": "Algorithm",
  "controls.datasetActions": "Dataset Actions",
  "controls.newRandom": "New Random",
  "controls.replay": "Replay",
  "controls.guidedPresets": "Guided Presets",
  "controls.sessionHistory": "Session History",
  "controls.clear": "Clear",
} as const;

export type TranslationKey = keyof typeof en;
export type TranslationDictionary = Record<TranslationKey, string>;
