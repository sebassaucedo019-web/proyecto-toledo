# ParkSmart Campus - Backend

API GraphQL para gestionar reservas y accesos al estacionamiento del CBTis 122. Consulta el [arranque local](../README.md) para iniciar MongoDB, la API y la interfaz.

En Render, la API usa `PORT` y escucha en `0.0.0.0`; `GET /health` confirma que la API y la conexión con MongoDB están disponibles. El Blueprint de la raíz conecta `FRONTEND_ORIGINS` con el dominio público de la interfaz.

## Tecnologías
- Node.js 20+ (ES Modules)
- Apollo Server y GraphQL
- MongoDB Atlas y Mongoose
- JWT y bcryptjs

## Instalación
1. Clona el repositorio y entra a `backend`.
2. Ejecuta `npm ci`.
3. Copia `.env.example` a `.env` y configura `MONGODB_URI`, `JWT_SECRET` y el dominio institucional.

## MongoDB Atlas
1. Crea una cuenta y un clúster.
2. En Database Access, crea un usuario de base de datos.
3. En Network Access, permite únicamente las direcciones necesarias.
4. Copia la cadena de conexión del driver y úsala como `MONGODB_URI` en `backend/.env`.

## Acceso institucional

Configura [Continuar con Google](../README.md#continuar-con-google) con `GOOGLE_CLIENT_ID`. La consulta pública `googleClientId` devuelve el ID del cliente web. La mutación `loginWithGoogle(credential: String!)` recibe el ID token de Google Identity Services. La API comprueba la firma, el emisor, la audiencia, la vigencia, el correo verificado y el dominio de Google Workspace antes de emitir su propio JWT. El primer acceso vincula el correo institucional con el identificador estable de Google.

Al configurar Google, la API bloquea las mutaciones de contraseña `register` y `login`. Si se omite el ID, el formulario anterior solo comprueba el dominio escrito. Una cuenta vinculada con Google no puede volver a autenticarse por contraseña.

Para crear la primera cuenta administradora en una base Atlas, configura `ADMIN_USERNAME`, `ADMIN_EMAIL` y `ADMIN_PASSWORD` y ejecuta `npm run seed:admin` desde `backend`. En el arranque local, ParkSmart prepara automáticamente la cuenta configurada.

## Reservas y pases

El servidor crea un índice único para limitar las reservas `ACTIVE` o `CHECKED_IN` a una por usuario. Si la base tiene duplicados, el arranque se detiene para que el responsable los revise; la aplicación no elige qué reservas borrar. Las reservas vencen automáticamente cada minuto.

El guardia confirma la entrada con `validateAccessQr` y la salida con `validateExitQr`. Renovar antes de entrar invalida el QR anterior. Tras la entrada, el mismo código sirve solo para salir, incluso después del vencimiento de llegada. La consulta personal recupera el pase con `myActiveReservation.exitQr`. El folio sigue disponible mediante `registerExit`.

El canal autenticado `GET /parking-events` avisa por SSE cuando cambian reservas o cajones. Los avisos no contienen datos del pase. Los clientes vuelven a consultar GraphQL al conectar. La difusión en memoria corresponde a una sola instancia de la API.

## Pruebas

Ejecuta `npm test` desde `backend`. Jest usa una base MongoDB temporal y datos aislados de prueba; no necesita Atlas ni credenciales reales.

## Comandos
- `npm run dev`: inicia la API con Nodemon.
- `npm run seed:admin`: crea la cuenta administradora inicial.
- `npm start`: inicia el servidor.

Desde Administración registra las zonas y los cajones reales. El inventario comienza vacío.

## GraphQL

Apollo Sandbox está disponible en `http://localhost:4000/graphql`. Para las operaciones protegidas, agrega el encabezado:

```json
{
  "Authorization": "Bearer TU_TOKEN_JWT"
}
```
