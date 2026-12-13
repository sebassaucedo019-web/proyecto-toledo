# ParkSmart Campus · CBTis 122

Aplicación académica para consultar cajones, reservar estacionamiento y mostrar un pase QR. El frontend usa React, Vite, React Router, Zustand, Tailwind CSS, Lucide, qrcode.react y jsQR.

## Arranque local

Abre una terminal en la raíz del proyecto con Node.js 24, indicado en `.nvmrc`, y npm. Para una copia recién descargada ejecuta lo siguiente en PowerShell.

```powershell
npm ci
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
npm run dev
```

Abre [ParkSmart](http://127.0.0.1:5173/) o la dirección que indique Vite. En Windows también puedes usar `INICIAR.bat`. Después de cambiar `.env` reinicia Vite. Para generar la versión de producción usa `npm run build` y para abrir esa versión en local usa `npm run preview`.

### Explorar sin servicios externos

Abre [la demo](http://127.0.0.1:5173/vista-previa). Selecciona un cajón verde, confirma la reserva de ejemplo y genera el pase. Cambia el selector superior a Guardia, elige «Usar el pase de la demo», valida la entrada y registra la salida. Vuelve a Estudiante para ver el historial y los avisos. El perfil Administrador permite explorar los permisos y la gestión de cajones con datos ficticios.

La demo vive en memoria. Al recargar o salir se reinicia. Las cuentas, plazas y pases de ejemplo son independientes de la sesión privada. Ni la ilustración ni el esquema de cajones representan el plano oficial del plantel.

### Conectar la API de ParkSmart

El frontend y el backend se ejecutan en terminales separadas. Esta rama se adapta al [PR #2](https://github.com/sebassaucedo019-web/proyecto-toledo/pull/2) en el commit `34c43e5`. Si aún no tienes la carpeta `backend/` en tu rama, puedes ejecutar el servidor desde una copia separada de `backend/parksmart-api`.

1. En la copia del backend, abre la carpeta `backend/`, instala las dependencias con `npm ci` y configura su propio `.env` según las instrucciones del servidor. Usa una base de desarrollo aislada.
2. Antes de iniciar el servicio revisa que `FRONTEND_ORIGINS` incluya el origen exacto de Vite, por ejemplo `http://127.0.0.1:5173`. Ejecuta `npm run dev` en esa carpeta.
3. En la raíz del frontend configura las dos variables públicas. Sustituye el dominio de ejemplo por el valor de `INSTITUTIONAL_EMAIL_DOMAIN` del servidor. El plantel debe confirmar el dominio definitivo.

```dotenv
VITE_GRAPHQL_URL=http://localhost:4000/graphql
VITE_INSTITUTIONAL_EMAIL_DOMAINS=cbtis122.edu.mx
```

Solo el servidor debe conocer la URI de MongoDB, las claves y las credenciales administrativas. No uses `npm run seed:parking` sobre una base con información que quieras conservar. En la revisión indicada borra los cajones y estacionamientos existentes.

## Rutas

| Ruta | Función |
| --- | --- |
| `/`, `/quienes-somos` | Presentación y ubicación del plantel |
| `/terminos`, `/condiciones`, `/politica-de-uso` | Información de uso |
| `/login`, `/registro` | Acceso institucional y creación de cuenta |
| `/vista-previa` | Demo interactiva sin iniciar sesión |
| `/dashboard` | Mapa agrupado por estacionamiento y zona |
| `/dashboard/vehiculos`, `/dashboard/pase` | Vehículos y pase de estudiante |
| `/dashboard/historial`, `/dashboard/avisos` | Historial y notificaciones de estudiante |
| `/dashboard/perfil` | Datos personales |
| `/dashboard/acceso` | Lectura del QR y registro de salida para guardia o administrador |
| `/dashboard/admin` | Cuentas, estadísticas y cajones para administrador |
| Otras rutas públicas | Página 404 con enlace de regreso |

Las mismas secciones de ejemplo usan el prefijo `/vista-previa`. Para desplegar BrowserRouter, configura el alojamiento para servir `index.html` al abrir rutas internas directamente. La cámara requiere un contexto seguro como HTTPS o localhost. También se pueden leer imágenes localmente.

## Integración del frontend

- `src/api/operations.js` define las operaciones. El login y el registro solicitan el token. La ruta privada obtiene la cuenta mediante `me` antes de mostrar el panel.
- `src/api/parking.js` adapta los nombres y tipos del servidor, agrupa los cajones por zona y procesa las estadísticas. `src/api/demo.js` suministra los datos de ejemplo sin hacer peticiones.
- `src/store/useAuthStore.js` conserva el token de sesión. `src/store/ParkingContext.jsx` administra las consultas del panel y mantiene el pase QR en memoria.
- El registro admite el dominio configurado. Verificar que el usuario controla el correo depende de que el servidor implemente `verifyEmail`. La API de la revisión declara esa operación sin resolverla.
- En la sesión real la lista de usuarios es de solo lectura. `deactivateUser` desactiva la cuenta del solicitante. La edición de roles y zonas, las incidencias, la lista global de reservas y la bitácora estructurada están en la demo hasta que la API ofrezca esas funciones. Los cajones sí se pueden agregar y cambiar de estado desde Administración.
- El guardia registra la salida con el folio que Mi pase QR muestra después de la entrada. Antes de usar pases para accesos reales, el servidor debe comprobar el secreto del QR, su vigencia y su consumo único, y liberar las reservas vencidas. Las reglas de acceso deben aplicarse en el servidor.

## Trabajo con Git

El frontend se desarrolla en `frontend/parksmart-ui`. Revisa `git status` y `git diff`, selecciona los archivos de la interfaz y abre un pull request hacia `desarrollo`. Las capturas anteriores de `entrega/evidencias` corresponden a la versión inicial de React Router.
