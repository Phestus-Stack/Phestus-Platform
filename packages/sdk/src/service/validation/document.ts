import { z } from "zod";

import type {
    PhestusJsonValue,
    PhestusScalar,
    PhestusSchemaValue,
    PhestusDocument,
    PhestusCreateInput,
    PhestusUpdateInput,
} from "../types/data/document";

// --------------------------------------------------
// JSON Values
// --------------------------------------------------

export const PhestusJsonPrimitiveSchema = z.union([
    z.string(),
    z.number().finite(),
    z.boolean(),
    z.null(),
]);

export const PhestusJsonValueSchema: z.ZodType<PhestusJsonValue> =
    z.lazy(() =>
        z.union([
            PhestusJsonPrimitiveSchema,
            z.array(PhestusJsonValueSchema),
            z.record(z.string(), PhestusJsonValueSchema),
        ]),
    );

// --------------------------------------------------
// Scalar Values
// --------------------------------------------------

export const PhestusScalarSchema: z.ZodType<PhestusScalar> =
    z.union([
        z.string(),
        z.number().finite(),
        z.boolean(),
        z.date(),
        z.null(),
    ]);

// --------------------------------------------------
// Decimal Values
// --------------------------------------------------

export const PhestusDecimalSchema = z.string();

// --------------------------------------------------
// Binary Values
// --------------------------------------------------

export const PhestusBinarySchema = z.instanceof(Uint8Array);

// --------------------------------------------------
// Schema Values
// --------------------------------------------------

export const PhestusSchemaValueSchema: z.ZodType<PhestusSchemaValue> =
    z.union([
        PhestusScalarSchema,
        PhestusBinarySchema,
        PhestusJsonValueSchema,
    ]);

// --------------------------------------------------
// Documents
// --------------------------------------------------

export const PhestusDocumentSchema: z.ZodType<PhestusDocument> =
    z.object({
        id: z.string().min(1),
        _version: z.number().int().nonnegative().optional(),
    }).catchall(z.unknown());

// --------------------------------------------------
// Create Input
// --------------------------------------------------

export const PhestusCreateInputSchema: z.ZodType<PhestusCreateInput> =
    z.record(z.string(), z.unknown())
        .refine(
            data => !("id" in data) && !("_version" in data),
            "Create input cannot contain system-managed fields.",
        );

// --------------------------------------------------
// Update Input
// --------------------------------------------------

export const PhestusUpdateInputSchema: z.ZodType<PhestusUpdateInput> =
    z.record(z.string(), z.unknown())
        .refine(
            data => !("id" in data) && !("_version" in data),
            "Update input cannot contain system-managed fields.",
        );