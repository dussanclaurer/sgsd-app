-- La bitácora solo admite inserciones: ningún registro puede modificarse.
-- (La eliminación solo ocurre en cascada si se eliminara la denuncia; el sistema
--  no expone ningún endpoint para eliminar denuncias ni registros de bitácora.)
CREATE OR REPLACE FUNCTION bitacora_bloquear_update() RETURNS trigger AS $$
BEGIN
  RAISE EXCEPTION 'Los registros de la bitácora no pueden modificarse';
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER bitacora_sin_update
  BEFORE UPDATE ON "BitacoraDenuncia"
  FOR EACH ROW EXECUTE FUNCTION bitacora_bloquear_update();
