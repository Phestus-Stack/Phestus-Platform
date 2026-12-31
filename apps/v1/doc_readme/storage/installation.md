---
title: Installation
description: Install and configure the Phestus Storage Module, register storage providers, and define storage locations for your application.
tags:
  - phestus
  - storage
  - installation
  - configuration
  - providers
  - setup
  - sdk
order: 2
---

# Installation

The Phestus Storage Module can be installed as an independent package and integrated into applications using the Phestus SDK.

## Requirements

Before installing the Storage Module, ensure your project has:

- Node.js with TypeScript support.
- A compatible Phestus SDK installation.
- A storage provider implementation.

The Storage Module defines the provider contracts but does not bundle integrations for individual storage platforms.

## Install the Package

Install the Storage Module and Phestus SDK using your preferred package manager.

### pnpm

```bash
pnpm add @phestus/storage-module @phestus/sdk
```

### npm

```bash
npm install @phestus/storage-module @phestus/sdk
```

### yarn

```bash
yarn add @phestus/storage-module @phestus/sdk
```

## Importing

Import the Storage Module into your application:

```ts
import { StorageModule } from "@phestus/storage-module";
```

Provider implementations should import the relevant contracts and types from the Storage Module.

```ts
import type {
    StorageProvider,
    StorageLocation,
    StorageCapabilities,
} from "@phestus/storage-module";
```

## Initializing the Module

Create an instance of `StorageModule`:

```ts
import { StorageModule } from "@phestus/storage-module";

const storage = new StorageModule();
```

The module maintains its own provider and location registries. Providers and locations must be registered before they can be used.

## Registering a Provider

Once you have implemented a storage provider, register it with the module.

```ts
storage.registerProvider("s3", s3Provider);
```

The provider name is the identifier used by storage locations to reference that implementation.

Multiple providers can be registered:

```ts
storage.registerProviders({
    s3: s3Provider,
    r2: r2Provider,
    local: localProvider,
});
```

The supplied objects must implement the `StorageProvider` contract.

## Registering Storage Locations

After registering providers, define the storage locations your application will use.

```ts
storage.registerLocation("avatars", {
    name: "Avatars",
    provider: "s3",
    container: "user-avatars",
    region: "us-east-1",
});
```

A location must reference an existing provider.

You can also register multiple locations:

```ts
storage.registerLocations({
    avatars: {
        name: "Avatars",
        provider: "s3",
        container: "user-avatars",
    },

    documents: {
        name: "Documents",
        provider: "s3",
        container: "user-documents",
    },

    media: {
        name: "Media",
        provider: "r2",
        container: "application-media",
    },
});
```

Location configuration is provider-dependent. The optional `config` property can be used to supply additional implementation-specific settings.

## Ready to Use

Once providers and locations have been registered, the module is ready to dispatch storage operations.

```ts
const result = await storage.upload({
    location: "avatars",
    file: {
        data: fileBuffer,
        name: "profile.png",
        mime: "image/png",
    },
});
```

The module resolves the location, identifies its provider, verifies that the provider supports uploads, and forwards the operation.

For more implementation examples, see the Examples documentation.