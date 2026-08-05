# Graphify en SGSD

Graphify se utiliza como herramienta auxiliar de análisis. No forma parte del
runtime de Next.js, no se conecta a PostgreSQL y no modifica `src/`, Prisma ni
los archivos subidos por usuarios.

## Flujo seguro

Desde la raíz del repositorio:

```bash
python scripts/prepare_graphify.py
```

El script crea `.graphify-corpus/` con una copia aislada de:

- `src/`
- configuración TypeScript/Next/Tailwind/ESLint
- un snapshot legible del esquema Prisma
- un snapshot de `package.json`

Excluye deliberadamente `.env`, `private/`, `public/uploads/`, `uploads/`,
`.next/`, `node_modules/`, `.git/` y artefactos de build.

## Ejecutar Graphify

Se usa Python 3.12 en un entorno aislado porque permite activar el extra
Leiden para detectar comunidades. Python 3.14 permanece disponible para otros
usos y no se modifica el entorno Node ni el contenedor de SGSD.

Crear el entorno e instalar la versión registrada:

```powershell
uv venv .venv-graphify --python 3.12
uv pip install --python .venv-graphify\Scripts\python.exe -r tools/graphify/requirements.txt
```

Verificar la instalación:

```powershell
.\.venv-graphify\Scripts\graphify.exe --version
```

Para integrar Graphify en este repositorio con Codex:

```powershell
.\.venv-graphify\Scripts\graphify.exe install --project --platform codex
```

Construir el grafo de código sin enviar archivos a un modelo externo:

```powershell
.\.venv-graphify\Scripts\python.exe scripts\prepare_graphify.py
.\.venv-graphify\Scripts\graphify.exe extract .graphify-corpus --code-only
.\.venv-graphify\Scripts\graphify.exe cluster-only .graphify-corpus --no-label
```

Después, abrir Claude Code en la raíz del repositorio y ejecutar:

```text
`$graphify .graphify-corpus`
```

Para actualizar el mapa después de cambios:

```text
`$graphify .graphify-corpus --update`
```

Los resultados se generan dentro de `.graphify-corpus/graphify-out/`:

- `GRAPH_REPORT.md`: resumen de arquitectura, nodos centrales y conexiones.
- `graph.html`: mapa navegable con búsqueda y filtros por comunidad.
- `graph.json`: grafo persistente para consultas posteriores.
- `obsidian/`: documentación navegable como vault de Obsidian.

## Consultas útiles

```text
`$graphify query "¿Qué rutas API participan en el flujo de denuncias?"`
`$graphify query "¿Cómo se relacionan Denuncia, Evidencia y Cronograma?"`
`$graphify path "denuncias" "InformeFinal"`
`$graphify explain "TecnicoDashboard"`
```

## Reglas de seguridad

No ejecutar Graphify sobre la raíz completa si contiene documentos privados o
archivos subidos por usuarios. Si se necesita analizar documentación funcional,
crear una carpeta adicional con documentos anonimizados y procesarla como un
corpus separado.

Los resultados de Graphify son documentación derivada: revisar las relaciones
`INFERRED` y `AMBIGUOUS` antes de usarlas como base de decisiones técnicas.

## MCP opcional

Cuando exista `graphify-out/graph.json`, Graphify puede exponerlo mediante MCP:

```bash
python -m graphify.serve .graphify-corpus/graphify-out/graph.json
```

Esto es opcional y no es necesario para ejecutar SGSD.
