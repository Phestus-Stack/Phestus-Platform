import type {
    PhestusApiEndpoint,
} from "@phestus/sdk";

export interface ApiClientOptions {
    baseUrl: string;
    headers?: Record<string, string>;

    configureRequest?: (
        endpoint: PhestusApiEndpoint<any, any>,
    ) => Promise<{
        headers?: Record<string, string>;
    }> | {
        headers?: Record<string, string>;
    };
}

export interface ApiClientRequest<TInput = void> {
    body?: TInput;
    params?: Record<string, string>;
    query?: Record<string, string>;
    headers?: Record<string, string>;
}

export interface ApiResponse<TOutput = void> {
    status: number;
    data: TOutput;
}