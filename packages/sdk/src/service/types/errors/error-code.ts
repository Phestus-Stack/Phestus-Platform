export type PhestusServiceErrorCode =
    | "VALIDATION_ERROR"
    | "NOT_FOUND"
    | "ALREADY_EXISTS"
    | "CONFLICT"
    | "UNAUTHORIZED"
    | "FORBIDDEN"
    | "UNSUPPORTED_OPERATION"
    | "SERVICE_ERROR"
    | "INTERNAL_ERROR";

export type PhestusDocumentValidationIssueCode =
    | "REQUIRED"
    | "INVALID_TYPE"
    | "INVALID_FORMAT"
    | "INVALID_VALUE"
    | "TOO_SMALL"
    | "TOO_LARGE"
    | "TOO_SHORT"
    | "TOO_LONG"
    | "UNKNOWN_FIELD";

export type PhestusFieldValidationIssueCode =
    | "INVALID_TYPE"
    | "INVALID_FORMAT"
    | "INVALID_VALUE"
    | "TOO_SMALL"
    | "TOO_LARGE"
    | "TOO_SHORT"
    | "TOO_LONG"
    | "REQUIRED"
    | "UNKNOWN_FIELD";