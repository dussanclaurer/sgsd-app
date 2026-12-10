// app/api/denuncias/[id]/evidencias/route.ts

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import fs from "fs/promises";
import path from "path";
import jwt from "jsonwebtoken";
import { fileTypeFromBuffer } from 'file-type';
import {
  validateUploadedFile,
  sanitizeFileName,
  UPLOAD_DIR,
} from "@/lib/fileValidation";
import { withAuth, JwtPayload } from "@/lib/auth";
import { sanitizeText } from "@/lib/sanitize";
import { registrarBitacora } from "@/lib/bitacora";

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
    
    // Transformar para devolver la URL de descarga segura
    const evidenciasConUrl = evidencias.map(ev => ({
      ...ev,
      // Reemplazamos el nombre interno por la URL pública del endpoint de descarga
      url_archivo: `/api/evidencias/${ev.id}/download`
    }));

    return NextResponse.json(evidenciasConUrl);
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
      include: { cronograma: { select: { estado: true } } },
    });
    if (!denuncia) {
      return NextResponse.json(
        { error: "Denuncia no encontrada." },
        { status: 404 }
      );
    }
    // Etapa de la evidencia según el estado de la denuncia:
    // - en observación: documentos presentados con la denuncia (REGISTRO)
    // - admitida: evidencias de la fiscalización (FISCALIZACION), con el cronograma aprobado
    if (denuncia.estado === "rechazada") {
      return NextResponse.json(
        { error: "No se pueden añadir evidencias a una denuncia rechazada." },
        { status: 403 }
      );
    }
    const etapa = denuncia.estado === "observacion" ? "REGISTRO" : "FISCALIZACION";
    // Flujo procesal: la gestión de evidencias de fiscalización se habilita cuando el
    // cronograma está APROBADO (las denuncias antiguas no requieren cronograma)
    const esDenunciaAntigua = !!denuncia.fecha_creacion_personalizada;
    if (etapa === "FISCALIZACION" && !esDenunciaAntigua && denuncia.cronograma?.estado !== "APROBADO") {
      return NextResponse.json(
        { error: "La gestión de evidencias se habilita cuando el cronograma está aprobado." },
        { status: 403 }
      );
    }

    const data = await request.formData();
    const file: File | null = data.get("file") as File | null;
    const description = sanitizeText((data.get("description") as string) || "");

    if (!file) {
      return NextResponse.json(
        { error: "Archivo no proporcionado" },
        { status: 400 }
      );
    }

    // SEGURIDAD: Convertir a buffer para validación
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    // SEGURIDAD: Validar archivo (magic bytes, tipo, tamaño)
    const validation = await validateUploadedFile(buffer, file.name, file.size);
    
    if (!validation.valid) {
      return NextResponse.json(
        { error: validation.error },
        { status: 400 }
      );
    }

    // SEGURIDAD: Usar directorio PRIVADO (no public/)
    const uploadDir = path.join(process.cwd(), UPLOAD_DIR);
    await fs.mkdir(uploadDir, { recursive: true });
    
    // SEGURIDAD: Usar nombre generado de forma segura
    const filePath = path.join(uploadDir, validation.safeFileName!);
    await fs.writeFile(filePath, buffer);

    // SEGURIDAD: Sanitizar nombre original para mostrar
    const sanitizedOriginalName = sanitizeFileName(file.name);

    // Guardar en BD con información validada
    const nuevaEvidencia = await prisma.$transaction(async (tx) => {
      const creada = await tx.evidencia.create({
        data: {
          denuncia_id: denunciaId,
          url_archivo: validation.safeFileName!, // Solo el nombre, no ruta completa
          nombre_archivo: sanitizedOriginalName, // Nombre sanitizado para mostrar
          tipo_archivo: validation.mimeType!, // Tipo VALIDADO, no el que envió el cliente
          descripcion: description || null,
          subido_por_id: user.userId,
          etapa,
        },
      });
      await registrarBitacora(tx, {
        denunciaId,
        usuarioId: user.userId,
        accion: "EVIDENCIA_SUBIDA",
        descripcion:
          etapa === "REGISTRO"
            ? `Documento de la denuncia subido: ${sanitizedOriginalName}.`
            : `Evidencia subida: ${sanitizedOriginalName}.`,
        detalle: { evidencia_id: creada.id },
      });
      return creada;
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

// SEGURIDAD: Middleware centralizado
export const GET = withAuth(handleGET);
export const POST = withAuth(handlePOST, ['tecnico_control']);
