
import type { PhestusOperationContext } from "./context";
import type { PhestusSchema } from "./schema";

export interface PhestusSchemaService {
    get(
        collection: string,
        context?: PhestusOperationContext,
    ): Promise<PhestusSchema | null>;

    exists(
        collection: string,
        context?: PhestusOperationContext,
    ): Promise<boolean>;

    list(
        context?: PhestusOperationContext,
    ): Promise<PhestusSchema[]>;

    create(
        collection: string,
        schema: PhestusSchema,
        context?: PhestusOperationContext,
    ): Promise<void>;

    update(
        collection: string,
        schema: PhestusSchema,
        context?: PhestusOperationContext,
    ): Promise<void>;

    delete(
        collection: string,
        context?: PhestusOperationContext,
    ): Promise<void>;

    /**
     * Deletes multiple schema definitions atomically.
     *
     * Implementations should use a database transaction so
     * either every schema is deleted or none are deleted.
     */
    deleteMany(
        collections: string[],
        context?: PhestusOperationContext,
    ): Promise<void>;

    ensure(
        collection: string,
        schema: PhestusSchema,
        context?: PhestusOperationContext,
    ): Promise<void>;
}
