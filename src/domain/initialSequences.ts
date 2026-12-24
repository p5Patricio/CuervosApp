import { DEFAULT_BOARD_TOKENS } from '../data/seedData';
import { FUNDAMENTAL_5V5_PLAYS } from '../data/tacticalPlays';
import type { PlaySequence } from '../types';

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
          if (t.id === 'c-3') return { ...t, x: 70, y: 48 }; // SG pressures ball
          if (t.id === 'c-2') return { ...t, x: 46, y: 48 }; // PG helps middle
          if (t.id === 'c-4') return { ...t, x: 34, y: 68 }; // SF floats (weak side)
          if (t.id === 'c-1') return { ...t, x: 56, y: 66 }; // C strong side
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
          if (t.id === 'c-5') return { ...t, x: 82, y: 80 }; // PF closes corner
          if (t.id === 'c-1') return { ...t, x: 62, y: 74 }; // C vertical at rim
          if (t.id === 'c-4') return { ...t, x: 42, y: 68 }; // SF weak-side rebound
          if (t.id === 'c-3') return { ...t, x: 72, y: 62 }; // SG drops to trap
          if (t.id === 'c-2') return { ...t, x: 54, y: 52 }; // PG elbow
          if (t.id === 'o-3') return { ...t, x: 88, y: 76 };
          return t;
        }),
        duracionMs: 1500,
        descripcion: 'Balón a la esquina. El alero bajo cierra el tiro; Drigo NO sale, se queda fijo cuidando el rebote del aro.',
      },
    ],
  },
];
