// app/api/denuncias/[id]/evidencias/route.ts

import { NextResponse, NextRequest } from "next/server";
import { PrismaClient } from "@prisma/client";
import { promises as fs } from "fs";
import path from "path";
import {
  validateUploadedFile,
  sanitizeFileName,
  UPLOAD_DIR,
} from "@/lib/fileValidation";
import { withAuth, JwtPayload } from "@/lib/auth";

const prisma = new PrismaClient();

export const config = {
  api: {
    bodyParser: false,
  },
};

/**
 * GET /api/denuncias/[id]/evidencias
 * Obtiene todas las evidencias de una denuncia
 * Requiere: autenticación
 */
async function handleGET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
  user: JwtPayload
) {
  try {
    const { id } = await params;
    const evidencias = await prisma.evidencia.findMany({
      where: { denuncia_id: id },
      orderBy: { fecha_subida: "desc" },
    });
    return NextResponse.json(evidencias);
  } catch {
    return NextResponse.json(
      { error: "Error al obtener evidencias" },
      { status: 500 }
    );
  }
}

/**
 * POST /api/denuncias/[id]/evidencias
 * Sube una nueva evidencia a una denuncia
 * Requiere: autenticación
 */
async function handlePOST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
  user: JwtPayload
) {
  try {
    const { id: denunciaId } = await params;

    const denuncia = await prisma.denuncia.findUnique({
      where: { id: denunciaId },
    });
    if (denuncia?.estado !== "admitida") {
      return NextResponse.json(
        { error: "Solo se pueden añadir evidencias a denuncias admitidas." },
        { status: 403 }
      );
    }

    const data = await request.formData();
    const file: File | null = data.get("file") as File | null;
    const description: string = data.get("description") as string;

    if (!file) {
      return NextResponse.json(
        { error: "Archivo no proporcionado" },
        { status: 400 }
      );
    }

    // ✅ SEGURIDAD: Convertir a buffer para validación
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    // ✅ SEGURIDAD: Validar archivo (magic bytes, tipo, tamaño)
    const validation = await validateUploadedFile(buffer, file.name, file.size);
    
    if (!validation.valid) {
      return NextResponse.json(
        { error: validation.error },
        { status: 400 }
      );
    }

    // ✅ SEGURIDAD: Usar directorio PRIVADO (no public/)
    const uploadDir = path.join(process.cwd(), UPLOAD_DIR);
    await fs.mkdir(uploadDir, { recursive: true });
    
    // ✅ SEGURIDAD: Usar nombre generado de forma segura
    const filePath = path.join(uploadDir, validation.safeFileName!);
    await fs.writeFile(filePath, buffer);

    // ✅ SEGURIDAD: Sanitizar nombre original para mostrar
    const sanitizedOriginalName = sanitizeFileName(file.name);

    // Guardar en BD con información validada
    const nuevaEvidencia = await prisma.evidencia.create({
      data: {
        denuncia_id: denunciaId,
        url_archivo: validation.safeFileName!, // Solo el nombre, no ruta completa
        nombre_archivo: sanitizedOriginalName, // Nombre sanitizado para mostrar
        tipo_archivo: validation.mimeType!, // Tipo VALIDADO, no el que envió el cliente
        descripcion: description || null,
        subido_por_id: user.userId,
      },
    });

    return NextResponse.json(nuevaEvidencia, { status: 201 });
  } catch (error) {
    if (error instanceof Error) {
      console.error("Error al subir archivo:", error.message);
    }
    return NextResponse.json(
      { error: "Error al subir el archivo." },
      { status: 500 }
    );
  }
}

// ✅ SEGURIDAD: Middleware centralizado
export const GET = withAuth(handleGET);
export const POST = withAuth(handlePOST);
