
import {
    PhestusServiceError,
    type PhestusSchema,
} from "../../types";

import {
    PhestusSchemaSchema,
} from "../../validation/schema";

export class PhestusSchemaRegistry {
    private readonly schemas: Map<string, PhestusSchema>;

    constructor() {
        this.schemas = new Map();
    }

    // --------------------------------------------------
    // Registration
    // --------------------------------------------------

    register(schema: PhestusSchema): void {
        this.registerMany([schema]);
    }

    registerMany(schemas: PhestusSchema[]): void {
        const pending = new Set<string>();

        // Validate the entire batch before modifying the registry
        for (const schema of schemas) {
            const validation = PhestusSchemaSchema.safeParse(schema);

            if (!validation.success) {
                throw new PhestusServiceError(
                    "VALIDATION_ERROR",
                    `Invalid schema definition for collection "${schema.slug}".`,
                    { cause: validation.error },
                );
            }

            if (
                this.schemas.has(schema.slug) ||
                pending.has(schema.slug)
            ) {
                throw new PhestusServiceError(
                    "ALREADY_EXISTS",
                    `Collection "${schema.slug}" is already registered.`,
                );
            }

            pending.add(schema.slug);
        }

        // Commit the validated schemas
        for (const schema of schemas) {
            this.schemas.set(schema.slug, schema);
        }
    }


    // --------------------------------------------------
    // Updates
    // --------------------------------------------------

    update(schema: PhestusSchema): void {
        this.updateMany([schema]);
    }

    updateMany(schemas: PhestusSchema[]): void {
        const pending = new Set<string>();

        // Validate the entire batch before modifying the registry
        for (const schema of schemas) {
            const validation = PhestusSchemaSchema.safeParse(schema);

            if (!validation.success) {
                throw new PhestusServiceError(
                    "VALIDATION_ERROR",
                    `Invalid schema definition for collection "${schema.slug}".`,
                    { cause: validation.error },
                );
            }

            if (!this.schemas.has(schema.slug)) {
                throw new PhestusServiceError(
                    "NOT_FOUND",
                    `Collection "${schema.slug}" is not registered.`,
                );
            }

            if (pending.has(schema.slug)) {
                throw new PhestusServiceError(
                    "CONFLICT",
                    `Collection "${schema.slug}" appears more than once in the update batch.`,
                );
            }

            pending.add(schema.slug);
        }

        // Commit the validated updates
        for (const schema of schemas) {
            this.schemas.set(schema.slug, schema);
        }
    }


    // --------------------------------------------------
    // Removal
    // --------------------------------------------------

    remove(slug: string): void {
        if (!this.schemas.delete(slug)) {
            throw new PhestusServiceError(
                "NOT_FOUND",
                `Collection "${slug}" is not registered.`,
            );
        }
    }

    removeMany(slugs: string[]): void {
        const pending = new Set<string>();

        // Validate the entire removal before modifying the registry
        for (const slug of slugs) {
            if (
                !this.schemas.has(slug) ||
                pending.has(slug)
            ) {
                throw new PhestusServiceError(
                    "NOT_FOUND",
                    `Collection "${slug}" is not registered.`,
                );
            }

            pending.add(slug);
        }

        // Commit removals
        for (const slug of pending) {
            this.schemas.delete(slug);
        }
    }

    // --------------------------------------------------
    // Lookup
    // --------------------------------------------------

    get(slug: string): PhestusSchema | undefined {
        return this.schemas.get(slug);
    }

    getMany(slugs: string[]): PhestusSchema[] {
        return slugs.flatMap((slug) => {
            const schema = this.schemas.get(slug);

            return schema ? [schema] : [];
        });
    }

    has(slug: string): boolean {
        return this.schemas.has(slug);
    }

    list(): PhestusSchema[] {
        return Array.from(this.schemas.values());
    }

    // --------------------------------------------------
    // Resolution
    // --------------------------------------------------

    resolve(collection: string): PhestusSchema {
        const schema = this.schemas.get(collection);

        if (!schema) {
            throw new PhestusServiceError(
                "NOT_FOUND",
                `Collection "${collection}" is not registered.`,
            );
        }

        return schema;
    }
}