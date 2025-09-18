// app/api/usuarios/route.ts

import { NextResponse, NextRequest } from "next/server";
import { Prisma, PrismaClient } from "@prisma/client";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

interface JwtPayload {
  userId: string;
  nombre: string;
  rol: string;
}

const verifyToken = (token: string) => {
  try {
    return jwt.verify(
      token,
      process.env.JWT_SECRET || "default-secret-key"
    ) as JwtPayload;
  } catch {
    return null;
  }
};

export async function GET(request: NextRequest) {
  const token = request.headers.get("Authorization")?.split(" ")[1];
  const decoded = token ? verifyToken(token) : null;

  if (!decoded || decoded.rol !== "administrador") {
    return NextResponse.json({ error: "Acceso denegado." }, { status: 403 });
  }

  try {
    const users = await prisma.user.findMany({
      include: { rol: true },
      orderBy: { nombre: "asc" },
    });

    const usersWithoutPasswords = users.map((user) => {
      const { password_hash, ...userWithoutPassword } = user;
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

export async function POST(request: Request) {
  const token = request.headers.get("Authorization")?.split(" ")[1];
  const decoded = token ? verifyToken(token) : null;
  if (!decoded || decoded.rol !== "administrador") {
    return NextResponse.json({ error: "Acceso denegado." }, { status: 403 });
  }

  try {
    const body = await request.json();
    const { nombre, nombre_usuario, password, rol_id } = body;

    if (!nombre || !nombre_usuario || !password || !rol_id) {
      return NextResponse.json(
        { error: "Faltan campos requeridos" },
        { status: 400 }
      );
    }

    const salt = await bcrypt.genSalt(10);
    const password_hash = await bcrypt.hash(password, salt);

    const newUser = await prisma.user.create({
      data: {
        nombre,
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
    return NextResponse.json(
      { error: "Error interno del servidor" },
      { status: 500 }
    );
  }
}
