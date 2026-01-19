// app/api/evidencias/[id]/download/route.ts

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import path from "path";
import fs from "fs/promises";
import jwt from "jsonwebtoken";
import { UPLOAD_DIR } from "@/lib/fileValidation";
import { withAuth, JwtPayload } from "@/lib/auth";

/**
 * GET /api/evidencias/[id]/download
 * Endpoint seguro para descargar evidencias
 * Solo usuarios autorizados pueden descargar archivos
 */
async function handleGET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
  user: JwtPayload
) {
  try {
    const { id: evidenciaId } = await params;

    // Obtener evidencia de BD
    const evidencia = await prisma.evidencia.findUnique({
      where: { id: evidenciaId },
      include: { 
        denuncia: {
          select: {
            id: true,
            fiscalizador_asignado_id: true,
            estado: true,
          }
        }
      },
    });

    if (!evidencia) {
      return NextResponse.json(
        { error: "Evidencia no encontrada" },
        { status: 404 }
      );
    }

    // ✅ SEGURIDAD: Verificar permisos
    // Solo el fiscalizador asignado, el usuario que subió el archivo, o un admin pueden descargar
    const isOwner = evidencia.subido_por_id === user.userId;
    const isFiscalizador = evidencia.denuncia.fiscalizador_asignado_id === user.userId;
    const isAdmin = user.rol === "administrador";

    if (!isOwner && !isFiscalizador && !isAdmin) {
      return NextResponse.json(
        { error: "No tiene permisos para descargar esta evidencia" },
        { status: 403 }
      );
    }

    // Leer archivo del sistema
    const filePath = path.join(process.cwd(), UPLOAD_DIR, evidencia.url_archivo);
    
    let fileBuffer: Buffer;
    try {
      fileBuffer = await fs.readFile(filePath);
    } catch (error) {
      console.error("Error al leer archivo:", error);
      return NextResponse.json(
        { error: "El archivo no existe en el servidor" },
        { status: 404 }
      );
    }

    // Retornar archivo con headers de seguridad
    // Convertir Buffer a Uint8Array para compatibilidad con NextResponse
    return new NextResponse(new Uint8Array(fileBuffer), {
      status: 200,
      headers: {
        // Tipo de contenido validado
        "Content-Type": evidencia.tipo_archivo || "application/octet-stream",
        
        // Forzar descarga con el nombre original (sanitizado) con soporte UTF-8
        "Content-Disposition": `attachment; filename="${evidencia.nombre_archivo}"; filename*=UTF-8''${encodeURIComponent(evidencia.nombre_archivo || "evidencia")}`,
        
        // ✅ SEGURIDAD: Prevenir que el navegador ejecute el archivo
        "X-Content-Type-Options": "nosniff",
        
        // ✅ SEGURIDAD: Prevenir que el archivo se cargue en iframe
        "X-Frame-Options": "DENY",
        
        // Tamaño del archivo
        "Content-Length": fileBuffer.length.toString(),
      },
    });
  } catch (error) {
    if (error instanceof Error) {
      console.error("Error al descargar evidencia:", error.message);
    }
    return NextResponse.json(
      { error: "Error al descargar el archivo" },
      { status: 500 }
    );
  }
}

// ✅ SEGURIDAD: Middleware centralizado
export const GET = withAuth(handleGET);
