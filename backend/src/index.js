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
import Notification from './models/Notification.js';

const app = express();
app.use(cors({ origin: config.frontendOrigins, credentials: true }));
app.use(express.json());

const server = new ApolloServer({
  typeDefs,
  resolvers,
  formatError: (err) => {
    console.error('GraphQL Error:', err);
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

connectDB().then(() => {
  app.listen(config.port, () => {
    console.log(`🚀 Servidor GraphQL listo en http://localhost:${config.port}/graphql`);
    console.log(`🛠️  Apollo Sandbox disponible en la misma URL`);
  });

  // Cron job: expirar reservas vencidas cada minuto
  setInterval(async () => {
    try {
      const now = new Date();
      const expiredReservations = await Reservation.find({
        status: 'ACTIVE',
        endTime: { $lt: now }
      });

      for (const reservation of expiredReservations) {
        reservation.status = 'EXPIRED';
        await reservation.save();
        
        await ParkingSpot.findByIdAndUpdate(reservation.spotId, { status: 'AVAILABLE' });
        
        await Notification.create({
          userId: reservation.userId,
          message: 'Tu reservación ha expirado y el espacio fue liberado.',
          type: 'EXPIRED'
        });
      }

      if (expiredReservations.length > 0) {
        console.log(`✅ ${expiredReservations.length} reservaciones expiradas automáticamente.`);
      }
    } catch (error) {
      console.error('Error en cron job de expiración:', error);
    }
  }, 60000);
});