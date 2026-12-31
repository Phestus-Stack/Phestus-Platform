import type {
    PhestusApiEndpoint,
} from "@phestus/sdk";

export type ApiClientEndpoint =
    PhestusApiEndpoint<any, any, any, any>;

export type ApiClientEndpointMap = Record<
    string,
    ApiClientEndpoint
>;

export interface ApiClientOptions<
    TEndpoints extends ApiClientEndpointMap = {}
> {
    baseUrl: string;
    headers?: Record<string, string>;

    endpoints?: TEndpoints;

    configureRequest?: (
        endpoint: PhestusApiEndpoint<any, any, any, any>,
    ) => Promise<{
        headers?: Record<string, string>;
    }> | {
        headers?: Record<string, string>;
    };
}

export interface ApiClientRequest<
    TInput = void,
    TParams = void,
    TQuery = void
> {
    body?: TInput;
    params?: TParams;
    query?: TQuery;
    headers?: Record<string, string>;
}

export interface ApiResponse<TOutput = void> {
    status: number;
    data: TOutput;
}

export type ApiClientEndpointFunction<
    TEndpoint extends ApiClientEndpoint
> =
    TEndpoint extends PhestusApiEndpoint<
        infer TInput,
        infer TOutput,
        infer TParams,
        infer TQuery
    >
    ? (
        request: ApiClientRequest<
            TInput,
            TParams,
            TQuery
        >
    ) => Promise<ApiResponse<TOutput>>
    : never;

export type ApiClientEndpoints<
    TEndpoints extends ApiClientEndpointMap
> = {
        [TName in keyof TEndpoints]:
        ApiClientEndpointFunction<TEndpoints[TName]>;
    };