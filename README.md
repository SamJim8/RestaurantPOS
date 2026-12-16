# Restaurant POS

POS web para administrar las mesas, el menú y los pedidos de un restaurante. Construido con React, TypeScript, Vite y Supabase.

## Funcionalidades

- Registro e inicio de sesión para propietarios; cada cuenta administra un restaurante.
- Creación y administración de mesas.
- Gestión de categorías y productos, incluidos precios y disponibilidad.
- Pedidos persistentes con estados de preparación, despacho y cierre.
- Historial de pedidos cerrados con filtros por fecha y mesa y vista de detalle.
- Comprobante de pedido descargable en PDF.
- Acceso de demostración desde el login y restauración de datos de prueba.

## Requisitos

- Node.js 22 o superior y npm.
- Un proyecto de Supabase.

## Configuración

1. Crea un proyecto de Supabase.
2. Si usarás la cuenta demo, crea `demo@pos.com` en Supabase Auth antes de ejecutar la migración `2026_005`.
3. En el SQL Editor de Supabase, ejecuta las migraciones de `supabase/migrations/` en orden numérico, desde `2026_001` hasta `2026_005`. La última registra la cuenta demo y carga los datos iniciales si todavía no tiene un restaurante; no crea usuarios ni contraseñas.
4. Copia `.env.example` a `.env.local` y completa los valores:

   ```env
   VITE_SUPABASE_URL=https://<project-ref>.supabase.co
   VITE_SUPABASE_PUBLISHABLE_KEY=<publishable-key>
   ```

Usa solo la clave publicable de Supabase en el frontend. Nunca incluyas una clave `service_role` en variables `VITE_` ni en el repositorio. Las políticas RLS protegen los datos por propietario.

## Desarrollo

```bash
npm ci
npm run dev
```

Verificaciones disponibles:

```bash
npm run lint
npm run build
npm run preview
```

`npm run preview` sirve localmente el build generado por `npm run build`.

## Despliegue

GitHub Actions publica en GitHub Pages al actualizar la rama `main` o al iniciar manualmente el workflow. Configura estos secrets en el repositorio:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY`

La ruta base está configurada como `/RestaurantPOS/` en `vite.config.ts`. Actualízala si el repositorio usa otro nombre.
