-- CreateEnum
CREATE TYPE "public"."EstadoCronograma" AS ENUM ('PENDIENTE', 'APROBADO', 'RECHAZADO');

-- CreateEnum
CREATE TYPE "public"."EstadoAmpliacion" AS ENUM ('SOLICITADA', 'APROBADA', 'RECHAZADA');

-- CreateTable
CREATE TABLE "public"."Cronograma" (
    "id" TEXT NOT NULL,
    "fecha_creacion" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "descripcion_actividades" TEXT NOT NULL,
    "estado" "public"."EstadoCronograma" NOT NULL DEFAULT 'PENDIENTE',
    "fecha_aprobacion" TIMESTAMP(3),
    "fecha_limite_inicial" TIMESTAMP(3),
    "ampliacion_solicitada" BOOLEAN NOT NULL DEFAULT false,
    "estado_ampliacion" "public"."EstadoAmpliacion",
    "justificacion_ampliacion" TEXT,
    "fecha_limite_final" TIMESTAMP(3),
    "denuncia_id" TEXT NOT NULL,

    CONSTRAINT "Cronograma_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Cronograma_denuncia_id_key" ON "public"."Cronograma"("denuncia_id");

-- AddForeignKey
ALTER TABLE "public"."Cronograma" ADD CONSTRAINT "Cronograma_denuncia_id_fkey" FOREIGN KEY ("denuncia_id") REFERENCES "public"."Denuncia"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
