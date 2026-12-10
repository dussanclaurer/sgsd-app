-- CreateEnum
CREATE TYPE "EtapaEvidencia" AS ENUM ('REGISTRO', 'FISCALIZACION');

-- AlterTable
ALTER TABLE "Denuncia" ADD COLUMN     "fecha_limite_admision" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "Evidencia" ADD COLUMN     "etapa" "EtapaEvidencia" NOT NULL DEFAULT 'FISCALIZACION';

-- Denuncias existentes (no antiguas): fecha límite de admisión = fecha de registro + 2 días hábiles
-- (lunes a viernes, igual que addBusinessDays en src/lib/plazos.ts)
UPDATE "Denuncia" d
SET "fecha_limite_admision" = (
  SELECT dia
  FROM generate_series(d."fecha_creacion" + interval '1 day', d."fecha_creacion" + interval '10 days', interval '1 day') AS dia
  WHERE extract(isodow FROM dia) < 6
  ORDER BY dia
  OFFSET 1 LIMIT 1
)
WHERE d."fecha_creacion_personalizada" IS NULL;
