import { describe, expect, it } from 'vitest';
import type { BoardToken, Player, PlayerAttributes } from '../types';
import { getPlanBRecommendations } from './planB';

const DEFAULT_ATTRS: PlayerAttributes = {
  velocidad: 7,
  resistencia: 7,
  defensaInteriorRebote: 6,
  defensaExteriorRobo: 7,
};

function makePlayer(
  id: string,
  nombre: string,
  dorsal: number,
  overrides: Partial<Player> = {}
): Player {
  return {
    id,
    nombre,
    dorsal,
    estatura: 180,
    rolPrimario: 'Guardia / Base',
    atributos: DEFAULT_ATTRS,
    asistencia: 'presente',
    faltasEnVivo: 0,
    fatiga: 20,
    esTitular: true,
    enBanca: false,
    ...overrides,
  };
}

function makeBench(
  id: string,
  nombre: string,
  dorsal: number,
  overrides: Partial<Player> = {}
): Player {
  return makePlayer(id, nombre, dorsal, { esTitular: false, enBanca: true, ...overrides });
}

function makeToken(id: string, player: Player): BoardToken {
  return {
    id,
    type: 'cuervos',
    playerId: player.id,
    label: player.nombre.slice(0, 4).toUpperCase(),
    number: player.dorsal,
    x: 50,
    y: 50,
    role: player.rolPrimario,
    fouls: player.faltasEnVivo,
  };
}

const HEALTHY_ANCHOR = makePlayer('p-anchor', 'Drigo', 15, {
  estatura: 196,
  rolPrimario: 'Ancla Central',
});

describe('getPlanBRecommendations', () => {
  it('returns empty array when on-court players are below thresholds and ignores bench issues', () => {
    const onCourt = makePlayer('p-1', 'Pato', 7, { faltasEnVivo: 3, fatiga: 74 });
    const badBench = makeBench('b-1', 'Fede', 3, {
      asistencia: 'ausente',
      faltasEnVivo: 5,
      fatiga: 95,
    });
    const okBench = makeBench('b-2', 'Tomi', 33);

    expect(
      getPlanBRecommendations([onCourt, badBench, okBench], [makeToken('c-1', onCourt)])
    ).toEqual([]);
  });

  it('flags an absent on-court player with motivo "ausente" over fouls and fatigue', () => {
    const absent = makePlayer('p-guard', 'Pato', 7, {
      estatura: 178,
      asistencia: 'ausente',
      faltasEnVivo: 5,
      fatiga: 90,
      esTitular: false,
      enBanca: true,
    });
    const bench = makeBench('b-1', 'Fede', 3, { estatura: 177 });

    const recs = getPlanBRecommendations(
      [HEALTHY_ANCHOR, absent, bench],
      [makeToken('c-1', HEALTHY_ANCHOR), makeToken('c-2', absent)]
    );

    expect(recs).toHaveLength(1);
    expect(recs[0].motivo).toBe('ausente');
    expect(recs[0].jugadorAfectado.id).toBe('p-guard');
    expect(recs[0].reemplazoSugerido.id).toBe('b-1');
  });

  it('flags foul trouble at 4 fouls ("faltas_4") and foul-out at 5 fouls ("faltas_5") over fatigue', () => {
    const fourFouls = makePlayer('p-4f', 'Pato', 7, { estatura: 178, faltasEnVivo: 4, fatiga: 90 });
    const fiveFouls = makePlayer('p-5f', 'Diego', 11, { estatura: 182, faltasEnVivo: 5, fatiga: 90 });
    const bench1 = makeBench('b-1', 'Fede', 3);
    const bench2 = makeBench('b-2', 'Tomi', 33);

    const recs = getPlanBRecommendations(
      [HEALTHY_ANCHOR, fourFouls, fiveFouls, bench1, bench2],
      [makeToken('c-1', HEALTHY_ANCHOR), makeToken('c-2', fourFouls), makeToken('c-3', fiveFouls)]
    );

    expect(recs.map((r) => [r.jugadorAfectado.id, r.motivo])).toEqual([
      ['p-4f', 'faltas_4'],
      ['p-5f', 'faltas_5'],
    ]);
  });

  it('flags high fatigue at 75 or above with motivo "fatiga_alta"', () => {
    const fatigued = makePlayer('p-tired', 'Nico', 23, {
      rolPrimario: 'Ala Rápida',
      faltasEnVivo: 3,
      fatiga: 75,
    });
    const bench = makeBench('b-1', 'Fede', 3);

    const recs = getPlanBRecommendations(
      [HEALTHY_ANCHOR, fatigued, bench],
      [makeToken('c-1', HEALTHY_ANCHOR), makeToken('c-4', fatigued)]
    );

    expect(recs).toHaveLength(1);
    expect(recs[0].motivo).toBe('fatiga_alta');
  });

  it('returns empty array when no bench player is eligible (absent, 4+ fouls, or 75+ fatigue)', () => {
    const starter = makePlayer('p-1', 'Pato', 7, { faltasEnVivo: 4 });
    const players = [
      starter,
      makeBench('b-absent', 'Sub A', 1, { asistencia: 'ausente' }),
      makeBench('b-foul', 'Sub B', 2, { faltasEnVivo: 4 }),
      makeBench('b-tired', 'Sub C', 4, { fatiga: 75 }),
    ];

    expect(getPlanBRecommendations(players, [makeToken('c-1', starter)])).toEqual([]);
  });

  it('triggers tall anchor emergency for Ancla Central, ranks by interior score, and caps scoreMatch at 98', () => {
    const anchor = makePlayer('p-anchor', 'Drigo', 15, {
      estatura: 196,
      rolPrimario: 'Ancla Central',
      faltasEnVivo: 4,
    });
    const fastBench = makeBench('b-fast', 'Fede', 3, {
      estatura: 177,
      atributos: { velocidad: 10, resistencia: 10, defensaInteriorRebote: 5, defensaExteriorRobo: 10 },
    });
    const interiorBench = makeBench('b-big', 'Tomi', 33, {
      estatura: 185,
      atributos: { velocidad: 6, resistencia: 7, defensaInteriorRebote: 9, defensaExteriorRobo: 5 },
    });

    const recs = getPlanBRecommendations(
      [anchor, fastBench, interiorBench],
      [makeToken('c-1', anchor)]
    );

    expect(recs).toEqual([
      {
        id: 'rec-p-anchor-b-big',
        jugadorAfectado: anchor,
        motivo: 'faltas_4',
        reemplazoSugerido: interiorBench,
        scoreMatch: 88,
        puestoCubierto: 'Ancla Central',
        esEmergenciaPosteAlto: true,
        consejoTactico:
          '⚠️ ALERTA CRÍTICA: Nuestro Ancla Central (Drigo) no puede continuar en cancha. Tomi (#33) entra a proteger la pintura (9/10 en Def. Interior). Se recomienda pasar a Zona 1-3-1 o 3-2 para presionar líneas de pase y obligar al Rebote en Pandilla de los 5 jugadores.',
        cambioDefensivoSugerido: '1-3-1',
      },
    ]);

    const eliteBench = makeBench('b-elite', 'Tomi', 33, {
      estatura: 185,
      atributos: { velocidad: 6, resistencia: 10, defensaInteriorRebote: 10, defensaExteriorRobo: 5 },
    });
    expect(getPlanBRecommendations([anchor, eliteBench], [makeToken('c-1', anchor)])[0].scoreMatch).toBe(98);
  });

  it('triggers tall anchor emergency for tallest player (>= 180cm) regardless of role, but not below 180cm', () => {
    const tallForward = makePlayer('p-tall', 'Martin', 5, {
      estatura: 192,
      rolPrimario: 'Alero Bajo',
      fatiga: 80,
    });
    const bench = makeBench('b-1', 'Fede', 3, { estatura: 180 });

    const tallRecs = getPlanBRecommendations([tallForward, bench], [makeToken('c-5', tallForward)]);
    expect(tallRecs[0]).toMatchObject({
      esEmergenciaPosteAlto: true,
      puestoCubierto: 'Ancla Central',
      cambioDefensivoSugerido: '1-3-1',
    });

    const shortStarter = makePlayer('p-short', 'Martin', 5, {
      estatura: 178,
      rolPrimario: 'Alero Bajo',
      fatiga: 80,
    });
    const shortBench = makeBench('b-2', 'Fede', 3, { estatura: 175 });
    const shortRecs = getPlanBRecommendations(
      [shortStarter, shortBench],
      [makeToken('c-5', shortStarter)]
    );
    expect(shortRecs[0].esEmergenciaPosteAlto).toBe(false);
    expect(shortRecs[0].puestoCubierto).toBe('Alero Bajo');
    expect(shortRecs[0].cambioDefensivoSugerido).toBeUndefined();
  });

  it('ranks non-anchor replacements by perimeter attributes rather than role matching and caps scoreMatch at 96', () => {
    const guard = makePlayer('p-guard', 'Pato', 7, { estatura: 178, fatiga: 80 });
    const sameRoleSlow = makeBench('b-role', 'Sub Base', 9, {
      rolPrimario: 'Guardia / Base',
      atributos: { velocidad: 6, resistencia: 6, defensaInteriorRebote: 5, defensaExteriorRobo: 6 },
    });
    const fasterOtherRole = makeBench('b-fast', 'Fede', 3, {
      rolPrimario: 'Alero Bajo',
      fatiga: 10,
      atributos: { velocidad: 10, resistencia: 9, defensaInteriorRebote: 4, defensaExteriorRobo: 10 },
    });

    const recs = getPlanBRecommendations(
      [HEALTHY_ANCHOR, guard, sameRoleSlow, fasterOtherRole],
      [makeToken('c-1', HEALTHY_ANCHOR), makeToken('c-2', guard)]
    );

    expect(recs).toEqual([
      {
        id: 'rec-p-guard-b-fast',
        jugadorAfectado: guard,
        motivo: 'fatiga_alta',
        reemplazoSugerido: fasterOtherRole,
        scoreMatch: 96,
        puestoCubierto: 'Guardia / Base',
        esEmergenciaPosteAlto: false,
        consejoTactico:
          'Fede (#3) ingresa por Pato aportando piernas frescas (90% energía) y velocidad (10/10).',
      },
    ]);
  });

  it('assigns each bench player at most once in order without mutating inputs', () => {
    const p1 = makePlayer('p-1', 'Pato', 7, { estatura: 178, fatiga: 80 });
    const p2 = makePlayer('p-2', 'Diego', 11, { estatura: 182, faltasEnVivo: 4 });
    const p3 = makePlayer('p-3', 'Nico', 23, { estatura: 180, fatiga: 85 });
    const benchTop = makeBench('b-top', 'Fede', 3, {
      atributos: { velocidad: 10, resistencia: 10, defensaInteriorRebote: 6, defensaExteriorRobo: 10 },
    });
    const benchSecond = makeBench('b-second', 'Tomi', 33, {
      atributos: { velocidad: 7, resistencia: 7, defensaInteriorRebote: 8, defensaExteriorRobo: 6 },
    });

    const players = [HEALTHY_ANCHOR, p1, p2, p3, benchTop, benchSecond];
    const tokens = [
      makeToken('c-1', HEALTHY_ANCHOR),
      makeToken('c-2', p1),
      makeToken('c-3', p2),
      makeToken('c-4', p3),
    ];
    const playersSnapshot = JSON.stringify(players);
    const tokensSnapshot = JSON.stringify(tokens);

    const recs = getPlanBRecommendations(players, tokens);

    expect(recs.map((r) => [r.jugadorAfectado.id, r.reemplazoSugerido.id])).toEqual([
      ['p-1', 'b-top'],
      ['p-2', 'b-second'],
    ]);
    expect(JSON.stringify(players)).toBe(playersSnapshot);
    expect(JSON.stringify(tokens)).toBe(tokensSnapshot);
  });

  it('evaluates starters with enBanca === false even when not linked to a board token', () => {
    const offBoardStarter = makePlayer('p-off', 'Pato', 7, { estatura: 178, fatiga: 80 });
    const bench = makeBench('b-1', 'Fede', 3, { estatura: 177 });

    const recs = getPlanBRecommendations([offBoardStarter, bench], []);

    expect(recs).toHaveLength(1);
    expect(recs[0].jugadorAfectado.id).toBe('p-off');
    expect(recs[0].reemplazoSugerido.id).toBe('b-1');
  });
});
