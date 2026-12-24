const path = require('path');
const assert = require('assert');
const esbuild = require('esbuild');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');

console.log('=================================================================');
console.log('  PHASE 1: DATA AND MATCH SAFETY AUDIT SUITE');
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

// 1. Mock globalThis.localStorage BEFORE evaluating any compiled module
const storageMap = new Map();
const mockLocalStorage = {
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
globalThis.localStorage = mockLocalStorage;

function loadTsModule(relativePath, extraOptions = {}) {
  const entry = path.join(__dirname, '..', relativePath);
  const buildResult = esbuild.buildSync({
    entryPoints: [entry],
    bundle: true,
    platform: 'node',
    format: 'cjs',
    write: false,
    ...extraOptions,
  });

  const compiledCode = buildResult.outputFiles[0].text;
  const compiledModule = { exports: {} };
  const runner = new Function('exports', 'require', 'module', '__filename', '__dirname', compiledCode);
  runner(compiledModule.exports, require, compiledModule, entry, path.dirname(entry));
  return compiledModule.exports;
}

// 2. Load real TypeScript source modules via esbuild
const { STORAGE_KEY } = loadTsModule('src/lib/storageKey.ts');
const { parseBackup } = loadTsModule('src/lib/backupValidation.ts');
const { getMatchTotals, getMatchResult } = loadTsModule('src/lib/matchResult.ts');
const {
  useCuervosStore,
  mergeTokenPositions,
  interpolateFrameTokens,
} = loadTsModule('src/store/useCuervosStore.ts');
const { ErrorBoundary } = loadTsModule('src/components/common/ErrorBoundary.tsx', {
  jsx: 'automatic',
  external: ['react', 'react-dom', 'react/jsx-runtime'],
});

assert.strictEqual(STORAGE_KEY, 'cuervos-app-storage', 'STORAGE_KEY constant matches expected key');
assert(typeof parseBackup === 'function', 'parseBackup exported cleanly');
assert(typeof mergeTokenPositions === 'function', 'mergeTokenPositions exported cleanly');
assert(typeof interpolateFrameTokens === 'function', 'interpolateFrameTokens exported cleanly');
assert(typeof getMatchTotals === 'function' && typeof getMatchResult === 'function', 'matchResult helpers exported cleanly');
assert(typeof ErrorBoundary === 'function', 'ErrorBoundary exported cleanly');

function snapshotStoreState() {
  const s = useCuervosStore.getState();
  return JSON.stringify({
    players: s.players,
    tokens: s.tokens,
    drawings: s.drawings,
    sequences: s.sequences,
    activeSequenceId: s.activeSequenceId,
    activeSequenceFrameIndex: s.activeSequenceFrameIndex,
    isPlayingSequence: s.isPlayingSequence,
    selectedPlayerId: s.selectedPlayerId,
    tacticalCards: s.tacticalCards,
    matchLogs: s.matchLogs,
    scoutingCards: s.scoutingCards,
  });
}

// -----------------------------------------------------------------
// S1: Backup validation & importDatabaseJson
// -----------------------------------------------------------------
{
  useCuervosStore.getState().resetToSeedData();

  // Valid export round trip (including unknown extra keys, out-of-range finite numbers, and Empate)
  const exported = JSON.parse(useCuervosStore.getState().exportDatabaseJson());
  exported.extraMeta = 'ignored';
  exported.data.players[0].dorsal = 99;
  exported.data.players[0].atributos.velocidad = 15; // out of 1-10 range, must still be accepted
  exported.data.players[0].legacyExtraField = 'allowed';
  exported.data.matchLogs.push({
    id: 'match-tie-1',
    fecha: '20 Oct 2026',
    equipoRival: 'Empate FC',
    q1: { cuervos: 15, rival: 15 },
    q2: { cuervos: 15, rival: 15 },
    q3: { cuervos: 15, rival: 15 },
    q4: { cuervos: 15, rival: 15 },
    defensaMasEfectiva: 'Zona 2-1-2 Compacta',
    nivelEnergiaQ4: 'Media (Aguantamos)',
    resultado: 'Empate',
    notasTacticas: 'Partido igualado hasta el final.',
  });

  const roundTripOk = useCuervosStore.getState().importDatabaseJson(JSON.stringify(exported));
  const afterRoundTrip = useCuervosStore.getState();
  check(
    roundTripOk === true &&
      afterRoundTrip.players[0].dorsal === 99 &&
      afterRoundTrip.players[0].atributos.velocidad === 15 &&
      afterRoundTrip.matchLogs.some((m) => m.id === 'match-tie-1' && m.resultado === 'Empate'),
    'S1: Valid export round trip imports cleanly (allows extra keys, out-of-range finite numbers, Empate)'
  );

  // Backup with ONLY players and tokens (older backup format)
  useCuervosStore.getState().resetToSeedData();
  useCuervosStore.getState().addDrawingPath({
    id: 'd-keep-check',
    points: [{ x: 10, y: 10 }, { x: 20, y: 20 }],
    color: '#ED4B00',
    width: 3,
    isArrow: false,
    type: 'free',
  });
  const beforeMinimal = useCuervosStore.getState();
  const prevSeqCount = beforeMinimal.sequences.length;
  const prevCardsCount = beforeMinimal.tacticalCards.length;
  const prevLogsCount = beforeMinimal.matchLogs.length;
  const prevScoutingCount = beforeMinimal.scoutingCards.length;

  const minimalPayload = {
    data: {
      players: beforeMinimal.players.map((p) =>
        p.id === 'player-2' ? { ...p, dorsal: 44 } : p
      ),
      tokens: beforeMinimal.tokens,
    },
  };
  const minimalOk = useCuervosStore.getState().importDatabaseJson(JSON.stringify(minimalPayload));
  const afterMinimal = useCuervosStore.getState();
  check(
    minimalOk === true &&
      afterMinimal.players.find((p) => p.id === 'player-2').dorsal === 44 &&
      afterMinimal.drawings.length === 0 &&
      afterMinimal.sequences.length === prevSeqCount &&
      afterMinimal.tacticalCards.length === prevCardsCount &&
      afterMinimal.matchLogs.length === prevLogsCount &&
      afterMinimal.scoutingCards.length === prevScoutingCount,
    'S1: Backup with only players and tokens clears drawings and keeps existing optional collections'
  );

  // Rejection cases: state AND localStorage must remain completely unchanged
  useCuervosStore.getState().resetToSeedData();
  const baseExport = () => JSON.parse(useCuervosStore.getState().exportDatabaseJson());

  const invalidCases = [
    {
      name: 'players: [null]',
      build: () => {
        const p = baseExport();
        p.data.players = [null];
        return JSON.stringify(p);
      },
    },
    {
      name: 'player without atributos',
      build: () => {
        const p = baseExport();
        delete p.data.players[0].atributos;
        return JSON.stringify(p);
      },
    },
    {
      name: 'raw NaN numeric field',
      build: () => {
        const raw = useCuervosStore.getState().exportDatabaseJson();
        return raw.replace('"dorsal": 15', '"dorsal": NaN');
      },
    },
    {
      name: 'null numeric field (dorsal: null)',
      build: () => {
        const p = baseExport();
        p.data.players[0].dorsal = null;
        return JSON.stringify(p);
      },
    },
    {
      name: 'bad token type',
      build: () => {
        const p = baseExport();
        p.data.tokens[0].type = 'referee';
        return JSON.stringify(p);
      },
    },
    {
      name: 'sequence without frames',
      build: () => {
        const p = baseExport();
        p.data.sequences[0].frames = [];
        return JSON.stringify(p);
      },
    },
    {
      name: 'sequence with invalid frame token',
      build: () => {
        const p = baseExport();
        p.data.sequences[0].frames[0].tokens[0].x = null;
        return JSON.stringify(p);
      },
    },
    {
      name: 'duplicate player ids',
      build: () => {
        const p = baseExport();
        p.data.players[1].id = p.data.players[0].id;
        return JSON.stringify(p);
      },
    },
    {
      name: 'bad matchLog',
      build: () => {
        const p = baseExport();
        p.data.matchLogs[0].resultado = 'Suspendido';
        return JSON.stringify(p);
      },
    },
  ];

  for (const testCase of invalidCases) {
    const stateBefore = snapshotStoreState();
    const storageBefore = globalThis.localStorage.getItem(STORAGE_KEY);
    assert(storageBefore !== null, 'localStorage populated before rejection test');

    const badJson = testCase.build();
    const parsedDirect = parseBackup(badJson);
    const importOk = useCuervosStore.getState().importDatabaseJson(badJson);
    const stateAfter = snapshotStoreState();
    const storageAfter = globalThis.localStorage.getItem(STORAGE_KEY);

    check(
      parsedDirect === null &&
        importOk === false &&
        stateAfter === stateBefore &&
        storageAfter === storageBefore,
      `S1: Rejects invalid backup (${testCase.name}) leaving state and localStorage unchanged`
    );
  }

  // Dangling activeSequenceId reset + UI transient state reset
  useCuervosStore.getState().resetToSeedData();
  const customSeqId = useCuervosStore.getState().createSequence('Jugada Temporal', 'ofensiva');
  useCuervosStore.getState().addCurrentFrameToSequence(customSeqId, 'Paso 2');
  useCuervosStore.getState().loadSequenceFrame(customSeqId, 1);
  useCuervosStore.getState().setIsPlayingSequence(true);
  useCuervosStore.getState().setSelectedPlayerId('player-1');

  const exportWithoutCustom = baseExport();
  exportWithoutCustom.data.sequences = exportWithoutCustom.data.sequences.filter(
    (s) => s.id !== customSeqId
  );
  const danglingOk = useCuervosStore.getState().importDatabaseJson(JSON.stringify(exportWithoutCustom));
  const afterDangling = useCuervosStore.getState();
  check(
    danglingOk === true &&
      afterDangling.activeSequenceId === exportWithoutCustom.data.sequences[0].id &&
      afterDangling.activeSequenceFrameIndex === 0 &&
      afterDangling.isPlayingSequence === false &&
      afterDangling.selectedPlayerId === null,
    'S1: Dangling activeSequenceId resets to first sequence id, frame 0, playback stopped, selection cleared'
  );

  // Empty sequences array resets activeSequenceId to null
  const exportEmptySeqs = baseExport();
  exportEmptySeqs.data.sequences = [];
  const emptySeqOk = useCuervosStore.getState().importDatabaseJson(JSON.stringify(exportEmptySeqs));
  const afterEmptySeq = useCuervosStore.getState();
  check(
    emptySeqOk === true &&
      afterEmptySeq.activeSequenceId === null &&
      afterEmptySeq.activeSequenceFrameIndex === 0,
    'S1: Importing empty sequences array resets activeSequenceId to null and frame index to 0'
  );
}

// -----------------------------------------------------------------
// S4: Simulation keeps substitutions & opponent badges
// -----------------------------------------------------------------
{
  useCuervosStore.getState().resetToSeedData();
  const seq = useCuervosStore.getState().sequences.find((s) => s.id === 'play-pick-and-roll');
  const startTokens = seq.frames[0].tokens;
  const endTokens = seq.frames[1].tokens;

  // Live substitution on c-1 (Drigo -> Fede player-6, #3) + live opponent badge changes
  useCuervosStore.getState().substitutePlayerOnBoard('c-1', 'player-6');
  useCuervosStore.getState().incrementFouls('player-6');
  useCuervosStore.getState().updateOpponentBadge('o-2', 'Tirador Letal');
  useCuervosStore.getState().updateOpponentBadge('o-1', null);

  const liveTokens = useCuervosStore.getState().tokens;
  const startC1 = startTokens.find((t) => t.id === 'c-1');
  const endC1 = endTokens.find((t) => t.id === 'c-1');

  for (const ease of [0, 0.5, 1]) {
    const interpolated = interpolateFrameTokens(liveTokens, startTokens, endTokens, ease);
    const c1 = interpolated.find((t) => t.id === 'c-1');
    const o1 = interpolated.find((t) => t.id === 'o-1');
    const o2 = interpolated.find((t) => t.id === 'o-2');

    const expectedX = startC1.x + (endC1.x - startC1.x) * ease;
    const expectedY = startC1.y + (endC1.y - startC1.y) * ease;

    check(
      Math.abs(c1.x - expectedX) < 1e-9 &&
        Math.abs(c1.y - expectedY) < 1e-9 &&
        c1.playerId === 'player-6' &&
        c1.number === 3 &&
        c1.label === 'FEDE' &&
        c1.fouls === 1 &&
        c1.role === 'Ancla Central' &&
        o1.badge === null &&
        o2.badge === 'Tirador Letal',
      `S4: interpolateFrameTokens at ease=${ease} interpolates coordinates while keeping substitution and opponent badges`
    );
  }
}

// -----------------------------------------------------------------
// S5: Attendance invariants
// -----------------------------------------------------------------
{
  // Case A: Starter still on court marked absent then present again -> returns as titular
  useCuervosStore.getState().resetToSeedData();
  useCuervosStore.getState().toggleAttendance('player-2');
  let p2 = useCuervosStore.getState().players.find((p) => p.id === 'player-2');
  const tokenStillOnCourt = useCuervosStore.getState().tokens.some(
    (t) => t.type === 'cuervos' && t.playerId === 'player-2'
  );
  check(
    p2.asistencia === 'ausente' && p2.esTitular === false && p2.enBanca === true && tokenStillOnCourt,
    'S5: Marking starter absent keeps token on court and sets esTitular=false, enBanca=true'
  );

  useCuervosStore.getState().toggleAttendance('player-2');
  p2 = useCuervosStore.getState().players.find((p) => p.id === 'player-2');
  check(
    p2.asistencia === 'presente' && p2.esTitular === true && p2.enBanca === false,
    'S5: Marking unreplaced on-court starter present again restores esTitular=true, enBanca=false'
  );

  // Case B: Starter marked absent, replaced on board, then marked present again -> comes back to bench
  useCuervosStore.getState().resetToSeedData();
  useCuervosStore.getState().toggleAttendance('player-1');
  useCuervosStore.getState().substitutePlayerOnBoard('c-1', 'player-7');
  useCuervosStore.getState().toggleAttendance('player-1');
  const p1 = useCuervosStore.getState().players.find((p) => p.id === 'player-1');
  const p7 = useCuervosStore.getState().players.find((p) => p.id === 'player-7');
  check(
    p1.asistencia === 'presente' &&
      p1.esTitular === false &&
      p1.enBanca === true &&
      p7.esTitular === true &&
      p7.enBanca === false,
    'S5: Starter replaced while absent returns to bench (esTitular=false, enBanca=true) when marked present'
  );

  // Case C: Bench player marked absent then present again -> stays on bench
  useCuervosStore.getState().resetToSeedData();
  useCuervosStore.getState().toggleAttendance('player-6');
  useCuervosStore.getState().toggleAttendance('player-6');
  const p6 = useCuervosStore.getState().players.find((p) => p.id === 'player-6');
  check(
    p6.asistencia === 'presente' && p6.esTitular === false && p6.enBanca === true,
    'S5: Bench player toggled absent then present remains on bench (esTitular=false, enBanca=true)'
  );
}

// -----------------------------------------------------------------
// S6: Match totals and Win / Loss / Tie
// -----------------------------------------------------------------
{
  const winTotals = getMatchTotals({
    q1: { cuervos: 18, rival: 12 },
    q2: { cuervos: 15, rival: 14 },
    q3: { cuervos: 16, rival: 15 },
    q4: { cuervos: 20, rival: 18 },
  });
  check(
    winTotals.cuervos === 69 &&
      winTotals.rival === 59 &&
      getMatchResult(winTotals.cuervos, winTotals.rival) === 'Victoria',
    'S6: getMatchTotals and getMatchResult compute Victoria correctly'
  );

  const lossTotals = getMatchTotals({
    q1: { cuervos: 10, rival: 16 },
    q2: { cuervos: 12, rival: 14 },
    q3: { cuervos: 14, rival: 15 },
    q4: { cuervos: 15, rival: 18 },
  });
  check(
    lossTotals.cuervos === 51 &&
      lossTotals.rival === 63 &&
      getMatchResult(lossTotals.cuervos, lossTotals.rival) === 'Derrota',
    'S6: getMatchTotals and getMatchResult compute Derrota correctly'
  );

  const tieTotals = getMatchTotals({
    q1: { cuervos: 15, rival: 14 },
    q2: { cuervos: 14, rival: 15 },
    q3: { cuervos: 16, rival: 16 },
    q4: { cuervos: 15, rival: 15 },
  });
  check(
    tieTotals.cuervos === 60 &&
      tieTotals.rival === 60 &&
      getMatchResult(tieTotals.cuervos, tieTotals.rival) === 'Empate',
    'S6: getMatchTotals and getMatchResult compute Empate correctly'
  );
}

// -----------------------------------------------------------------
// S2: ErrorBoundary recovery screen rendering
// -----------------------------------------------------------------
{
  // Normal children render through when no error occurred
  const okHtml = renderToStaticMarkup(
    React.createElement(ErrorBoundary, null, React.createElement('div', null, 'Cuervos OK'))
  );
  check(okHtml.includes('Cuervos OK'), 'S2: ErrorBoundary renders children normally when healthy');

  // Error state with saved data in localStorage shows all 3 buttons and alert role
  globalThis.localStorage.setItem(STORAGE_KEY, '{"state":{"players":[]},"version":2}');
  const derivedState = ErrorBoundary.getDerivedStateFromError(new Error('Simulated crash'));
  const boundaryWithData = new ErrorBoundary({ children: null });
  boundaryWithData.state = derivedState;
  const htmlWithData = renderToStaticMarkup(boundaryWithData.render());
  check(
    derivedState.hasError === true &&
      htmlWithData.includes('role="alert"') &&
      htmlWithData.includes('Reintentar') &&
      htmlWithData.includes('Descargar datos guardados') &&
      htmlWithData.includes('Restaurar datos iniciales'),
    'S2: ErrorBoundary recovery screen renders role="alert" and all three actions when saved data exists'
  );

  // Error state with no saved data hides "Descargar datos guardados"
  globalThis.localStorage.removeItem(STORAGE_KEY);
  const boundaryWithoutData = new ErrorBoundary({ children: null });
  boundaryWithoutData.state = derivedState;
  const htmlWithoutData = renderToStaticMarkup(boundaryWithoutData.render());
  check(
    htmlWithoutData.includes('role="alert"') &&
      htmlWithoutData.includes('Reintentar') &&
      !htmlWithoutData.includes('Descargar datos guardados') &&
      htmlWithoutData.includes('Restaurar datos iniciales'),
    'S2: ErrorBoundary hides "Descargar datos guardados" when localStorage has no saved data'
  );

  // Error state when localStorage throws still renders safely without crashing
  const savedStorage = globalThis.localStorage;
  globalThis.localStorage = {
    getItem: () => {
      throw new Error('SecurityError: storage denied');
    },
    setItem: () => {
      throw new Error('SecurityError: storage denied');
    },
    removeItem: () => {
      throw new Error('SecurityError: storage denied');
    },
  };
  let htmlThrowing = '';
  let threwOnRender = false;
  try {
    const boundaryThrowing = new ErrorBoundary({ children: null });
    boundaryThrowing.state = derivedState;
    htmlThrowing = renderToStaticMarkup(boundaryThrowing.render());
  } catch {
    threwOnRender = true;
  } finally {
    globalThis.localStorage = savedStorage;
  }

  check(
    !threwOnRender &&
      htmlThrowing.includes('role="alert"') &&
      htmlThrowing.includes('Reintentar') &&
      !htmlThrowing.includes('Descargar datos guardados') &&
      htmlThrowing.includes('Restaurar datos iniciales'),
    'S2: ErrorBoundary tolerates localStorage throwing and still renders recovery screen'
  );
}

console.log('\n=================================================================');
console.log(`TOTAL PHASE 1 SAFETY CHECKS: ${totalTests}`);
console.log(`PASSED: ${passedTests}`);
console.log(`FAILED: ${failedTests}`);
console.log('=================================================================');

if (failedTests > 0) {
  process.exit(1);
} else {
  console.log('>>> ALL PHASE 1 DATA AND MATCH SAFETY CHECKS VERIFIED CLEAN <<<');
  process.exit(0);
}
