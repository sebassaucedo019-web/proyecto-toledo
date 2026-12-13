# ParkSmart Campus - Backend

API GraphQL para la gestión de estacionamiento del CBTis 122.

## Tecnologías
- Node.js 20+ (ES Modules)
- Apollo Server & GraphQL
- MongoDB Atlas & Mongoose
- JWT & bcryptjs

## Instalación
1. Clona el repositorio y entra a la carpeta `backend`.
2. Ejecuta `npm ci`.
3. Copia `.env.example` a `.env` y configura tus variables (especialmente `MONGODB_URI` y `JWT_SECRET`).

## Configuración de MongoDB Atlas
1. Crea una cuenta en [MongoDB Atlas](https://www.mongodb.com/cloud/atlas).
2. Crea un clúster gratuito (M0).
3. En "Database Access", crea un usuario con contraseña.
4. En "Network Access", permite únicamente las direcciones necesarias para el proyecto.
5. En "Databases", haz clic en "Connect" > "Drivers" y copia la cadena de conexión.
6. Pégala en tu `.env` reemplazando `<password>` con tu contraseña.

## Correo y acceso

El servidor necesita `EMAIL_SERVICE`, `EMAIL_USER` y `EMAIL_PASSWORD` para entregar códigos. Usa una cuenta de envío autorizada por el proveedor. Mantén las credenciales en el archivo local `backend/.env`. El dominio `INSTITUTIONAL_EMAIL_DOMAIN` debe coincidir con el configurado en React.

El registro devuelve un usuario pendiente y un token nulo. Al confirmar el correo se puede iniciar sesión para obtener el token. Las cuentas antiguas sin verificar también reciben un código al iniciar sesión. Si el envío falla, vuelve a iniciar sesión con la cuenta ya registrada. No hace falta crearla otra vez.

- `verifyEmail(email: String!, token: String!)` recibe el correo y el código de seis dígitos.
- `requestVerificationCode(email: String!)` permite pedir otro código tras un minuto.
- Por defecto el código vence a los 15 minutos y admite cinco intentos. Se puede ajustar con `VERIFICATION_CODE_TTL_MINUTES` y `MAX_VERIFICATION_ATTEMPTS`.

## Reservas existentes y pases

El arranque crea un índice único para limitar las reservas en estado `ACTIVE` o `CHECKED_IN` a una por usuario. Si ya hay duplicados en una base de datos, el arranque se detiene. Revisa esas reservas con el responsable antes de resolverlas. La aplicación no elige qué reservaciones borrar. El proceso de vencimiento se ejecuta cada minuto.

Al actualizar desde la versión anterior, genera un QR nuevo para cualquier reserva pendiente. La reserva conserva la referencia al último pase emitido. Al renovar, el anterior deja de ser válido inmediatamente.

## Pruebas

Ejecuta `npm test` desde `backend`. Jest inicia MongoDB temporal en la máquina local con cuentas ficticias, simula el envío de correo y prueba las operaciones GraphQL. La primera ejecución puede descargar MongoDB 8.0.12. No requiere Atlas ni credenciales reales. La entrega del correo a un buzón real se debe comprobar con la configuración de despliegue.

## Comandos
- `npm run dev`: Inicia el servidor en modo desarrollo con Nodemon.
- `npm run seed:admin`: Crea el usuario administrador inicial.
- `npm run seed:parking`: Borra los espacios y estacionamientos existentes para cargar datos de prueba. Solo para una base desechable.
- `npm start`: Inicia el servidor en modo producción.

## GraphQL
Accede a Apollo Sandbox en: http://localhost:4000/graphql
Para operaciones protegidas, agrega este header en la pestaña "Headers" de Sandbox:
```json
{
  "Authorization": "Bearer TU_TOKEN_JWT_AQUI"
}
