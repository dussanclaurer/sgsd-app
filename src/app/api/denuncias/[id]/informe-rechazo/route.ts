// app/api/denuncias/[id]/informe-rechazo/route.ts

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { withAuth, JwtPayload } from "@/lib/auth";
import { sanitizeAndValidateLongText } from "@/lib/sanitize";

/**
 * PATCH /api/denuncias/[id]/informe-rechazo
 * Actualiza el motivo de rechazo de una denuncia
 * Requiere: autenticación
 */
async function handlePATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
  user: JwtPayload
) {
  try {
    const { motivo_rechazo } = await request.json();
    
    // ✅ SEGURIDAD: Validar y sanitizar motivo_rechazo
    const motivoCheck = sanitizeAndValidateLongText(motivo_rechazo, 'Motivo de rechazo');
    
    if (!motivoCheck.valid) {
      return NextResponse.json(
        { error: motivoCheck.error },
        { status: 400 }
      );
    }

    const { id } = await params;

    const updatedDenuncia = await prisma.denuncia.update({
      where: { id },
      data: { 
        motivo_rechazo: motivoCheck.sanitized 
      },
    });

    return NextResponse.json(updatedDenuncia);
  } catch (e) {
    console.error("Error al guardar informe de rechazo:", e);
    return NextResponse.json(
      { error: "Error interno del servidor." },
      { status: 500 }
    );
  }
}

// ✅ SEGURIDAD: Middleware centralizado
export const PATCH = withAuth(handlePATCH);
