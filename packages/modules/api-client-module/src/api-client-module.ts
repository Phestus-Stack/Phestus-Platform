import type {
    PhestusModule,
    PhestusApiEndpoint,
} from "@phestus/sdk";

import type {
    ApiClientOptions,
    ApiClientRequest,
    ApiResponse,
} from "./types";

export class APIClientModule implements PhestusModule {
    manifest = {
        slug: "api-client",
        name: "API Client Module",
        version: "0.2.0",
        dependencies: [],
    };

    private baseUrl: string;
    private headers: Record<string, string>;
    private configureRequest?: ApiClientOptions["configureRequest"];

    constructor(options: ApiClientOptions) {
        this.baseUrl = options.baseUrl;
        this.headers = options.headers ?? {};
        this.configureRequest = options.configureRequest;
    }

    async request<TInput = void, TOutput = void>(
        endpoint: PhestusApiEndpoint<TInput, TOutput>,
        request: ApiClientRequest<TInput> = {},
    ): Promise<ApiResponse<TOutput>> {
        if (request.body !== undefined && !endpoint.input) {
            throw new Error("Endpoint does not accept an input body.");
        }

        if (request.params && !endpoint.params) {
            throw new Error("Endpoint does not support path parameters.");
        }

        if (request.query && !endpoint.query) {
            throw new Error("Endpoint does not support query parameters.");
        }

        if (request.headers && !endpoint.headers) {
            throw new Error("Endpoint does not support custom headers.");
        }

        const path = this.buildPath(
            endpoint.path,
            request.params ?? {},
        );

        const url = new URL(path, this.baseUrl);

        for (const [key, value] of Object.entries(request.query ?? {})) {
            url.searchParams.set(key, value);
        }

        const configured = await this.configureRequest?.(endpoint);

        const response = await fetch(url, {
            method: endpoint.method,
            headers: {
                "Content-Type": "application/json",
                ...this.headers,
                ...configured?.headers,
                ...request.headers,
            },
            body: request.body === undefined
                ? undefined
                : JSON.stringify(request.body),
        });

        const data = await response.json() as TOutput;

        return {
            status: response.status,
            data,
        };
    }

    private buildPath(
        path: string,
        params: Record<string, string>,
    ): string {
        return path.replace(
            /:([^/]+)/g,
            (_, key) => {
                const value = params[key];

                if (value === undefined) {
                    throw new Error(
                        `Missing path parameter: ${key}`,
                    );
                }

                return encodeURIComponent(value);
            },
        );
    }
}