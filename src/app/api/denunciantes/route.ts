// app/api/denunciantes/route.ts

import { NextResponse, NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { withAuth } from "@/lib/auth";

/**
 * GET /api/denunciantes?q=texto
 * Sugerencias de denunciantes ya registrados mientras se escribe en el formulario:
 * por CI (si el texto son dígitos, desde 3) o por nombre (desde 3 letras).
 * Requiere: rol tecnico_control
 */
async function handleGET(request: NextRequest) {
  try {
    const q = (request.nextUrl.searchParams.get("q") || "").trim().slice(0, 100);
    if (q.length < 3) return NextResponse.json([]);

    const where = /^\d+$/.test(q)
      ? { ci: { startsWith: q } }
      : { nombre: { contains: q, mode: "insensitive" as const } };

    const denunciantes = await prisma.denunciante.findMany({
      where,
      select: { ci: true, nombre: true, contacto: true },
      orderBy: { fecha_actualizacion: "desc" },
      take: 8,
    });
    return NextResponse.json(denunciantes);
  } catch {
    return NextResponse.json({ error: "Error interno del servidor." }, { status: 500 });
  }
}

export const GET = withAuth(handleGET, ["tecnico_control"]);
