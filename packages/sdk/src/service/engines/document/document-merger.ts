
import type {
    PhestusDocument,
    PhestusUpdateInput,
} from "../../types/data/document";

// --------------------------------------------------
// Document Merger
// --------------------------------------------------

export function mergeDocuments(
    current: PhestusDocument,
    updates: PhestusUpdateInput,
): PhestusDocument {
    const merged = mergeObjects(current, updates);

    return {
        ...merged,
        id: current.id,
        ...(current._version !== undefined
            ? { _version: current._version }
            : {}),
    };
}

// --------------------------------------------------
// Recursive Merge
// --------------------------------------------------

function mergeObjects(
    current: Record<string, unknown>,
    updates: Record<string, unknown>,
): Record<string, unknown> {
    const result: Record<string, unknown> = {
        ...current,
    };

    for (const [key, updateValue] of Object.entries(updates)) {
        const currentValue = current[key];

        if (
            isPlainObject(currentValue) &&
            isPlainObject(updateValue)
        ) {
            result[key] = mergeObjects(
                currentValue,
                updateValue,
            );

            continue;
        }

        // Arrays and all other values replace the existing value.
        result[key] = updateValue;
    }

    return result;
}

// --------------------------------------------------
// Object Helpers
// --------------------------------------------------

function isPlainObject(
    value: unknown,
): value is Record<string, unknown> {
    if (
        typeof value !== "object" ||
        value === null ||
        Array.isArray(value)
    ) {
        return false;
    }

    const prototype = Object.getPrototypeOf(value);

    return (
        prototype === Object.prototype ||
        prototype === null
    );
}
