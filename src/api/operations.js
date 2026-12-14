// Los alias mantienen estables los nombres de la interfaz.
const PROFILE = 'firstName: name lastName phone controlNumber';
const USER = `id username email role isActive ${PROFILE}`;
const VEHICLE = 'id brand model color plate: plates type';
const SPOT = 'id number: spotNumber zone type status';
const BOOKING = `id status createdAt: startTime expiresAt: endTime spot { ${SPOT} } vehicle { ${VEHICLE} }`;

export const GOOGLE_CONFIG_QUERY = 'query GoogleConfig { googleClientId }';
export const GOOGLE_LOGIN_MUTATION = `mutation GoogleLogin($credential: String!) {
  loginWithGoogle(credential: $credential) { token }
}`;
export const LOGIN_MUTATION = `mutation Login($email: String!, $password: String!) {
  login(email: $email, password: $password) { token }
}`;
export const REGISTER_MUTATION = `mutation Register($firstName: String!, $lastName: String!, $username: String!, $email: String!, $password: String!, $phone: String, $controlNumber: String) {
  register(name: $firstName, lastName: $lastName, username: $username, email: $email, password: $password, phone: $phone, controlNumber: $controlNumber) { token }
}`;
export const ME_QUERY = `query Me { me { ${USER} } }`;
export const UPDATE_PROFILE_MUTATION = `mutation Profile($firstName: String, $lastName: String, $phone: String, $controlNumber: String) {
  updateMyProfile(name: $firstName, lastName: $lastName, phone: $phone, controlNumber: $controlNumber) { ${PROFILE} }
}`;

export const queries = {
  parkingLots: `query Inventory { parkingLots { id name demoKey description totalSpots zones } parkingSpots { ${SPOT} lotId { id } } }`,
  mySchedule: 'query MySchedule { mySchedule { term group classes { id subject roomCode dayOfWeek startTime endTime } } }',
  parkingRecommendation: `query Recommendation($roomCode: String!) {
    parkingRecommendation(roomCode: $roomCode) {
      roomCode locationName lotName zone spot { id number: spotNumber zone type status lotId { id } }
    }
  }`,
  campusLocations: 'query CampusLocations { campusLocations { id code name zone lotId { id name } } }',
  myVehicles: `query Vehicles { myVehicles { ${VEHICLE} } }`,
  myActiveReservation: `query Active { myActiveReservation { ${BOOKING} exitQr } }`,
  myReservationHistory: `query History { myReservationHistory { ${BOOKING} } }`,
  myNotifications: 'query Notifications { myNotifications { id type message createdAt isRead } }',
  users: `query Users { users { ${USER} } }`,
  parkingStatistics: 'query Stats { parkingStatistics }',
  activeReservations: `query ActiveBookings { activeReservations { ${BOOKING} } }`,
  accessLogs: 'query Logs { accessLogs { id action reason createdAt: timestamp userId { username } reportedBy { username } spotId { number: spotNumber zone } } }',
};

export const mutations = {
  updateMySchedule: `mutation SaveSchedule($term: String!, $group: String!, $classes: [ScheduleEntryInput!]!) {
    updateMySchedule(term: $term, group: $group, classes: $classes) { term group classes { id subject roomCode dayOfWeek startTime endTime } }
  }`,
  mapCampusLocation: `mutation MapCampusLocation($code: String!, $name: String!, $lotId: ID!, $zone: String!) {
    mapCampusLocation(code: $code, name: $name, lotId: $lotId, zone: $zone) { id code name zone lotId { id name } }
  }`,
  updateUserRole: 'mutation ChangeRole($userId:ID!,$role:String!){updateUserRole(userId:$userId,role:$role)}',
  setUserActive: 'mutation AccountStatus($userId:ID!,$active:Boolean!){setUserActive(userId:$userId,active:$active)}',
  reportIncident: 'mutation Report($message:String!){reportIncident(message:$message)}',
  scanParkingPass: 'mutation ScanPass($token:String!,$action:ScanAction!){scanParkingPass(qrCode:$token,action:$action){name zone spotNumber receipt}}',
  reportScannedIncident: 'mutation ReportPass($receipt:String!,$message:String!){reportScannedIncident(receipt:$receipt,message:$message)}',
  createParkingZone: 'mutation NewZone($lotId:ID,$name:String!){createParkingZone(lotId:$lotId,name:$name){id}}',
  renameParkingZone: 'mutation RenameZone($lotId:ID!,$zone:String!,$name:String!){renameParkingZone(lotId:$lotId,zone:$zone,name:$name){id}}',
  registerVehicle: `mutation AddCar($brand: String!, $model: String!, $color: String!, $plate: String!, $type: String!) {
    registerVehicle(brand: $brand, model: $model, color: $color, plates: $plate, type: $type) { ${VEHICLE} }
  }`,
  updateVehicle: `mutation EditCar($vehicleId: ID!, $brand: String!, $model: String!, $color: String!, $plate: String!) {
    updateVehicle(id: $vehicleId, brand: $brand, model: $model, color: $color, plates: $plate) { ${VEHICLE} }
  }`,
  deleteVehicle: 'mutation DeleteCar($vehicleId: ID!) { deleteVehicle(id: $vehicleId) }',
  createReservation: `mutation Reserve($spotId: ID!, $vehicleId: ID) { createReservation(spotId: $spotId, vehicleId: $vehicleId) { ${BOOKING} } }`,
  cancelReservation: 'mutation Cancel($reservationId: ID!) { cancelReservation(reservationId: $reservationId) }',
  generateAccessQr: 'mutation Pass($reservationId: ID!) { generateAccessQr(reservationId: $reservationId) { token: qrData expiresAt } }',
  registerExit: 'mutation Exit($reservationId: ID!) { registerExit(reservationId: $reservationId) }',
  markNotificationAsRead: 'mutation Read($notificationId: ID!) { markNotificationAsRead(notificationId: $notificationId) }',
  createParkingSpot: `mutation AddSpot($lotId: ID!, $number: String!, $zone: String!, $type: String!) {
    createParkingSpot(lotId: $lotId, spotNumber: $number, zone: $zone, type: $type) { ${SPOT} }
  }`,
  updateParkingSpot: `mutation EditSpot($spotId: ID!, $status: String!) { updateParkingSpot(id: $spotId, status: $status) { ${SPOT} } }`,
};
