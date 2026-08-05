export const AUTH_CONFLICT_MESSAGE = "El nickname o el email ya estan registrados.";

export class AuthConflictError extends Error {
  constructor(message = AUTH_CONFLICT_MESSAGE) {
    super(message);
    this.name = "AuthConflictError";
  }
}

export class AuthInvalidCredentialsError extends Error {
  constructor(message = "Credenciales invalidas.") {
    super(message);
    this.name = "AuthInvalidCredentialsError";
  }
}
