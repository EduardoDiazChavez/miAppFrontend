# MiApp Frontend

Frontend independiente de MiApp, construido con Next.js, React y TypeScript. La API y MongoDB se mantienen en el repositorio separado `mi-app-backend`.

## Requisitos

- Node.js compatible con Next.js 16.
- API MiApp disponible, local o desplegada.

## Configuración local

Desde esta carpeta, en PowerShell:

```powershell
npm.cmd install
Copy-Item .env.example .env.local
```

Edita `.env.local`:

```dotenv
NEXT_PUBLIC_API_URL=http://localhost:3001
NEXT_PUBLIC_GOOGLE_CLIENT_ID=tu-google-client-id
```

`NEXT_PUBLIC_API_URL` debe apuntar a la URL pública de la API. El origen del frontend también debe coincidir con `FRONTEND_ORIGIN` configurado en el backend. Para producción, usa HTTPS en ambos servicios.

## Entornos

Usa ramas y variables separadas para evitar que desarrollo apunte a datos de producción:

| Entorno | Rama/uso | Frontend | API |
| --- | --- | --- | --- |
| Local | Tu rama de trabajo | `npm.cmd run dev` en `http://localhost:3000` | `npm.cmd run dev` en `http://localhost:3001` |
| Desarrollo desplegado | Rama `Test` | Preview de Vercel | Servicio de desarrollo de Render |
| Producción | Rama `main` | Deployment de producción de Vercel | Servicio de producción de Render |

En Vercel, configura `NEXT_PUBLIC_API_URL` y `NEXT_PUBLIC_GOOGLE_CLIENT_ID` en el proyecto:

- Preview: URL del servicio de desarrollo de Render.
- Production: URL del servicio de producción de Render.

En Render, crea dos servicios web separados desde `render.yaml` o desde el dashboard, usando las ramas `Test` y `main`. Completa los secretos `MONGODB_URI`, `JWT_SECRET`, `GOOGLE_CLIENT_ID` y `FRONTEND_ORIGIN` en cada servicio. No reutilices la base de datos ni los secretos de producción en desarrollo.

Cada deployment de Vercel debe usar una URL de API cuyo backend tenga registrado el origen exacto del frontend en `FRONTEND_ORIGIN`. Las variables `NEXT_PUBLIC_*` se incorporan al JavaScript del navegador y por tanto no deben contener secretos.

## Ejecutar y validar

```powershell
npm.cmd run dev
npm.cmd run lint
npm.cmd run build
```

La aplicación local se abre en `http://localhost:3000`.

## Cambios en vivo durante el desarrollo

`npm.cmd run dev` inicia Next.js en modo desarrollo con Fast Refresh. Al guardar cambios compatibles de componentes, estilos o módulos, Next.js actualiza el navegador sin reiniciar el proceso ni volver a cargar manualmente la página. Si cambias archivos de configuración que Next.js carga al iniciar, detén y vuelve a iniciar `npm.cmd run dev`.

El backend se ejecuta en modo watch desde su repositorio con `npm.cmd run dev`; `tsx watch` reinicia la API al guardar archivos TypeScript. Mantén abierto el servidor de Next.js y el de la API en terminales separadas. La página del frontend puede conservarse abierta mientras ambos procesos observan los cambios.

## Analítica web en Vercel

La aplicación integra Vercel Web Analytics para contar visitas y páginas vistas, incluidas las navegaciones internas. Antes de recibir datos, habilita **Analytics** en el proyecto de Vercel y despliega la aplicación; los resultados se consultan en el panel de ese proyecto. El seguimiento elimina parámetros de búsqueda y fragmentos de las URL para no enviar identificadores de tickets ni tokens de invitación.

## Seguridad

- No guardes secretos en variables `NEXT_PUBLIC_*`; Next.js las expone al navegador.
- `.env.local` está excluido de Git. No subas credenciales ni tokens.
- Las sesiones y la autorización se validan en la API; el frontend no sustituye esos controles.
