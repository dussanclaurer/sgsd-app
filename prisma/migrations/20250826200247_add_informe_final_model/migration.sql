-- CreateTable
CREATE TABLE "public"."InformeFinal" (
    "id" TEXT NOT NULL,
    "contenido" TEXT NOT NULL,
    "fecha_creacion" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "denuncia_id" TEXT NOT NULL,
    "creado_por_id" TEXT NOT NULL,

    CONSTRAINT "InformeFinal_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "InformeFinal_denuncia_id_key" ON "public"."InformeFinal"("denuncia_id");

-- AddForeignKey
ALTER TABLE "public"."InformeFinal" ADD CONSTRAINT "InformeFinal_denuncia_id_fkey" FOREIGN KEY ("denuncia_id") REFERENCES "public"."Denuncia"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."InformeFinal" ADD CONSTRAINT "InformeFinal_creado_por_id_fkey" FOREIGN KEY ("creado_por_id") REFERENCES "public"."User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
