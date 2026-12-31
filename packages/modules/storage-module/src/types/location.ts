import { StorageProvider } from "./provider";

export interface StorageLocation<TConfig = unknown> {
    name: string;
    provider: string;
    description?: string;
    region?: string;
    container?: string;
    config?: TConfig;
}

export interface ResolvedStorageLocation {
    name: string;
    location: StorageLocation;
    provider: StorageProvider;
}