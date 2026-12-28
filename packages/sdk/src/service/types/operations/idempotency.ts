export interface PhestusIdempotencyOptions {
    key: string; // identifies the operation attempt
    scope?: string; // separates otherwise identical keys across operation contexts
    ttl?: number; // controls how long the idempotency record remains valid
}

export interface PhestusIdempotencyService {
    execute<T>(
        options: PhestusIdempotencyOptions,
        fingerprint: string,
        operation: () => Promise<T>,
    ): Promise<T>;
}

/*
The implementation of PhestusIdempotencyService needs to handle:
- Reserving a key atomically.
- Detecting an already-completed operation.
- Returning the stored result.
- Detecting fingerprint mismatches.
- Handling concurrent requests using the same key.
- Recovering from failed or interrupted operations.
- Expiring records according to TTL.
*/