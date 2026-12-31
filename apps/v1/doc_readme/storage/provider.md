---
title: Building a Local File Provider
description: Learn how to implement a simple local filesystem storage provider using the Phestus Storage Module, including provider contracts, capabilities, file operations, and registration.
tags:
  - phestus
  - storage
  - providers
  - local-storage
  - filesystem
  - tutorial
  - typescript
order: 5
---

# Building a Local File Provider

One of the primary goals of the Phestus Storage Module is to make it straightforward for developers to implement their own storage providers.

This guide demonstrates how to create a simple local filesystem provider using Node.js and TypeScript.

The example covers the basic provider structure, capability declarations, file operations, and registration with the Storage Module.

It intentionally avoids advanced functionality such as streaming, signed URLs, encryption, and additional file validation so that the underlying provider architecture is easy to understand.

## 1. Project Setup

Start by installing the Storage Module and its dependencies.

```bash
pnpm add @phestus/storage-module @phestus/sdk
```

This example uses Node.js filesystem utilities:

```ts
import {
    mkdir,
    readFile,
    writeFile,
    unlink,
    access,
    stat,
    readdir,
    copyFile,
    rename,
} from "node:fs/promises";

import path from "node:path";
```

We'll create a provider called `LocalStorageProvider`.

## 2. Implementing the Provider

Every storage provider must implement the `StorageProvider` interface.

This interface establishes the operations that the provider must expose, regardless of whether every operation is supported.

Start with the provider definition:

```ts
import type {
    StorageProvider,
    StorageCapabilities,
} from "@phestus/storage-module";

export class LocalStorageProvider implements StorageProvider {
    providerData = {
        name: "Local Filesystem",
        description: "Stores files on the local filesystem.",
    };

    capabilities: StorageCapabilities = {
        upload: true,
        download: true,
        delete: true,
        exists: true,
        metadata: true,
        list: true,
        copy: true,
        move: true,
        signedUrls: false,
        streams: false,
    };

    // Operations will be implemented here.
}
```

The `providerData` property provides basic information about the implementation.

The `capabilities` property declares which operations the provider supports.

In this example, signed URLs and streams are disabled because a basic local filesystem provider does not implement those features.

## 3. Handling Storage Locations

Storage locations are passed to provider operations as resolved `StorageLocation` objects.

For a local filesystem provider, we'll use the location's `config` property to define a root directory.

For example:

```ts
storage.registerLocation("local", {
    name: "Local Storage",
    provider: "local",
    config: {
        root: "/srv/application-storage",
    },
});
```

The provider can retrieve this configuration when executing operations.

Add a helper method to resolve the root directory:

```ts
private getRoot(location: StorageLocation): string {
    const config = location.config as {
        root?: string;
    } | undefined;

    if (!config?.root) {
        throw new Error(
            "Local storage location requires a root directory.",
        );
    }

    return path.resolve(config.root);
}
```

We also need a helper to resolve individual file paths.

```ts
private resolvePath(
    location: StorageLocation,
    key: string,
): string {
    const root = this.getRoot(location);
    const resolved = path.resolve(root, key);

    if (
        resolved !== root &&
        !resolved.startsWith(root + path.sep)
    ) {
        throw new Error("Invalid storage path.");
    }

    return resolved;
}
```

This ensures that a supplied key cannot escape the configured storage root through ordinary path traversal.

For a production filesystem provider, additional considerations such as symbolic links and filesystem permissions should also be addressed.

## 4. Implementing File Operations

With the basic provider structure established, we can implement the operations defined by the Storage Module.

### Upload

The upload operation receives a `PhestusFileSource`.

For simplicity, this implementation supports strings, byte arrays, and array buffers.

```ts
async upload(
    input: StorageUploadInput<StorageLocation>,
): Promise<StorageUploadResult> {
    const name = input.options?.name ?? input.file.name;

    if (!name) {
        throw new Error("A file name is required.");
    }

    const relativePath = path.join(
        input.options?.path ?? "",
        name,
    );

    const destination = this.resolvePath(
        input.location,
        relativePath,
    );

    await mkdir(path.dirname(destination), {
        recursive: true,
    });

    if (!input.options?.overwrite) {
        try {
            await access(destination);
            throw new Error("File already exists.");
        } catch (error) {
            if (
                error instanceof Error &&
                error.message === "File already exists."
            ) {
                throw error;
            }
        }
    }

    const data = input.file.data;

    let buffer: Buffer;

    if (typeof data === "string") {
        buffer = Buffer.from(data);
    } else if (data instanceof Uint8Array) {
        buffer = Buffer.from(data);
    } else if (data instanceof ArrayBuffer) {
        buffer = Buffer.from(data);
    } else {
        throw new Error(
            "Unsupported file data source in this example.",
        );
    }

    await writeFile(destination, buffer, {
        flag: input.options?.overwrite ? "w" : "wx",
    });

    return {
        file: await this.getFile(
            input.location,
            relativePath,
        ),
    };
}
```

The example uses exclusive file creation when overwriting is disabled, preventing an existing file from being replaced.

### Download

Downloading retrieves the file contents and its associated metadata.

```ts
async download(
    input: StorageDownloadInput<StorageLocation>,
): Promise<StorageDownloadResult> {
    const destination = this.resolvePath(
        input.location,
        input.key,
    );

    const data = await readFile(destination);

    return {
        file: await this.getFile(
            input.location,
            input.key,
        ),
        data: {
            data: new Uint8Array(data),
        },
    };
}
```

The returned data follows the standardized `PhestusFileSource` contract.

### Delete

```ts
async delete(
    input: StorageDeleteInput<StorageLocation>,
): Promise<StorageDeleteResult> {
    const destination = this.resolvePath(
        input.location,
        input.key,
    );

    await unlink(destination);

    return {
        success: true,
    };
}
```

### Exists

```ts
async exists(
    input: StorageExistsInput<StorageLocation>,
): Promise<StorageExistsResult> {
    const destination = this.resolvePath(
        input.location,
        input.key,
    );

    try {
        await access(destination);

        return { exists: true };
    } catch {
        return { exists: false };
    }
}
```

### Metadata

```ts
async metadata(
    input: StorageMetadataInput<StorageLocation>,
): Promise<StorageMetadataResult> {
    return {
        file: await this.getFile(
            input.location,
            input.key,
        ),
    };
}
```

### Listing Files

The following example provides a basic directory listing.

```ts
async list(
    input: StorageListInput<StorageLocation>,
): Promise<StorageListResult> {
    const directory = this.resolvePath(
        input.location,
        input.options?.path ?? "",
    );

    const entries = await readdir(directory, {
        withFileTypes: true,
    });

    const files = [];

    for (const entry of entries) {
        if (!entry.isFile()) continue;

        const key = path.posix.join(
            input.options?.path ?? "",
            entry.name,
        );

        files.push(
            await this.getFile(input.location, key),
        );
    }

    const limit = input.options?.limit ?? files.length;
    const selected = files.slice(0, limit);

    return {
        files: selected,
        hasMore: selected.length < files.length,
    };
}
```

This is intentionally a simplified listing implementation. A production provider should implement the declared cursor and prefix behavior consistently with its pagination strategy.

### Copy

```ts
async copy(
    input: StorageCopyInput<StorageLocation>,
): Promise<StorageCopyResult> {
    const source = this.resolvePath(
        input.location,
        input.sourceKey,
    );

    const destination = this.resolvePath(
        input.location,
        input.destinationKey,
    );

    await mkdir(path.dirname(destination), {
        recursive: true,
    });

    await copyFile(
        source,
        destination,
        input.overwrite ? 0 : 1,
    );

    return {
        file: await this.getFile(
            input.location,
            input.destinationKey,
        ),
    };
}
```

### Move

```ts
async move(
    input: StorageMoveInput<StorageLocation>,
): Promise<StorageMoveResult> {
    const source = this.resolvePath(
        input.location,
        input.sourceKey,
    );

    const destination = this.resolvePath(
        input.location,
        input.destinationKey,
    );

    await mkdir(path.dirname(destination), {
        recursive: true,
    });

    if (!input.overwrite) {
        try {
            await access(destination);
            throw new Error("Destination already exists.");
        } catch (error) {
            if (
                error instanceof Error &&
                error.message === "Destination already exists."
            ) {
                throw error;
            }
        }
    }

    await rename(source, destination);

    return {
        file: await this.getFile(
            input.location,
            input.destinationKey,
        ),
    };
}
```

The example uses the filesystem's rename operation. Cross-device moves may require a copy-and-delete implementation instead.

## 5. Building Standardized File Metadata

The `StorageFile` interface provides a common representation of stored files.

To avoid repeating metadata construction across operations, we can create a helper method:

```ts
private async getFile(
    location: StorageLocation,
    key: string,
): Promise<StorageFile> {
    const destination = this.resolvePath(location, key);
    const info = await stat(destination);

    return {
        name: path.basename(key),
        key,
        path: path.dirname(key),
        mime: "application/octet-stream",
        size: info.size,
        lastModified: info.mtime.toISOString(),

        storage: {
            provider: "local",
            location: location.name,
            container: location.container,
        },
    };
}
```

This example uses a generic MIME type. Developers can integrate MIME detection or custom metadata handling into their own implementations.

## 6. Registering the Provider

With the provider implemented, it can now be registered with the Storage Module.

```ts
import { StorageModule } from "@phestus/storage-module";

const storage = new StorageModule();

const localProvider = new LocalStorageProvider();

storage.registerProvider(
    "local",
    localProvider,
);

storage.registerLocation("documents", {
    name: "Documents",
    provider: "local",
    config: {
        root: "/srv/application-storage/documents",
    },
});
```

The module can now resolve the `documents` location and dispatch operations to the local provider.

## 7. Using the Provider

Once registered, interacting with the local filesystem is no different from interacting with any other provider.

```ts
const result = await storage.upload({
    location: "documents",
    file: {
        data: new Uint8Array([1, 2, 3]),
        name: "example.bin",
        mime: "application/octet-stream",
    },
});

console.log(result.file);
```

Downloading the file works through the same standardized interface:

```ts
const downloaded = await storage.download({
    location: "documents",
    key: "example.bin",
});

console.log(downloaded.data);
```

The application does not need to know whether the underlying implementation uses a local filesystem, cloud storage, or another storage system.

## Conclusion

This example demonstrates the core process of building a Phestus storage provider:

1. Implement the `StorageProvider` interface.
2. Declare the provider's capabilities.
3. Define how storage locations are interpreted.
4. Implement the required operations.
5. Return standardized Phestus storage results.
6. Register the provider with the Storage Module.

The implementation shown here is intentionally minimal and should be treated as an educational starting point rather than a production-ready filesystem provider.

Developers can extend it with additional validation, streaming, MIME detection, encryption, access control, error translation, and other functionality as required by their infrastructure.

The Storage Module provides the foundation; the provider determines how storage actually works.