import type {
    PhestusApiEndpoint,
    PhestusApiMethod,
    PhestusErrorCode,
} from "@phestus/sdk";

import type {
    MiddlewareOptions,
    MiddlewareResponse,
} from "@phestus/middleware-module";

// --------------------------------------------------
// Requests
// --------------------------------------------------

export interface ApiRequest<
    TInput = void,
    TParams = void,
    TQuery = void
> {
    body: TInput;

    params: TParams;
    query: TQuery;

    headers: Record<string, string>;
    context: Record<string, unknown>;
}

// --------------------------------------------------
// Responses
// --------------------------------------------------

export interface ApiErrorResponse {
    error: {
        code: PhestusErrorCode;
        message: string;
        details?: unknown;
    };
}

export interface ApiResponse<TOutput = void>
    extends MiddlewareResponse {
    data?: TOutput | ApiErrorResponse;
}

export type ApiHandlerResponse<TOutput = void> =
    ApiResponse<TOutput | ApiErrorResponse>;

// --------------------------------------------------
// Endpoints
// --------------------------------------------------

export interface ApiEndpoint<
    TInput = void,
    TOutput = void,
    TParams = void,
    TQuery = void
> extends PhestusApiEndpoint<
    TInput,
    TOutput,
    TParams,
    TQuery
> {
    middleware?: MiddlewareOptions[];

    handler(
        request: ApiRequest<TInput, TParams, TQuery>,
    ): Promise<ApiResponse<TOutput>>;
}

// --------------------------------------------------
// Provider
// --------------------------------------------------

export interface ApiProvider {
    sync(
        endpoints: ApiEndpoint<any, any, any, any>[],
    ): Promise<void> | void;
}

// --------------------------------------------------
// Module Interface
// --------------------------------------------------

export interface Api {
    useGlobalMiddleware(
        middleware: MiddlewareOptions,
    ): void;

    registerEndpoint<
        TInput = void,
        TOutput = void,
        TParams = void,
        TQuery = void
    >(
        endpoint: ApiEndpoint<TInput, TOutput, TParams, TQuery>,
    ): Promise<void>;

    updateEndpoint<
        TInput = void,
        TOutput = void,
        TParams = void,
        TQuery = void
    >(
        endpoint: ApiEndpoint<TInput, TOutput, TParams, TQuery>,
    ): Promise<void>;

    removeEndpoint(
        method: PhestusApiMethod,
        path: string,
    ): Promise<void>;

    getEndpoint(
        method: PhestusApiMethod,
        path: string,
    ): ApiEndpoint<any, any, any, any> | undefined;

    getEndpoints(): ApiEndpoint<any, any, any, any>[];
}
