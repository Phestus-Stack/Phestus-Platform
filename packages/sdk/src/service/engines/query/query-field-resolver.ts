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
}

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

    let field = schema.fields[segments[0]];

    if (!field) {
        return null;
    }

    for (let i = 1; i < segments.length; i++) {
        // Arrays can contain objects or other arrays.
        // Unwrap them without consuming a path segment.
        while (field.type === "array") {
            field = field.items;
        }

        // Only object fields support nested field resolution.
        if (field.type !== "object") {
            return null;
        }

        const nestedField = field.fields[segments[i]];

        if (!nestedField) {
            return null;
        }

        field = nestedField;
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
