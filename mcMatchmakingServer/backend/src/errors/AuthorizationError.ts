import { BaseError } from "./BaseError.js";

export enum AUTHORIZATION_ERROR_TYPE {
  PLUGIN = "Falscher API Token!",
  FRONTEND_PASSWORD = "Invalid Credentials!",
  FRONTEND_USERNAME = "Invalid Username!",
  FRONTEND_TOKEN = "Invalid Token!"
}

export class AuthorizationError extends BaseError {
  constructor(message: AUTHORIZATION_ERROR_TYPE) {
    super(message, 401);
    this.statusCode = 401;
    Error.captureStackTrace(this, this.constructor);
  }
}
