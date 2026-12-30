
import {
    PhestusServiceError,
    type PhestusSchema,
    type PhestusSchemaField,
    type PhestusRelationshipField,
} from "../../types";

import { PhestusSchemaRegistry } from "./schema-registry";

// --------------------------------------------------
// Types
// --------------------------------------------------

export interface PhestusSchemaDependency {
    sourceCollection: string;
    targetCollection: string;
    targetField?: string;
    fieldPath: string[];
    many: boolean;
}

export interface PhestusSchemaResolverOptions {
    transitive?: boolean;
}

// --------------------------------------------------
// Schema Resolver
// --------------------------------------------------

export class PhestusSchemaResolver {
    constructor(
        private readonly registry: PhestusSchemaRegistry,
    ) { }

    // --------------------------------------------------
    // Validation
    // --------------------------------------------------

    validate(schema: PhestusSchema): void {
        this.validateMany([schema]);
    }


    validateMany(schemas: PhestusSchema[]): void {
        const available = new Map(
            this.registry.list().map(schema => [
                schema.slug,
                schema,
            ]),
        );

        const pending = new Set<string>();

        // Construct the proposed final schema state.
        // Incoming schemas replace existing definitions.
        for (const schema of schemas) {
            if (pending.has(schema.slug)) {
                throw new PhestusServiceError(
                    "CONFLICT",
                    `Collection "${schema.slug}" appears more than once in the validation batch.`,
                );
            }

            pending.add(schema.slug);
            available.set(schema.slug, schema);
        }

        // Validate reserved system fields across every schema.
        for (const schema of available.values()) {
            this.validateSystemFields(schema);
        }

        // Validate relationships across EVERY schema in the
        // resulting registry, not just the incoming schemas.
        for (const schema of available.values()) {
            const relationships = this.collectRelationships(schema);

            for (const relationship of relationships) {
                const targetCollection =
                    relationship.field.relation.collection;

                const target = available.get(targetCollection);

                if (!target) {
                    throw new PhestusServiceError(
                        "VALIDATION_ERROR",
                        `Invalid relationship at "${relationship.path.join(".")}". Collection "${targetCollection}" does not exist.`,
                    );
                }

                const targetField =
                    relationship.field.relation.field;

                if (targetField !== undefined) {
                    const referencedField = target.fields[targetField];

                    if (!referencedField) {
                        throw new PhestusServiceError(
                            "VALIDATION_ERROR",
                            `Invalid relationship at "${relationship.path.join(".")}". Field "${targetField}" does not exist in collection "${target.slug}".`,
                        );
                    }

                    if (!referencedField.unique) {
                        throw new PhestusServiceError(
                            "VALIDATION_ERROR",
                            `Invalid relationship at "${relationship.path.join(".")}". Field "${targetField}" in collection "${target.slug}" must be unique.`,
                        );
                    }
                }
            }
        }
    }

    validateAll(): void {
        this.validateMany(this.registry.list());
    }

    // --------------------------------------------------
    // Dependency Discovery
    // --------------------------------------------------

    getDependencies(
        collection: string,
        options: PhestusSchemaResolverOptions = {},
    ): PhestusSchemaDependency[] {
        this.validateAll();

        const schema = this.registry.resolve(collection);

        return this.collectDependencies(
            schema,
            options.transitive ?? false,
            new Set([collection]),
        );
    }

    getDependents(
        collection: string,
        options: PhestusSchemaResolverOptions = {},
    ): PhestusSchemaDependency[] {
        this.validateAll();

        // Ensure the requested collection exists
        this.registry.resolve(collection);

        const dependencies: PhestusSchemaDependency[] = [];

        for (const schema of this.registry.list()) {
            if (schema.slug === collection) {
                continue;
            }

            const results = this.collectDependencies(
                schema,
                options.transitive ?? false,
                new Set([schema.slug]),
            );

            dependencies.push(
                ...results.filter(
                    dependency =>
                        dependency.targetCollection === collection,
                ),
            );
        }

        return dependencies;
    }

    // --------------------------------------------------
    // Internal Dependency Traversal
    // --------------------------------------------------

    private collectDependencies(
        schema: PhestusSchema,
        transitive: boolean,
        visited: Set<string>,
    ): PhestusSchemaDependency[] {
        const dependencies: PhestusSchemaDependency[] = [];

        for (const relationship of this.collectRelationships(schema)) {
            const targetCollection =
                relationship.field.relation.collection;

            dependencies.push({
                sourceCollection: schema.slug,
                targetCollection,
                targetField: relationship.field.relation.field,
                fieldPath: relationship.path,
                many: relationship.field.relation.many ?? false,
            });

            if (!transitive || visited.has(targetCollection)) {
                continue;
            }

            visited.add(targetCollection);

            const targetSchema = this.registry.resolve(
                targetCollection,
            );

            dependencies.push(
                ...this.collectDependencies(
                    targetSchema,
                    true,
                    visited,
                ),
            );
        }

        return dependencies;
    }

    // --------------------------------------------------
    // Relationship Discovery
    // --------------------------------------------------

    private collectRelationships(
        schema: PhestusSchema,
    ): {
        field: PhestusRelationshipField;
        path: string[];
    }[] {
        const relationships: {
            field: PhestusRelationshipField;
            path: string[];
        }[] = [];

        const visit = (
            field: PhestusSchemaField,
            path: string[],
        ): void => {
            switch (field.type) {
                case "relationship":
                    relationships.push({
                        field,
                        path,
                    });
                    break;

                case "object":
                    for (const [key, child] of Object.entries(field.fields)) {
                        visit(child, [...path, key]);
                    }
                    break;

                case "array":
                    visit(field.items, [...path, "[]"]);
                    break;

                default:
                    break;
            }
        };

        for (const [key, field] of Object.entries(schema.fields)) {
            visit(field, [key]);
        }

        return relationships;
    }

    private validateSystemFields(schema: PhestusSchema): void {
        const reservedFields = ["id", "_version"];

        for (const field of reservedFields) {
            if (Object.hasOwn(schema.fields, field)) {
                throw new PhestusServiceError(
                    "VALIDATION_ERROR",
                    `Field "${field}" is reserved and cannot be defined in collection "${schema.slug}".`,
                );
            }
        }
    }
}
