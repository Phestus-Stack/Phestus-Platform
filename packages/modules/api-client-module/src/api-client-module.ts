import type {
    PhestusModule,
    PhestusApiEndpoint,
    PhestusErrorCode,
} from "@phestus/sdk";

import {
    PhestusErrorCodes,
} from "@phestus/sdk";

import {
    ApiClientError,
    type ApiErrorResponse,
} from "./error";

import type {
    ApiClientOptions,
    ApiClientRequest,
    ApiResponse,
    ApiClientEndpointMap,
    ApiClientEndpoints,
} from "./types";

export class APIClientModule<
    TEndpoints extends ApiClientEndpointMap = {}
> implements PhestusModule {
    manifest = {
        slug: "api-client",
        name: "API Client Module",
        version: "0.2.0",
        dependencies: [],
    };

    private baseUrl: string;
    private headers: Record<string, string>;

    private configureRequest?: ApiClientOptions<TEndpoints>["configureRequest"];

    private endpointRegistry = new Map<
        string,
        PhestusApiEndpoint<any, any, any, any>
    >();

    constructor(options: ApiClientOptions<TEndpoints>) {
        this.baseUrl = options.baseUrl;
        this.headers = options.headers ?? {};
        this.configureRequest = options.configureRequest;

        if (options.endpoints) {
            for (const [name, endpoint] of Object.entries(options.endpoints)) {
                this.endpointRegistry.set(name, endpoint);
            }
        }
    }

    // --------------------------------------------------
    // Endpoint Access
    // --------------------------------------------------

    get endpoints(): ApiClientEndpoints<TEndpoints> {
        const endpoints: Record<string, Function> = {};

        for (const [name, endpoint] of this.endpointRegistry) {
            endpoints[name] = (
                request: ApiClientRequest<any, any, any> = {},
            ) => this.request(endpoint, request);
        }

        return endpoints as ApiClientEndpoints<TEndpoints>;
    }

    // --------------------------------------------------
    // Endpoint Registration
    // --------------------------------------------------

    registerEndpoint<
        TName extends string,
        TEndpoint extends PhestusApiEndpoint<any, any, any, any>
    >(
        name: TName,
        endpoint: TEndpoint,
    ): APIClientModule<
        TEndpoints & Record<TName, TEndpoint>
    > {
        if (this.endpointRegistry.has(name)) {
            throw new Error(
                `API endpoint "${name}" is already registered.`,
            );
        }

        this.endpointRegistry.set(name, endpoint);

        return this as unknown as APIClientModule<
            TEndpoints & Record<TName, TEndpoint>
        >;
    }

    getEndpoint(
        name: string,
    ): PhestusApiEndpoint<any, any, any, any> | undefined {
        return this.endpointRegistry.get(name);
    }

    getEndpoints(): PhestusApiEndpoint<any, any, any, any>[] {
        return Array.from(this.endpointRegistry.values());
    }

    // --------------------------------------------------
    // Requests
    // --------------------------------------------------

    async request<
        TInput = void,
        TOutput = void,
        TParams = void,
        TQuery = void
    >(
        endpoint: PhestusApiEndpoint<
            TInput,
            TOutput,
            TParams,
            TQuery
        >,
        request: ApiClientRequest<
            TInput,
            TParams,
            TQuery
        > = {},
    ): Promise<ApiResponse<TOutput>> {
        const path = this.buildPath(
            endpoint.path,
            (request.params ?? {}) as Record<string, unknown>,
        );

        const url = new URL(path, this.baseUrl);

        const query = request.query as
            | Record<string, unknown>
            | undefined;

        for (const [key, value] of Object.entries(query ?? {})) {
            if (value !== undefined && value !== null) {
                url.searchParams.set(key, String(value));
            }
        }

        const configured = await this.configureRequest?.(endpoint);

        let response: Response;

        try {
            response = await fetch(url, {
                method: endpoint.method,
                headers: {
                    "Content-Type": "application/json",
                    ...this.headers,
                    ...endpoint.headers,
                    ...configured?.headers,
                    ...request.headers,
                },
                body: request.body === undefined
                    ? undefined
                    : JSON.stringify(request.body),
            });
        } catch (error) {
            if (
                error instanceof Error &&
                error.name === "AbortError"
            ) {
                throw error;
            }

            throw new ApiClientError({
                code: PhestusErrorCodes.SERVICE_ERROR,
                message: "Unable to communicate with the API server.",
                cause: error,
            });
        }

        return this.parseResponse<TOutput>(response);
    }

    // --------------------------------------------------
    // Response Parsing
    // --------------------------------------------------

    private async parseResponse<TOutput>(
        response: Response,
    ): Promise<ApiResponse<TOutput>> {
        const text = await response.text();

        let data: unknown;

        if (text) {
            try {
                data = JSON.parse(text);
            } catch (error) {
                if (!response.ok) {
                    throw new ApiClientError({
                        code: PhestusErrorCodes.SERVICE_ERROR,
                        message: `API request failed with status ${response.status}.`,
                        status: response.status,
                        response,
                        cause: error,
                    });
                }

                throw new ApiClientError({
                    code: PhestusErrorCodes.SERVICE_ERROR,
                    message: "API returned an invalid JSON response.",
                    status: response.status,
                    response,
                    cause: error,
                });
            }
        }

        if (!response.ok) {
            throw this.handleError(
                data,
                response,
            );
        }

        return {
            status: response.status,
            data: data as TOutput,
        };
    }

    // --------------------------------------------------
    // Error Handling
    // --------------------------------------------------

    private handleError(
        data: unknown,
        response: Response,
    ): ApiClientError {
        const payload = data as Partial<ApiErrorResponse> | undefined;
        const error = payload?.error;

        const validCode = this.isErrorCode(error?.code);

        return new ApiClientError({
            code: validCode
                ? error.code
                : PhestusErrorCodes.SERVICE_ERROR,

            message: typeof error?.message === "string"
                ? error.message
                : `API request failed with status ${response.status}.`,

            details: error?.details ?? data,

            status: response.status,
            response,
        });
    }

    private isErrorCode(code: unknown): code is PhestusErrorCode {
        return typeof code === "string" && code.length > 0;
    }

    // --------------------------------------------------
    // Path Construction
    // --------------------------------------------------

    private buildPath(
        path: string,
        params: Record<string, unknown>,
    ): string {
        return path.replace(
            /:([^/]+)/g,
            (_, key) => {
                const value = params[key];

                if (value === undefined || value === null) {
                    throw new Error(
                        `Missing path parameter: ${key}`,
                    );
                }

                return encodeURIComponent(String(value));
            },
        );
    }
}