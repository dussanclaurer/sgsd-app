// app/api/funcionarios/route.ts

import { NextResponse, NextRequest } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { withAuthSimple, JwtPayload } from "@/lib/auth";
import { palabrasDeBusqueda, validarFuncionario } from "@/lib/funcionarios";

/**
 * GET /api/funcionarios?q=texto&todos=1
 * Busca funcionarios del catálogo por nombre, cargo, dependencia o CI (sin importar acentos).
 * - Técnico / Encargado: solo funcionarios activos, hasta 20 resultados (buscador del registro).
 * - Administrador con todos=1: activos e inactivos, con el número de denuncias de cada uno.
 */
async function handleGET(request: NextRequest, user: JwtPayload) {
  try {
    const params = request.nextUrl.searchParams;
    const palabras = palabrasDeBusqueda(params.get("q"));
    const vistaAdmin = user.rol === "administrador" && params.get("todos") === "1";

    const where: Prisma.FuncionarioWhereInput = {
      AND: palabras.map((p) => ({ busqueda: { contains: p } })),
      ...(vistaAdmin ? {} : { activo: true }),
    };

    const funcionarios = await prisma.funcionario.findMany({
      where,
      orderBy: { nombre: "asc" },
      take: vistaAdmin ? 1000 : 20,
      select: {
        id: true,
        nombre: true,
        ci: true,
        cargo: true,
        dependencia: true,
        activo: true,
        ...(vistaAdmin ? { _count: { select: { denuncias: true } } } : {}),
      },
    });
    return NextResponse.json(funcionarios);
  } catch (error) {
    console.error("Error al buscar funcionarios:", error);
    return NextResponse.json({ error: "Error interno del servidor." }, { status: 500 });
  }
}

/**
 * POST /api/funcionarios
 * Agrega un funcionario al catálogo a mano.
 * Lo puede hacer el Administrador o el Técnico desde el formulario de registro,
 * para que el registro de una denuncia no dependa de que la lista esté al día.
 */
async function handlePOST(request: NextRequest) {
  try {
    const body = await request.json();
    const validacion = validarFuncionario(body ?? {});
    if (!validacion.ok) {
      return NextResponse.json({ error: validacion.error }, { status: 400 });
    }
    const funcionario = await prisma.funcionario.create({
      data: validacion.datos,
      select: { id: true, nombre: true, ci: true, cargo: true, dependencia: true, activo: true },
    });
    return NextResponse.json(funcionario, { status: 201 });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return NextResponse.json(
        { error: "Ya existe un funcionario con ese CI en el catálogo." },
        { status: 409 }
      );
    }
    console.error("Error al crear funcionario:", error);
    return NextResponse.json({ error: "Error interno del servidor." }, { status: 500 });
  }
}

export const GET = withAuthSimple(handleGET, [
  "tecnico_control",
  "encargado_fiscalizacion",
  "administrador",
]);
export const POST = withAuthSimple(handlePOST, ["administrador", "tecnico_control"]);
