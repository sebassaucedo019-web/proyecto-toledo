import express from 'express';
import { ApolloServer } from '@apollo/server';
import { expressMiddleware } from '@apollo/server/express4';
import cors from 'cors';
import { connectDB } from './config/db.js';
import { config } from './config/env.js';
import { typeDefs } from './graphql/typeDefs/index.js';
import { resolvers } from './graphql/resolvers/index.js';
import Reservation from './models/Reservation.js';
import { expireReservations } from './services/expiration.js';

const app = express();
app.use(cors({ origin: config.frontendOrigins, credentials: true }));
app.use(express.json());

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

await connectDB();
// No aceptar solicitudes antes de que la restricción de reservas esté vigente.
try {
  await Reservation.createIndexes();
} catch (error) {
  console.error('No se creó el índice de reservas. Revisa si hay reservas vigentes duplicadas.', error.code);
  throw error;
}

app.listen(config.port, () => {
  console.log('Servidor GraphQL listo en http://localhost:' + config.port + '/graphql');
});

setInterval(() => {
  expireReservations().catch(error => console.error('No se pudieron expirar las reservas', error.code));
}, 60000);
