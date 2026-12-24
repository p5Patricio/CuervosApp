# 🦅 CuervosApp

<div align="center">
  <img src="public/logo-cuervos.png" alt="Logo Oficial Cuervos Básquetbol" width="220" />

  **Progressive Web App (PWA) Táctil & Local-First para la Gestión Deportiva del Equipo Cuervos**
  
  [![Vite](https://img.shields.io/badge/Vite-6.1-646CFF?logo=vite&logoColor=white)](https://vitejs.dev/)
  [![React](https://img.shields.io/badge/React-18.3-61DAFB?logo=react&logoColor=black)](https://react.dev/)
  [![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
  [![Tailwind CSS](https://img.shields.io/badge/TailwindCSS-3.4-38B2AC?logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)
  [![Zustand](https://img.shields.io/badge/Zustand-5.0-black)](https://zustand-demo.pmnd.rs/)
  [![PWA](https://img.shields.io/badge/PWA-Ready-orange)](https://web.dev/progressive-web-apps/)
</div>

---

## 📋 Descripción del Proyecto

**CuervosApp** es una herramienta táctica y de sustituciones de alto rendimiento diseñada específicamente para el contexto competitivo del equipo de básquetbol **"Cuervos"**:
- **Contexto de Plantilla**: Contamos con **1 único jugador alto** (*Ancla Central*, Drigo #15, 1.96m) y un núcleo titular rápido y versátil (Pato #7, Diego #11, Martin #5 y Nico #23) dotado de una velocidad descomunal.
- **Contexto de Cancha**: Disputamos la liga en **cancha techada al aire libre** de medidas reglamentarias (28m x 15m), con alta propensión a la fatiga en el último cuarto debido a la temperatura y el desgaste físico.
- **Enfoque Visual**: Modo oscuro de **alto contraste** (Negro Obsidiana `#050505` / `#0A0A0C`, Naranja Básquetbol Reglamentario `#ED4B00`, Blanco Tiza `#F8FAFC` y Fichas Rivales Blanco Puro `#FFFFFF` con borde `#0F172A`) formulado para máxima legibilidad bajo el sol y las luminarias de la cancha.

---

## 🏀 Arquitectura de Módulos

### 1. Pizarra Táctica Interactiva Full-Screen (`TacticalBoard`)
- **Media Cancha Reglamentaria FIBA en SVG**: Proporciones matemáticas exactas a escala (línea de fondo, media cancha, arco de 3 puntos de 6.75m, zona pintada/llave de 4.90m x 5.80m, semicírculo de tiro libre, semicírculo de no carga, bloques de rebote y aro a 1.575m de fondo).
- **Fichas Arrastrables a 60fps con Pointer Events API**: Coordenadas normalizadas `0-100` con `touch-action: none` nativo para arrastre con los dedos en tablets y celulares sin tirones ni scroll del navegador.
  - **5 Fichas Cuervos**: Número dorsal, iniciales, rol y 5 puntos de faltas acumuladas en vivo.
  - **5 Fichas Rivales (O1 a O5)**: Alto contraste en blanco tiza (`#FFFFFF`) con borde oscuro (`#0F172A`). Doble toque táctil para asignar etiquetas de scouting instantáneas:
    - 🔥 `Tirador Letal` (Puntear encima, sin flotar)
    - ❄️ `Flotar (No tira)` (Dar 2 metros de distancia para descansar piernas y cerrar pintura)
    - 🛡️ `Poste Rival` (Box-out doble)
  - **1 Balón Naranja 🏀**: Arrastrable para simular la posición de la pelota.
- **Capa de Dibujo Táctico**: Alternancia instantánea entre `Modo Mover` y `Modo Pizarra` para trazar flechas de rotación, pantallas y cortes con el dedo.
- **Motor de Formaciones Defensivas Precargadas**:
  - **Zona 2-1-2 Compacta (Base Q1-Q3)**: Con simulación visual activa de la **Regla del Flote** (el defensor del lado débil se cierra 2 metros a la llave ahorrando piernas).
  - **Zona 1-3-1 Agresiva (Sorpresa Q4)**: Trampas dobles 2v1 en cabecera, bandas y esquinas con el corredor de fondo.
  - **Zona 3-2 Modificada (Anti-Tiradores)**: Regla sagrada donde el ala baja a la esquina y el único poste **nunca sale de la pintura**.
- **Simulador Interactivo de Jugadas 5 vs 5 (60fps Animation Engine)**:
  - Motor de animación continua con interpolación cúbica `requestAnimationFrame` para recrear trayectorias realistas sin saltos bruscos.
  - Barra de controles interactivos con Play (▶️), Pausa (⏸️), Reinicio (⏮️), Scrubber de pasos y selector de velocidad variable (`0.5x`, `1.0x`, `1.5x`, `2.0x`).
  - **Catálogo de 5 Jugadas Ofensivas Fundamentales 5v5 Precargadas**:
    1. ⚡ **Pick & Roll Central**: Bloqueo directo hombro a hombro, penetración dividiendo la ayuda y caída con pase de bolsillo (*pocket pass*) para definición bajo el aro.
    2. ⚡ **Horns (Cuernos)**: Doble pantalla alta en los codos del tiro libre con apertura en *Pop* perimetral y asistencia teledirigida a la esquina.
    3. ⚡ **Give & Go (Pasar y Cortar)**: Fundamento escolar letal; pase al ala a 45°, finta de retroceso y corte explosivo en V por delante del defensor para bandeja sin marca.
    4. ⚡ **Spain Pick & Roll**: Evolución élite FIBA; bloqueo directo al base combinado con pantalla ciega (*backscreen*) de un tirador a la espalda del poste rival.
    5. ⚡ **Motion Offense (Conceptos)**: Distribución 4 abiertos 1 interior, pase perimetral con bloqueo indirecto (*downscreen*) y cambio de ritmo en puerta atrás (*backdoor cut*).
  - Tarjetas de instrucción táctica en vivo con claves de ejecución para entrenadores y jugadores durante tiempos fuera.
- **Creador de Jugadas por Pasos (Frames)**: Diseña y guarda secuencias animadas personalizadas con nombres de fase y notas tácticas.
- **Modo Pantalla Completa Real**: Maximiza la cancha al 100% del viewport eliminando barras del navegador con HUD flotante compacto.

### 2. Plantilla & Motor de Sustituciones Inteligentes ("Plan B") (`RosterManager`)
- **CRUD de Jugadores**: Nombre, dorsal, estatura, atributos del 1 al 10 (`Velocidad`, `Resistencia Física`, `Defensa Interior/Rebote`, `Defensa Exterior/Robo`), estado de asistencia hoy (`Presente`/`Ausente`), faltas (0 a 5) y fatiga (0 a 100%).
- **Motor "Plan B" y Regla Crítica del Poste Alto**:
  - Si cualquier jugador acumula 4 faltas o se cansa, calcula el **Mejor Reemplazo Disponible**.
  - **Protocolo de Emergencia**: Si nuestro único jugador alto (`Ancla Central`, Drigo #15) sale por faltas o está ausente, el motor detecta automáticamente al jugador con mayor atributo de `Defensa Interior/Rebote` (Tomi Benítez #33 o Martin #5) para ocupar el centro de la llave.
  - **1-Click Board Sync**: Botón para volcar automáticamente el Plan B a la pizarra y reacomodar el sistema defensivo a 1-3-1 o 3-2.

### 3. Base de Conocimiento & Bitácora (`KnowledgeBase`)
- **Manual Táctico (Wiki del Equipo)**: Tarjetas editables con el Plan de Dosificación por Cuartos, las 3 Reglas de Oro (*Rebote en Pandilla*, *Verticalidad y Cero Faltas para el Poste*, *Regla del Flote*) y esquemas de contraataque.
- **Bitácora de Partidos**: Desglose cuarto por cuarto (Q1, Q2, Q3, Q4 Clutch), defensa más efectiva y nivel de energía en el último cuarto.
- **Scouting de Rivales**: Fichas de equipos con seguimiento de sus dorsales clave (a quién flotar y a quién presionar).

### 4. Arquitectura Local-First & Respaldo
- Persistencia automática en el navegador mediante `zustand/middleware/persist` (LocalStorage / IndexedDB).
- Función de **Exportación e Importación de archivo `.json` de respaldo** para sincronizar dispositivos en cualquier momento sin internet.

---

## 🛠️ Tecnologías Utilizadas

- **Framework**: React 18 + TypeScript + Vite 6
- **Estilos**: Tailwind CSS 3.4 (Paleta deportiva personalizada de alto contraste)
- **Iconografía**: `lucide-react`
- **Gestor de Estado**: Zustand 5 con middleware `persist`
- **PWA**: `vite-plugin-pwa` con Service Worker para funcionamiento offline completo
- **Interacción**: HTML5 Pointer Events (`onPointerDown`, `onPointerMove`, `onPointerUp`) con `setPointerCapture` y `touch-action: none`

---

## 🚀 Instalación y Puesta en Marcha

```bash
# 1. Clonar el repositorio
git clone https://github.com/p5Patricio/CuervosApp.git
cd CuervosApp

# 2. Instalar dependencias
npm install

# 3. Iniciar el servidor de desarrollo local
npm run dev

# 4. Compilar para producción (typecheck + bundle PWA)
npm run build

# 5. Previsualizar compilación de producción
npm run preview
```

---

## ✅ Verificaciones de Calidad

```bash
# Ejecutar ESLint sin advertencias
npm run lint

# Verificar tipos de TypeScript (app, configuración y pruebas)
npm run typecheck

# Ejecutar pruebas unitarias y de comportamiento (Vitest)
npm run test:unit

# Ejecutar suites de auditoría heredadas (Node)
npm run test:legacy

# Ejecutar todas las pruebas (unitarias + heredadas)
npm test

# Ejecutar el chequeo completo (lint, typecheck, test y build)
npm run check
```

---

## 🦅 Identidad y Paleta de Colores

| Color | Hex | Función Táctica |
| :--- | :--- | :--- |
| **Obsidiana Raíz** | `#050505` | Fondo base ultra oscuro antirreflejo |
| **Obsidiana Cancha** | `#0A0A0C` | Superficie de la cancha táctica y paneles |
| **Naranja Básquetbol** | `#ED4B00` | Identidad oficial Cuervos, acento principal y anillo central |
| **Blanco Puro** | `#FFFFFF` | Líneas reglamentarias FIBA y dorsales de alto contraste |
| **Blanco Tiza Rival** | `#FFFFFF` / `#0F172A` | Fichas oponentes O1-O5 de alto contraste con borde oscuro |
| **Rojo Alerta** | `#EF4444` | Advertencias críticas y alertas de faltas/fatiga |
| **Ámbar Balón** | `#F59E0B` | Balón de básquetbol e indicadores tácticos |

---

<div align="center">
  <sub>Desarrollado con rigor arquitectónico para el Club Cuervos Básquetbol.</sub>
</div>
