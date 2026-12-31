
import {
    PhestusError,
    PhestusErrorCodes,
    type PhestusModule,
} from "@phestus/sdk";

import type {
    ResolvedStorageLocation,
    StorageCapabilities,
    StorageLocation,
    StorageProvider,
} from "./types";

import type {
    StorageUploadInput,
    StorageUploadResult,
    StorageDownloadInput,
    StorageDownloadResult,
    StorageDeleteInput,
    StorageDeleteResult,
    StorageExistsInput,
    StorageExistsResult,
    StorageMetadataInput,
    StorageMetadataResult,
    StorageListInput,
    StorageListResult,
    StorageCopyInput,
    StorageCopyResult,
    StorageMoveInput,
    StorageMoveResult,
    StorageSignedUrlInput,
    StorageSignedUrlResult,
    StorageStreamInput,
    StorageStreamResult,
} from "./types";

export class StorageModule implements PhestusModule {
    manifest = {
        slug: "storage",
        name: "Storage Module",
        version: "0.1.0",
    };

    private readonly providerRegistry = new Map<string, StorageProvider>();
    private readonly locationRegistry = new Map<string, StorageLocation>();

    // Providers

    registerProvider(name: string, provider: StorageProvider): void {
        if (this.providerExists(name)) {
            throw new PhestusError({
                code: PhestusErrorCodes.ALREADY_EXISTS,
                message: `Storage provider "${name}" is already registered.`,
                metadata: { provider: name },
            });
        }

        this.providerRegistry.set(name, provider);
    }

    registerProviders(providers: Record<string, StorageProvider>): void {
        for (const [name, provider] of Object.entries(providers)) {
            this.registerProvider(name, provider);
        }
    }

    updateProvider(name: string, provider: StorageProvider): void {
        if (!this.providerExists(name)) {
            throw new PhestusError({
                code: PhestusErrorCodes.NOT_FOUND,
                message: `Storage provider "${name}" is not registered.`,
                metadata: { provider: name },
            });
        }

        this.providerRegistry.set(name, provider);
    }

    updateProviders(providers: Record<string, StorageProvider>): void {
        for (const [name, provider] of Object.entries(providers)) {
            this.updateProvider(name, provider);
        }
    }

    removeProvider(name: string): void {
        if (!this.providerExists(name)) return;

        const locations = this.getProviderLocations(name);

        if (locations.length > 0) {
            throw new PhestusError({
                code: PhestusErrorCodes.CONFLICT,
                message:
                    `Cannot remove provider "${name}" because ${locations.length} location(s) depend on it.`,
                details: locations,
                metadata: {
                    provider: name,
                    dependentLocations: locations.length,
                },
            });
        }

        this.providerRegistry.delete(name);
    }

    removeProviders(names: string[]): void {
        for (const name of names) {
            this.removeProvider(name);
        }
    }

    getProvider(name: string): StorageProvider | undefined {
        return this.providerRegistry.get(name);
    }

    getProviders(): StorageProvider[] {
        return Array.from(this.providerRegistry.values());
    }

    listProviders(): string[] {
        return Array.from(this.providerRegistry.keys());
    }

    providerExists(name: string): boolean {
        return this.providerRegistry.has(name);
    }

    // Locations

    registerLocation(name: string, location: StorageLocation): void {
        if (this.locationExists(name)) {
            throw new PhestusError({
                code: PhestusErrorCodes.ALREADY_EXISTS,
                message: `Storage location "${name}" is already registered.`,
                metadata: { location: name },
            });
        }

        if (!this.providerExists(location.provider)) {
            throw new PhestusError({
                code: PhestusErrorCodes.NOT_FOUND,
                message: `Storage provider "${location.provider}" is not registered.`,
                metadata: {
                    location: name,
                    provider: location.provider,
                },
            });
        }

        this.locationRegistry.set(name, location);
    }

    registerLocations(locations: Record<string, StorageLocation>): void {
        for (const [name, location] of Object.entries(locations)) {
            this.registerLocation(name, location);
        }
    }

    updateLocation(name: string, location: StorageLocation): void {
        if (!this.locationExists(name)) {
            throw new PhestusError({
                code: PhestusErrorCodes.NOT_FOUND,
                message: `Storage location "${name}" is not registered.`,
                metadata: { location: name },
            });
        }

        if (!this.providerExists(location.provider)) {
            throw new PhestusError({
                code: PhestusErrorCodes.NOT_FOUND,
                message: `Storage provider "${location.provider}" is not registered.`,
                metadata: {
                    location: name,
                    provider: location.provider,
                },
            });
        }

        this.locationRegistry.set(name, location);
    }

    updateLocations(locations: Record<string, StorageLocation>): void {
        for (const [name, location] of Object.entries(locations)) {
            this.updateLocation(name, location);
        }
    }

    removeLocation(name: string): void {
        this.locationRegistry.delete(name);
    }

    removeLocations(names: string[]): void {
        for (const name of names) {
            this.removeLocation(name);
        }
    }

    getLocation(name: string): StorageLocation | undefined {
        return this.locationRegistry.get(name);
    }

    getLocations(): StorageLocation[] {
        return Array.from(this.locationRegistry.values());
    }

    getProviderLocations(provider: string): StorageLocation[] {
        return this.getLocations().filter(
            location => location.provider === provider,
        );
    }

    listLocations(): string[] {
        return Array.from(this.locationRegistry.keys());
    }

    locationExists(name: string): boolean {
        return this.locationRegistry.has(name);
    }

    resolveLocation(name: string): ResolvedStorageLocation {
        const location = this.getLocation(name);

        if (!location) {
            throw new PhestusError({
                code: PhestusErrorCodes.NOT_FOUND,
                message: `Storage location "${name}" is not registered.`,
                metadata: { location: name },
            });
        }

        const provider = this.getProvider(location.provider);

        if (!provider) {
            throw new PhestusError({
                code: PhestusErrorCodes.NOT_FOUND,
                message:
                    `Storage provider "${location.provider}" for location "${name}" is not registered.`,
                metadata: {
                    location: name,
                    provider: location.provider,
                },
            });
        }

        return {
            name,
            location,
            provider,
        };
    }

    // Provider operation resolution

    private resolveProviderOperation(
        locationName: string,
        capability: keyof StorageCapabilities,
    ): ResolvedStorageLocation {
        const resolved = this.resolveLocation(locationName);

        if (!resolved.provider.capabilities[capability]) {
            throw new PhestusError({
                code: PhestusErrorCodes.UNSUPPORTED_OPERATION,
                message:
                    `Storage provider "${resolved.location.provider}" does not support "${capability}".`,
                metadata: {
                    location: locationName,
                    provider: resolved.location.provider,
                    capability,
                },
            });
        }

        return resolved;
    }

    // Operations

    async upload(
        input: StorageUploadInput,
    ): Promise<StorageUploadResult> {
        const { provider, location } = this.resolveProviderOperation(
            input.location,
            "upload",
        );

        return provider.upload({ ...input, location });
    }

    async download(
        input: StorageDownloadInput,
    ): Promise<StorageDownloadResult> {
        const { provider, location } = this.resolveProviderOperation(
            input.location,
            "download",
        );

        return provider.download({ ...input, location });
    }

    async delete(
        input: StorageDeleteInput,
    ): Promise<StorageDeleteResult> {
        const { provider, location } = this.resolveProviderOperation(
            input.location,
            "delete",
        );

        return provider.delete({ ...input, location });
    }

    async exists(
        input: StorageExistsInput,
    ): Promise<StorageExistsResult> {
        const { provider, location } = this.resolveProviderOperation(
            input.location,
            "exists",
        );

        return provider.exists({ ...input, location });
    }

    async metadata(
        input: StorageMetadataInput,
    ): Promise<StorageMetadataResult> {
        const { provider, location } = this.resolveProviderOperation(
            input.location,
            "metadata",
        );

        return provider.metadata({ ...input, location });
    }

    async list(
        input: StorageListInput,
    ): Promise<StorageListResult> {
        const { provider, location } = this.resolveProviderOperation(
            input.location,
            "list",
        );

        return provider.list({ ...input, location });
    }

    async copy(
        input: StorageCopyInput,
    ): Promise<StorageCopyResult> {
        const { provider, location } = this.resolveProviderOperation(
            input.location,
            "copy",
        );

        return provider.copy({ ...input, location });
    }

    async move(
        input: StorageMoveInput,
    ): Promise<StorageMoveResult> {
        const { provider, location } = this.resolveProviderOperation(
            input.location,
            "move",
        );

        return provider.move({ ...input, location });
    }

    async signedUrl(
        input: StorageSignedUrlInput,
    ): Promise<StorageSignedUrlResult> {
        const { provider, location } = this.resolveProviderOperation(
            input.location,
            "signedUrls",
        );

        return provider.signedUrl({ ...input, location });
    }

    async stream(
        input: StorageStreamInput,
    ): Promise<StorageStreamResult> {
        const { provider, location } = this.resolveProviderOperation(
            input.location,
            "streams",
        );

        return provider.stream({ ...input, location });
    }
}