import express from 'express';
import { ApolloServer } from '@apollo/server';
import { expressMiddleware } from '@apollo/server/express4';
import cors from 'cors';
import { connectDB } from './config/db.js';
import { config } from './config/env.js';
import { typeDefs } from './graphql/typeDefs/index.js';
import { resolvers } from './graphql/resolvers/index.js';
import Reservation from './models/Reservation.js';
import ParkingSpot from './models/ParkingSpot.js';
import ParkingLot from './models/ParkingLot.js';
import CampusLocation from './models/CampusLocation.js';
import { expireReservations } from './services/expiration.js';
import { parkingEvents } from './services/parkingEvents.js';
import mongoose from 'mongoose';

const app = express();
app.use(cors({ origin: config.frontendOrigins, credentials: true }));
app.use(express.json());
app.get('/parking-events', parkingEvents);

const server = new ApolloServer({
  typeDefs,
  resolvers,
  formatError: (err) => {
    if (err.extensions?.code === 'INTERNAL_SERVER_ERROR') console.error('Error GraphQL en', err.path?.[0]);
    return {
      message: err.message,
      code: err.extensions?.code || 'INTERNAL_SERVER_ERROR',
    };
  }
});

await server.start();

app.use('/graphql', expressMiddleware(server, {
  context: async ({ req }) => ({ req }),
}));

app.get('/health', (_, res) => {
  const connected = mongoose.connection.readyState === 1;
  res.status(connected ? 200 : 503).json({ status: connected ? 'ok' : 'database_unavailable' });
});

await connectDB();
// No aceptar solicitudes antes de que la restricción de reservas esté vigente.
try {
  await Promise.all([Reservation.createIndexes(), ParkingSpot.createIndexes(), ParkingLot.createIndexes(), CampusLocation.createIndexes()]);
} catch (error) {
  console.error('No se pudieron validar los índices de reservas y cajones. Revisa registros duplicados.', error.code);
  throw error;
}

app.listen(config.port, process.env.PARKSMART_HOST || (process.env.RENDER ? '0.0.0.0' : '127.0.0.1'), () => {
  console.log('Servidor GraphQL listo en http://localhost:' + config.port + '/graphql');
});

setInterval(() => {
  expireReservations().catch(error => console.error('No se pudieron expirar las reservas', error.code));
}, 60000);
