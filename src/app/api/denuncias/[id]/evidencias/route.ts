// app/api/denuncias/[id]/evidencias/route.ts

import { NextResponse, NextRequest } from "next/server";
import { PrismaClient } from "@prisma/client";
import jwt from "jsonwebtoken";
import { promises as fs } from "fs";
import path from "path";
import {
  validateUploadedFile,
  sanitizeFileName,
  UPLOAD_DIR,
} from "@/lib/fileValidation";

const prisma = new PrismaClient();

export const config = {
  api: {
    bodyParser: false,
  },
};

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

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const authHeader = request.headers.get("Authorization");
  const token = authHeader?.split(" ")[1];
  const decoded = token ? verifyToken(token) : null;
  if (!decoded) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  try {
    const { id } = await params; // ← await aquí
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

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const token = request.headers.get("Authorization")?.split(" ")[1];
  const decoded = token ? verifyToken(token) : null;
  if (!decoded) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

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
        subido_por_id: decoded.userId,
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
