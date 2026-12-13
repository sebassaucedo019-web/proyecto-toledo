export const typeDefs = `#graphql
  scalar DateTime

  type User {
    id: ID!
    name: String!
    lastName: String!
    username: String!
    email: String!
    role: String!
    controlNumber: String
    phone: String
    isActive: Boolean!
    emailVerified: Boolean
  }

  type Vehicle {
    id: ID!
    brand: String!
    model: String!
    color: String!
    plates: String!
    type: String!
  }

  type ParkingLot {
    id: ID!
    name: String!
    description: String
    totalSpots: Int!
    isActive: Boolean!
  }

  type ParkingSpot {
    id: ID!
    lotId: ParkingLot
    spotNumber: String!
    zone: String!
    type: String!
    status: String!
  }

  type Reservation {
    id: ID!
    spot: ParkingSpot
    vehicle: Vehicle
    status: String!
    startTime: DateTime!
    endTime: DateTime!
  }

  type Notification {
    id: ID!
    message: String!
    type: String!
    isRead: Boolean!
    createdAt: DateTime!
  }

  type QRCode {
    id: ID!
    reservationId: ID!
    expiresAt: DateTime!
    isValidated: Boolean!
  }

  type AccessLog {
    id: ID!
    userId: User
    spotId: ParkingSpot
    qrId: ID
    action: String!
    timestamp: DateTime!
  }

  type AuthPayload {
    token: String
    user: User!
  }

  type QrPayload {
    qrData: String!
    expiresAt: DateTime!
  }

  type Query {
    me: User
    users: [User!]!
    myVehicles: [Vehicle!]!
    parkingLots: [ParkingLot!]!
    parkingSpots(zone: String): [ParkingSpot!]!
    availableSpots: [ParkingSpot!]!
    myActiveReservation: Reservation
    myReservationHistory: [Reservation!]!
    myNotifications: [Notification!]!
    parkingStatistics: String
    accessLogs: [AccessLog!]!
  }

  type Mutation {
    register(name: String!, lastName: String!, username: String!, email: String!, password: String!, controlNumber: String, phone: String): AuthPayload!
    login(email: String!, password: String!): AuthPayload!
    verifyEmail(email: String!, token: String!): Boolean!
    requestVerificationCode(email: String!): Boolean!
    updateMyProfile(name: String, lastName: String, phone: String, controlNumber: String): User!
    deactivateUser: Boolean!
    registerVehicle(brand: String!, model: String!, color: String!, plates: String!, type: String!): Vehicle!
    updateVehicle(id: ID!, brand: String, model: String, color: String, plates: String): Vehicle!
    deleteVehicle(id: ID!): Boolean!
    createReservation(spotId: ID!, vehicleId: ID): Reservation!
    cancelReservation(reservationId: ID!): Boolean!
    generateAccessQr(reservationId: ID!): QrPayload!
    validateAccessQr(qrCode: String!): Boolean!
    registerExit(reservationId: ID!): Boolean!
    markNotificationAsRead(notificationId: ID!): Boolean!
    createParkingSpot(lotId: ID!, spotNumber: String!, zone: String!, type: String!): ParkingSpot!
    updateParkingSpot(id: ID!, status: String!): ParkingSpot!
  }
`;
