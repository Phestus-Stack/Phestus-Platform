import type {
    PhestusErrorCode,
} from "./error-code";

export class PhestusError extends Error {
    constructor(
        public readonly code: PhestusErrorCode,
        message: string,
        options?: ErrorOptions,
    ) {
        super(message, options);

        this.name = "PhestusError";

        Object.setPrototypeOf(
            this,
            new.target.prototype,
        );
    }
}
