-- CreateEnum
CREATE TYPE "EstadoActividad" AS ENUM ('PENDIENTE', 'EN_CURSO', 'COMPLETADA');

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "AccionBitacora" ADD VALUE 'ACTIVIDAD_AGREGADA';
ALTER TYPE "AccionBitacora" ADD VALUE 'ACTIVIDAD_ACTUALIZADA';

-- CreateTable
CREATE TABLE "ActividadCronograma" (
    "id" TEXT NOT NULL,
    "descripcion" TEXT NOT NULL,
    "fecha_inicio" TIMESTAMP(3) NOT NULL,
    "fecha_fin" TIMESTAMP(3) NOT NULL,
    "estado" "EstadoActividad" NOT NULL DEFAULT 'PENDIENTE',
    "orden" INTEGER NOT NULL,
    "fecha_completada" TIMESTAMP(3),
    "agregada_tras_aprobacion" BOOLEAN NOT NULL DEFAULT false,
    "fecha_creacion" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "cronograma_id" TEXT NOT NULL,
    "creado_por_id" TEXT NOT NULL,

    CONSTRAINT "ActividadCronograma_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ActividadCronograma_cronograma_id_orden_idx" ON "ActividadCronograma"("cronograma_id", "orden");

-- AddForeignKey
ALTER TABLE "ActividadCronograma" ADD CONSTRAINT "ActividadCronograma_cronograma_id_fkey" FOREIGN KEY ("cronograma_id") REFERENCES "Cronograma"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ActividadCronograma" ADD CONSTRAINT "ActividadCronograma_creado_por_id_fkey" FOREIGN KEY ("creado_por_id") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
