import { INITIAL_PLAYERS } from '../../data/seedData';
import { applyPlayerToToken } from '../../domain/courtTokens';
import { getPlanBRecommendations } from '../../domain/planB';
import type { PlanBRecommendation, Player } from '../../types';
import type { CuervosSliceCreator } from '../storeTypes';

export interface RosterSlice {
  players: Player[];
  selectedPlayerId: string | null;
  setSelectedPlayerId: (id: string | null) => void;
  addPlayer: (player: Omit<Player, 'id'>) => void;
  updatePlayer: (id: string, updates: Partial<Player>) => void;
  deletePlayer: (id: string) => void;
  toggleAttendance: (id: string) => void;
  incrementFouls: (id: string) => void;
  decrementFouls: (id: string) => void;
  setFatigue: (id: string, fatigue: number) => void;
  getSmartPlanB: () => PlanBRecommendation[];
  applyPlanBToBoard: (recommendation: PlanBRecommendation) => void;
  substitutePlayerOnBoard: (courtTokenId: string, benchPlayerId: string) => void;
}

export const createRosterSlice: CuervosSliceCreator<RosterSlice> = (set, get) => ({
  players: INITIAL_PLAYERS,
  selectedPlayerId: null,
  setSelectedPlayerId: (selectedPlayerId) => set({ selectedPlayerId }),

  addPlayer: (newPlayerData) => {
    const newPlayer: Player = {
      ...newPlayerData,
      id: `player-${Date.now()}`,
      faltasEnVivo: 0,
      fatiga: 0,
      enBanca: !newPlayerData.esTitular,
    };
    set((state) => {
      const nextPlayers = [...state.players, newPlayer];
      if (!newPlayer.esTitular && newPlayer.enBanca) {
        return { players: nextPlayers };
      }

      const validPlayerIds = new Set(state.players.map((p) => p.id));
      const availableToken = state.tokens.find(
        (t) => t.type === 'cuervos' && (!t.playerId || !validPlayerIds.has(t.playerId))
      );
      if (!availableToken) {
        return { players: nextPlayers };
      }

      const nextTokens = state.tokens.map((t) =>
        t.id === availableToken.id ? applyPlayerToToken(t, newPlayer) : t
      );
      return { players: nextPlayers, tokens: nextTokens };
    });
  },

  updatePlayer: (id, updates) =>
    set((state) => {
      const updatedPlayers = state.players.map((p) => (p.id === id ? { ...p, ...updates } : p));
      const target = updatedPlayers.find((p) => p.id === id);
      const updatedTokens = state.tokens.map((t) =>
        t.playerId === id && target ? applyPlayerToToken(t, target, target.rolPrimario) : t
      );
      return { players: updatedPlayers, tokens: updatedTokens };
    }),

  deletePlayer: (id) =>
    set((state) => ({
      players: state.players.filter((p) => p.id !== id),
      tokens: state.tokens.map((t) =>
        t.playerId === id ? { ...t, playerId: undefined } : t
      ),
    })),

  toggleAttendance: (id) =>
    set((state) => ({
      players: state.players.map((p) => {
        if (p.id !== id) return p;
        const nextAttendance = p.asistencia === 'presente' ? 'ausente' : 'presente';
        if (nextAttendance === 'ausente') {
          return {
            ...p,
            asistencia: 'ausente',
            esTitular: false,
            enBanca: true,
          };
        }
        const isOnCourt = state.tokens.some(
          (t) => t.type === 'cuervos' && t.playerId === id
        );
        return {
          ...p,
          asistencia: 'presente',
          esTitular: isOnCourt,
          enBanca: !isOnCourt,
        };
      }),
    })),

  incrementFouls: (id) =>
    set((state) => {
      const nextPlayers = state.players.map((p) => {
        if (p.id !== id) return p;
        const nextFouls = Math.min(5, p.faltasEnVivo + 1);
        return { ...p, faltasEnVivo: nextFouls };
      });
      const target = nextPlayers.find((p) => p.id === id);
      const nextTokens = state.tokens.map((t) =>
        t.playerId === id && target ? { ...t, fouls: target.faltasEnVivo } : t
      );
      return { players: nextPlayers, tokens: nextTokens };
    }),

  decrementFouls: (id) =>
    set((state) => {
      const nextPlayers = state.players.map((p) =>
        p.id === id ? { ...p, faltasEnVivo: Math.max(0, p.faltasEnVivo - 1) } : p
      );
      const target = nextPlayers.find((p) => p.id === id);
      const nextTokens = state.tokens.map((t) =>
        t.playerId === id && target ? { ...t, fouls: target.faltasEnVivo } : t
      );
      return { players: nextPlayers, tokens: nextTokens };
    }),

  setFatigue: (id, fatiga) =>
    set((state) => ({
      players: state.players.map((p) =>
        p.id === id ? { ...p, fatiga: Math.max(0, Math.min(100, fatiga)) } : p
      ),
    })),

  getSmartPlanB: () => {
    const { players, tokens } = get();
    return getPlanBRecommendations(players, tokens);
  },

  substitutePlayerOnBoard: (courtTokenId: string, benchPlayerId: string) => {
    const { tokens, players } = get();
    const courtToken = tokens.find((t) => t.id === courtTokenId && t.type === 'cuervos');
    const benchPlayer = players.find((p) => p.id === benchPlayerId);
    if (!courtToken || !benchPlayer) return;

    const prevPlayerId = courtToken.playerId;

    const updatedTokens = tokens.map((t) =>
      t.id === courtTokenId ? applyPlayerToToken(t, benchPlayer) : t
    );

    const updatedPlayers = players.map((p) => {
      if (p.id === benchPlayerId) return { ...p, enBanca: false, esTitular: true };
      if (p.id === prevPlayerId) return { ...p, enBanca: true, esTitular: false };
      return p;
    });

    set({ tokens: updatedTokens, players: updatedPlayers });
  },

  applyPlanBToBoard: (recommendation) => {
    const { tokens, players, loadFormation } = get();
    const affected = recommendation.jugadorAfectado;
    const sub = recommendation.reemplazoSugerido;

    // Replace player on board token
    const newTokens = tokens.map((token) => {
      if (
        token.playerId === affected.id ||
        (token.type === 'cuervos' && !token.playerId && token.number === affected.dorsal)
      ) {
        return applyPlayerToToken(token, sub, recommendation.puestoCubierto);
      }
      return token;
    });

    // Update player bench statuses
    const newPlayers = players.map((p) => {
      if (p.id === affected.id) return { ...p, enBanca: true, esTitular: false };
      if (p.id === sub.id) return { ...p, enBanca: false, esTitular: true };
      return p;
    });

    set({
      tokens: newTokens,
      players: newPlayers,
    });

    // If emergency tall player and defensive change recommended, load that formation
    if (recommendation.esEmergenciaPosteAlto && recommendation.cambioDefensivoSugerido) {
      loadFormation(recommendation.cambioDefensivoSugerido, 0);
    }
  },
});
