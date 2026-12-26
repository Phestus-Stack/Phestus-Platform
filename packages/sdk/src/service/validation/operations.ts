
import { z } from "zod";

import {
    IdempotencyKeySchema,
} from "./common";

// --------------------------------------------------
// Operation Context
// --------------------------------------------------

export const PhestusOperationContextSchema = z.object({
    requestId: z.string().min(1).optional(),
    correlationId: z.string().min(1).optional(),
    traceId: z.string().min(1).optional(),
    tenantId: z.string().min(1).optional(),

    signal: z.custom<AbortSignal>(
        value =>
            typeof AbortSignal !== "undefined" &&
            value instanceof AbortSignal,
        "Expected an AbortSignal.",
    ).optional(),
}).strict();

// --------------------------------------------------
// Idempotency
// --------------------------------------------------

export const PhestusIdempotencyOptionsSchema = z.object({
    key: IdempotencyKeySchema,
    scope: z.string().min(1).max(255).optional(),
    ttl: z.number().int().positive().optional(),
}).strict();

// --------------------------------------------------
// Concurrency
// --------------------------------------------------

export const PhestusConcurrencyOptionsSchema = z.object({
    expectedVersion: z.number().int().nonnegative(),
}).strict();

// --------------------------------------------------
// Bulk Operations
// --------------------------------------------------

export const PhestusBulkOptionsSchema = z.object({
    atomic: z.boolean().default(false),
    continueOnError: z.boolean().default(true),
}).strict().superRefine((options, ctx) => {
    if (options.atomic && options.continueOnError) {
        ctx.addIssue({
            code: "custom",
            message: "Atomic bulk operations cannot continue after an error.",
            path: ["continueOnError"],
        });
    }
});

// --------------------------------------------------
// Operation Options
// --------------------------------------------------

export const PhestusOperationOptionsSchema = z.object({
    context: PhestusOperationContextSchema.optional(),
    idempotency: PhestusIdempotencyOptionsSchema.optional(),
}).strict();

// --------------------------------------------------
// Update Options
// --------------------------------------------------

export const PhestusUpdateOptionsSchema =
    PhestusOperationOptionsSchema.extend({
        concurrency: PhestusConcurrencyOptionsSchema.optional(),
    }).strict();

// --------------------------------------------------
// Bulk Operation Options
// --------------------------------------------------

export const PhestusBulkOperationOptionsSchema =
    PhestusOperationOptionsSchema.extend({
        bulk: PhestusBulkOptionsSchema.optional(),
    }).strict();