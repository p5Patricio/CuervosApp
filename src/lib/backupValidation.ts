import {
  BoardToken,
  DrawingPath,
  DrawingPoint,
  MatchQuarterScore,
  MatchRecord,
  OpponentBadge,
  Player,
  PlayerAttributes,
  PlayerRole,
  PlayFrame,
  PlaySequence,
  RivalScoutingCard,
  TacticalCard,
} from '../types';

export interface BackupData {
  players: Player[];
  tokens: BoardToken[];
  drawings?: DrawingPath[];
  sequences?: PlaySequence[];
  tacticalCards?: TacticalCard[];
  matchLogs?: MatchRecord[];
  scoutingCards?: RivalScoutingCard[];
}

const PLAYER_ROLES: ReadonlySet<PlayerRole> = new Set([
  'Ancla Central',
  'Guardia / Base',
  'Ala Rápida',
  'Alero Bajo',
  'Escolta Tirador',
  'Sexto Hombre / Multirrol',
]);

const ATTENDANCE_VALUES: ReadonlySet<Player['asistencia']> = new Set([
  'presente',
  'ausente',
]);

const OPPONENT_BADGES: ReadonlySet<OpponentBadge> = new Set([
  'Tirador Letal',
  'Flotar (No tira)',
  'Poste Rival',
]);

const TOKEN_TYPES: ReadonlySet<BoardToken['type']> = new Set([
  'cuervos',
  'opponent',
  'ball',
]);

const DRAWING_TYPES: ReadonlySet<DrawingPath['type']> = new Set([
  'free',
  'arrow',
  'pass',
  'screen',
]);

const SEQUENCE_TYPES: ReadonlySet<PlaySequence['tipo']> = new Set([
  'defensiva',
  'ofensiva',
]);

const TACTICAL_SECTIONS: ReadonlySet<TacticalCard['seccion']> = new Set([
  'dosificacion',
  'reglas_de_oro',
  'defensas',
  'contraataque',
]);

const MATCH_DEFENSES: ReadonlySet<MatchRecord['defensaMasEfectiva']> = new Set([
  'Zona 2-1-2 Compacta',
  'Zona 1-3-1 Agresiva',
  'Zona 3-2 Modificada',
  'Hombre a Hombre',
]);

const MATCH_ENERGIES: ReadonlySet<MatchRecord['nivelEnergiaQ4']> = new Set([
  'Óptima (Pudimos presionar)',
  'Media (Aguantamos)',
  'Agotados (Cayeron piernas)',
]);

const MATCH_RESULTS: ReadonlySet<MatchRecord['resultado']> = new Set([
  'Victoria',
  'Derrota',
  'Empate',
]);

const SCOUTING_PACES: ReadonlySet<RivalScoutingCard['ritmoDeJuego']> = new Set([
  'Rápido y alocado',
  'Pausado y físico',
  'Perimetral / Triplero',
]);

const DEFENSE_IDS: ReadonlySet<RivalScoutingCard['defensaSugerida']> = new Set([
  '2-1-2',
  '1-3-1',
  '3-2',
]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isString(value: unknown): value is string {
  return typeof value === 'string';
}

function isOptionalString(value: unknown): value is string | undefined {
  return value === undefined || typeof value === 'string';
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function isOptionalFiniteNumber(value: unknown): value is number | undefined {
  return value === undefined || isFiniteNumber(value);
}

function isBoolean(value: unknown): value is boolean {
  return typeof value === 'boolean';
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every(isString);
}

function isValidArray<T>(
  value: unknown,
  guard: (item: unknown) => item is T
): value is T[] {
  return Array.isArray(value) && value.every(guard);
}

function isOneOf<T extends string>(value: unknown, allowed: ReadonlySet<T>): value is T {
  return typeof value === 'string' && allowed.has(value as T);
}

function hasUniqueIds(items: ReadonlyArray<{ id: string }>): boolean {
  const seen = new Set<string>();
  for (const item of items) {
    if (seen.has(item.id)) return false;
    seen.add(item.id);
  }
  return true;
}

function isPlayerAttributes(value: unknown): value is PlayerAttributes {
  if (!isRecord(value)) return false;
  return (
    isFiniteNumber(value.velocidad) &&
    isFiniteNumber(value.resistencia) &&
    isFiniteNumber(value.defensaInteriorRebote) &&
    isFiniteNumber(value.defensaExteriorRobo)
  );
}

function isPlayer(value: unknown): value is Player {
  if (!isRecord(value)) return false;
  return (
    isString(value.id) &&
    isString(value.nombre) &&
    isFiniteNumber(value.dorsal) &&
    isFiniteNumber(value.estatura) &&
    isOneOf(value.rolPrimario, PLAYER_ROLES) &&
    (value.rolSecundario === undefined || isOneOf(value.rolSecundario, PLAYER_ROLES)) &&
    isPlayerAttributes(value.atributos) &&
    isOneOf(value.asistencia, ATTENDANCE_VALUES) &&
    isFiniteNumber(value.faltasEnVivo) &&
    isFiniteNumber(value.fatiga) &&
    isBoolean(value.esTitular) &&
    isBoolean(value.enBanca) &&
    isOptionalString(value.avatarColor)
  );
}

function isBoardToken(value: unknown): value is BoardToken {
  if (!isRecord(value)) return false;
  return (
    isString(value.id) &&
    isOneOf(value.type, TOKEN_TYPES) &&
    isOptionalString(value.playerId) &&
    isString(value.label) &&
    isOptionalFiniteNumber(value.number) &&
    isFiniteNumber(value.x) &&
    isFiniteNumber(value.y) &&
    (value.badge === undefined || value.badge === null || isOneOf(value.badge, OPPONENT_BADGES)) &&
    isOptionalFiniteNumber(value.fouls) &&
    isOptionalString(value.role)
  );
}

function isDrawingPoint(value: unknown): value is DrawingPoint {
  if (!isRecord(value)) return false;
  return isFiniteNumber(value.x) && isFiniteNumber(value.y);
}

function isDrawingPath(value: unknown): value is DrawingPath {
  if (!isRecord(value)) return false;
  return (
    isString(value.id) &&
    isValidArray(value.points, isDrawingPoint) &&
    isString(value.color) &&
    isFiniteNumber(value.width) &&
    isBoolean(value.isArrow) &&
    isOneOf(value.type, DRAWING_TYPES)
  );
}

function isPlayFrame(value: unknown): value is PlayFrame {
  if (!isRecord(value)) return false;
  return (
    isString(value.id) &&
    isString(value.nombre) &&
    isValidArray(value.tokens, isBoardToken) &&
    (value.trazos === undefined || isValidArray(value.trazos, isDrawingPath)) &&
    isOptionalFiniteNumber(value.duracionMs) &&
    isOptionalString(value.descripcion)
  );
}

function isPlaySequence(value: unknown): value is PlaySequence {
  if (!isRecord(value)) return false;
  return (
    isString(value.id) &&
    isString(value.nombre) &&
    isString(value.descripcion) &&
    isOneOf(value.tipo, SEQUENCE_TYPES) &&
    isValidArray(value.frames, isPlayFrame) &&
    value.frames.length >= 1 &&
    isString(value.createdAt) &&
    (value.puntosClave === undefined || isStringArray(value.puntosClave)) &&
    isOptionalString(value.subtitulo)
  );
}

function isTacticalCard(value: unknown): value is TacticalCard {
  if (!isRecord(value)) return false;
  return (
    isString(value.id) &&
    isOneOf(value.seccion, TACTICAL_SECTIONS) &&
    isString(value.titulo) &&
    isString(value.subtitulo) &&
    isStringArray(value.puntosClave) &&
    isString(value.detalles) &&
    isOptionalString(value.icono)
  );
}

function isMatchQuarterScore(value: unknown): value is MatchQuarterScore {
  if (!isRecord(value)) return false;
  return isFiniteNumber(value.cuervos) && isFiniteNumber(value.rival);
}

function isMatchRecord(value: unknown): value is MatchRecord {
  if (!isRecord(value)) return false;
  return (
    isString(value.id) &&
    isString(value.fecha) &&
    isString(value.equipoRival) &&
    isMatchQuarterScore(value.q1) &&
    isMatchQuarterScore(value.q2) &&
    isMatchQuarterScore(value.q3) &&
    isMatchQuarterScore(value.q4) &&
    isOneOf(value.defensaMasEfectiva, MATCH_DEFENSES) &&
    isOneOf(value.nivelEnergiaQ4, MATCH_ENERGIES) &&
    isOneOf(value.resultado, MATCH_RESULTS) &&
    isString(value.notasTacticas)
  );
}

function isScoutingKeyPlayer(
  value: unknown
): value is RivalScoutingCard['jugadoresClave'][number] {
  if (!isRecord(value)) return false;
  return (
    isFiniteNumber(value.dorsal) &&
    isOneOf(value.etiqueta, OPPONENT_BADGES) &&
    isString(value.instruccionDefensiva)
  );
}

function isRivalScoutingCard(value: unknown): value is RivalScoutingCard {
  if (!isRecord(value)) return false;
  return (
    isString(value.id) &&
    isString(value.nombreEquipo) &&
    isOneOf(value.ritmoDeJuego, SCOUTING_PACES) &&
    isValidArray(value.jugadoresClave, isScoutingKeyPlayer) &&
    isString(value.fortaleza) &&
    isString(value.debilidadAExplotar) &&
    isOneOf(value.defensaSugerida, DEFENSE_IDS) &&
    isString(value.notas)
  );
}

export function parseBackup(json: string): BackupData | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(json);
  } catch {
    return null;
  }

  if (!isRecord(parsed) || !isRecord(parsed.data)) {
    return null;
  }

  const data = parsed.data;

  const rawPlayers = data.players;
  if (!isValidArray(rawPlayers, isPlayer) || !hasUniqueIds(rawPlayers)) {
    return null;
  }

  const rawTokens = data.tokens;
  if (!isValidArray(rawTokens, isBoardToken) || !hasUniqueIds(rawTokens)) {
    return null;
  }

  const result: BackupData = {
    players: rawPlayers,
    tokens: rawTokens,
  };

  if (data.drawings !== undefined) {
    const rawDrawings = data.drawings;
    if (!isValidArray(rawDrawings, isDrawingPath)) {
      return null;
    }
    result.drawings = rawDrawings;
  }

  if (data.sequences !== undefined) {
    const rawSequences = data.sequences;
    if (!isValidArray(rawSequences, isPlaySequence) || !hasUniqueIds(rawSequences)) {
      return null;
    }
    result.sequences = rawSequences;
  }

  if (data.tacticalCards !== undefined) {
    const rawTacticalCards = data.tacticalCards;
    if (!isValidArray(rawTacticalCards, isTacticalCard)) {
      return null;
    }
    result.tacticalCards = rawTacticalCards;
  }

  if (data.matchLogs !== undefined) {
    const rawMatchLogs = data.matchLogs;
    if (!isValidArray(rawMatchLogs, isMatchRecord)) {
      return null;
    }
    result.matchLogs = rawMatchLogs;
  }

  if (data.scoutingCards !== undefined) {
    const rawScoutingCards = data.scoutingCards;
    if (!isValidArray(rawScoutingCards, isRivalScoutingCard)) {
      return null;
    }
    result.scoutingCards = rawScoutingCards;
  }

  return result;
}
