// app/api/usuarios/route.ts

import { NextResponse, NextRequest } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { withAuthSimple, JwtPayload } from "@/lib/auth";
import { sanitizeText } from "@/lib/sanitize";

/**
 * Genera un nombre de usuario único basado en el nombre completo
 */
const generateUniqueUsername = async (fullName: string): Promise<string> => {
  if (!fullName) {
    throw new Error("El nombre completo es requerido para generar un usuario.");
  }

  // Normalizar: minúsculas, sin tildes ni caracteres especiales (Pérez -> perez, Núñez -> nunez)
  const normalized = fullName
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z\s]/g, '');
  const parts = normalized.split(/\s+/).filter(p => p.length > 0);
  if (parts.length === 0) {
    throw new Error("El nombre completo no es válido.");
  }

  const initial = parts[0][0];
  const lastName = parts.length > 2 ? parts[2] : parts.length > 1 ? parts[1] : parts[0];
  
  let baseUsername = `${initial}${lastName}`.replace(/\s+/g, '');
  let finalUsername = baseUsername;
  let counter = 1;

  while (await prisma.user.findUnique({ where: { nombre_usuario: finalUsername } })) {
    finalUsername = `${baseUsername}${counter}`;
    counter++;
  }

  return finalUsername;
};

/**
 * GET /api/usuarios
 * Obtiene todos los usuarios
 * Requiere: rol de administrador
 */
async function handleGET(request: NextRequest, user: JwtPayload) {
  try {
    const users = await prisma.user.findMany({
      include: { rol: true },
      orderBy: { nombre: "asc" },
    });

    // SEGURIDAD: Nunca devolver el hash de la contraseña al cliente
    const usersWithoutPasswords = users.map((user) => {
      const { password_hash: _password_hash, ...userWithoutPassword } = user;
      return userWithoutPassword;
    });

    return NextResponse.json(usersWithoutPasswords);
  } catch (error) {
    console.error("Error al obtener usuarios:", error);
    return NextResponse.json(
      { error: "Error interno del servidor" },
      { status: 500 }
    );
  }
}

/**
 * POST /api/usuarios
 * Crea un nuevo usuario
 * Requiere: rol de administrador
 */
async function handlePOST(request: NextRequest, user: JwtPayload) {
  try {
    const body = await request.json();
    const { nombre, password, rol_id } = body;

    if (!nombre || !password || !rol_id) {
      return NextResponse.json(
        { error: "Faltan campos requeridos: nombre, password, rol_id" },
        { status: 400 }
      );
    }

    if (typeof password !== "string" || password.length < 6) {
      return NextResponse.json(
        { error: "La contraseña temporal debe tener al menos 6 caracteres." },
        { status: 400 }
      );
    }

    const nombreSanitizado = sanitizeText(String(nombre));
    if (nombreSanitizado.length < 3) {
      return NextResponse.json(
        { error: "El nombre completo no es válido." },
        { status: 400 }
      );
    }

    const nombre_usuario = await generateUniqueUsername(String(nombre));
    const salt = await bcrypt.genSalt(10);
    const password_hash = await bcrypt.hash(password, salt);

    const newUser = await prisma.user.create({
      data: {
        nombre: nombreSanitizado,
        nombre_usuario,
        password_hash,
        rol_id: Number(rol_id),
      },
    });

    const { password_hash: _, ...userWithoutPassword } = newUser;
    return NextResponse.json(userWithoutPassword, { status: 201 });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return NextResponse.json(
        { error: "El nombre de usuario ya existe" },
        { status: 409 }
      );
    }
    if (error instanceof Error) {
      return NextResponse.json(
        { error: `Error al crear el usuario: ${error.message}` },
        { status: 500 }
      );
    }
    return NextResponse.json(
      { error: "Error interno del servidor" },
      { status: 500 }
    );
  }
}

// SEGURIDAD: Middleware centralizado con restricción de rol
export const GET = withAuthSimple(handleGET, ['administrador']);
export const POST = withAuthSimple(handlePOST, ['administrador']);

