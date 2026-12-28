
import { z } from "zod";

import type {
    PhestusQuery,
    PhestusWhere,
} from "../types/data/query";

import {
    FieldNameSchema,
    JsonValueSchema,
} from "./common";

// --------------------------------------------------
// Query Values
// --------------------------------------------------

export const PhestusQueryScalarSchema = z.union([
    z.string(),
    z.number().finite(),
    z.boolean(),
    z.date(),
    z.null(),
]);

export const PhestusQueryValueSchema = z.union([
    JsonValueSchema,
    z.date(),
]);

export const PhestusComparisonValueSchema = z.union([
    z.string(),
    z.number().finite(),
    z.date(),
]);

// --------------------------------------------------
// Where Conditions
// --------------------------------------------------

export const PhestusWhereConditionSchema = z.object({
    equals: PhestusQueryValueSchema.optional(),
    notEquals: PhestusQueryValueSchema.optional(),

    greaterThan: PhestusComparisonValueSchema.optional(),
    greaterThanOrEqual: PhestusComparisonValueSchema.optional(),
    lessThan: PhestusComparisonValueSchema.optional(),
    lessThanOrEqual: PhestusComparisonValueSchema.optional(),

    contains: z.string().optional(),
    startsWith: z.string().optional(),
    endsWith: z.string().optional(),

    in: z.array(PhestusQueryScalarSchema).optional(),
    notIn: z.array(PhestusQueryScalarSchema).optional(),

    exists: z.boolean().optional(),
}).strict().refine(
    (condition) => Object.keys(condition).length > 0,
    {
        message: "A where condition must contain at least one operator.",
    },
);

// --------------------------------------------------
// Recursive Where
// --------------------------------------------------

export const PhestusWhereSchema: z.ZodType<PhestusWhere> =
    z.lazy(() =>
        z.object({
            fields: z.record(
                FieldNameSchema,
                z.union([
                    PhestusWhereConditionSchema,
                    PhestusQueryValueSchema,
                ]),
            ).optional(),

            and: z.array(PhestusWhereSchema).min(1).optional(),
            or: z.array(PhestusWhereSchema).min(1).optional(),
            not: PhestusWhereSchema.optional(),
        }).strict().refine(
            (where) =>
                (where.fields !== undefined &&
                    Object.keys(where.fields).length > 0) ||
                where.and !== undefined ||
                where.or !== undefined ||
                where.not !== undefined,
            {
                message: "A where clause must contain at least one condition.",
            },
        ),
    );

// --------------------------------------------------
// Sorting
// --------------------------------------------------

export const PhestusSortDirectionSchema = z.enum([
    "asc",
    "desc",
]);

export const PhestusSortSchema = z.object({
    field: FieldNameSchema,
    direction: PhestusSortDirectionSchema,
}).strict();

// --------------------------------------------------
// Query
// --------------------------------------------------

export const PhestusQuerySchema: z.ZodType<PhestusQuery> =
    z.object({
        where: PhestusWhereSchema.optional(),

        sort: z.array(PhestusSortSchema)
            .optional()
            .refine(
                (sort) =>
                    !sort ||
                    new Set(sort.map((item) => item.field)).size === sort.length,
                {
                    message: "A field can only appear once in the sort configuration.",
                },
            ),

        limit: z.number().int().positive().optional(),
        offset: z.number().int().nonnegative().optional(),

        select: z.array(FieldNameSchema)
            .min(1)
            .optional()
            .refine(
                (fields) =>
                    !fields ||
                    new Set(fields).size === fields.length,
                {
                    message: "Selected fields must be unique.",
                },
            ),
    }).strict();