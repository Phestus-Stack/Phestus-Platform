export const PhestusErrorCodes = {
    VALIDATION_ERROR: "VALIDATION_ERROR",
    NOT_FOUND: "NOT_FOUND",
    ALREADY_EXISTS: "ALREADY_EXISTS",
    CONFLICT: "CONFLICT",
    UNAUTHORIZED: "UNAUTHORIZED",
    FORBIDDEN: "FORBIDDEN",
    UNSUPPORTED_OPERATION: "UNSUPPORTED_OPERATION",
    SERVICE_ERROR: "SERVICE_ERROR",
    INTERNAL_ERROR: "INTERNAL_ERROR",
} as const;

export type PhestusStandardErrorCode = typeof PhestusErrorCodes[keyof typeof PhestusErrorCodes];

export type PhestusErrorCode =
    | typeof PhestusErrorCodes[keyof typeof PhestusErrorCodes]
    | (string & {});