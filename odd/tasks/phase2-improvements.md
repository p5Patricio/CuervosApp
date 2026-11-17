# Phase 2: Architectural Normalization, Behavioral Test Suite & Tactical UX Improvements
Objective: Normalize reactive `players` ↔ `tokens` state, add custom play frame editing and drawing undo, and introduce an executable behavioral test suite for `useCuervosStore`.
Branch: fix/current-defects · Delivery: ask-on-risk · Runner: `npm test` + `npm run build`

## Specs
- S1 Store Normalization, Step Editing & Drawing Undo (`src/types/index.ts`, `src/store/useCuervosStore.ts`): Export `resolveCourtTokens(tokens: BoardToken[], players: Player[]): BoardToken[]` to derive `number`, `label`, and `fouls` from `players` by `playerId`; add `updateCurrentSequenceFrame(sequenceId: string, frameIndex: number, frameName?: string)` and `deleteSequenceFrame(sequenceId: string, frameIndex: number)` (when `frames.length > 1`) for full custom play step CRUD; add `undoLastDrawing()` to remove the last tactical arrow without wiping the whole court; enhance `persist` `migrate` to reconcile legacy seed player names while preserving `version: 2`.
- S2 Executable Behavioral Store Test Suite & Test Hygiene (`tests/store_behavioral_audit.cjs`, `package.json`, `package-lock.json`, `tests/`): Create `tests/store_behavioral_audit.cjs` compiling `src/store/useCuervosStore.ts` with `esbuild` and an in-memory `localStorage` shim to test real runtime store behavior (`getSmartPlanB`, `applyPlanBToBoard`, `loadSequenceFrame` token preservation, `createSequence` / `addCurrentFrameToSequence` / `updateCurrentSequenceFrame` / `deleteSequenceFrame`, `toggleAttendance`, `undoLastDrawing`, `importDatabaseJson` validation, and `partialize` exclusion of transient UI flags); wire it into `npm test` in `package.json`; sync `package-lock.json` for `npm ci`; delete obsolete Windows-hardcoded scripts (`tests/test_svg_data_uri.cjs`, `tests/test_svg_fetch.cjs`, `tests/verify_svg.cjs`, `tests/verify_svg_offline.cjs`).
- S3 Tactical Board Reactive Token Derivation & Play/Drawing Controls (`src/components/tactical/TacticalBoard.tsx`, `src/components/tactical/PlaySimulationBar.tsx`): Derive rendered on-court tokens reactively from `players` in `TacticalBoard.tsx` so `dorsal`, `label`, and `fouls` never drift from roster state; wire `updateCurrentSequenceFrame` ("Guardar cambios del paso") and `deleteSequenceFrame` ("Eliminar paso") in `PlaySimulationBar.tsx` for custom sequences; add an "Undo last arrow" (`undoLastDrawing`) control alongside clear drawings in `TacticalBoard.tsx`. Preserve all invariants required by `tests/tactical_simulation_audit.cjs` and `tests/adversarial_m2_audit.cjs`.

## Tasks
- [x] T1 S1-S2 Store normalization, step/drawing actions, executable `store_behavioral_audit.cjs` suite, and test/lockfile cleanup (delegated writer: Hydrogen) — 1782202
- [x] T2 S3 TacticalBoard reactive token derivation, custom step update/delete UI, and undo drawing control (delegated writer: Hydrogen) — b327960

## Log
- L1 (2026-11-17) User request: "SI pasemos a la fase 2" (following approval to implement improvement proposals with Hydrogen subagents).
- Route: 2 parallel bounded writers on Hydrogen (`flash`) with disjoint edit surfaces, followed by parent seam verification.
- Verification: `npm test` → 33/33 M3 + M2 Forensic CLEAN + 22/22 `store_behavioral_audit.cjs` PASSED; `npm run build` (`tsc -b && vite build`) → 0 errors, PWA bundle built in 1.73s.
