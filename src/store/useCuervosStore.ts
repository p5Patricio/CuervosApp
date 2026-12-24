import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { 
  Player, 
  BoardToken, 
  DrawingPath, 
  DefensiveFormation, 
  PlaySequence, 
  PlayFrame,
  PlanBRecommendation,
  TacticalCard, 
  MatchRecord, 
  RivalScoutingCard,
  ActiveTab,
  OpponentBadge
} from '../types';
import { 
  INITIAL_PLAYERS, 
  INITIAL_DEFENSES, 
  INITIAL_TACTICAL_CARDS, 
  INITIAL_MATCH_LOGS, 
  INITIAL_SCOUTING, 
  DEFAULT_BOARD_TOKENS 
} from '../data/seedData';
import { FUNDAMENTAL_5V5_PLAYS } from '../data/tacticalPlays';
import { parseBackup } from '../lib/backupValidation';
import { STORAGE_KEY } from '../lib/storageKey';

export const INITIAL_SEQUENCES: PlaySequence[] = [
  ...FUNDAMENTAL_5V5_PLAYS,
  {
    id: 'seq-default-1',
    nombre: 'Rotación 2-1-2 de Banda a Esquina',
    subtitulo: 'Defensa Zonal y Protección de Pintura',
    descripcion: 'Demostración de cómo se cierra el ala baja y el Ancla Central protege la verticalidad sin salir de la pintura.',
    tipo: 'defensiva',
    createdAt: '2026-10-18T00:00:00.000Z',
    puntosClave: [
      'El ala baja esprinta a la esquina para que Drigo nunca tenga que salir de la pintura.',
      'El lado débil aplica la Regla del Flote cerrando al rebote.',
      'Verticalidad estricta para evitar faltas tempranas del poste.',
    ],
    frames: [
      {
        id: 'frame-1',
        nombre: 'Paso 1: Balón al Centro',
        tokens: DEFAULT_BOARD_TOKENS,
        duracionMs: 1500,
        descripcion: 'Formación base 2-1-2 compacta. Drigo en el centro de la pintura, 2 guardias arriba.',
      },
      {
        id: 'frame-2',
        nombre: 'Paso 2: Pase a 45°',
        tokens: DEFAULT_BOARD_TOKENS.map((t) => {
          if (t.id === 'ball') return { ...t, x: 76, y: 44 };
          if (t.id === 'c-3') return { ...t, x: 70, y: 48 }; // SG presiona
          if (t.id === 'c-2') return { ...t, x: 46, y: 48 }; // PG ayuda al medio
          if (t.id === 'c-4') return { ...t, x: 34, y: 68 }; // SF flota (lado débil)
          if (t.id === 'c-1') return { ...t, x: 56, y: 66 }; // C lado fuerte
          if (t.id === 'o-3') return { ...t, x: 76, y: 38 };
          return t;
        }),
        duracionMs: 1500,
        descripcion: 'El balón va al ala. SG puntea el tiro, el lado débil (SF) se mete a la pintura aplicando la Regla del Flote.',
      },
      {
        id: 'frame-3',
        nombre: 'Paso 3: Balón a la Esquina Derecha',
        tokens: DEFAULT_BOARD_TOKENS.map((t) => {
          if (t.id === 'ball') return { ...t, x: 88, y: 82 };
          if (t.id === 'c-5') return { ...t, x: 82, y: 80 }; // PF cierra esquina
          if (t.id === 'c-1') return { ...t, x: 62, y: 74 }; // C vertical aro
          if (t.id === 'c-4') return { ...t, x: 42, y: 68 }; // SF rebote lado débil
          if (t.id === 'c-3') return { ...t, x: 72, y: 62 }; // SG baja trampa
          if (t.id === 'c-2') return { ...t, x: 54, y: 52 }; // PG codo
          if (t.id === 'o-3') return { ...t, x: 88, y: 76 };
          return t;
        }),
        duracionMs: 1500,
        descripcion: 'Balón a la esquina. El alero bajo cierra el tiro; Drigo NO sale, se queda fijo cuidando el rebote del aro.',
      },
    ],
  },
];

interface CuervosState {
  // Navigation & View Mode
  activeTab: ActiveTab;
  isFullScreen: boolean;
  setActiveTab: (tab: ActiveTab) => void;
  toggleFullScreen: () => void;

  // Tactical Board State
  tokens: BoardToken[];
  drawingMode: 'move' | 'draw';
  drawings: DrawingPath[];
  drawColor: string;
  drawWidth: number;
  activeFormationId: '2-1-2' | '1-3-1' | '3-2' | null;
  currentStepIndex: number;
  formations: DefensiveFormation[];
  isWeakSideFloatActive: boolean;

  // Sequences / Frames
  sequences: PlaySequence[];
  activeSequenceId: string | null;
  activeSequenceFrameIndex: number;
  isPlayingSequence: boolean;
  simulationSpeed: number;
  setSimulationSpeed: (speed: number) => void;

  // Tactical Board Actions
  setTokens: (tokens: BoardToken[]) => void;
  updateTokenPosition: (id: string, x: number, y: number) => void;
  updateOpponentBadge: (id: string, badge: OpponentBadge | null) => void;
  setDrawingMode: (mode: 'move' | 'draw') => void;
  setDrawColor: (color: string) => void;
  setDrawWidth: (width: number) => void;
  addDrawingPath: (path: DrawingPath) => void;
  clearDrawings: () => void;
  undoLastDrawing: () => void;
  resetTokensToDefault: () => void;
  loadFormation: (id: '2-1-2' | '1-3-1' | '3-2', stepIndex?: number) => void;
  setFormationStep: (stepIndex: number) => void;

  // Play Sequences Actions
  createSequence: (name: string, tipo: 'defensiva' | 'ofensiva') => string;
  addCurrentFrameToSequence: (sequenceId: string, frameName: string) => void;
  updateCurrentSequenceFrame: (sequenceId: string, frameIndex: number, frameName?: string) => void;
  deleteSequenceFrame: (sequenceId: string, frameIndex: number) => void;
  loadSequenceFrame: (sequenceId: string, frameIndex: number) => void;
  deleteSequence: (id: string) => void;
  setIsPlayingSequence: (playing: boolean) => void;

  // Roster & Substitutions State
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
  clearDemoRosterAndLogs: () => void;

  // Knowledge Base & Scouting State
  tacticalCards: TacticalCard[];
  matchLogs: MatchRecord[];
  scoutingCards: RivalScoutingCard[];
  addTacticalCard: (card: Omit<TacticalCard, 'id'>) => void;
  updateTacticalCard: (id: string, updates: Partial<TacticalCard>) => void;
  deleteTacticalCard: (id: string) => void;
  addMatchLog: (log: Omit<MatchRecord, 'id'>) => void;
  updateMatchLog: (id: string, updates: Partial<MatchRecord>) => void;
  deleteMatchLog: (id: string) => void;
  addScoutingCard: (card: Omit<RivalScoutingCard, 'id'>) => void;
  updateScoutingCard: (id: string, updates: Partial<RivalScoutingCard>) => void;
  deleteScoutingCard: (id: string) => void;

  // Backup & Reset Actions
  exportDatabaseJson: () => string;
  importDatabaseJson: (jsonString: string) => boolean;
  resetToSeedData: () => void;
}

type PersistedCuervosState = Pick<
  CuervosState,
  | 'players'
  | 'tokens'
  | 'drawings'
  | 'activeFormationId'
  | 'currentStepIndex'
  | 'sequences'
  | 'activeSequenceId'
  | 'activeSequenceFrameIndex'
  | 'simulationSpeed'
  | 'tacticalCards'
  | 'matchLogs'
  | 'scoutingCards'
>;

const formatPlayerTokenLabel = (nombre: string): string =>
  nombre.trim().split(' ')[0].slice(0, 4).toUpperCase();

const applyPlayerToToken = (token: BoardToken, player: Player, role?: string): BoardToken => ({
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
export const resolveCourtTokens = (tokens: BoardToken[], players: Player[]): BoardToken[] => {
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
export const mergeTokenPositions = (currentTokens: BoardToken[], targetTokens: BoardToken[]): BoardToken[] => {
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

export const useCuervosStore = create<CuervosState>()(
  persist(
    (set, get) => ({
      activeTab: 'pizarra',
      isFullScreen: false,
      setActiveTab: (tab) => set({ activeTab: tab }),
      toggleFullScreen: () => set((state) => ({ isFullScreen: !state.isFullScreen })),

      // Board
      tokens: resolveCourtTokens(DEFAULT_BOARD_TOKENS, INITIAL_PLAYERS),
      drawingMode: 'move',
      drawings: [],
      drawColor: '#ED4B00',
      drawWidth: 3,
      activeFormationId: '2-1-2',
      currentStepIndex: 0,
      formations: INITIAL_DEFENSES,
      isWeakSideFloatActive: false,

      // Sequences
      sequences: INITIAL_SEQUENCES,
      activeSequenceId: 'play-pick-and-roll',
      activeSequenceFrameIndex: 0,
      isPlayingSequence: false,
      simulationSpeed: 1,
      setSimulationSpeed: (simulationSpeed) => set({ simulationSpeed }),

      setTokens: (tokens) => set({ tokens }),

      updateTokenPosition: (id, x, y) =>
        set((state) => ({
          tokens: state.tokens.map((t) =>
            t.id === id ? { ...t, x: Math.max(5, Math.min(95, x)), y: Math.max(6, Math.min(93, y)) } : t
          ),
        })),

      updateOpponentBadge: (id, badge) =>
        set((state) => ({
          tokens: state.tokens.map((t) => (t.id === id ? { ...t, badge } : t)),
        })),

      setDrawingMode: (drawingMode) => set({ drawingMode }),
      setDrawColor: (drawColor) => set({ drawColor }),
      setDrawWidth: (drawWidth) => set({ drawWidth }),

      addDrawingPath: (path) =>
        set((state) => ({
          drawings: [...state.drawings, path],
        })),

      clearDrawings: () => set({ drawings: [] }),

      undoLastDrawing: () =>
        set((state) => ({
          drawings: state.drawings.slice(0, -1),
        })),

      resetTokensToDefault: () =>
        set((state) => ({
          tokens: mergeTokenPositions(state.tokens, DEFAULT_BOARD_TOKENS),
          activeFormationId: null,
          currentStepIndex: 0,
          isWeakSideFloatActive: false,
        })),

      loadFormation: (id, stepIndex = 0) => {
        const { formations, tokens, players } = get();
        const formation = formations.find((f) => f.id === id) || INITIAL_DEFENSES.find((f) => f.id === id);
        if (!formation) return;
        const step = formation.pasos[stepIndex] || formation.pasos[0];

        // Mantener a los 5 jugadores de Cuervos que están actualmente en la pizarra
        const currentCuervosTokens = tokens.filter((t) => t.type === 'cuervos');
        const usedTokenIds = new Set<string>();

        const updatedCuervos: BoardToken[] = step.cuervosCoords.map((coord, idx) => {
          // 1. Buscar ficha actual que tenga ese rol asignado o cuyo jugador tenga ese rolPrimario
          let matchedToken = currentCuervosTokens.find((t) => {
            if (usedTokenIds.has(t.id)) return false;
            const linkedPlayer = players.find((p) => p.id === t.playerId);
            return t.role === coord.role || linkedPlayer?.rolPrimario === coord.role;
          });

          // 2. Fallback: si hubo cambios o Plan B con roles distintos, usar la siguiente ficha disponible
          if (!matchedToken) {
            matchedToken = currentCuervosTokens.find((t) => !usedTokenIds.has(t.id)) || DEFAULT_BOARD_TOKENS[idx];
          }

          usedTokenIds.add(matchedToken.id);
          const linkedPlayer = players.find((p) => p.id === matchedToken!.playerId);

          return {
            ...matchedToken,
            role: coord.role,
            x: coord.x,
            y: coord.y,
            fouls: linkedPlayer ? linkedPlayer.faltasEnVivo : (matchedToken.fouls ?? 0),
            number: linkedPlayer ? linkedPlayer.dorsal : matchedToken.number,
          };
        });

        const currentOpponents = tokens.filter((t) => t.type === 'opponent');
        const updatedOpponents: BoardToken[] = step.opponentsCoords.map((coord, idx) => {
          const oppToken = currentOpponents[idx] || DEFAULT_BOARD_TOKENS[5 + idx];
          return {
            ...oppToken,
            label: coord.label,
            x: coord.x,
            y: coord.y,
            badge: oppToken.badge ?? coord.badge ?? null,
          };
        });

        set({
          tokens: [
            ...updatedCuervos,
            ...updatedOpponents,
            {
              id: 'ball',
              type: 'ball',
              label: '🏀',
              x: step.ballCoords.x,
              y: step.ballCoords.y,
            },
          ],
          activeFormationId: id,
          currentStepIndex: stepIndex,
          isWeakSideFloatActive: step.weakSideFloatActive,
        });
      },

      setFormationStep: (stepIndex) => {
        const { activeFormationId, loadFormation } = get();
        if (activeFormationId) {
          loadFormation(activeFormationId, stepIndex);
        }
      },

      // Sequence actions
      createSequence: (name, tipo) => {
        const id = `seq-${Date.now()}`;
        const newSeq: PlaySequence = {
          id,
          nombre: name,
          descripcion: 'Secuencia táctica personalizada de Cuervos',
          tipo,
          createdAt: new Date().toISOString(),
          frames: [
            {
              id: `frame-${Date.now()}-1`,
              nombre: 'Paso 1: Inicio',
              tokens: JSON.parse(JSON.stringify(get().tokens)),
              duracionMs: 1500,
            },
          ],
        };
        set((state) => ({
          sequences: [...state.sequences, newSeq],
          activeSequenceId: id,
          activeSequenceFrameIndex: 0,
        }));
        return id;
      },

      addCurrentFrameToSequence: (sequenceId, frameName) => {
        const currentTokens = JSON.parse(JSON.stringify(get().tokens));
        set((state) => ({
          sequences: state.sequences.map((seq) => {
            if (seq.id === sequenceId) {
              const newFrame: PlayFrame = {
                id: `frame-${Date.now()}`,
                nombre: frameName || `Paso ${seq.frames.length + 1}`,
                tokens: currentTokens,
                duracionMs: 1500,
              };
              return { ...seq, frames: [...seq.frames, newFrame] };
            }
            return seq;
          }),
        }));
      },

      updateCurrentSequenceFrame: (sequenceId, frameIndex, frameName) => {
        const currentTokens = JSON.parse(JSON.stringify(get().tokens)) as BoardToken[];
        set((state) => ({
          sequences: state.sequences.map((seq) => {
            if (seq.id !== sequenceId || frameIndex < 0 || frameIndex >= seq.frames.length) {
              return seq;
            }
            return {
              ...seq,
              frames: seq.frames.map((frame, idx) =>
                idx === frameIndex
                  ? {
                      ...frame,
                      tokens: currentTokens,
                      ...(frameName && frameName.trim() ? { nombre: frameName.trim() } : {}),
                    }
                  : frame
              ),
            };
          }),
        }));
      },

      deleteSequenceFrame: (sequenceId, frameIndex) => {
        const { sequences, activeSequenceId, activeSequenceFrameIndex, tokens } = get();
        const seq = sequences.find((s) => s.id === sequenceId);
        if (!seq || seq.frames.length <= 1) return;
        if (frameIndex < 0 || frameIndex >= seq.frames.length) return;

        const newFrames = seq.frames.filter((_, idx) => idx !== frameIndex);
        const clampedIndex = Math.max(0, Math.min(activeSequenceFrameIndex, newFrames.length - 1));
        const isActiveSequence = activeSequenceId === sequenceId;

        set({
          sequences: sequences.map((s) =>
            s.id === sequenceId ? { ...s, frames: newFrames } : s
          ),
          ...(isActiveSequence
            ? {
                activeSequenceFrameIndex: clampedIndex,
                tokens: mergeTokenPositions(tokens, newFrames[clampedIndex].tokens),
              }
            : {}),
        });
      },

      loadSequenceFrame: (sequenceId, frameIndex) => {
        const { sequences, tokens } = get();
        const seq = sequences.find((s) => s.id === sequenceId);
        if (!seq || !seq.frames[frameIndex]) return;
        set({
          tokens: mergeTokenPositions(tokens, seq.frames[frameIndex].tokens),
          activeSequenceId: sequenceId,
          activeSequenceFrameIndex: frameIndex,
        });
      },

      deleteSequence: (id) =>
        set((state) => ({
          sequences: state.sequences.filter((s) => s.id !== id),
          activeSequenceId: state.activeSequenceId === id ? null : state.activeSequenceId,
        })),

      setIsPlayingSequence: (isPlayingSequence) => set({ isPlayingSequence }),

      // Roster & Substitutions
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
        const recommendations: PlanBRecommendation[] = [];

        // IDs de jugadores actualmente en la cancha (pizarra)
        const onCourtPlayerIds = new Set(
          tokens.filter((t) => t.type === 'cuervos' && t.playerId).map((t) => t.playerId as string)
        );

        // Evaluar solo jugadores que son titulares o están en cancha y tienen un problema activo
        const problematicPlayers = players.filter(
          (p) =>
            (onCourtPlayerIds.has(p.id) || !p.enBanca) &&
            (p.asistencia === 'ausente' || p.faltasEnVivo >= 4 || p.fatiga >= 75)
        );

        // Identificar dinámicamente quién es el poste más alto / Ancla Central del equipo
        const maxTeamHeight = Math.max(...players.map((p) => p.estatura), 180);
        const usedBenchIds = new Set<string>();

        problematicPlayers.forEach((p) => {
          // Candidatos deben estar PRESENTES, EN LA BANCA (no en cancha) y sin problemas de faltas/fatiga
          const candidates = players.filter(
            (c) =>
              c.id !== p.id &&
              !onCourtPlayerIds.has(c.id) &&
              !usedBenchIds.has(c.id) &&
              c.asistencia === 'presente' &&
              c.faltasEnVivo < 4 &&
              c.fatiga < 75
          );

          if (candidates.length === 0) return;

          const isTallAnchor = p.rolPrimario === 'Ancla Central' || p.estatura === maxTeamHeight;

          let reasonDesc: 'ausente' | 'faltas_4' | 'faltas_5' | 'fatiga_alta' = 'ausente';
          if (p.asistencia === 'ausente') reasonDesc = 'ausente';
          else if (p.faltasEnVivo === 4) reasonDesc = 'faltas_4';
          else if (p.faltasEnVivo >= 5) reasonDesc = 'faltas_5';
          else if (p.fatiga >= 75) reasonDesc = 'fatiga_alta';

          if (isTallAnchor) {
            const sortedByInsideDef = [...candidates].sort((a, b) => {
              const scoreA = a.atributos.defensaInteriorRebote * 0.6 + a.atributos.resistencia * 0.25 + (a.estatura / 200) * 1.5;
              const scoreB = b.atributos.defensaInteriorRebote * 0.6 + b.atributos.resistencia * 0.25 + (b.estatura / 200) * 1.5;
              return scoreB - scoreA;
            });

            const best = sortedByInsideDef[0];
            usedBenchIds.add(best.id);
            const matchScore = Math.min(98, Math.round(best.atributos.defensaInteriorRebote * 9 + best.atributos.resistencia));

            recommendations.push({
              id: `rec-${p.id}-${best.id}`,
              jugadorAfectado: p,
              motivo: reasonDesc,
              reemplazoSugerido: best,
              scoreMatch: matchScore,
              puestoCubierto: 'Ancla Central',
              esEmergenciaPosteAlto: true,
              consejoTactico: `⚠️ ALERTA CRÍTICA: Nuestro Ancla Central (${p.nombre}) no puede continuar en cancha. ${best.nombre} (#${best.dorsal}) entra a proteger la pintura (${best.atributos.defensaInteriorRebote}/10 en Def. Interior). Se recomienda pasar a Zona 1-3-1 o 3-2 para presionar líneas de pase y obligar al Rebote en Pandilla de los 5 jugadores.`,
              cambioDefensivoSugerido: '1-3-1',
            });
          } else {
            const sorted = [...candidates].sort((a, b) => {
              const scoreA = a.atributos.velocidad * 1.5 + a.atributos.defensaExteriorRobo * 1.5 + a.atributos.resistencia;
              const scoreB = b.atributos.velocidad * 1.5 + b.atributos.defensaExteriorRobo * 1.5 + b.atributos.resistencia;
              return scoreB - scoreA;
            });

            const best = sorted[0];
            usedBenchIds.add(best.id);
            const matchScore = Math.min(96, Math.round((best.atributos.velocidad + best.atributos.defensaExteriorRobo) * 5));

            recommendations.push({
              id: `rec-${p.id}-${best.id}`,
              jugadorAfectado: p,
              motivo: reasonDesc,
              reemplazoSugerido: best,
              scoreMatch: matchScore,
              puestoCubierto: p.rolPrimario,
              esEmergenciaPosteAlto: false,
              consejoTactico: `${best.nombre} (#${best.dorsal}) ingresa por ${p.nombre} aportando piernas frescas (${100 - best.fatiga}% energía) y velocidad (${best.atributos.velocidad}/10).`,
            });
          }
        });

        return recommendations;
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

      clearDemoRosterAndLogs: () => {
        set({
          matchLogs: [],
          scoutingCards: [],
          players: [],
          tokens: DEFAULT_BOARD_TOKENS.map((t) => ({ ...t, playerId: undefined, fouls: 0 })),
          drawings: [],
        });
      },

      applyPlanBToBoard: (recommendation) => {
        const { tokens, players, loadFormation } = get();
        const affected = recommendation.jugadorAfectado;
        const sub = recommendation.reemplazoSugerido;

        // Replace player on board token
        const newTokens = tokens.map((token) => {
          if (token.playerId === affected.id || (token.type === 'cuervos' && !token.playerId && token.number === affected.dorsal)) {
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

        // If emergency tall player and defensive change recommended, suggest loading that formation
        if (recommendation.esEmergenciaPosteAlto && recommendation.cambioDefensivoSugerido) {
          loadFormation(recommendation.cambioDefensivoSugerido, 0);
        }
      },

      // Knowledge Base
      tacticalCards: INITIAL_TACTICAL_CARDS,
      matchLogs: INITIAL_MATCH_LOGS,
      scoutingCards: INITIAL_SCOUTING,

      addTacticalCard: (card) =>
        set((state) => ({
          tacticalCards: [...state.tacticalCards, { ...card, id: `card-${Date.now()}` }],
        })),

      updateTacticalCard: (id, updates) =>
        set((state) => ({
          tacticalCards: state.tacticalCards.map((c) => (c.id === id ? { ...c, ...updates } : c)),
        })),

      deleteTacticalCard: (id) =>
        set((state) => ({
          tacticalCards: state.tacticalCards.filter((c) => c.id !== id),
        })),

      addMatchLog: (log) =>
        set((state) => ({
          matchLogs: [{ ...log, id: `match-${Date.now()}` }, ...state.matchLogs],
        })),

      updateMatchLog: (id, updates) =>
        set((state) => ({
          matchLogs: state.matchLogs.map((m) => (m.id === id ? { ...m, ...updates } : m)),
        })),

      deleteMatchLog: (id) =>
        set((state) => ({
          matchLogs: state.matchLogs.filter((m) => m.id !== id),
        })),

      addScoutingCard: (card) =>
        set((state) => ({
          scoutingCards: [...state.scoutingCards, { ...card, id: `scout-${Date.now()}` }],
        })),

      updateScoutingCard: (id, updates) =>
        set((state) => ({
          scoutingCards: state.scoutingCards.map((s) => (s.id === id ? { ...s, ...updates } : s)),
        })),

      deleteScoutingCard: (id) =>
        set((state) => ({
          scoutingCards: state.scoutingCards.filter((s) => s.id !== id),
        })),

      // Backup & Restore
      exportDatabaseJson: () => {
        const state = get();
        const exportData = {
          app: 'CuervosApp',
          version: '1.0.0',
          exportedAt: new Date().toISOString(),
          data: {
            players: state.players,
            tokens: state.tokens,
            drawings: state.drawings,
            sequences: state.sequences,
            tacticalCards: state.tacticalCards,
            matchLogs: state.matchLogs,
            scoutingCards: state.scoutingCards,
          },
        };
        return JSON.stringify(exportData, null, 2);
      },

      importDatabaseJson: (jsonString) => {
        const data = parseBackup(jsonString);
        if (!data) {
          return false;
        }

        const current = get();
        const nextSequences = data.sequences ?? current.sequences;
        const hasActiveSequence =
          current.activeSequenceId !== null &&
          nextSequences.some((seq) => seq.id === current.activeSequenceId);
        const nextActiveSequenceId = hasActiveSequence
          ? current.activeSequenceId
          : (nextSequences[0]?.id ?? null);

        set({
          players: data.players,
          tokens: data.tokens,
          drawings: data.drawings ?? [],
          sequences: nextSequences,
          tacticalCards: data.tacticalCards ?? current.tacticalCards,
          matchLogs: data.matchLogs ?? current.matchLogs,
          scoutingCards: data.scoutingCards ?? current.scoutingCards,
          isPlayingSequence: false,
          selectedPlayerId: null,
          activeSequenceId: nextActiveSequenceId,
          activeSequenceFrameIndex: 0,
        });
        return true;
      },

      resetToSeedData: () => {
        set({
          players: INITIAL_PLAYERS,
          tokens: resolveCourtTokens(DEFAULT_BOARD_TOKENS, INITIAL_PLAYERS),
          drawings: [],
          formations: INITIAL_DEFENSES,
          activeFormationId: '2-1-2',
          currentStepIndex: 0,
          sequences: INITIAL_SEQUENCES,
          activeSequenceId: 'play-pick-and-roll',
          activeSequenceFrameIndex: 0,
          isPlayingSequence: false,
          simulationSpeed: 1,
          tacticalCards: INITIAL_TACTICAL_CARDS,
          matchLogs: INITIAL_MATCH_LOGS,
          scoutingCards: INITIAL_SCOUTING,
        });
      },
    }),
    {
      name: STORAGE_KEY,
      version: 2,
      partialize: (state) => ({
        players: state.players,
        tokens: state.tokens,
        drawings: state.drawings,
        activeFormationId: state.activeFormationId,
        currentStepIndex: state.currentStepIndex,
        sequences: state.sequences,
        activeSequenceId: state.activeSequenceId,
        activeSequenceFrameIndex: state.activeSequenceFrameIndex,
        simulationSpeed: state.simulationSpeed,
        tacticalCards: state.tacticalCards,
        matchLogs: state.matchLogs,
        scoutingCards: state.scoutingCards,
      }),
      migrate: (persistedState: unknown, version: number): PersistedCuervosState => {
        if (!persistedState || typeof persistedState !== 'object') {
          return persistedState as PersistedCuervosState;
        }

        let nextState: Partial<PersistedCuervosState> = {
          ...(persistedState as Partial<PersistedCuervosState>),
        };

        if (version < 2) {
          const existingSeqs: PlaySequence[] = nextState.sequences || [];
          const missingPlays = FUNDAMENTAL_5V5_PLAYS.filter(
            (p) => !existingSeqs.some((s) => s.id === p.id)
          );
          nextState = {
            ...nextState,
            sequences: [...missingPlays, ...existingSeqs],
            activeSequenceId: nextState.activeSequenceId || 'play-pick-and-roll',
            simulationSpeed: nextState.simulationSpeed || 1,
          };
        }

        if (Array.isArray(nextState.players)) {
          const initialPlayersById = new Map(INITIAL_PLAYERS.map((p) => [p.id, p]));
          const hasLegacySeedNames = nextState.players.some(
            (p) =>
              typeof p?.nombre === 'string' &&
              (p.nombre.includes('Mateo') || p.nombre.includes('Joaco'))
          );

          if (hasLegacySeedNames) {
            nextState.players = nextState.players.map((p) => {
              const seedMatch = initialPlayersById.get(p.id);
              return seedMatch ? { ...p, nombre: seedMatch.nombre } : p;
            });
          }
        }

        if (Array.isArray(nextState.tokens) && Array.isArray(nextState.players)) {
          nextState.tokens = resolveCourtTokens(nextState.tokens, nextState.players);
        }

        return nextState as PersistedCuervosState;
      },
      storage: createJSONStorage(() => localStorage),
    }
  )
);
