import type {
    PhestusScalar,
    PhestusJsonValue,
} from "./document";

export type PhestusQueryValue =
    | PhestusScalar
    | PhestusJsonValue;

export type PhestusComparisonValue =
    | string
    | number
    | Date;

export type PhestusQueryOperator =
    | "equals"
    | "notEquals"
    | "contains"
    | "startsWith"
    | "endsWith"
    | "greaterThan"
    | "greaterThanOrEqual"
    | "lessThan"
    | "lessThanOrEqual"
    | "in"
    | "notIn"
    | "exists";

export type PhestusWhereCondition = {
    equals?: PhestusQueryValue;
    notEquals?: PhestusQueryValue;

    greaterThan?: PhestusComparisonValue;
    greaterThanOrEqual?: PhestusComparisonValue;
    lessThan?: PhestusComparisonValue;
    lessThanOrEqual?: PhestusComparisonValue;

    contains?: string;
    startsWith?: string;
    endsWith?: string;

    in?: PhestusScalar[];
    notIn?: PhestusScalar[];

    exists?: boolean;
};

export interface PhestusWhere {
    fields?: Record<
        string,
        PhestusQueryValue | PhestusWhereCondition
    >;

    and?: PhestusWhere[];
    or?: PhestusWhere[];
    not?: PhestusWhere;
}

export type PhestusSortDirection =
    | "asc"
    | "desc";

export interface PhestusSort {
    field: string;
    direction: PhestusSortDirection;
}

export interface PhestusQuery {
    where?: PhestusWhere;

    sort?: PhestusSort[];

    limit?: number;
    offset?: number;

    select?: string[];
}
