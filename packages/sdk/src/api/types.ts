export type PhestusApiMethod =
    | "GET"
    | "POST"
    | "PUT"
    | "PATCH"
    | "DELETE";

export interface PhestusApiEndpoint<
    TInput = void,
    TOutput = void,
    TParams = void,
    TQuery = void
> {
    method: PhestusApiMethod;
    path: string;

    input?: TInput;
    output?: TOutput;

    params?: TParams;
    query?: TQuery;

    headers?: Record<string, string>;

    metadata?: {
        name?: string;
        description?: string;
        tags?: string[];
    };
}
