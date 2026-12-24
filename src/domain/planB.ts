import type { BoardToken, PlanBRecommendation, Player } from '../types';

export const getPlanBRecommendations = (
  players: Player[],
  tokens: BoardToken[]
): PlanBRecommendation[] => {
  const recommendations: PlanBRecommendation[] = [];

  // IDs of players currently on court (tactical board)
  const onCourtPlayerIds = new Set(
    tokens.filter((t) => t.type === 'cuervos' && t.playerId).map((t) => t.playerId as string)
  );

  // Evaluate only players who are starters or on court and have an active issue
  const problematicPlayers = players.filter(
    (p) =>
      (onCourtPlayerIds.has(p.id) || !p.enBanca) &&
      (p.asistencia === 'ausente' || p.faltasEnVivo >= 4 || p.fatiga >= 75)
  );

  // Dynamically identify the tallest post / Central Anchor on the team
  const maxTeamHeight = Math.max(...players.map((p) => p.estatura), 180);
  const usedBenchIds = new Set<string>();

  problematicPlayers.forEach((p) => {
    // Candidates must be present, off court, and free of foul or fatigue trouble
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
        const scoreA =
          a.atributos.defensaInteriorRebote * 0.6 +
          a.atributos.resistencia * 0.25 +
          (a.estatura / 200) * 1.5;
        const scoreB =
          b.atributos.defensaInteriorRebote * 0.6 +
          b.atributos.resistencia * 0.25 +
          (b.estatura / 200) * 1.5;
        return scoreB - scoreA;
      });

      const best = sortedByInsideDef[0];
      usedBenchIds.add(best.id);
      const matchScore = Math.min(
        98,
        Math.round(best.atributos.defensaInteriorRebote * 9 + best.atributos.resistencia)
      );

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
        const scoreA =
          a.atributos.velocidad * 1.5 +
          a.atributos.defensaExteriorRobo * 1.5 +
          a.atributos.resistencia;
        const scoreB =
          b.atributos.velocidad * 1.5 +
          b.atributos.defensaExteriorRobo * 1.5 +
          b.atributos.resistencia;
        return scoreB - scoreA;
      });

      const best = sorted[0];
      usedBenchIds.add(best.id);
      const matchScore = Math.min(
        96,
        Math.round((best.atributos.velocidad + best.atributos.defensaExteriorRobo) * 5)
      );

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
};
