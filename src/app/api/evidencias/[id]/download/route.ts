// app/api/evidencias/[id]/download/route.ts

import { NextResponse, NextRequest } from "next/server";
import { PrismaClient } from "@prisma/client";
import jwt from "jsonwebtoken";
import { promises as fs } from "fs";
import path from "path";
import { UPLOAD_DIR } from "@/lib/fileValidation";

const prisma = new PrismaClient();

interface JwtPayload {
  userId: string;
  nombre: string;
  rol: string;
}

const verifyToken = (token: string) => {
  try {
    // ✅ SEGURIDAD: JWT_SECRET validado en lib/init.ts
    return jwt.verify(
      token,
      process.env.JWT_SECRET!
    ) as JwtPayload;
  } catch {
    return null;
  }
};

/**
 * Endpoint seguro para descargar evidencias
 * Solo usuarios autorizados pueden descargar archivos
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  // 1. Verificar autenticación
  const token = request.headers.get("Authorization")?.split(" ")[1];
  const decoded = token ? verifyToken(token) : null;
  
  if (!decoded) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  try {
    const { id: evidenciaId } = await params;

    // 2. Obtener evidencia de BD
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

    // 3. ✅ SEGURIDAD: Verificar permisos
    // Solo el fiscalizador asignado, el usuario que subió el archivo, o un admin pueden descargar
    const isOwner = evidencia.subido_por_id === decoded.userId;
    const isFiscalizador = evidencia.denuncia.fiscalizador_asignado_id === decoded.userId;
    const isAdmin = decoded.rol === "administrador";

    if (!isOwner && !isFiscalizador && !isAdmin) {
      return NextResponse.json(
        { error: "No tiene permisos para descargar esta evidencia" },
        { status: 403 }
      );
    }

    // 4. Leer archivo del sistema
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

    // 5. Retornar archivo con headers de seguridad
    // Convertir Buffer a Uint8Array para compatibilidad con NextResponse
    return new NextResponse(new Uint8Array(fileBuffer), {
      status: 200,
      headers: {
        // Tipo de contenido validado
        "Content-Type": evidencia.tipo_archivo || "application/octet-stream",
        
        // Forzar descarga con el nombre original (sanitizado)
        "Content-Disposition": `attachment; filename="${evidencia.nombre_archivo}"`,
        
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
