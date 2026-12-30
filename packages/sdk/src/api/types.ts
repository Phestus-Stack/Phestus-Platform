export type PhestusApiMethod =
    | "GET"
    | "POST"
    | "PUT"
    | "PATCH"
    | "DELETE";

export interface PhestusApiEndpoint<
    TInput = void,
    TOutput = void,
> {
    method: PhestusApiMethod;
    path: string;

    headers?: Record<string, string>;
    query?: boolean;
    params?: boolean;

    input?: TInput;
    output?: TOutput;

    metadata?: {
        name?: string;
        description?: string;
        tags?: string[];
    };
}