import { BaseError } from "./BaseError.js";

export enum PARAMETER_LOCATION_TYPE {
  BODY = "Body",
  PARAMS = "URL Parameter",
  COOKIES = "Cookies"
}

export class ParameterError extends BaseError {
  constructor(parameterName: string, parameterLocation: PARAMETER_LOCATION_TYPE, wrong: boolean = false) {
    const adjective: string = wrong ? "ist falsch" : "fehlt";
    super("Parameter " + adjective + "! Name: " + parameterName + " Location: " + parameterLocation, 400);
  }
}
