const path = require('path');
const assert = require('assert');
const esbuild = require('esbuild');

console.log('=================================================================');
console.log('  STORE BEHAVIORAL AUDIT SUITE (PHASE 2 - S2)');
console.log('=================================================================\n');

let totalTests = 0;
let passedTests = 0;
let failedTests = 0;

function check(condition, name, details = '') {
  totalTests++;
  if (condition) {
    passedTests++;
    console.log(`[PASS] ${name}`);
  } else {
    failedTests++;
    console.error(`[FAIL] ${name}${details ? ` - ${details}` : ''}`);
  }
}

// 1. Mock globalThis.localStorage BEFORE evaluating the compiled store bundle
const storageMap = new Map();
globalThis.localStorage = {
  getItem: (key) => (storageMap.has(key) ? storageMap.get(key) : null),
  setItem: (key, value) => {
    storageMap.set(key, String(value));
  },
  removeItem: (key) => {
    storageMap.delete(key);
  },
  clear: () => {
    storageMap.clear();
  },
  key: (index) => Array.from(storageMap.keys())[index] ?? null,
  get length() {
    return storageMap.size;
  },
};

// 2. Compile src/store/useCuervosStore.ts in-memory with esbuild
const storeEntry = path.join(__dirname, '..', 'src', 'store', 'useCuervosStore.ts');
const buildResult = esbuild.buildSync({
  entryPoints: [storeEntry],
  bundle: true,
  platform: 'node',
  format: 'cjs',
  write: false,
});

const compiledCode = buildResult.outputFiles[0].text;
const compiledModule = { exports: {} };
const runner = new Function('exports', 'require', 'module', '__filename', '__dirname', compiledCode);
runner(compiledModule.exports, require, compiledModule, storeEntry, path.dirname(storeEntry));

const { useCuervosStore, resolveCourtTokens } = compiledModule.exports;
assert(useCuervosStore && typeof useCuervosStore.getState === 'function', 'useCuervosStore exported cleanly');
assert(typeof resolveCourtTokens === 'function', 'resolveCourtTokens exported cleanly');

// Assertion 1: Initial state loads 5 fundamental 5v5 plays and 11 tokens (5 Cuervos, 5 Opponents, 1 Ball)
{
  const state = useCuervosStore.getState();
  const requiredIds = [
    'play-pick-and-roll',
    'play-horns',
    'play-give-and-go',
    'play-spain-pnr',
    'play-motion-offense',
  ];
  const loadedIds = new Set(state.sequences.map((s) => s.id));
  const hasAllFive = requiredIds.every((id) => loadedIds.has(id));
  check(hasAllFive, 'Initial state loads all 5 fundamental 5v5 plays (FUNDAMENTAL_5V5_PLAYS)');

  const cuervosCount = state.tokens.filter((t) => t.type === 'cuervos').length;
  const oppCount = state.tokens.filter((t) => t.type === 'opponent').length;
  const ballCount = state.tokens.filter((t) => t.type === 'ball').length;
  check(
    state.tokens.length === 11 && cuervosCount === 5 && oppCount === 5 && ballCount === 1,
    'Initial state has 11 tokens (5 Cuervos, 5 Opponents, 1 Ball)'
  );
}

// Assertion 2: getSmartPlanB() detects emergency tall anchor for #15 Drigo (4+ fouls or high fatigue) & applyPlanBToBoard()
{
  useCuervosStore.getState().resetToSeedData();

  // Trigger 4 fouls on Drigo (player-1)
  for (let i = 0; i < 4; i++) {
    useCuervosStore.getState().incrementFouls('player-1');
  }
  const foulRecs = useCuervosStore.getState().getSmartPlanB();
  const drigoFoulRec = foulRecs.find((r) => r.jugadorAfectado.id === 'player-1');
  check(
    Boolean(drigoFoulRec && drigoFoulRec.motivo === 'faltas_4' && drigoFoulRec.esEmergenciaPosteAlto === true),
    'getSmartPlanB detects emergency tall anchor when #15 Drigo reaches 4 fouls'
  );

  // Also verify high fatigue trigger on Drigo
  useCuervosStore.getState().resetToSeedData();
  useCuervosStore.getState().setFatigue('player-1', 85);
  const fatigueRecs = useCuervosStore.getState().getSmartPlanB();
  const drigoFatigueRec = fatigueRecs.find((r) => r.jugadorAfectado.id === 'player-1');
  check(
    Boolean(drigoFatigueRec && drigoFatigueRec.motivo === 'fatiga_alta' && drigoFatigueRec.esEmergenciaPosteAlto === true),
    'getSmartPlanB detects emergency tall anchor when #15 Drigo has high fatigue (>= 75)'
  );

  // Apply Plan B substitution
  useCuervosStore.getState().applyPlanBToBoard(drigoFatigueRec);
  const afterPlanB = useCuervosStore.getState();
  const drigo = afterPlanB.players.find((p) => p.id === 'player-1');
  const replacement = afterPlanB.players.find((p) => p.id === drigoFatigueRec.reemplazoSugerido.id);
  const onCourtPlayerIds = new Set(
    afterPlanB.tokens.filter((t) => t.type === 'cuervos' && t.playerId).map((t) => t.playerId)
  );

  check(
    !onCourtPlayerIds.has('player-1') &&
      onCourtPlayerIds.has(replacement.id) &&
      drigo.esTitular === false &&
      drigo.enBanca === true &&
      replacement.esTitular === true &&
      replacement.enBanca === false,
    'applyPlanBToBoard substitutes Drigo on court and updates esTitular/enBanca flags'
  );
}

// Assertion 3: loadSequenceFrame() and resetTokensToDefault() preserve substituted player identity & live fouls
{
  const stateBefore = useCuervosStore.getState();
  const subToken = stateBefore.tokens.find((t) => t.id === 'c-1');
  const subPlayerId = subToken.playerId;
  const subNumber = subToken.number;
  const subLabel = subToken.label;

  // Add 2 live fouls to the substituted player
  useCuervosStore.getState().incrementFouls(subPlayerId);
  useCuervosStore.getState().incrementFouls(subPlayerId);

  useCuervosStore.getState().loadSequenceFrame('play-pick-and-roll', 1);
  const afterFrame = useCuervosStore.getState().tokens.find((t) => t.id === 'c-1');
  check(
    afterFrame.playerId === subPlayerId &&
      afterFrame.number === subNumber &&
      afterFrame.label === subLabel &&
      afterFrame.fouls === 2,
    'loadSequenceFrame preserves substituted playerId, number, label, and live fouls'
  );

  useCuervosStore.getState().resetTokensToDefault();
  const afterReset = useCuervosStore.getState().tokens.find((t) => t.id === 'c-1');
  check(
    afterReset.playerId === subPlayerId &&
      afterReset.number === subNumber &&
      afterReset.label === subLabel &&
      afterReset.fouls === 2,
    'resetTokensToDefault preserves substituted playerId, number, label, and live fouls'
  );
}

// Assertion 4: resolveCourtTokens(tokens, players) dynamically derives updated dorsal, label, and faltasEnVivo
{
  useCuervosStore.getState().resetToSeedData();
  const baseState = useCuervosStore.getState();
  const staleTokens = baseState.tokens.map((t) =>
    t.id === 'c-2' ? { ...t, number: 99, label: 'OLD', fouls: 0 } : t
  );
  const updatedPlayers = baseState.players.map((p) =>
    p.id === 'player-2' ? { ...p, nombre: 'Patricio Updated', dorsal: 77, faltasEnVivo: 3 } : p
  );

  const resolved = resolveCourtTokens(staleTokens, updatedPlayers);
  const c2 = resolved.find((t) => t.id === 'c-2');
  const o1 = resolved.find((t) => t.id === 'o-1');
  const ball = resolved.find((t) => t.id === 'ball');

  check(
    c2.number === 77 && c2.label === 'PATR' && c2.fouls === 3 && o1.label === 'O1' && ball.type === 'ball',
    'resolveCourtTokens derives dorsal, formatted label, and faltasEnVivo from players'
  );
}

// Assertion 5: Custom sequence lifecycle (create, add, update, delete + guard on last remaining frame)
{
  useCuervosStore.getState().resetToSeedData();
  const seqId = useCuervosStore.getState().createSequence('Salida de Fondo Test', 'ofensiva');
  let seq = useCuervosStore.getState().sequences.find((s) => s.id === seqId);
  check(Boolean(seq && seq.frames.length === 1), 'createSequence creates a custom sequence with 1 initial frame');

  // Must refuse to delete the last remaining frame
  useCuervosStore.getState().deleteSequenceFrame(seqId, 0);
  seq = useCuervosStore.getState().sequences.find((s) => s.id === seqId);
  check(seq.frames.length === 1, 'deleteSequenceFrame refuses to delete when frames.length === 1');

  // Add second frame with moved token
  useCuervosStore.getState().updateTokenPosition('c-2', 31, 37);
  useCuervosStore.getState().addCurrentFrameToSequence(seqId, 'Paso 2: Bloqueo');
  seq = useCuervosStore.getState().sequences.find((s) => s.id === seqId);
  const f2Token = seq.frames[1].tokens.find((t) => t.id === 'c-2');
  check(
    seq.frames.length === 2 && f2Token.x === 31 && f2Token.y === 37,
    'addCurrentFrameToSequence appends frame with current board token coordinates'
  );

  // Update frame 1 in place
  useCuervosStore.getState().updateTokenPosition('c-2', 66, 48);
  useCuervosStore.getState().updateCurrentSequenceFrame(seqId, 1, 'Paso 2: Editado');
  seq = useCuervosStore.getState().sequences.find((s) => s.id === seqId);
  const updatedF2Token = seq.frames[1].tokens.find((t) => t.id === 'c-2');
  check(
    seq.frames[1].nombre === 'Paso 2: Editado' && updatedF2Token.x === 66 && updatedF2Token.y === 48,
    'updateCurrentSequenceFrame overwrites frame tokens and name'
  );

  // Add 3rd frame, focus it, then delete it and verify activeSequenceFrameIndex clamping & board sync
  useCuervosStore.getState().updateTokenPosition('c-2', 80, 75);
  useCuervosStore.getState().addCurrentFrameToSequence(seqId, 'Paso 3: Cierre');
  useCuervosStore.getState().loadSequenceFrame(seqId, 2);
  useCuervosStore.getState().deleteSequenceFrame(seqId, 2);

  const afterDelete = useCuervosStore.getState();
  seq = afterDelete.sequences.find((s) => s.id === seqId);
  const activeC2 = afterDelete.tokens.find((t) => t.id === 'c-2');
  check(
    seq.frames.length === 2 &&
      afterDelete.activeSequenceFrameIndex === 1 &&
      activeC2.x === 66 &&
      activeC2.y === 48,
    'deleteSequenceFrame deletes non-last frame, clamps activeSequenceFrameIndex, and syncs board positions'
  );
}

// Assertion 6: toggleAttendance() invariants
{
  useCuervosStore.getState().resetToSeedData();
  useCuervosStore.getState().toggleAttendance('player-2');
  let p2 = useCuervosStore.getState().players.find((p) => p.id === 'player-2');
  check(
    p2.asistencia === 'ausente' && p2.esTitular === false && p2.enBanca === true,
    'toggleAttendance sets esTitular: false and enBanca: true when marking starter ausente'
  );

  useCuervosStore.getState().toggleAttendance('player-2');
  p2 = useCuervosStore.getState().players.find((p) => p.id === 'player-2');
  const noConflict = useCuervosStore
    .getState()
    .players.every((p) => !(p.esTitular === true && p.enBanca === true));
  check(
    p2.asistencia === 'presente' && noConflict,
    'toggleAttendance restores presente without ever leaving both esTitular and enBanca true'
  );
}

// Assertion 7: addDrawingPath(), undoLastDrawing(), clearDrawings()
{
  useCuervosStore.getState().clearDrawings();
  useCuervosStore.getState().addDrawingPath({
    id: 'draw-1',
    points: [{ x: 10, y: 10 }, { x: 20, y: 20 }],
    color: '#ED4B00',
    width: 3,
    isArrow: true,
    type: 'arrow',
  });
  useCuervosStore.getState().addDrawingPath({
    id: 'draw-2',
    points: [{ x: 30, y: 30 }, { x: 40, y: 40 }],
    color: '#FFFFFF',
    width: 3,
    isArrow: true,
    type: 'pass',
  });
  check(useCuervosStore.getState().drawings.length === 2, 'addDrawingPath appends tactical drawings');

  useCuervosStore.getState().undoLastDrawing();
  const afterUndo = useCuervosStore.getState().drawings;
  check(
    afterUndo.length === 1 && afterUndo[0].id === 'draw-1',
    'undoLastDrawing removes only the last drawing path'
  );

  useCuervosStore.getState().clearDrawings();
  check(useCuervosStore.getState().drawings.length === 0, 'clearDrawings empties all drawings');
}

// Assertion 8: importDatabaseJson() validation
{
  const badJsonResult = useCuervosStore.getState().importDatabaseJson('{bad-json');
  const badShapeResult = useCuervosStore.getState().importDatabaseJson(
    JSON.stringify({ data: { players: 'invalid', tokens: [] } })
  );
  check(
    badJsonResult === false && badShapeResult === false,
    'importDatabaseJson rejects malformed JSON and invalid payload shapes (returns false)'
  );

  const exported = JSON.parse(useCuervosStore.getState().exportDatabaseJson());
  exported.data.players = exported.data.players.map((p) =>
    p.id === 'player-2' ? { ...p, dorsal: 88 } : p
  );
  const validResult = useCuervosStore.getState().importDatabaseJson(JSON.stringify(exported));
  const importedP2 = useCuervosStore.getState().players.find((p) => p.id === 'player-2');
  check(
    validResult === true && importedP2.dorsal === 88,
    'importDatabaseJson accepts valid backup payload (returns true) and hydrates state'
  );
}

// Assertion 9: partialize in localStorage persists domain arrays and omits transient UI flags
{
  useCuervosStore.getState().resetToSeedData();
  useCuervosStore.getState().setIsPlayingSequence(true);
  useCuervosStore.getState().toggleFullScreen();
  useCuervosStore.getState().setSelectedPlayerId('player-1');
  useCuervosStore.getState().setDrawingMode('draw');
  useCuervosStore.getState().setActiveTab('plantilla');

  const rawPersisted = globalThis.localStorage.getItem('cuervos-app-storage');
  assert(rawPersisted, 'cuervos-app-storage entry written to localStorage');
  const parsed = JSON.parse(rawPersisted);
  const persistedState = parsed.state;

  const hasDomainArrays =
    Array.isArray(persistedState.players) &&
    Array.isArray(persistedState.tokens) &&
    Array.isArray(persistedState.sequences);
  const omitsTransientFlags =
    !('isPlayingSequence' in persistedState) &&
    !('isFullScreen' in persistedState) &&
    !('selectedPlayerId' in persistedState) &&
    !('drawingMode' in persistedState) &&
    !('activeTab' in persistedState);

  check(
    hasDomainArrays && omitsTransientFlags && parsed.version === 2,
    'partialize persists domain arrays (players, tokens, sequences) at version 2 and omits transient UI flags'
  );
}

// Bonus check: persist migrate reconciles legacy seed names ('Mateo'/'Joaco') and out-of-sync tokens
{
  const migrateFn = useCuervosStore.persist.getOptions().migrate;
  const legacyState = {
    players: [
      { id: 'player-1', nombre: 'Mateo "El Muro" Torres', dorsal: 15, faltasEnVivo: 2 },
      { id: 'player-5', nombre: 'Joaco "Perro" Roldán', dorsal: 5, faltasEnVivo: 1 },
    ],
    tokens: [
      { id: 'c-1', type: 'cuervos', playerId: 'player-1', label: 'MATE', number: 99, x: 50, y: 64, fouls: 0 },
      { id: 'c-5', type: 'cuervos', playerId: 'player-5', label: 'JOAC', number: 5, x: 72, y: 70, fouls: 0 },
    ],
    sequences: [],
  };

  const migrated = migrateFn(legacyState, 1);
  const mP1 = migrated.players.find((p) => p.id === 'player-1');
  const mP5 = migrated.players.find((p) => p.id === 'player-5');
  const mT1 = migrated.tokens.find((t) => t.id === 'c-1');
  const mT5 = migrated.tokens.find((t) => t.id === 'c-5');

  check(
    mP1.nombre === 'Drigo "El Muro"' &&
      mP5.nombre === 'Martin "Perro"' &&
      mT1.label === 'DRIG' &&
      mT1.number === 15 &&
      mT1.fouls === 2 &&
      mT5.label === 'MART' &&
      mT5.fouls === 1 &&
      migrated.sequences.length >= 5,
    'persist migrate reconciles legacy demo names, backfills 5v5 plays, and syncs cuervos tokens'
  );
}

console.log('\n=================================================================');
console.log(`TOTAL STORE AUDIT CHECKS: ${totalTests}`);
console.log(`PASSED: ${passedTests}`);
console.log(`FAILED: ${failedTests}`);
console.log('=================================================================');

if (failedTests > 0) {
  process.exit(1);
} else {
  console.log('>>> ALL STORE BEHAVIORAL CHECKS VERIFIED CLEAN <<<');
  process.exit(0);
}
