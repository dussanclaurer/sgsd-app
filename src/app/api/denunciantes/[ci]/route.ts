// app/api/denunciantes/[ci]/route.ts

import { NextResponse, NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { withAuth } from "@/lib/auth";

/**
 * GET /api/denunciantes/[ci]
 * Devuelve el nombre y el contacto de un denunciante ya registrado,
 * para completar el formulario de registro a partir del CI.
 * Requiere: rol tecnico_control
 */
async function handleGET(
  request: NextRequest,
  { params }: { params: Promise<{ ci: string }> }
) {
  try {
    const { ci } = await params;
    if (!/^\d{6,10}$/.test(ci)) {
      return NextResponse.json({ error: "CI no válido." }, { status: 400 });
    }
    const denunciante = await prisma.denunciante.findUnique({
      where: { ci },
      select: { ci: true, nombre: true, contacto: true },
    });
    if (!denunciante) {
      return NextResponse.json({ error: "Denunciante no registrado." }, { status: 404 });
    }
    return NextResponse.json(denunciante);
  } catch {
    return NextResponse.json({ error: "Error interno del servidor." }, { status: 500 });
  }
}

export const GET = withAuth(handleGET, ["tecnico_control"]);
