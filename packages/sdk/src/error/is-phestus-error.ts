import { PhestusError } from "./error";

export function isPhestusError(
    error: unknown,
): error is PhestusError {
    return error instanceof PhestusError;
}