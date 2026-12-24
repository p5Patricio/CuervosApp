import type { BoardToken, Player } from '../types';

export const formatPlayerTokenLabel = (nombre: string): string =>
  nombre.trim().split(' ')[0].slice(0, 4).toUpperCase();

export const applyPlayerToToken = (
  token: BoardToken,
  player: Player,
  role?: string
): BoardToken => ({
  ...token,
  playerId: player.id,
  number: player.dorsal,
  label: formatPlayerTokenLabel(player.nombre),
  fouls: player.faltasEnVivo,
  ...(role !== undefined ? { role } : {}),
});

/**
 * Resolves live dorsal number, short label, and fouls on Cuervos court tokens
 * directly from the canonical player roster by playerId.
 */
export const resolveCourtTokens = (
  tokens: BoardToken[],
  players: Player[]
): BoardToken[] => {
  const playersById = new Map(players.map((p) => [p.id, p]));
  let changed = false;

  const resolved = tokens.map((token) => {
    if (token.type !== 'cuervos' || !token.playerId) return token;
    const player = playersById.get(token.playerId);
    if (!player) return token;

    const nextLabel = formatPlayerTokenLabel(player.nombre);
    if (
      token.number === player.dorsal &&
      token.label === nextLabel &&
      token.fouls === player.faltasEnVivo
    ) {
      return token;
    }

    changed = true;
    return applyPlayerToToken(token, player);
  });

  return changed ? resolved : tokens;
};

/**
 * Updates token coordinates from a target layout while preserving active
 * on-court substitutions, live fouls, and opponent scouting badges.
 */
export const mergeTokenPositions = (
  currentTokens: BoardToken[],
  targetTokens: BoardToken[]
): BoardToken[] => {
  const currentById = new Map(currentTokens.map((t) => [t.id, t]));

  return targetTokens.map((target) => {
    const current = currentById.get(target.id);
    if (!current) return { ...target };

    if (target.type === 'cuervos') {
      return {
        ...target,
        playerId: current.playerId,
        number: current.number,
        label: current.label,
        fouls: current.fouls,
        role: current.role ?? target.role,
      };
    }

    if (target.type === 'opponent') {
      return {
        ...target,
        badge: current.badge !== undefined ? current.badge : (target.badge ?? null),
      };
    }

    return { ...target };
  });
};

/**
 * Interpolates token coordinates from startTokens to endTokens at the given ease factor,
 * preserving active player identity and opponent badges from liveTokens.
 */
export const interpolateFrameTokens = (
  liveTokens: BoardToken[],
  startTokens: BoardToken[],
  endTokens: BoardToken[],
  ease: number
): BoardToken[] => {
  const endById = new Map(endTokens.map((t) => [t.id, t]));

  const interpolated = startTokens.map((start) => {
    const target = endById.get(start.id);
    if (!target) return { ...start };
    return {
      ...start,
      x: start.x + (target.x - start.x) * ease,
      y: start.y + (target.y - start.y) * ease,
    };
  });

  return mergeTokenPositions(liveTokens, interpolated);
};
