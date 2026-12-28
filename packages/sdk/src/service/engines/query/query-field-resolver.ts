import type {
    PhestusSchema,
    PhestusSchemaField,
} from "../../types";

// --------------------------------------------------
// Resolved Field
// --------------------------------------------------

export interface PhestusResolvedQueryField {
    field: PhestusSchemaField;
    path: string[];
    systemField?: "id" | "_version";
}

// --------------------------------------------------
// System Fields
// --------------------------------------------------

const ID_FIELD: PhestusSchemaField = {
    type: "string",
    required: true,
    nullable: false,
};

const VERSION_FIELD: PhestusSchemaField = {
    type: "integer",
    required: false,
    nullable: false,
};

// --------------------------------------------------
// Query Field Resolver
// --------------------------------------------------

export function resolveQueryField(
    schema: PhestusSchema,
    path: string,
): PhestusResolvedQueryField | null {
    const segments = path.split(".");

    if (
        segments.length === 0 ||
        segments.some(segment => segment.length === 0)
    ) {
        return null;
    }

    const root = segments[0];

    // System fields are only available at the document root.
    if (segments.length === 1) {
        if (root === "id") {
            return {
                field: ID_FIELD,
                path: segments,
                systemField: "id",
            };
        }

        if (root === "_version") {
            if (!schema.options?.versioning) {
                return null;
            }

            return {
                field: VERSION_FIELD,
                path: segments,
                systemField: "_version",
            };
        }
    }

    // Resolve ordinary schema fields.
    if (!Object.hasOwn(schema.fields, root)) {
        return null;
    }

    let field = schema.fields[root];

    for (let i = 1; i < segments.length; i++) {
        // Unwrap arrays without consuming a path segment.
        while (field.type === "array") {
            field = field.items;
        }

        if (field.type !== "object") {
            return null;
        }

        const segment = segments[i];

        if (!Object.hasOwn(field.fields, segment)) {
            return null;
        }

        field = field.fields[segment];
    }

    return {
        field,
        path: segments,
    };
}

// --------------------------------------------------
// Convenience
// --------------------------------------------------

export function hasQueryField(
    schema: PhestusSchema,
    path: string,
): boolean {
    return resolveQueryField(schema, path) !== null;
}