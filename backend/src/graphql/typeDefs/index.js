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
    demoKey: String
    description: String
    totalSpots: Int!
    zones: [String!]!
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

  type ScheduleEntry {
    id: ID!
    subject: String!
    roomCode: String!
    dayOfWeek: Int!
    startTime: String!
    endTime: String!
  }

  type MySchedule {
    term: String!
    group: String!
    classes: [ScheduleEntry!]!
  }

  input ScheduleEntryInput {
    subject: String!
    roomCode: String!
    dayOfWeek: Int!
    startTime: String!
    endTime: String!
  }

  type CampusLocation {
    id: ID!
    code: String!
    name: String!
    lotId: ParkingLot!
    zone: String!
  }

  type ParkingRecommendation {
    roomCode: String!
    locationName: String!
    lotName: String!
    zone: String!
    spot: ParkingSpot
  }

  type Reservation {
    id: ID!
    exitQr: String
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
    reportedBy: User
    spotId: ParkingSpot
    qrId: ID
    action: String!
    reason: String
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

  enum ScanAction { ENTRY EXIT REPORT }

  type IncidentRecipient {
    name: String!
    zone: String!
    spotNumber: String!
    receipt: String!
  }

  type Query {
    googleClientId: String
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
    activeReservations: [Reservation!]!
    mySchedule: MySchedule!
    parkingRecommendation(roomCode: String!): ParkingRecommendation
    campusLocations: [CampusLocation!]!
  }

  type Mutation {
    loginWithGoogle(credential: String!): AuthPayload!
    register(name: String!, lastName: String!, username: String!, email: String!, password: String!, controlNumber: String, phone: String): AuthPayload!
    login(email: String!, password: String!): AuthPayload!
    updateMyProfile(name: String, lastName: String, phone: String, controlNumber: String): User!
    updateMySchedule(term: String!, group: String!, classes: [ScheduleEntryInput!]!): MySchedule!
    deactivateUser: Boolean!
    setUserActive(userId: ID!, active: Boolean!): Boolean!
    updateUserRole(userId: ID!, role: String!): Boolean!
    reportIncident(message: String!): Boolean!
    scanParkingPass(qrCode: String!, action: ScanAction!): IncidentRecipient!
    reportScannedIncident(receipt: String!, message: String!): Boolean!
    createParkingZone(lotId: ID, name: String!): ParkingLot!
    renameParkingZone(lotId: ID!, zone: String!, name: String!): ParkingLot!
    registerVehicle(brand: String!, model: String!, color: String!, plates: String!, type: String!): Vehicle!
    updateVehicle(id: ID!, brand: String, model: String, color: String, plates: String): Vehicle!
    deleteVehicle(id: ID!): Boolean!
    createReservation(spotId: ID!, vehicleId: ID): Reservation!
    cancelReservation(reservationId: ID!): Boolean!
    generateAccessQr(reservationId: ID!): QrPayload!
    validateAccessQr(qrCode: String!): Boolean!
    validateExitQr(qrCode: String!): Boolean!
    registerExit(reservationId: ID!): Boolean!
    markNotificationAsRead(notificationId: ID!): Boolean!
    createParkingSpot(lotId: ID!, spotNumber: String!, zone: String!, type: String!): ParkingSpot!
    updateParkingSpot(id: ID!, status: String!): ParkingSpot!
    mapCampusLocation(code: String!, name: String!, lotId: ID!, zone: String!): CampusLocation!
  }
`;
