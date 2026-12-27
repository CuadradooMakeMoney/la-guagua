# La Guagua

App web instalable para que un grupo de 10 amigos organice planes por Tenerife y guarde los recuerdos.

Tiene dos modos con las mismas pantallas:
- **Demostración** (`src/config.ts` vacío, o añadiendo `?demo` a la dirección): todo inventado y guardado solo en ese navegador.
- **Real** (con los dos datos de Supabase en `src/config.ts`): acceso por invitación y datos compartidos. Pasos en `SUPABASE.md`.

## Usarla
- `npm run dev`: desarrollo en http://127.0.0.1:5327
- `npm run build` y `npm run preview`: versión final en http://127.0.0.1:5328 (la instalación y el modo sin conexión solo funcionan aquí)

## Dónde está cada cosa
- `src/types.ts`: modelo de datos, pensado para pasar a tablas de Supabase
- `src/store.ts`: estado, consultas, sorteo, calendario
- `src/sync.ts`: traduce entre las pantallas y las tablas, y calcula qué ha cambiado
- `src/cloud.ts`: sesión, lectura, escritura, fotos y copia de seguridad
- `src/access.tsx`: puerta de entrada, invitaciones y administración
- `supabase/schema.sql`: tablas, permisos e invitaciones
- `src/seed.ts`: datos de ejemplo
- `src/geo.ts`: municipios, zonas y silueta aproximada
- `src/plans.tsx`: planes, año, sorteo, ideas y formularios
- `src/memories.tsx`: recuerdos, visor, recapitulación, mapa y pasaporte
- `src/styles.css`: la estética; los colores están en las primeras líneas
- `scripts/icon.svg`: original del icono

## Pruebas
- `npm test`: permisos, con varios usuarios, sobre el esquema real en una base de datos local
- Dos móviles a la vez (necesita Chrome):
  1. `VITE_SUPABASE_URL=http://127.0.0.1:5399 VITE_SUPABASE_KEY=prueba npx vite build --outDir /tmp/nube`
  2. `node tests/servidor.mjs /tmp/nube`
  3. En otra terminal, `node tests/dos-moviles.mjs /tmp`

El servidor de pruebas imita a Supabase, pero no es Supabase: no prueba los avisos en directo.

## Pendiente
Conectar el proyecto real de Supabase, probar en un iPhone y un Android, y publicar. No se guardan las fotos originales: se reducen a 1.800 px. En el código solo va la clave publicable, nunca la secreta: con GitHub Pages gratis el repositorio es público.
