import type { StorageFile, PhestusFileSource } from "./file";
import type { StorageLocation } from "./location";

/**
 * TLocation is a string for public module operations,
 * and StorageLocation for provider operations.
 */
export interface StorageOperationInput<TLocation = string> {
    location: TLocation;
}

// Upload

export interface StorageUploadOptions {
    name?: string;
    path?: string;
    mime?: string;
    metadata?: Record<string, unknown>;
    overwrite?: boolean;
}

export interface StorageUploadInput<TLocation = string>
    extends StorageOperationInput<TLocation> {
    file: PhestusFileSource;
    options?: StorageUploadOptions;
}

export interface StorageUploadResult {
    file: StorageFile;
}

// Download

export interface StorageDownloadInput<TLocation = string>
    extends StorageOperationInput<TLocation> {
    key: string;
}

export interface StorageDownloadResult {
    file: StorageFile;
    data: PhestusFileSource;
}

// Delete

export interface StorageDeleteInput<TLocation = string>
    extends StorageOperationInput<TLocation> {
    key: string;
}

export interface StorageDeleteResult {
    success: boolean;
}

// Exists

export interface StorageExistsInput<TLocation = string>
    extends StorageOperationInput<TLocation> {
    key: string;
}

export interface StorageExistsResult {
    exists: boolean;
}

// Metadata

export interface StorageMetadataInput<TLocation = string>
    extends StorageOperationInput<TLocation> {
    key: string;
}

export interface StorageMetadataResult {
    file: StorageFile;
}

// List

export interface StorageListOptions {
    path?: string;
    prefix?: string;
    limit?: number;
    cursor?: string;
}

export interface StorageListInput<TLocation = string>
    extends StorageOperationInput<TLocation> {
    options?: StorageListOptions;
}

export interface StorageListResult {
    files: StorageFile[];
    nextCursor?: string;
    hasMore: boolean;
}

// Copy

export interface StorageCopyInput<TLocation = string>
    extends StorageOperationInput<TLocation> {
    sourceKey: string;
    destinationKey: string;
    overwrite?: boolean;
}

export interface StorageCopyResult {
    file: StorageFile;
}

// Move

export interface StorageMoveInput<TLocation = string>
    extends StorageOperationInput<TLocation> {
    sourceKey: string;
    destinationKey: string;
    overwrite?: boolean;
}

export interface StorageMoveResult {
    file: StorageFile;
}

// Signed URLs

export type StorageSignedUrlOperation = "upload" | "download";

export interface StorageSignedUrlInput<TLocation = string>
    extends StorageOperationInput<TLocation> {
    key: string;
    operation: StorageSignedUrlOperation;
    expiresIn?: number;
    mime?: string;
}

export interface StorageSignedUrlResult {
    url: string;
    expiresAt: string;
    operation: StorageSignedUrlOperation;
}

// Streams

export interface StorageStreamInput<TLocation = string>
    extends StorageOperationInput<TLocation> {
    key: string;
}

export interface StorageStreamResult {
    file: StorageFile;
    data: PhestusFileSource;
}