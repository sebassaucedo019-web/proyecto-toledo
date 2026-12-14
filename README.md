# ParkSmart Campus · CBTis 122

Aplicación para consultar cajones, reservar estacionamiento y mostrar un pase QR. El frontend usa React, Vite, React Router, Zustand, Tailwind CSS, Lucide, qrcode.react y jsQR.

## Arranque local

Usa Node.js 24 en la raíz del proyecto. Desde PowerShell ejecuta estos comandos la primera vez.

```powershell
npm ci
npm ci --prefix backend
npm run dev
```

Abre la URL que muestra la terminal, normalmente `http://127.0.0.1:5173/`. En Windows también puedes usar `INICIAR.bat`. El comando inicia la interfaz, la API y, si se seleccionó la base local, MongoDB. Si un puerto está reservado u ocupado, usa el siguiente disponible. La primera ejecución puede descargar el ejecutable oficial de MongoDB. En Windows, los archivos de la base permanecen en `%LOCALAPPDATA%\ParkSmart\db`. El arranque puede preparar la cuenta administradora configurada; no carga alumnos ni cajones.

### Base de datos, acceso y roles

- La API usa `backend/.env`. El arranque local genera una clave de sesión y configura `mongodb://127.0.0.1:27027/parksmart` únicamente si esas variables están vacías. Si ya tienes un `MONGODB_URI` propio, se usa esa conexión. Para trabajar con los mismos datos que otra persona, ambas instalaciones deben apuntar a la misma base. Cambiar la URI no migra registros.
- Con Google configurado, el acceso y el registro se realizan desde el mismo botón. La API verifica que la identidad pertenezca al dominio institucional. Sin el ID de cliente, se conserva el formulario anterior, que solo revisa el dominio escrito.
- Configura `ADMIN_USERNAME`, `ADMIN_EMAIL` y `ADMIN_PASSWORD` para la cuenta administrativa autorizada. El arranque local la prepara para iniciar sesión. Con Atlas, ejecuta `npm run seed:admin --prefix backend` con la base ya iniciada. Desde Administración se registran las zonas y cajones reales y se asigna el rol de guardia a cuentas activas.
- El inventario inicial está vacío. La portada consulta el número de cajones disponibles para estudiantes y el mapa requiere iniciar sesión. Los recuentos reflejan los movimientos registrados, sin sensores físicos. El mapa es un esquema por zona y número, no un plano oficial.
- Para iniciar únicamente la interfaz, usa `npm run dev:web`. En un servidor independiente se puede iniciar la [API](backend/README.md) desde `backend/` con `npm start`. Usa `PARKSMART_HOST` para configurar la interfaz de red si debes desplegar la API tras un proxy. Por defecto escucha en el equipo local.

Configura estas variables públicas en el `.env` de la raíz. El dominio debe coincidir con `INSTITUTIONAL_EMAIL_DOMAIN` de la API y con el autorizado por el plantel.

```dotenv
VITE_GRAPHQL_URL=http://localhost:4000/graphql
VITE_INSTITUTIONAL_EMAIL_DOMAINS=cbtis122.edu.mx
```

Las credenciales del servidor deben permanecer fuera del repositorio. Verifica que `FRONTEND_ORIGINS` incluya el origen de la interfaz.

## Continuar con Google

1. Abre [Google Auth Platform](https://console.cloud.google.com/auth/clients) y elige el proyecto de ParkSmart. Crea un cliente OAuth de tipo **Aplicación web** o selecciona el que ya tenga la aplicación.
2. En **Orígenes autorizados de JavaScript**, agrega `https://parksmart-campus-web-qzoo.onrender.com` sin ruta ni barra final. Para desarrollo agrega `http://localhost:5173` y `http://127.0.0.1:5173` con el puerto que uses. Este flujo usa una ventana emergente y no requiere una ruta de redirección.
3. En Render, abre **parksmart-campus-api-qzoo → Environment** y añade `GOOGLE_CLIENT_ID` con el ID público terminado en `.apps.googleusercontent.com`. Guarda y despliega la API. Para trabajar localmente usa la misma variable en `backend/.env` y reinicia la API. El frontend obtiene el ID público de la API.
4. Comprueba que el personal pueda entrar con la cuenta de Google institucional que corresponde a su correo de ParkSmart. Abre `/login` y selecciona la cuenta. Una cuenta nueva obtiene el rol de estudiante. El perfil, los vehículos y las reservas de una cuenta previa se conservan. Las sesiones anteriores con contraseña requieren iniciar sesión de nuevo.

Si el proyecto de Google está en pruebas, revisa qué cuentas pueden usarlo en la configuración de audiencia. No se requiere el secreto del cliente en ParkSmart.

## Despliegue en Render

El archivo `render.yaml` configura la API Node en el plan Free y un sitio estático de Vite. Conecta sus orígenes públicos y configura las rutas de React Router. Crea el Blueprint desde la rama `render-deploy` y proporciona `MONGODB_URI` de Atlas únicamente en la API. Render genera `JWT_SECRET` automáticamente. En Atlas permite las direcciones de salida del servicio de Render.

Antes de abrir el registro al público, usa la terminal local desde la raíz del proyecto. Comprueba que `backend/.env` apunte a la misma base de Atlas, que Atlas permita la conexión desde tu equipo y que estén definidas las variables `ADMIN_USERNAME`, `ADMIN_EMAIL` y `ADMIN_PASSWORD`. Ejecuta `npm run seed:admin --prefix backend` si falta el administrador. Para una base vacía de la presentación, ejecuta `npm run seed:parking --prefix backend` una vez para crear el estacionamiento ficticio de 50 plazas y tres aulas. La API no necesita las credenciales del administrador en Render.

Comprueba que `/health` de la API devuelva `{"status":"ok"}` y abre `/login` directamente en el sitio estático para comprobar la navegación.

## Rutas

| Ruta | Función |
| --- | --- |
| `/`, `/quienes-somos` | Presentación y ubicación del plantel |
| `/terminos`, `/condiciones`, `/politica-de-uso` | Información de uso |
| `/login`, `/registro` | Acceso institucional y creación de cuenta |
| `/dashboard` | Mapa agrupado por estacionamiento y zona |
| `/dashboard/vehiculos`, `/dashboard/pase` | Vehículos y pase de estudiante |
| `/dashboard/historial`, `/dashboard/avisos` | Historial y notificaciones de estudiante |
| `/dashboard/horario` | Horario del estudiante y acceso al horario oficial del grupo |
| `/dashboard/perfil` | Datos personales |
| `/dashboard/acceso` | Lectura del QR y registro de salida para guardia o administrador |
| `/dashboard/admin` | Cuentas, estadísticas y cajones para administrador |
| Otras rutas públicas | Página 404 con enlace de regreso |

Para desplegar BrowserRouter, configura el alojamiento para servir `index.html` al abrir rutas internas directamente. La cámara requiere un contexto seguro como HTTPS o localhost. También se pueden leer imágenes localmente.

## Integración del frontend

- `src/api/operations.js` define las operaciones. El registro y el inicio de sesión aceptan el correo del dominio institucional; al crear la cuenta, la ruta privada consulta `me` antes de mostrar el panel.
- `src/api/parking.js` adapta los nombres y tipos del servidor, agrupa los cajones por zona y procesa las estadísticas.
- `src/store/useAuthStore.js` conserva el token de sesión. `src/store/ParkingContext.jsx` administra las consultas del panel y mantiene el pase QR en memoria.
- No se requiere código ni configurar un proveedor de correo. La API comprueba el dominio escrito y crea la sesión al terminar el registro; esa comprobación no demuestra que la persona controle el buzón.
- En `Mi horario`, elige tu grupo y pulsa **Guardar horario**. La copia personal se guarda en MongoDB y admite ajustes. El apartado **Administración → Horarios** permite consultar los grupos sin modificar cuentas.
- El catálogo de [horarios del CBTis 122](https://horarios.cbtis122.net/grupo.php?carpeta=2026-1&grupo=2H) corresponde a febrero–julio de 2026 (2026-1). Incluye 60 grupos y 2,059 bloques con horas. En 2B falta un aula. En 6I aparece una materia en un receso y se muestra como aviso. Para otro periodo usa la opción manual.
- `src/data/2026-1.json` contiene seis listas por grupo de lunes a sábado. Cada fila guarda inicio, materia y aula de un bloque de una hora. Se omiten los nombres de docentes. El catálogo es una copia local y no se sincroniza automáticamente. Ejecuta `node --test tests/groupSchedule.test.js` para verificarlo.
- En **Administración → Aulas y zonas**, los vínculos registrados tienen prioridad. Sin un vínculo el proyecto usa zonas de referencia por código de aula y solo sugiere cajones generales disponibles. No se calculan distancias reales.
- Al iniciar el modo local, ParkSmart agrega una simulación marcada de 50 cajones en las zonas Norte, Central y Talleres, más tres aulas de ejemplo (`AULA-A`, `AULA-B`, `TALLER-1`) para probar recomendaciones. Ese lote es ficticio y solo se siembra en la base local por defecto; no se crea cuando el backend apunta a Atlas.
- Administración permite cambiar roles de estudiante y guardia, consultar reservas, crear o renombrar zonas, registrar cajones y consultar la bitácora. El personal de acceso puede registrar incidencias. La API comprueba los permisos de la cuenta en cada operación.
- En **Control de acceso**, el guardia selecciona **Entrada** o **Salida**, escanea el mismo QR y confirma. La cuenta atrás solo limita la llegada. Después de entrar, **Mi pase QR** conserva el código de salida y muestra el folio de respaldo. Tras la salida se libera el cajón y se puede reservar de nuevo. La API limita las reservas vigentes a una por alumno.
- El panel recibe avisos en directo mientras está visible. Si pierde la conexión a los avisos, consulta la reserva activa cada dos segundos hasta recuperarla.
- Para enviar un reporte personal en **Control de acceso**, verifica el pase en **Entrada**, **Salida** o **Reporte**. Esta última opción identifica al alumno sin cambiar la reserva. Revisa el nombre y el cajón, escribe el mensaje y pulsa **Enviar reporte y notificar**. La lectura sirve para un reporte durante diez minutos. El alumno lo verá en **Notificaciones** y la bitácora guardará el destinatario y quién lo reportó. Un reporte general sin QR queda solo en la bitácora.

## Trabajo con Git

El frontend se desarrolla en `frontend/parksmart-ui`. Revisa `git status` y `git diff`, selecciona los archivos de la interfaz y abre un pull request hacia `desarrollo`. Las capturas anteriores de `entrega/evidencias` corresponden a la versión inicial de React Router.
