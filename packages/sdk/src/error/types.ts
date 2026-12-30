import type { PhestusErrorCode } from "./codes";

export interface PhestusErrorOptions {
    code: PhestusErrorCode;
    message: string;

    details?: unknown;
    cause?: unknown;

    metadata?: Record<string, unknown>;
}