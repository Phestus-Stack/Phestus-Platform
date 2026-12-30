import type {
    PhestusApiEndpoint,
    PhestusApiMethod,
    PhestusErrorCode,
} from "@phestus/sdk";

import type {
    MiddlewareOptions,
    MiddlewareResponse,
} from "@phestus/middleware-module";

export interface ApiRequest<TInput = void> {
    body: TInput;
    params: Record<string, string>;
    query: Record<string, string>;
    headers: Record<string, string>;
    context: Record<string, unknown>;
}

export interface ApiErrorResponse {
    error: {
        code: PhestusErrorCode;
        message: string;
        details?: unknown;
    };
}

export interface ApiResponse<TOutput = void> extends MiddlewareResponse {
    data?: TOutput | ApiErrorResponse;
}

export interface ApiErrorResponse {
    error: {
        code: PhestusErrorCode;
        message: string;
        details?: unknown;
    };
}

export type ApiHandlerResponse<TOutput = void> =
    ApiResponse<TOutput | ApiErrorResponse>;

export interface ApiEndpoint<
    TInput = void,
    TOutput = void,
> extends PhestusApiEndpoint<TInput, TOutput> {
    middleware?: MiddlewareOptions[];

    handler(
        request: ApiRequest<TInput>,
    ): Promise<ApiResponse<TOutput>>;
}

export interface ApiProvider {
    sync(
        endpoints: ApiEndpoint<any, any>[],
    ): Promise<void> | void;
}

export interface Api {
    useGlobalMiddleware(
        middleware: MiddlewareOptions,
    ): void;

    registerEndpoint<TInput = void, TOutput = void>(
        endpoint: ApiEndpoint<TInput, TOutput>,
    ): Promise<void>;

    updateEndpoint<TInput = void, TOutput = void>(
        endpoint: ApiEndpoint<TInput, TOutput>,
    ): Promise<void>;

    removeEndpoint(
        method: PhestusApiMethod,
        path: string,
    ): Promise<void>;

    getEndpoint(
        method: PhestusApiMethod,
        path: string,
    ): ApiEndpoint<any, any> | undefined;

    getEndpoints(): ApiEndpoint<any, any>[];
}