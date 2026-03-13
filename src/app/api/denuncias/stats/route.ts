// app/api/denuncias/stats/route.ts

import { NextResponse, NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { withAuthSimple, JwtPayload } from "@/lib/auth";

/**
 * GET /api/denuncias/stats
 * Obtiene estadísticas e indicadores de desempeño (KPIs) de denuncias.
 * Requiere: autenticación
 */
async function handleGET(request: NextRequest, user: JwtPayload) {
  try {
    // ── 1. Conteos básicos de estado ──────────────────────────────────────────
    const [total, en_observacion, admitida, rechazada, informes_finales] =
      await Promise.all([
        prisma.denuncia.count(),
        prisma.denuncia.count({ where: { estado: "observacion" } }),
        prisma.denuncia.count({ where: { estado: "admitida" } }),
        prisma.denuncia.count({ where: { estado: "rechazada" } }),
        prisma.informeFinal.count(),
      ]);

    // ── 2. Distribución por tipo de falta ─────────────────────────────────────
    const porFaltaRaw = await prisma.denuncia.groupBy({
      by: ["falta"],
      _count: { falta: true },
    });
    const por_falta: Record<string, number> = {};
    for (const item of porFaltaRaw) {
      por_falta[item.falta] = item._count.falta;
    }

    // ── 3. Carga laboral por técnico/fiscalizador ─────────────────────────────
    const cargaRaw = await prisma.denuncia.groupBy({
      by: ["fiscalizador_asignado_id"],
      _count: { id: true },
    });

    // Obtener nombres de los usuarios fiscalizadores
    const fiscalizadorIds = cargaRaw.map((c) => c.fiscalizador_asignado_id);
    const fiscalizadores = await prisma.user.findMany({
      where: { id: { in: fiscalizadorIds } },
      select: { id: true, nombre: true },
    });
    const nombresMap = Object.fromEntries(
      fiscalizadores.map((f) => [f.id, f.nombre])
    );

    // Conteos de denuncias completadas (con informe final) por fiscalizador
    const completadasRaw = await prisma.denuncia.groupBy({
      by: ["fiscalizador_asignado_id"],
      where: { informeFinal: { isNot: null } },
      _count: { _all: true },
    });
    const completadasMap: Record<string, number> = {};
    for (const c of completadasRaw) {
      completadasMap[c.fiscalizador_asignado_id] = c._count._all;
    }

    const carga_laboral = cargaRaw.map((c) => ({
      fiscalizador_id: c.fiscalizador_asignado_id,
      nombre: nombresMap[c.fiscalizador_asignado_id] ?? "Desconocido",
      total_denuncias: c._count.id,
      completadas: completadasMap[c.fiscalizador_asignado_id] ?? 0,
      activas:
        c._count.id - (completadasMap[c.fiscalizador_asignado_id] ?? 0),
    }));

    // ── 4. Denuncias estancadas (admitidas sin cronograma) ────────────────────
    const estancadas = await prisma.denuncia.count({
      where: { estado: "admitida", cronograma: null },
    });

    // ── 5. Tiempo promedio de resolución (en días) ────────────────────────────
    // Calculado como: promedio de (InformeFinal.fecha_creacion - Denuncia.fecha_creacion)
    const tiempoPromedioRaw = await prisma.$queryRaw<
      { promedio_dias: number | null }[]
    >`
      SELECT AVG(
        EXTRACT(EPOCH FROM (inf.fecha_creacion - d.fecha_creacion)) / 86400
      )::float AS promedio_dias
      FROM "InformeFinal" inf
      INNER JOIN "Denuncia" d ON d.id = inf.denuncia_id
    `;

    const tiempo_promedio_dias =
      tiempoPromedioRaw[0]?.promedio_dias != null
        ? Math.round(tiempoPromedioRaw[0].promedio_dias * 10) / 10
        : null;

    // ── 6. Tasa de resolución ─────────────────────────────────────────────────
    const tasa_resolucion =
      total > 0 ? Math.round((informes_finales / total) * 100) : 0;

    return NextResponse.json({
      // KPIs básicos (compatibles con TecnicoDashboard)
      total,
      en_observacion,
      admitida,
      rechazada,
      informes_finales,
      // Nuevos KPIs para el panel de Indicadores
      por_falta,
      carga_laboral,
      estancadas,
      tiempo_promedio_dias,
      tasa_resolucion,
    });
  } catch (error) {
    console.error("Error al obtener estadísticas:", error);
    return NextResponse.json(
      { error: "Error interno del servidor" },
      { status: 500 }
    );
  }
}

// ✅ SEGURIDAD: Middleware centralizado
export const GET = withAuthSimple(handleGET);
