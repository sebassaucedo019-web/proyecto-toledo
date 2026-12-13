# ParkSmart Campus - Backend

API GraphQL para la gestión de estacionamiento del CBTis 122.

## Tecnologías
- Node.js 20+ (ES Modules)
- Apollo Server & GraphQL
- MongoDB Atlas & Mongoose
- JWT & bcryptjs

## Instalación
1. Clona el repositorio y entra a la carpeta `backend`.
2. Ejecuta `npm install`.
3. Copia `.env.example` a `.env` y configura tus variables (especialmente `MONGODB_URI` y `JWT_SECRET`).

## Configuración de MongoDB Atlas
1. Crea una cuenta en [MongoDB Atlas](https://www.mongodb.com/cloud/atlas).
2. Crea un clúster gratuito (M0).
3. En "Database Access", crea un usuario con contraseña.
4. En "Network Access", permite tu IP actual (0.0.0.0/0 para desarrollo).
5. En "Databases", haz clic en "Connect" > "Drivers" y copia la cadena de conexión.
6. Pégala en tu `.env` reemplazando `<password>` con tu contraseña.

## Comandos
- `npm run dev`: Inicia el servidor en modo desarrollo con Nodemon.
- `npm run seed:admin`: Crea el usuario administrador inicial.
- `npm run seed:parking`: Carga 30 espacios de estacionamiento de prueba.
- `npm start`: Inicia el servidor en modo producción.

## GraphQL
Accede a Apollo Sandbox en: http://localhost:4000/graphql
Para operaciones protegidas, agrega este header en la pestaña "Headers" de Sandbox:
```json
{
  "Authorization": "Bearer TU_TOKEN_JWT_AQUI"
}