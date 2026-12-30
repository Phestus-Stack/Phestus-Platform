import type {
    PhestusErrorOptions,
} from "./types";

import type {
    PhestusErrorCode,
} from "./codes";

export class PhestusError extends Error {
    readonly code: PhestusErrorCode;
    readonly details?: unknown;
    readonly metadata?: Record<string, unknown>;
    readonly cause?: unknown;

    constructor(options: PhestusErrorOptions) {
        super(options.message);

        this.name = "PhestusError";

        this.code = options.code;
        this.details = options.details;
        this.metadata = options.metadata;
        this.cause = options.cause;

        Object.setPrototypeOf(this, new.target.prototype);
    }
}