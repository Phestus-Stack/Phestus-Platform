import { z } from "zod";

/**
 * General-purpose identifier.
 */
export const IdentifierSchema = z
    .string()
    .min(1)
    .max(255);

/**
 * Collection slugs.
 */
export const CollectionSlugSchema = z
    .string()
    .min(1)
    .max(128)
    .regex(
        /^[a-zA-Z][a-zA-Z0-9_-]*$/,
        "Invalid collection slug.",
    );

/**
 * Field names.
 */
export const FieldNameSchema = z
    .string()
    .min(1)
    .max(128)
    .regex(
        /^[a-zA-Z_][a-zA-Z0-9_]*$/,
        "Invalid field name.",
    );

/**
 * Version identifiers.
 */
export const VersionSchema = z
    .string()
    .min(1)
    .max(64);

/**
 * Idempotency keys.
 */
export const IdempotencyKeySchema = z
    .string()
    .min(1)
    .max(255);

/**
 * JSON-compatible values.
 */
export const JsonPrimitiveSchema = z.union([
    z.string(),
    z.number().finite(),
    z.boolean(),
    z.null(),
]);

export type JsonValue =
    | z.infer<typeof JsonPrimitiveSchema>
    | JsonValue[]
    | { [key: string]: JsonValue };

export const JsonValueSchema: z.ZodType<JsonValue> =
    z.lazy(() =>
        z.union([
            JsonPrimitiveSchema,
            z.array(JsonValueSchema),
            z.record(z.string(), JsonValueSchema),
        ]),
    );
