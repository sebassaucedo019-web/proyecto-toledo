// Los alias mantienen estables los nombres de la interfaz.
const PROFILE = 'firstName: name lastName phone controlNumber';
const USER = `id username email role isActive emailVerified ${PROFILE}`;
const VEHICLE = 'id brand model color plate: plates type';
const SPOT = 'id number: spotNumber zone type status';
const BOOKING = `id status createdAt: startTime expiresAt: endTime spot { ${SPOT} } vehicle { ${VEHICLE} }`;

export const LOGIN_MUTATION = `mutation Login($email: String!, $password: String!) {
  login(email: $email, password: $password) { token }
}`;
export const REGISTER_MUTATION = `mutation Register($firstName: String!, $lastName: String!, $username: String!, $email: String!, $password: String!, $phone: String, $controlNumber: String) {
  register(name: $firstName, lastName: $lastName, username: $username, email: $email, password: $password, phone: $phone, controlNumber: $controlNumber) { user { emailVerified } }
}`;
export const VERIFY_EMAIL = 'mutation Verify($email: String!, $code: String!) { verifyEmail(email: $email, token: $code) }';
export const RESEND_CODE = 'mutation Resend($email: String!) { requestVerificationCode(email: $email) }';
export const ME_QUERY = `query Me { me { ${USER} } }`;
export const UPDATE_PROFILE_MUTATION = `mutation Profile($firstName: String, $lastName: String, $phone: String, $controlNumber: String) {
  updateMyProfile(name: $firstName, lastName: $lastName, phone: $phone, controlNumber: $controlNumber) { ${PROFILE} }
}`;

export const queries = {
  parkingLots: `query Inventory { parkingLots { id name } parkingSpots { ${SPOT} lotId { id } } }`,
  myVehicles: `query Vehicles { myVehicles { ${VEHICLE} } }`,
  myActiveReservation: `query Active { myActiveReservation { ${BOOKING} } }`,
  myReservationHistory: `query History { myReservationHistory { ${BOOKING} } }`,
  myNotifications: 'query Notifications { myNotifications { id type message createdAt isRead } }',
  users: `query Users { users { ${USER} } }`,
  parkingStatistics: 'query Stats { parkingStatistics }',
  accessLogs: 'query Logs { accessLogs { id action createdAt: timestamp userId { username } spotId { number: spotNumber zone } } }',
};

export const mutations = {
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
  validateAccessQr: 'mutation Scan($token: String!) { validateAccessQr(qrCode: $token) }',
  registerExit: 'mutation Exit($reservationId: ID!) { registerExit(reservationId: $reservationId) }',
  markNotificationAsRead: 'mutation Read($notificationId: ID!) { markNotificationAsRead(notificationId: $notificationId) }',
  createParkingSpot: `mutation AddSpot($lotId: ID!, $number: String!, $zone: String!, $type: String!) {
    createParkingSpot(lotId: $lotId, spotNumber: $number, zone: $zone, type: $type) { ${SPOT} }
  }`,
  updateParkingSpot: `mutation EditSpot($spotId: ID!, $status: String!) { updateParkingSpot(id: $spotId, status: $status) { ${SPOT} } }`,
};
