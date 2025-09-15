// app/api/usuarios/route.ts

import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

const verifyToken = (token: string) => {
    try {
        return jwt.verify(token, process.env.JWT_SECRET || 'default-secret-key');
    } catch (error) {
        return null;
    }
};

export async function GET(request: Request) {
  const token = request.headers.get('Authorization')?.split(' ')[1];
  const decoded: any = token ? verifyToken(token) : null;

  if (!decoded || decoded.rol !== 'administrador') {
    return NextResponse.json({ error: 'Acceso denegado.' }, { status: 403 });
  }

  try {
    const adminRole = await prisma.role.findUnique({
      where: { nombre: 'administrador' },
    });

    if (!adminRole) {
      return NextResponse.json({ error: 'Rol administrador no encontrado.' }, { status: 500 });
    }

    const users = await prisma.user.findMany({
      where: {
        rol_id: {
          not: adminRole.id,
        },
      },
      include: { rol: true },
      orderBy: { nombre: 'asc' },
    });

    const usersWithoutPasswords = users.map(user => {
      const { password_hash, ...userWithoutPassword } = user;
      return userWithoutPassword;
    });

    return NextResponse.json(usersWithoutPasswords);
  } catch (error) {
    console.error('Error al obtener usuarios:', error);
    return NextResponse.json({ error: 'Error interno del servidor' }, { status: 500 });
  }
}

export async function POST(request: Request) {
    const token = request.headers.get('Authorization')?.split(' ')[1];
    const decoded: any = token ? verifyToken(token) : null;
    if (!decoded || decoded.rol !== 'administrador') {
        return NextResponse.json({ error: 'Acceso denegado.' }, { status: 403 });
    }

    try {
        const body = await request.json();
        const { nombre, nombre_usuario, password, rol_id } = body;

        if (!nombre || !nombre_usuario || !password || !rol_id) {
            return NextResponse.json({ error: 'Faltan campos requeridos' }, { status: 400 });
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

    } catch (error: any) {
        if (error.code === 'P2002') {
            return NextResponse.json({ error: 'El nombre de usuario ya existe' }, { status: 409 });
        }
        return NextResponse.json({ error: 'Error interno del servidor' }, { status: 500 });
    }
}