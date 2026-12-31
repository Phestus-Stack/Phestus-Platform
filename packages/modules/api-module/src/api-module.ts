
import type {
    PhestusModule,
    PhestusApiMethod,
    Logger,
} from "@phestus/sdk";

import {
    PhestusError,
    PhestusErrorCodes,
    isPhestusError,
} from "@phestus/sdk";

import type {
    MiddlewareRegistry,
    MiddlewareOptions,
    MiddlewareRequest,
} from "@phestus/middleware-module";

import type {
    Api,
    ApiEndpoint,
    ApiProvider,
    ApiResponse,
} from "./types";

export class ApiModule implements PhestusModule, Api {
    manifest = {
        slug: "api",
        name: "Api Module",
        version: "0.2.0",
        dependencies: [
            {
                type: "module" as const,
                slug: "auth",
                version: "0.1.0",
                optional: false,
            },
            {
                type: "module" as const,
                slug: "middleware",
                version: "0.1.0",
                optional: false,
            },
        ],
    };

    private endpoints = new Map<
        string,
        ApiEndpoint<any, any, any, any>
    >();

    private globalMiddleware: MiddlewareOptions[] = [];
    private initialized = false;

    constructor(
        private provider: ApiProvider,
        private middleware: MiddlewareRegistry,
        private logger: Logger,
    ) { }

    // --------------------------------------------------
    // Initialization
    // --------------------------------------------------

    async initialize(): Promise<void> {
        await this.provider.sync(this.getEndpoints());
        this.initialized = true;
    }

    // --------------------------------------------------
    // Global Middleware
    // --------------------------------------------------

    useGlobalMiddleware(middleware: MiddlewareOptions): void {
        this.globalMiddleware.push(middleware);
    }

    getGlobalMiddleware(): MiddlewareOptions[] {
        return [...this.globalMiddleware];
    }

    // --------------------------------------------------
    // Endpoint Registration
    // --------------------------------------------------

    async registerEndpoint<
        TInput = void,
        TOutput = void,
        TParams = void,
        TQuery = void
    >(
        endpoint: ApiEndpoint<
            TInput,
            TOutput,
            TParams,
            TQuery
        >,
    ): Promise<void> {
        const key = this.getEndpointKey(
            endpoint.method,
            endpoint.path,
        );

        if (this.endpoints.has(key)) {
            throw new PhestusError({
                code: PhestusErrorCodes.ALREADY_EXISTS,
                message: `Endpoint already registered: ${key}`,
            });
        }

        this.endpoints.set(key, endpoint);

        try {
            await this.syncProvider();
        } catch (error) {
            this.endpoints.delete(key);
            throw error;
        }
    }

    // --------------------------------------------------
    // Endpoint Updates
    // --------------------------------------------------

    async updateEndpoint<
        TInput = void,
        TOutput = void,
        TParams = void,
        TQuery = void
    >(
        endpoint: ApiEndpoint<
            TInput,
            TOutput,
            TParams,
            TQuery
        >,
    ): Promise<void> {
        const key = this.getEndpointKey(
            endpoint.method,
            endpoint.path,
        );

        const existing = this.endpoints.get(key);

        if (!existing) {
            throw new PhestusError({
                code: PhestusErrorCodes.NOT_FOUND,
                message: `Endpoint not registered: ${key}`,
            });
        }

        this.endpoints.set(key, endpoint);

        try {
            await this.syncProvider();
        } catch (error) {
            this.endpoints.set(key, existing);
            throw error;
        }
    }

    // --------------------------------------------------
    // Endpoint Removal
    // --------------------------------------------------

    async removeEndpoint(
        method: PhestusApiMethod,
        path: string,
    ): Promise<void> {
        const key = this.getEndpointKey(method, path);
        const existing = this.endpoints.get(key);

        if (!existing) {
            throw new PhestusError({
                code: PhestusErrorCodes.NOT_FOUND,
                message: `Endpoint not registered: ${key}`,
            });
        }

        this.endpoints.delete(key);

        try {
            await this.syncProvider();
        } catch (error) {
            this.endpoints.set(key, existing);
            throw error;
        }
    }

    // --------------------------------------------------
    // Endpoint Retrieval
    // --------------------------------------------------

    getEndpoint(
        method: PhestusApiMethod,
        path: string,
    ): ApiEndpoint<any, any, any, any> | undefined {
        return this.endpoints.get(
            this.getEndpointKey(method, path),
        );
    }

    getEndpoints(): ApiEndpoint<any, any, any, any>[] {
        return Array.from(this.endpoints.values()).map(
            endpoint => this.withMiddleware(endpoint),
        );
    }

    // --------------------------------------------------
    // Provider Synchronization
    // --------------------------------------------------

    private async syncProvider(): Promise<void> {
        if (!this.initialized) {
            return;
        }

        await this.provider.sync(this.getEndpoints());
    }

    private getEndpointKey(
        method: PhestusApiMethod,
        path: string,
    ): string {
        return `${method}:${path}`;
    }

    // --------------------------------------------------
    // Middleware Execution
    // --------------------------------------------------

    private withMiddleware<
        TInput,
        TOutput,
        TParams,
        TQuery
    >(
        endpoint: ApiEndpoint<
            TInput,
            TOutput,
            TParams,
            TQuery
        >,
    ): ApiEndpoint<
        TInput,
        TOutput,
        TParams,
        TQuery
    > {
        return {
            ...endpoint,

            handler: async (request): Promise<ApiResponse<TOutput>> => {
                try {
                    const middlewareRequest: MiddlewareRequest = {
                        method: endpoint.method,
                        path: endpoint.path,
                        body: request.body,
                        params: (request.params ?? {}) as Record<string, string>,
                        query: (request.query ?? {}) as Record<string, string>,
                        headers: request.headers,
                        context: request.context,
                    };

                    const middleware = [
                        ...this.globalMiddleware,
                        ...(endpoint.middleware ?? []),
                    ];

                    const response = await this.middleware.execute(
                        middlewareRequest,

                        async (): Promise<ApiResponse<TOutput>> => {
                            return endpoint.handler({
                                ...request,
                                context: middlewareRequest.context,
                            });
                        },

                        middleware,
                    );

                    return response as ApiResponse<TOutput>;
                } catch (error) {
                    return this.handleError(error, request);
                }
            },
        };
    }

    // --------------------------------------------------
    // Error Handling
    // --------------------------------------------------

    private handleError<TOutput = void>(
        error: unknown,
        request: {
            context: Record<string, unknown>;
        },
    ): ApiResponse<TOutput> {
        const phestusError = isPhestusError(error)
            ? error
            : new PhestusError({
                code: PhestusErrorCodes.INTERNAL_ERROR,
                message: "An unexpected error occurred.",
                cause: error,
            });

        const status = this.getErrorStatus(phestusError.code);

        const logData = {
            code: phestusError.code,
            message: phestusError.message,
            details: phestusError.details,
            cause: phestusError.cause,
            metadata: phestusError.metadata,
            context: request.context,
        };

        if (status >= 500) {
            this.logger.error("API request failed", logData);
        } else {
            this.logger.warn("API request rejected", logData);
        }

        return {
            status,
            data: {
                error: {
                    code: phestusError.code,
                    message: phestusError.message,
                    details: phestusError.details,
                },
            } as ApiResponse<TOutput>["data"],
        };
    }

    private getErrorStatus(code: string): number {
        const statuses: Record<string, number> = {
            VALIDATION_ERROR: 400,
            UNAUTHORIZED: 401,
            FORBIDDEN: 403,
            NOT_FOUND: 404,
            ALREADY_EXISTS: 409,
            CONFLICT: 409,
            UNSUPPORTED_OPERATION: 501,
            SERVICE_ERROR: 500,
            INTERNAL_ERROR: 500,
        };

        return statuses[code] ?? 500;
    }
}