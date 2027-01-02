
import type { Express, Request, Response, RequestHandler } from "express";
import type {
    ApiEndpoint,
    ApiProvider,
} from "@phestus/api-module";

// --------------------------------------------------
// Express API Provider
// --------------------------------------------------

export class ExpressApiProvider implements ApiProvider {
    private routes = new Map<string, RequestHandler>();

    constructor(
        private app: Express,
    ) { }

    // --------------------------------------------------
    // Synchronization
    // --------------------------------------------------

    sync(
        endpoints: ApiEndpoint<any, any, any, any>[],
    ): void {
        const nextRoutes = new Map<string, ApiEndpoint<any, any, any, any>>();

        for (const endpoint of endpoints) {
            const key = this.getRouteKey(
                endpoint.method,
                endpoint.path,
            );

            nextRoutes.set(key, endpoint);
        }

        // Remove routes no longer registered.
        for (const key of this.routes.keys()) {
            if (!nextRoutes.has(key)) {
                this.routes.delete(key);
            }
        }

        // Register or update endpoints.
        for (const [key, endpoint] of nextRoutes) {
            const existing = this.routes.get(key);

            if (existing) {
                // The existing Express handler resolves the current
                // endpoint through the mutable endpoint registry.
                this.endpointHandlers.set(key, endpoint);
                continue;
            }

            this.registerRoute(key, endpoint);
        }
    }

    // --------------------------------------------------
    // Endpoint Handlers
    // --------------------------------------------------

    private endpointHandlers = new Map<
        string,
        ApiEndpoint<any, any, any, any>
    >();

    private registerRoute(
        key: string,
        endpoint: ApiEndpoint<any, any, any, any>,
    ): void {
        this.endpointHandlers.set(key, endpoint);

        const handler: RequestHandler = async (
            req: Request,
            res: Response,
            next,
        ) => {
            try {
                const currentEndpoint = this.endpointHandlers.get(key);

                if (!currentEndpoint) {
                    res.status(404).json({
                        error: {
                            code: "NOT_FOUND",
                            message: "Endpoint not found.",
                        },
                    });
                    return;
                }

                const request = {
                    method: req.method,
                    path: req.path,
                    body: req.body,
                    params: Object.fromEntries(
                        Object.entries(req.params).map(
                            ([name, value]) => [
                                name,
                                Array.isArray(value)
                                    ? value[0]
                                    : value,
                            ],
                        ),
                    ),
                    query: req.query as Record<string, string>,
                    headers: Object.fromEntries(
                        Object.entries(req.headers).map(
                            ([name, value]) => [
                                name,
                                Array.isArray(value)
                                    ? value.join(", ")
                                    : value ?? "",
                            ],
                        ),
                    ),
                    context: {},
                };

                const response = await currentEndpoint.handler(
                    request,
                );

                if (response.headers) {
                    for (const [name, value] of Object.entries(
                        response.headers,
                    )) {
                        res.setHeader(name, value);
                    }
                }

                res.status(response.status).json(response.data);
            } catch (error) {
                next(error);
            }
        };

        switch (endpoint.method) {
            case "GET":
                this.app.get(endpoint.path, handler);
                break;

            case "POST":
                this.app.post(endpoint.path, handler);
                break;

            case "PUT":
                this.app.put(endpoint.path, handler);
                break;

            case "PATCH":
                this.app.patch(endpoint.path, handler);
                break;

            case "DELETE":
                this.app.delete(endpoint.path, handler);
                break;
        }

        this.routes.set(key, handler);
    }

    // --------------------------------------------------
    // Utilities
    // --------------------------------------------------

    private getRouteKey(
        method: string,
        path: string,
    ): string {
        return `${method}:${path}`;
    }
}
