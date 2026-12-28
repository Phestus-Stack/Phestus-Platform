
import { z } from "zod";

import type {
    PhestusMigration,
    PhestusAppliedMigration,
    PhestusMigrationOptions,
} from "../types/migrations/migration";

import type {
    PhestusMigrationResult,
    PhestusMigrationEntryResult,
} from "../types/migrations/migration-result";

// --------------------------------------------------
// Migration Status
// --------------------------------------------------

export const PhestusMigrationStatusSchema = z.enum([
    "completed",
    "failed",
    "rolledBack",
    "skipped",
    "dryRun",
]);

// --------------------------------------------------
// Migration Definition
// --------------------------------------------------

export const PhestusMigrationSchema: z.ZodType<PhestusMigration> =
    z.object({
        id: z.string().min(1).max(255),
        name: z.string().min(1).max(255),
        version: z.string().min(1).max(64),
        checksum: z.string().min(1).max(255),

        up: z.custom<PhestusMigration["up"]>(
            (value) => typeof value === "function",
            "Migration must provide an up function.",
        ),

        down: z.custom<NonNullable<PhestusMigration["down"]>>(
            (value) => typeof value === "function",
            "Migration down must be a function.",
        ).optional(),
    }).strict();

// --------------------------------------------------
// Migration Options
// --------------------------------------------------

export const PhestusMigrationOptionsSchema: z.ZodType<PhestusMigrationOptions> =
    z.object({
        target: z.string().min(1).max(255).optional(),
        dryRun: z.boolean().optional(),
        transaction: z.boolean().optional(),

        signal: z.custom<AbortSignal>(
            (value): value is AbortSignal =>
                typeof value === "object" &&
                value !== null &&
                "aborted" in value &&
                typeof value.aborted === "boolean",
            "Invalid AbortSignal.",
        ).optional(),
    }).strict();

// --------------------------------------------------
// Applied Migration
// --------------------------------------------------

export const PhestusAppliedMigrationSchema: z.ZodType<PhestusAppliedMigration> =
    z.object({
        id: z.string().min(1).max(255),
        name: z.string().min(1).max(255),
        version: z.string().min(1).max(64),
        checksum: z.string().min(1).max(255),
        appliedAt: z.date(),
        executionTime: z.number().finite().nonnegative(),
    }).strict();

// --------------------------------------------------
// Migration Entry Result
// --------------------------------------------------

export const PhestusMigrationEntryResultSchema: z.ZodType<PhestusMigrationEntryResult> =
    z.object({
        id: z.string().min(1).max(255),
        name: z.string().min(1).max(255),
        version: z.string().min(1).max(64),

        status: PhestusMigrationStatusSchema,

        executionTime: z.number().finite().nonnegative(),

        error: z.object({
            code: z.string().min(1),
            message: z.string().min(1),
        }).strict().optional(),
    }).strict();

// --------------------------------------------------
// Migration Result
// --------------------------------------------------

export const PhestusMigrationResultSchema: z.ZodType<PhestusMigrationResult> =
    z.object({
        success: z.boolean(),
        status: PhestusMigrationStatusSchema,

        startedAt: z.date(),
        completedAt: z.date(),

        executionTime: z.number().finite().nonnegative(),

        migrations: z.array(PhestusMigrationEntryResultSchema),

        error: z.object({
            code: z.string().min(1),
            message: z.string().min(1),
        }).strict().optional(),
    }).strict();
