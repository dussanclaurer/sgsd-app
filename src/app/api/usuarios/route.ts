// app/api/usuarios/route.ts

import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { nombre, nombre_usuario, password, rol_id } = body;

    // Validación básica
    if (!nombre || !nombre_usuario || !password || !rol_id) {
      return NextResponse.json({ error: 'Faltan campos requeridos' }, { status: 400 });
    }

    // Hashear la contraseña
    const salt = await bcrypt.genSalt(10);
    const password_hash = await bcrypt.hash(password, salt);

    // Crear el usuario en la BD
    const newUser = await prisma.user.create({
      data: {
        nombre,
        nombre_usuario,
        password_hash,
        rol_id,
      },
    });
    
    // No devolver el hash de la contraseña en la respuesta
    const { password_hash: _, ...userWithoutPassword } = newUser;

    return NextResponse.json(userWithoutPassword, { status: 201 });

  } catch (error: any) {
    // Manejar error de usuario duplicado
    if (error.code === 'P2002') {
      return NextResponse.json({ error: 'El nombre de usuario ya existe' }, { status: 409 });
    }
    return NextResponse.json({ error: 'Error interno del servidor' }, { status: 500 });
  }
}