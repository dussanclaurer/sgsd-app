-- CreateTable
CREATE TABLE "public"."Evidencia" (
    "id" TEXT NOT NULL,
    "url_archivo" TEXT NOT NULL,
    "nombre_archivo" TEXT,
    "tipo_archivo" TEXT,
    "descripcion" TEXT,
    "fecha_subida" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "denuncia_id" TEXT NOT NULL,
    "subido_por_id" TEXT NOT NULL,

    CONSTRAINT "Evidencia_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "public"."Evidencia" ADD CONSTRAINT "Evidencia_denuncia_id_fkey" FOREIGN KEY ("denuncia_id") REFERENCES "public"."Denuncia"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Evidencia" ADD CONSTRAINT "Evidencia_subido_por_id_fkey" FOREIGN KEY ("subido_por_id") REFERENCES "public"."User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
