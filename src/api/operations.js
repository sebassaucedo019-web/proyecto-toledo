export const USER_FIELDS = `
  id username email role isActive deletedAt createdAt
  profile { id firstName lastName phone createdAt updatedAt }
`;

export const LOGIN_MUTATION = `mutation Login($input: LoginInput!) { login(input: $input) { token user { ${USER_FIELDS} } } }`;
export const REGISTER_MUTATION = `mutation Register($input: RegisterInput!) { register(input: $input) { token user { ${USER_FIELDS} } } }`;
export const ME_QUERY = `query Me { me { ${USER_FIELDS} } }`;
export const USERS_QUERY = `query Users { users { ${USER_FIELDS} } }`;
export const UPDATE_PROFILE_MUTATION = `mutation UpdateMyProfile($input: UpdateProfileInput!) { updateMyProfile(input: $input) { id firstName lastName phone createdAt updatedAt } }`;
export const DEACTIVATE_USER_MUTATION = `mutation DeactivateUser($userId: ID!) { deactivateUser(userId: $userId) { id isActive deletedAt } }`;
