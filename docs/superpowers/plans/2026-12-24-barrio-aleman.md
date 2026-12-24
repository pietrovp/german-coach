# Barrio Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** An installable phone web app that teaches spoken German for daily life in Munich, bridging from Spanish, Italian and English, with on-device pronunciation feedback and guided conversations.

**Architecture:** Static React app, no server. A Web Worker runs the ZIPA phoneme model on recorded audio; pure TypeScript modules turn its output into word feedback and pick which expected phrase was said. Content lives in typed data files; a build tool renders every German line to audio and phonemes ahead of time.

**Tech Stack:** TypeScript, React 19, Vite 8, vite-plugin-pwa 2, onnxruntime-web 1.31, Vitest, Playwright; Python 3 with piper-tts only for generating audio.

**Spec:** docs/superpowers/specs/2026-12-24-barrio-aleman-design.md

**Execution:** native, in one session. The user approved the whole build and is away, so the phone test (spec step 1) ships as a page at `#/prueba` and the remaining work continues.

## Global Constraints

- Voice never leaves the phone. No analytics, no accounts, no paid service, no browser speech recognition.
- Interface in Spanish (tú); taught German is standard German. No percentages for pronunciation: only `clara`, `casi`, `repite`.
- Model: `anyspeech/zipa-small-crctc-500k` at revision `dfe87c97662606fa6db90ad06f627d4363314744`, file `model.int8.onnx`, 70677672 bytes, CC BY 4.0.
- Features: 80-bin Kaldi fbank, 16 kHz, 25/10 ms, povey window, preemphasis 0.97, low 20 Hz, high 7600 Hz, `snip_edges=False`, no dither, samples in [-1, 1].
- Voices: Thorsten and Kerstin (CC0), Karlsson and Eva K (M-AILABS, attribution). MLS was in the spec but produces unintelligible audio; Pavoque is non-commercial. Neither is used.
- Rolled and uvular r are both correct. Vowel length is never scored.
- A sound is corrected only if calibration flags at most 10 % of correct native clips and catches at least 70 % of synthetic errors.
- Review intervals 1, 2, 4, 8, 16, 30 days; at most 10 a day; a failure returns to the first interval.
- At most two corrections after a conversation. Target phone: iPhone 16 Pro, Safari and Home Screen.

## Review Focus

- Silence, noise or a tap too short to contain speech: ask to repeat, never score as an error (Task 2).
- A right answer with harmless differences ("Einen Kaffee, bitte" vs "Einen Kaffee bitte", dropped "ich"): accepted (Task 2, Task 4).
- Leaving a mission halfway or reloading mid-conversation: completed steps are kept (Task 5).
- Model download interrupted or truncated: retry works and no broken file is cached (Task 3).
- Corrupt or foreign backup file on import: rejected, current progress untouched (Task 5).

## Files

| Path | Responsibility |
|---|---|
| `src/speech/fbank.ts`, `ctc.ts`, `phones.ts`, `score.ts`, `sounds.ts` | Pure maths: features, decoding, comparing, feedback |
| `src/speech/asr.worker.ts`, `asr.ts`, `modelStore.ts`, `recorder.ts` | Model loading, caching, inference, microphone |
| `src/content/types.ts`, `zones/{park,treppe,buero}.ts`, `rescue.ts`, `index.ts`, `validate.ts` | Lessons and their rules |
| `src/content/generated/phones.json`, `public/audio/*.mp3` | Generated, committed |
| `src/game/srs.ts`, `progress.ts`, `storage.ts` | Review schedule, state, persistence |
| `src/ui/*` | Screens |
| `tools/export-lines.ts`, `tools/generate_audio.py`, `tools/calibrate.py` | Build-time tools |

### Task 1: Scaffold and features matching the reference

**Interfaces — Produces:** `fbank(samples: Float32Array): { data: Float32Array; frames: number }` (row-major frames × 80).

- [ ] Scaffold Vite, React, TypeScript, Vitest; scripts `dev`, `build`, `test`, `typecheck`, `content`, `e2e`.
- [ ] Commit a fixture `tests/fixtures/fbank.json` made with lhotse from one 1 s clip; test: max absolute difference < 0.02 and equal frame count.
- [ ] Implement `fbank`; test passes; commit.

### Task 2: Understanding what was said

**Interfaces — Produces:**
- `greedy(logProbs: Float32Array, frames: number, vocab: string[]): string[]`; `ctcLogLik(logProbs, frames, vocabSize, ids: number[]): number`
- `type PhoneWord = { w: string; p: string[] }`
- `scorePhrase(heard: string[], target: PhoneWord[]): { cost: number; words: { w: string; level: 'clara'|'casi'|'repite' }[] }`
- `matchTurn(heard: string[], options: PhoneWord[][]): { index: number; cost: number } | null`
- `findSoundIssues(out: AsrOutput, target: PhoneWord[]): SoundIssue[]`; `isSpeech(samples, heard): boolean`

- [ ] Tests, on real decoder output strings from the Piper trials: exact phrase → all `clara`; `ʀ/r/ɾ/ʁ` equal; length marks ignored; a different phrase → `matchTurn` returns null; missing word → that word `repite`; empty output → `isSpeech` false.
- [ ] Implement with weighted edit alignment, near sounds costing less than unrelated ones; sound issues by comparing the CTC likelihood of the target with one sound replaced by its typical Spanish/Italian error.
- [ ] `tools/calibrate.py`: native clips (FLEURS German) and Piper clips with substituted sounds; writes `docs/calibracion.md` and the enabled sounds in `src/speech/calibration.json`. Commit.

### Task 3: Speech on the phone

**Interfaces — Produces:** `asr.load(onProgress: (0..1) => void): Promise<void>`, `asr.recognize(samples): Promise<AsrOutput>` with `AsrOutput = { logProbs: Float32Array; frames: number; heard: string[] }`; `record(): Promise<Recording>`, `Recording.stop(): Promise<Float32Array>` at 16 kHz.

- [ ] Tests: truncated download rejected and not cached; second load uses the cache; resampling 48 kHz to 16 kHz keeps a 440 Hz tone.
- [ ] Implement: single-threaded WASM in a worker; microphone tracks released after each recording so iPhone playback keeps its volume; recording capped at 12 s.
- [ ] Page `#/prueba`: 10 phrases, load time, response time, copyable result. Verify in Chromium with a Piper clip as fake microphone. Commit.

### Task 4: Content

**Interfaces — Produces:** `Zone { id; name; character; missions: Mission[]; final: Conversation; jokes }`, `Mission { id; title; scene; phrases: Phrase[]; builds: Build[]; talk: Conversation }`, `Phrase { id; de; es; bridge?; sounds?; dog?: 'm'|'f' }`, `Build { id; prompt; accept: string[] }`, `Conversation { starts: string[]; nodes: Record<string, TalkNode> }`, `TalkNode { who; de; es; replies?: Reply[] }`, `Reply { intent; accept: string[]; next }`.

- [ ] `validateContent(): string[]` tests: 3 zones, 4 missions each, 10 phrases per mission per dog sex; 3 to 8 accepted forms per reply; every node reachable and reaching an end; every line with audio and phonemes; no two replies of one node confusable by `matchTurn`; two jokes per character.
- [ ] Write the three zones and the rescue phrases. Grammar check with LanguageTool.
- [ ] Generate audio (normal and slow) and phonemes; each clip is checked by the recogniser itself and listed if poorly understood. Commit.

### Task 5: Game state

**Interfaces — Produces:** `Progress` (versioned), `due(progress, now): string[]`, `answer(progress, id, ok, now): Progress`, `completeStep`, `completeTalk`, `exportBackup(progress): string`, `importBackup(text): Progress` (throws on invalid).

- [ ] Tests: intervals exactly 1, 2, 4, 8, 16, 30; failure returns to 1; 40 overdue items give 10; steps survive reload; bad backup throws; zones open in order unless unlocked in settings.
- [ ] Implement on localStorage with `navigator.storage.persist()`. Commit.

### Task 6: Screens

- [ ] Onboarding (dog sex, download, microphone, install hint), neighbourhood map with fog, mission player (Escucha, Puente, Dilo, Constrúyelo, Conversa), final conversation, review, settings (unlock, backup, credits, saved phrases).
- [ ] Fallbacks from the spec table: downloading, model unsupported, microphone denied, noise, offline, "Ahora no puedo hablar".
- [ ] Playwright at iPhone size: full first mission with fake microphone; the same mission by tapping only; model blocked → ear mode. Commit.

### Task 7: Install, offline and delivery

- [ ] Manifest, icons, service worker; test: after first load, app works offline.
- [ ] README in Spanish; whole suite, typecheck and build; self-review of the full diff; push.
