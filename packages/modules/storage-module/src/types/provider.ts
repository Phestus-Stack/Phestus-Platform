import type { PhestusProvider } from "@phestus/sdk";
import type { StorageLocation } from "./location";
import type { StorageCapabilities } from "./capabilities";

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
} from "./operations";

export interface StorageProviderData {
    name: string;
    description?: string;
}

export interface StorageProvider extends PhestusProvider {
    capabilities: StorageCapabilities;
    providerData: StorageProviderData;

    upload(
        input: StorageUploadInput<StorageLocation>,
    ): Promise<StorageUploadResult>;

    download(
        input: StorageDownloadInput<StorageLocation>,
    ): Promise<StorageDownloadResult>;

    delete(
        input: StorageDeleteInput<StorageLocation>,
    ): Promise<StorageDeleteResult>;

    exists(
        input: StorageExistsInput<StorageLocation>,
    ): Promise<StorageExistsResult>;

    metadata(
        input: StorageMetadataInput<StorageLocation>,
    ): Promise<StorageMetadataResult>;

    list(
        input: StorageListInput<StorageLocation>,
    ): Promise<StorageListResult>;

    copy(
        input: StorageCopyInput<StorageLocation>,
    ): Promise<StorageCopyResult>;

    move(
        input: StorageMoveInput<StorageLocation>,
    ): Promise<StorageMoveResult>;

    signedUrl(
        input: StorageSignedUrlInput<StorageLocation>,
    ): Promise<StorageSignedUrlResult>;

    stream(
        input: StorageStreamInput<StorageLocation>,
    ): Promise<StorageStreamResult>;
}