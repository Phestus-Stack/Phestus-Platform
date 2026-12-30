import {
    PhestusServiceError,
    type PhestusSchema,
    type PhestusOperationContext,
} from "../../types";

import {
    PhestusSchemaSchema,
} from "../../validation/schema";

import {
    PhestusSchemaRegistry,
} from "./schema-registry";

import {
    PhestusSchemaResolver,
    type PhestusSchemaResolverOptions,
    type PhestusSchemaDependency,
} from "./schema-resolver";

import type {
    PhestusSchemaService,
} from "../../types/data/schema-service";

// --------------------------------------------------
// Schema Manager
// --------------------------------------------------

export class PhestusSchemaManager {
    constructor(
        private readonly registry: PhestusSchemaRegistry,
        private readonly resolver: PhestusSchemaResolver,
        private readonly service: PhestusSchemaService,
    ) { }

    // --------------------------------------------------
    // Registration
    // --------------------------------------------------

    async register(
        schema: PhestusSchema,
        context?: PhestusOperationContext,
    ): Promise<void> {
        this.validateDefinition(schema);

        if (this.registry.has(schema.slug)) {
            throw new PhestusServiceError(
                "ALREADY_EXISTS",
                `Collection "${schema.slug}" is already registered.`,
            );
        }

        this.resolver.validate(schema);

        await this.service.create(
            schema.slug,
            schema,
            context,
        );

        this.registry.register(schema);
    }

    async registerMany(
        schemas: PhestusSchema[],
        context?: PhestusOperationContext,
    ): Promise<void> {
        this.validateDefinitions(schemas);

        for (const schema of schemas) {
            if (this.registry.has(schema.slug)) {
                throw new PhestusServiceError(
                    "ALREADY_EXISTS",
                    `Collection "${schema.slug}" is already registered.`,
                );
            }
        }

        this.resolver.validateMany(schemas);

        // Persist each schema before updating the registry.
        for (const schema of schemas) {
            await this.service.create(
                schema.slug,
                schema,
                context,
            );
        }

        this.registry.registerMany(schemas);
    }


    // --------------------------------------------------
    // Updates
    // --------------------------------------------------

    async update(
        schema: PhestusSchema,
        context?: PhestusOperationContext,
    ): Promise<void> {
        this.validateDefinition(schema);

        if (!this.registry.has(schema.slug)) {
            throw new PhestusServiceError(
                "NOT_FOUND",
                `Collection "${schema.slug}" is not registered.`,
            );
        }

        // Validate the proposed schema against every registered
        // schema to protect existing relationships.
        this.resolver.validateMany([schema]);

        await this.service.update(
            schema.slug,
            schema,
            context,
        );

        this.registry.update(schema);
    }

    async updateMany(
        schemas: PhestusSchema[],
        context?: PhestusOperationContext,
    ): Promise<void> {
        this.validateDefinitions(schemas);

        for (const schema of schemas) {
            if (!this.registry.has(schema.slug)) {
                throw new PhestusServiceError(
                    "NOT_FOUND",
                    `Collection "${schema.slug}" is not registered.`,
                );
            }
        }

        // Validate all proposed changes together against the
        // resulting schema state.
        this.resolver.validateMany(schemas);

        // Persist each schema before updating the registry.
        for (const schema of schemas) {
            await this.service.update(
                schema.slug,
                schema,
                context,
            );
        }

        this.registry.updateMany(schemas);
    }

    // --------------------------------------------------
    // Ensure
    // --------------------------------------------------

    async ensure(
        schema: PhestusSchema,
        context?: PhestusOperationContext,
    ): Promise<void> {
        if (this.registry.has(schema.slug)) {
            await this.update(schema, context);
            return;
        }

        await this.register(schema, context);
    }

    // --------------------------------------------------
    // Lookup
    // --------------------------------------------------

    get(collection: string): PhestusSchema | undefined {
        return this.registry.get(collection);
    }

    getMany(collections: string[]): PhestusSchema[] {
        return this.registry.getMany(collections);
    }

    has(collection: string): boolean {
        return this.registry.has(collection);
    }

    list(): PhestusSchema[] {
        return this.registry.list();
    }

    resolve(collection: string): PhestusSchema {
        return this.registry.resolve(collection);
    }

    // --------------------------------------------------
    // Dependencies
    // --------------------------------------------------

    getDependencies(
        collection: string,
        options?: PhestusSchemaResolverOptions,
    ): PhestusSchemaDependency[] {
        return this.resolver.getDependencies(
            collection,
            options,
        );
    }

    getDependents(
        collection: string,
        options?: PhestusSchemaResolverOptions,
    ): PhestusSchemaDependency[] {
        return this.resolver.getDependents(
            collection,
            options,
        );
    }


    // --------------------------------------------------
    // Deletion
    // --------------------------------------------------

    async delete(
        collection: string,
        context?: PhestusOperationContext,
    ): Promise<void> {
        this.registry.resolve(collection);

        this.assertNoExternalDependents(
            collection,
            new Set([collection]),
        );

        await this.service.delete(
            collection,
            context,
        );

        this.registry.remove(collection);
    }

    async deleteMany(
        collections: string[],
        context?: PhestusOperationContext,
    ): Promise<void> {
        const deleting = new Set<string>();

        // Validate the entire batch before modifying anything
        for (const collection of collections) {
            if (deleting.has(collection)) {
                throw new PhestusServiceError(
                    "CONFLICT",
                    `Collection "${collection}" appears more than once in the deletion batch.`,
                );
            }

            this.registry.resolve(collection);
            deleting.add(collection);
        }

        // Ensure no surviving collection depends on a collection
        // being deleted.
        for (const collection of deleting) {
            this.assertNoExternalDependents(
                collection,
                deleting,
            );
        }

        // Persist deletions before modifying the registry.
        await this.service.deleteMany(
            [...deleting],
            context,
        );

        this.registry.removeMany([...deleting]);
    }

    // --------------------------------------------------
    // Internal Dependency Checks
    // --------------------------------------------------

    private assertNoExternalDependents(
        collection: string,
        deleting: Set<string>,
    ): void {
        const dependents = this.resolver.getDependents(
            collection,
        );

        const externalDependents = dependents.filter(
            dependency =>
                !deleting.has(dependency.sourceCollection),
        );

        if (externalDependents.length === 0) {
            return;
        }

        const details = externalDependents
            .map(dependency =>
                `"${dependency.sourceCollection}" references "${collection}" through "${dependency.fieldPath.join(".")}"`,
            )
            .join("; ");

        throw new PhestusServiceError(
            "CONFLICT",
            `Cannot delete collection "${collection}" because other collections depend on it: ${details}.`,
        );
    }


    // --------------------------------------------------
    // Internal Validation
    // --------------------------------------------------

    private validateDefinition(schema: PhestusSchema): void {
        const result = PhestusSchemaSchema.safeParse(schema);

        if (!result.success) {
            throw new PhestusServiceError(
                "VALIDATION_ERROR",
                `Invalid schema definition for collection "${schema.slug}".`,
                { cause: result.error },
            );
        }
    }

    private validateDefinitions(schemas: PhestusSchema[]): void {
        const pending = new Set<string>();

        for (const schema of schemas) {
            this.validateDefinition(schema);

            if (pending.has(schema.slug)) {
                throw new PhestusServiceError(
                    "CONFLICT",
                    `Collection "${schema.slug}" appears more than once in the schema batch.`,
                );
            }

            pending.add(schema.slug);
        }
    }
}
