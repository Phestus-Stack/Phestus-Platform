import {
    PhestusError,
    type PhestusErrorCode,
} from "@phestus/sdk";

// --------------------------------------------------
// Error Response
// --------------------------------------------------

export interface ApiErrorResponse {
    error: {
        code: PhestusErrorCode;
        message: string;
        details?: unknown;
    };
}

// --------------------------------------------------
// Client Error
// --------------------------------------------------

export class ApiClientError extends PhestusError {
    constructor(
        options: {
            code: PhestusErrorCode;
            message: string;
            details?: unknown;
            status?: number;
            response?: Response;
            cause?: unknown;
        },
    ) {
        super({
            code: options.code,
            message: options.message,
            details: options.details,
            cause: options.cause,
        });

        this.status = options.status;
        this.response = options.response;
    }

    readonly status?: number;
    readonly response?: Response;
}