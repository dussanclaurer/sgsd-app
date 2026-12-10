// app/api/funcionarios/[id]/route.ts

import { NextResponse, NextRequest } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { withAuth } from "@/lib/auth";
import { validarFuncionario } from "@/lib/funcionarios";

/**
 * PUT /api/funcionarios/[id]
 * Edita los datos de un funcionario o lo activa/desactiva.
 * Los funcionarios no se eliminan: sus denuncias pasadas deben seguir vinculadas.
 * Requiere: rol administrador
 */
async function handlePUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();

    const actual = await prisma.funcionario.findUnique({ where: { id } });
    if (!actual) {
      return NextResponse.json({ error: "Funcionario no encontrado." }, { status: 404 });
    }

    const data: Prisma.FuncionarioUpdateInput = {};

    if (body.nombre !== undefined || body.cargo !== undefined || body.dependencia !== undefined || body.ci !== undefined) {
      const validacion = validarFuncionario({
        nombre: body.nombre ?? actual.nombre,
        cargo: body.cargo ?? actual.cargo,
        dependencia: body.dependencia ?? actual.dependencia,
        ci: body.ci ?? actual.ci ?? "",
      });
      if (!validacion.ok) {
        return NextResponse.json({ error: validacion.error }, { status: 400 });
      }
      Object.assign(data, validacion.datos);
    }
    if (body.activo !== undefined) {
      if (typeof body.activo !== "boolean") {
        return NextResponse.json({ error: "El campo activo debe ser verdadero o falso." }, { status: 400 });
      }
      data.activo = body.activo;
    }

    const funcionario = await prisma.funcionario.update({
      where: { id },
      data,
      select: { id: true, nombre: true, ci: true, cargo: true, dependencia: true, activo: true },
    });
    return NextResponse.json(funcionario);
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return NextResponse.json(
        { error: "Ya existe otro funcionario con ese CI en el catálogo." },
        { status: 409 }
      );
    }
    console.error("Error al actualizar funcionario:", error);
    return NextResponse.json({ error: "Error interno del servidor." }, { status: 500 });
  }
}

export const PUT = withAuth(handlePUT, ["administrador"]);
