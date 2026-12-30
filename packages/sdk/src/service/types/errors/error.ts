import type {
    PhestusServiceErrorCode,
} from "./error-code";

export class PhestusServiceError extends Error {
    constructor(
        public readonly code: PhestusServiceErrorCode,
        message: string,
        options?: ErrorOptions,
    ) {
        super(message, options);

        this.name = "PhestusServiceError";

        Object.setPrototypeOf(
            this,
            new.target.prototype,
        );
    }
}
