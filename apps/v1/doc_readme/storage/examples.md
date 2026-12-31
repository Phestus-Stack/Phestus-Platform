---
title: Examples
description: Practical examples of using the Phestus Storage Module, including provider registration, storage locations, file operations, capability checks, and signed URLs.
tags:
  - phestus
  - storage
  - examples
  - providers
  - files
  - uploads
  - downloads
  - signed-urls
order: 3
---

# Examples

This page demonstrates common ways to integrate and use the Phestus Storage Module.

The examples assume that a compatible provider implementation has already been created and that the Storage Module has been initialized.

## Registering Providers

Providers represent the underlying storage implementations used by the module.

```ts
import { StorageModule } from "@phestus/storage-module";

const storage = new StorageModule();

storage.registerProvider("s3", s3Provider);
storage.registerProvider("local", localProvider);
```

Alternatively, multiple providers can be registered together:

```ts
storage.registerProviders({
    s3: s3Provider,
    local: localProvider,
});
```

Provider names must be unique within the module registry.

## Registering Storage Locations

Locations provide named destinations for storage operations.

```ts
storage.registerLocations({
    avatars: {
        name: "User Avatars",
        provider: "s3",
        container: "avatars",
    },

    documents: {
        name: "User Documents",
        provider: "s3",
        container: "documents",
    },

    backups: {
        name: "Local Backups",
        provider: "local",
        path: "/srv/backups",
    },
});
```

The `container`, `region`, and `config` properties are available for provider-specific configuration. Their interpretation is determined by the provider implementation.

## Uploading Files

Use `upload()` to store a file in a registered location.

```ts
const result = await storage.upload({
    location: "avatars",
    file: {
        data: fileBuffer,
        name: "profile.png",
        mime: "image/png",
    },
    options: {
        path: "users/123",
        overwrite: true,
        metadata: {
            owner: "123",
            category: "avatar",
        },
    },
});

console.log(result.file);
```

The upload input accepts a `PhestusFileSource`, allowing providers to work with supported data sources such as strings, byte arrays, array buffers, blobs, and streams.

Upload options include:

- `name`: Override the file name.
- `path`: Specify a destination path.
- `mime`: Specify the file MIME type.
- `metadata`: Attach custom metadata.
- `overwrite`: Indicate whether an existing file may be overwritten.

The provider is responsible for interpreting and enforcing these options.

## Downloading Files

Use `download()` to retrieve a stored file.

```ts
const result = await storage.download({
    location: "avatars",
    key: "users/123/profile.png",
});

console.log(result.file);
console.log(result.data);
```

The result includes the file information and its associated file data.

## Checking File Existence

Use `exists()` to check whether a file is available.

```ts
const result = await storage.exists({
    location: "avatars",
    key: "users/123/profile.png",
});

if (result.exists) {
    console.log("File exists.");
}
```

## Retrieving Metadata

Use `metadata()` to retrieve information about a stored file.

```ts
const result = await storage.metadata({
    location: "avatars",
    key: "users/123/profile.png",
});

console.log(result.file.name);
console.log(result.file.mime);
console.log(result.file.size);
console.log(result.file.lastModified);
```

The returned `StorageFile` provides standardized file information regardless of the underlying storage implementation.

## Listing Files

Use `list()` to retrieve files from a storage location.

```ts
const result = await storage.list({
    location: "documents",
    options: {
        path: "users/123",
        limit: 50,
    },
});

console.log(result.files);

if (result.hasMore) {
    console.log("Next cursor:", result.nextCursor);
}
```

The list operation supports:

- `path`: Restrict the listing to a path.
- `prefix`: Filter results by a key prefix.
- `limit`: Limit the number of returned files.
- `cursor`: Continue a previous listing operation.

Pagination behavior is implemented by the provider.

## Deleting Files

Use `delete()` to remove a stored file.

```ts
const result = await storage.delete({
    location: "avatars",
    key: "users/123/profile.png",
});

console.log(result.success);
```

## Copying and Moving Files

Files can be copied or moved within a storage location.

### Copy

```ts
const result = await storage.copy({
    location: "documents",
    sourceKey: "users/123/original.pdf",
    destinationKey: "users/123/archive/original.pdf",
    overwrite: false,
});

console.log(result.file);
```

### Move

```ts
const result = await storage.move({
    location: "documents",
    sourceKey: "users/123/original.pdf",
    destinationKey: "users/123/archive/original.pdf",
    overwrite: false,
});

console.log(result.file);
```

The provider determines how these operations are performed and whether the underlying storage infrastructure supports the requested behavior.

## Generating Signed URLs

Signed URLs allow applications to provide temporary access to storage operations without directly handling the underlying storage credentials.

```ts
const result = await storage.signedUrl({
    location: "documents",
    key: "users/123/report.pdf",
    operation: "download",
    expiresIn: 3600,
});

console.log(result.url);
console.log(result.expiresAt);
```

Signed URLs can be generated for either uploads or downloads.

```ts
const uploadUrl = await storage.signedUrl({
    location: "avatars",
    key: "users/123/profile.png",
    operation: "upload",
    expiresIn: 900,
    mime: "image/png",
});
```

Support for signed URLs is determined by the provider's declared capabilities.

## Working with Streams

Use `stream()` when retrieving file data through a streaming operation.

```ts
const result = await storage.stream({
    location: "documents",
    key: "large-report.pdf",
});

console.log(result.file);
console.log(result.data);
```

The returned data uses the standardized `PhestusFileSource` contract. Providers determine the underlying streaming implementation.

## Managing Providers and Locations

The module also provides methods for managing registered providers and locations.

### Providers

```ts
storage.getProvider("s3");
storage.getProviders();
storage.listProviders();
storage.providerExists("s3");

storage.updateProvider("s3", updatedS3Provider);
storage.removeProvider("s3");
```

### Locations

```ts
storage.getLocation("avatars");
storage.getLocations();
storage.listLocations();
storage.locationExists("avatars");

storage.getProviderLocations("s3");
storage.resolveLocation("avatars");

storage.updateLocation("avatars", {
    name: "Updated Avatars",
    provider: "s3",
    container: "new-avatars",
});

storage.removeLocation("avatars");
```

A provider cannot be removed while registered locations still depend on it.

## Handling Errors

Storage operations use Phestus errors to communicate module-level failures.

```ts
import {
    PhestusError,
    PhestusErrorCodes,
} from "@phestus/sdk";

try {
    await storage.upload({
        location: "avatars",
        file: {
            data: fileBuffer,
            name: "profile.png",
            mime: "image/png",
        },
    });
} catch (error) {
    if (error instanceof PhestusError) {
        if (error.code === PhestusErrorCodes.UNSUPPORTED_OPERATION) {
            console.error("The provider does not support this operation.");
        }

        console.error(error.code);
        console.error(error.message);
    }

    throw error;
}
```

Provider implementations can also throw Phestus errors to provide consistent error handling throughout an application.

## Implementing Custom Providers

The Storage Module is designed to support custom provider implementations.

A provider implements `StorageProvider`, declares its capabilities, supplies its provider information, and implements the standardized storage operations.

```ts
import type {
    StorageProvider,
    StorageCapabilities,
} from "@phestus/storage-module";

const capabilities: StorageCapabilities = {
    upload: true,
    download: true,
    delete: true,
    exists: true,
    metadata: true,
    list: true,
    copy: true,
    move: true,
    signedUrls: false,
    streams: true,
};
```

These capabilities communicate which operations the implementation supports.

The provider must implement the full interface, even when certain operations are unsupported. Unsupported operations should be declared as `false` and should not be advertised as available.

For implementation-specific requirements, developers are free to introduce additional internal methods, configuration, validation, and infrastructure without changing the Storage Module's standardized contracts.

The result is a consistent application-facing interface with complete flexibility at the provider level.