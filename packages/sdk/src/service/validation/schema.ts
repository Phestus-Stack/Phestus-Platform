import { z } from "zod";

import {
    CollectionSlugSchema,
    FieldNameSchema,
    JsonValueSchema,
    VersionSchema,
} from "./common";
import { PhestusSchemaField } from "../types";

// --------------------------------------------------
// Shared Validation
// --------------------------------------------------

export const PhestusSchemaValidationSchema = z.object({
    min: z.number().finite().optional(),
    max: z.number().finite().optional(),

    minLength: z.number().int().nonnegative().optional(),
    maxLength: z.number().int().nonnegative().optional(),

    pattern: z.string().optional(),
}).strict().superRefine((value, ctx) => {
    if (
        value.min !== undefined &&
        value.max !== undefined &&
        value.min > value.max
    ) {
        ctx.addIssue({
            code: "custom",
            path: ["max"],
            message: "Maximum must be greater than or equal to minimum.",
        });
    }

    if (
        value.minLength !== undefined &&
        value.maxLength !== undefined &&
        value.minLength > value.maxLength
    ) {
        ctx.addIssue({
            code: "custom",
            path: ["maxLength"],
            message: "Maximum length must be greater than or equal to minimum length.",
        });
    }

    if (value.pattern !== undefined) {
        try {
            new RegExp(value.pattern);
        } catch {
            ctx.addIssue({
                code: "custom",
                path: ["pattern"],
                message: "Invalid regular expression.",
            });
        }
    }
});

// --------------------------------------------------
// Base Field
// --------------------------------------------------

const PhestusSchemaFieldBaseShape = {
    label: z.string().max(255).optional(),
    description: z.string().max(2000).optional(),

    required: z.boolean().optional(),
    nullable: z.boolean().optional(),

    unique: z.boolean().optional(),
    indexed: z.boolean().optional(),

    validation: PhestusSchemaValidationSchema.optional(),
};

// --------------------------------------------------
// Recursive Field Definition
// --------------------------------------------------

export const PhestusSchemaFieldSchema: z.ZodType<PhestusSchemaField> =
    z.lazy(() =>
        z.discriminatedUnion("type", [
            // String-like and other primitive fields
            z.object({
                ...PhestusSchemaFieldBaseShape,
                type: z.literal("string"),
                default: z.string().optional(),
            }).strict(),

            z.object({
                ...PhestusSchemaFieldBaseShape,
                type: z.literal("uuid"),
                default: z.string().uuid().optional(),
            }).strict(),

            z.object({
                ...PhestusSchemaFieldBaseShape,
                type: z.literal("integer"),
                default: z.number().int().optional(),
            }).strict(),

            z.object({
                ...PhestusSchemaFieldBaseShape,
                type: z.literal("decimal"),
                default: z.string().optional(),
            }).strict(),

            z.object({
                ...PhestusSchemaFieldBaseShape,
                type: z.literal("number"),
                default: z.number().finite().optional(),
            }).strict(),

            z.object({
                ...PhestusSchemaFieldBaseShape,
                type: z.literal("boolean"),
                default: z.boolean().optional(),
            }).strict(),

            z.object({
                ...PhestusSchemaFieldBaseShape,
                type: z.literal("date"),
                default: z.date().optional(),
            }).strict(),

            z.object({
                ...PhestusSchemaFieldBaseShape,
                type: z.literal("text"),
                default: z.string().optional(),
            }).strict(),

            z.object({
                ...PhestusSchemaFieldBaseShape,
                type: z.literal("email"),
                default: z.string().email().optional(),
            }).strict(),

            z.object({
                ...PhestusSchemaFieldBaseShape,
                type: z.literal("url"),
                default: z.string().url().optional(),
            }).strict(),

            z.object({
                ...PhestusSchemaFieldBaseShape,
                type: z.literal("binary"),
                default: z.instanceof(Uint8Array).optional(),
            }).strict(),

            // JSON
            z.object({
                ...PhestusSchemaFieldBaseShape,
                type: z.literal("json"),
                default: JsonValueSchema.optional(),
            }).strict(),

            // Enum
            z.object({
                ...PhestusSchemaFieldBaseShape,
                type: z.literal("enum"),
                values: z.array(JsonValueSchema).min(1),
                default: JsonValueSchema.optional(),
            }).strict().superRefine((field, ctx) => {
                if (
                    field.default !== undefined &&
                    !field.values.some(
                        value => JSON.stringify(value) === JSON.stringify(field.default),
                    )
                ) {
                    ctx.addIssue({
                        code: "custom",
                        path: ["default"],
                        message: "Default must be one of the declared enum values.",
                    });
                }
            }),

            // Array
            z.object({
                ...PhestusSchemaFieldBaseShape,
                type: z.literal("array"),
                items: PhestusSchemaFieldSchema,
                default: z.array(JsonValueSchema).optional(),
            }).strict(),

            // Object
            z.object({
                ...PhestusSchemaFieldBaseShape,
                type: z.literal("object"),
                fields: z.record(
                    FieldNameSchema,
                    PhestusSchemaFieldSchema,
                ),
                default: z.record(
                    z.string(),
                    JsonValueSchema,
                ).optional(),
            }).strict(),

            // Relationship
            z.object({
                ...PhestusSchemaFieldBaseShape,
                type: z.literal("relationship"),
                relation: z.object({
                    collection: CollectionSlugSchema,
                    field: FieldNameSchema.optional(),
                    many: z.boolean().optional(),
                }).strict(),
            }).strict(),
        ]),
    );

// --------------------------------------------------
// Collection Options
// --------------------------------------------------

export const PhestusSchemaOptionsSchema = z.object({
    timestamps: z.boolean().optional(),
    softDelete: z.boolean().optional(),
    versioning: z.boolean().optional(),
}).strict();

// --------------------------------------------------
// Collection Schema
// --------------------------------------------------

export const PhestusSchemaSchema = z.object({
    slug: CollectionSlugSchema,
    name: z.string().min(1).max(255),
    version: VersionSchema,

    fields: z.record(
        FieldNameSchema,
        PhestusSchemaFieldSchema,
    ).refine(
        fields => Object.keys(fields).length > 0,
        "A schema must define at least one field.",
    ),

    options: PhestusSchemaOptionsSchema.optional(),
}).strict();

// --------------------------------------------------
// Inferred Types
// --------------------------------------------------

export type ValidatedPhestusSchema = z.infer<
    typeof PhestusSchemaSchema
>;
