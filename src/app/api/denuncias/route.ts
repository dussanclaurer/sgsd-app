// app/api/denuncias/route.ts

import { NextResponse, NextRequest } from "next/server";
import { Prisma, TipoFalta } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { withAuthSimple, JwtPayload } from "@/lib/auth";
import { registrarBitacora } from "@/lib/bitacora";
import { sanitizeText, sanitizeAndValidateLongText } from "@/lib/sanitize";
import { validarDenunciante, DatosDenunciante } from "@/lib/funcionarios";
import { addBusinessDays, DIAS_HABILES_ADMISION } from "@/lib/plazos";
import {
  prepararArchivo,
  guardarArchivos,
  eliminarArchivos,
  ArchivoPreparado,
  MAX_ARCHIVOS_REGISTRO,
} from "@/lib/evidencias";

const MAX_PERSONAS = 10;

/**
 * Genera el siguiente código de denuncia del año en curso: DEN-AAAA-NNN.
 * Toma el mayor correlativo existente del año (no el conteo de filas),
 * de modo que no se repiten códigos y se admiten correlativos de más de 3 dígitos.
 */
async function generarCodigoDenuncia(): Promise<string> {
  const year = new Date().getFullYear();
  const prefijo = `DEN-${year}-`;
  const existentes = await prisma.denuncia.findMany({
    where: { codigo_denuncia: { startsWith: prefijo } },
    select: { codigo_denuncia: true },
  });
  const maximo = existentes.reduce((max, { codigo_denuncia }) => {
    const n = parseInt(codigo_denuncia.slice(prefijo.length), 10);
    return Number.isNaN(n) ? max : Math.max(max, n);
  }, 0);
  return `${prefijo}${(maximo + 1).toString().padStart(3, "0")}`;
}

/**
 * POST /api/denuncias
 * -----------------------------------------------------
 * Crea una nueva denuncia en el sistema.
 * -----------------------------------------------------
 * Requiere: rol tecnico_control
 */
async function handlePOST(request: NextRequest, user: JwtPayload) {
  // Archivos escritos en disco: se eliminan si la denuncia no llega a guardarse
  let archivosGuardados: ArchivoPreparado[] = [];
  try {
    // 1. Recepción y Extracción de Datos.
    //    JSON, o multipart/form-data cuando se adjuntan los documentos presentados con la denuncia:
    //    campo "datos" (JSON), archivos "archivos" y sus descripciones en "descripciones" (JSON).
    const fiscalizadorId = user.userId;
    let body: Record<string, unknown>;
    let archivosRecibidos: File[] = [];
    let descripciones: unknown[] = [];
    if ((request.headers.get("content-type") || "").includes("multipart/form-data")) {
      const form = await request.formData();
      try {
        body = JSON.parse(String(form.get("datos") ?? "{}"));
        descripciones = JSON.parse(String(form.get("descripciones") ?? "[]"));
      } catch {
        return NextResponse.json({ error: "Datos del formulario no válidos." }, { status: 400 });
      }
      archivosRecibidos = form.getAll("archivos").filter((a): a is File => a instanceof File && a.size > 0);
    } else {
      body = await request.json();
    }
    const {
      ciudad,
      denunciantes,
      denunciados_ids,
      relato_hechos,
      falta,
      fecha_creacion_personalizada,
    } = body as Record<string, any>;

    // 2. Validación Inicial: Campos Obligatorios
    if (!denunciantes || !denunciados_ids || !falta) {
      return NextResponse.json(
        { error: "Faltan campos requeridos del acta." },
        { status: 400 },
      );
    }

    if (!Object.values(TipoFalta).includes(falta)) {
      return NextResponse.json(
        { error: "El tipo de falta debe ser leve, grave o gravísima." },
        { status: 400 },
      );
    }

    // 3. Denunciantes: nombre, CI (6 a 10 dígitos) y contacto opcional, ya sanitizados
    if (!Array.isArray(denunciantes) || denunciantes.length === 0 || denunciantes.length > MAX_PERSONAS) {
      return NextResponse.json(
        { error: `Debe registrar entre 1 y ${MAX_PERSONAS} denunciantes.` },
        { status: 400 },
      );
    }
    const denunciantesValidados: DatosDenunciante[] = [];
    for (const d of denunciantes) {
      const v = validarDenunciante(d);
      if (!v.ok) return NextResponse.json({ error: v.error }, { status: 400 });
      denunciantesValidados.push(v.datos);
    }

    // 3.1 Denunciados: se seleccionan del catálogo de funcionarios (no se transcriben).
    //     El nombre, el cargo y la dependencia se toman de la base de datos, no del navegador.
    const idsUnicos = Array.isArray(denunciados_ids)
      ? [...new Set(denunciados_ids.filter((x: unknown) => typeof x === "string"))]
      : [];
    if (idsUnicos.length === 0 || idsUnicos.length > MAX_PERSONAS) {
      return NextResponse.json(
        { error: `Debe seleccionar entre 1 y ${MAX_PERSONAS} funcionarios denunciados.` },
        { status: 400 },
      );
    }
    const funcionarios = await prisma.funcionario.findMany({
      where: { id: { in: idsUnicos as string[] }, activo: true },
      select: { id: true, nombre: true, cargo: true, dependencia: true },
    });
    if (funcionarios.length !== idsUnicos.length) {
      return NextResponse.json(
        { error: "Uno o más funcionarios seleccionados no existen o están inactivos." },
        { status: 400 },
      );
    }

    // 4. Sanitización de Textos (Prevención XSS e inyecciones de código)
    const relatoResult = sanitizeAndValidateLongText(
      relato_hechos,
      "Relato de hechos",
    );
    if (!relatoResult.valid) {
      return NextResponse.json({ error: relatoResult.error }, { status: 400 });
    }

    // 5. Sanitización adicional para campos JSON y de texto corto
    const ciudadSanitizada = sanitizeText(ciudad || "");

    // 6. Construcción del Payload (Prisma ORM)
    const fechaPersonalizada = fecha_creacion_personalizada
      ? new Date(fecha_creacion_personalizada)
      : undefined;
    if (fechaPersonalizada && Number.isNaN(fechaPersonalizada.getTime())) {
      return NextResponse.json(
        { error: "La fecha original de la denuncia no es válida." },
        { status: 400 },
      );
    }

    // 6.1 Documentos presentados con la denuncia: se validan todos antes de guardar nada
    if (archivosRecibidos.length > MAX_ARCHIVOS_REGISTRO) {
      return NextResponse.json(
        { error: `Puede adjuntar como máximo ${MAX_ARCHIVOS_REGISTRO} documentos al registrar.` },
        { status: 400 },
      );
    }
    const archivos: ArchivoPreparado[] = [];
    for (const [i, archivo] of archivosRecibidos.entries()) {
      const d = descripciones[i];
      const preparado = await prepararArchivo(archivo, typeof d === "string" ? d : null);
      if (!preparado.ok) return NextResponse.json({ error: preparado.error }, { status: 400 });
      archivos.push(preparado.archivo);
    }

    // 6.2 Plazo de admisión del Protocolo: 2 días hábiles desde el registro (no aplica a denuncias antiguas)
    const fechaLimiteAdmision = fechaPersonalizada
      ? null
      : addBusinessDays(new Date(), DIAS_HABILES_ADMISION);

    const dataToCreate = {
      ciudad: ciudadSanitizada,
      // Copia de los datos tal como constan en la denuncia (se muestran en el expediente)
      denunciantes: denunciantesValidados.map((d) => ({
        nombre: d.nombre,
        ci: d.ci,
        ...(d.contacto ? { contacto: d.contacto } : {}),
      })),
      denunciados: funcionarios.map((f) => ({
        nombre: f.nombre,
        cargo: f.cargo,
        dependencia: f.dependencia,
        funcionario_id: f.id,
      })),
      relato_hechos: relatoResult.sanitized,
      falta, // Enum de Prisma, no sanitizar
      fiscalizador_asignado_id: fiscalizadorId,
      fecha_creacion_personalizada: fechaPersonalizada,
      fecha_limite_admision: fechaLimiteAdmision,
    };

    await guardarArchivos(archivos);
    archivosGuardados = archivos;

    // 7. Generación del Código Único (DEN-AAAA-NNN) y guardado.
    //    El correlativo se reinicia cada año. Si dos registros simultáneos
    //    obtienen el mismo número, la restricción UNIQUE lo detecta y se reintenta.
    let nuevaDenuncia = null;
    for (let intento = 0; intento < 5 && !nuevaDenuncia; intento++) {
      const codigo_denuncia = await generarCodigoDenuncia();
      try {
        nuevaDenuncia = await prisma.$transaction(async (tx) => {
          const creada = await tx.denuncia.create({
            data: {
              ...dataToCreate,
              codigo_denuncia,
              // Vínculo con el catálogo, con el cargo que tenía el funcionario al momento de la denuncia
              funcionariosDenunciados: {
                create: funcionarios.map((f) => ({
                  funcionario_id: f.id,
                  cargo: f.cargo,
                  dependencia: f.dependencia,
                })),
              },
              evidencias: {
                create: archivos.map((a) => ({
                  url_archivo: a.nombreSeguro,
                  nombre_archivo: a.nombreOriginal,
                  tipo_archivo: a.mimeType,
                  descripcion: a.descripcion,
                  etapa: "REGISTRO" as const,
                  subido_por_id: user.userId,
                })),
              },
            },
          });
          // Denunciantes: se guardan para completar el formulario la próxima vez a partir del CI
          for (const d of denunciantesValidados) {
            await tx.denunciante.upsert({
              where: { ci: d.ci },
              create: d,
              update: { nombre: d.nombre, ...(d.contacto ? { contacto: d.contacto } : {}) },
            });
          }
          await registrarBitacora(tx, {
            denunciaId: creada.id,
            usuarioId: user.userId,
            accion: "DENUNCIA_REGISTRADA",
            descripcion: fechaPersonalizada
              ? `Denuncia ${codigo_denuncia} registrada como denuncia antigua.`
              : `Denuncia ${codigo_denuncia} registrada.`,
          });
          if (archivos.length > 0) {
            await registrarBitacora(tx, {
              denunciaId: creada.id,
              usuarioId: user.userId,
              accion: "EVIDENCIA_SUBIDA",
              descripcion: `Documentos presentados con la denuncia: ${archivos
                .map((a) => a.nombreOriginal)
                .join(", ")}.`,
            });
          }
          return creada;
        });
      } catch (error) {
        const esCodigoDuplicado =
          error instanceof Prisma.PrismaClientKnownRequestError &&
          error.code === "P2002";
        if (!esCodigoDuplicado) throw error;
      }
    }

    if (!nuevaDenuncia) {
      await eliminarArchivos(archivosGuardados);
      return NextResponse.json(
        { error: "No se pudo generar un código único. Intente nuevamente." },
        { status: 409 },
      );
    }

    return NextResponse.json(nuevaDenuncia, { status: 201 });
  } catch (error) {
    await eliminarArchivos(archivosGuardados);
    console.error("Error al crear denuncia:", error);
    return NextResponse.json(
      { error: "Error interno del servidor." },
      { status: 500 },
    );
  }
}

/**
 * GET /api/denuncias
 * -----------------------------------------------------
 * Obtiene el listado de todas las denuncias.
 * -----------------------------------------------------
 * Requiere: autenticación (middleware)
 */
async function handleGET(request: NextRequest, user: JwtPayload) {
  try {
    // 1. Recepción de parámetros opcionales (Paginación)
    const searchParams = request.nextUrl.searchParams;
    const limitParam = searchParams.get("limit");
    const take = limitParam ? parseInt(limitParam, 10) : undefined;

    // 2. Consulta a Base de Datos (Ordenadas por más recientes)
    const denuncias = await prisma.denuncia.findMany({
      orderBy: { fecha_creacion: "desc" },
      take: take,
    });

    return NextResponse.json(denuncias);
  } catch (error) {
    console.error("Error al obtener denuncias:", error);
    return NextResponse.json(
      { error: "Error interno del servidor" },
      { status: 500 },
    );
  }
}

// -----------------------------------------------------
// Enlace de Controladores con el Middleware de Seguridad
// -----------------------------------------------------
export const POST = withAuthSimple(handlePOST, ['tecnico_control']);
export const GET = withAuthSimple(handleGET);
