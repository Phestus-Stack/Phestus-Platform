---
title: Setup
description: Learn how to install and configure the Phestus Vault Module, create a custom provider, register application secrets, and retrieve sensitive configuration values.
tags:
  - phestus
  - vault
  - setup
  - provider
  - secrets
  - environment-variables
order: 2
---

# Setup

This guide walks through setting up the Phestus Vault Module in an application.

We'll create a simple environment-variable provider that retrieves secrets from `process.env`, initialize the Vault Module, register secret definitions, and retrieve values through the Vault API.

The same process applies when implementing more advanced providers.

## 1. Installation

Install the Vault package alongside the Phestus SDK:

```bash
pnpm add @phestus/sdk @phestus/vault-module
```

The exact package name should match the published package name in your project.

## 2. Configure Environment Variables

For this example, we'll use a standard `.env` file.

Create a `.env` file in the root of your application:

```env
DATABASE_URL=postgresql://user:password@localhost:5432/myapp
STRIPE_SECRET_KEY=sk_test_example
JWT_SECRET=your-long-random-secret
```

Make sure your environment variables are loaded before initializing the Vault Module.

For example, in a Node.js application using dotenv:

```bash
pnpm add dotenv
```

```typescript
import "dotenv/config";
```

**Security note:** Never commit `.env` files containing real credentials to source control. Add them to `.gitignore` and use an appropriate secret management solution in production.

## 3. Create a Vault Provider

Before creating the module, we need a provider.

The provider is responsible for implementing the actual secret storage and management operations.

Let's create a basic environment-variable provider.

Create `env-provider.ts`:

```typescript
import type { VaultProvider } from "@phestus/vault-module";

export class EnvVaultProvider implements VaultProvider {
    capabilities = {
        read: true,
        write: true,
        delete: true,
        encryption: false,
        decryption: false,
        rotation: false,
        validation: false,
    };

    secrets = {
        get: async (name: string): Promise<string> => {
            const value = process.env[name];

            if (value === undefined) {
                throw new Error(`Environment variable "${name}" was not found.`);
            }

            return value;
        },

        set: async (name: string, value: string): Promise<void> => {
            process.env[name] = value;
        },

        delete: async (name: string): Promise<void> => {
            delete process.env[name];
        },

        exists: async (name: string): Promise<boolean> => {
            return process.env[name] !== undefined;
        },

        list: async (): Promise<string[]> => {
            return Object.keys(process.env);
        },
    };

    encryption = {
        encrypt: async (): Promise<string> => {
            throw new Error("Encryption is not supported.");
        },

        decrypt: async (): Promise<string> => {
            throw new Error("Decryption is not supported.");
        },

        isEncrypted: async (): Promise<boolean> => {
            return false;
        },
    };

    rotation = {
        rotate: async (): Promise<void> => {
            throw new Error("Secret rotation is not supported.");
        },
    };

    validation = {
        validate: async (): Promise<boolean> => {
            return true;
        },

        validateAll: async (): Promise<boolean> => {
            return true;
        },
    };
}
```

This provider implements the `VaultProvider` interface and establishes which operations it supports.

A few things worth noting:

- `get()` retrieves a value from the environment.
- `set()` modifies the current process environment.
- `delete()` removes a value from the current process environment.
- `exists()` checks whether an environment variable exists.
- `list()` returns the available environment variable names.
- Encryption, decryption, and rotation are not supported.

The `set()` and `delete()` methods above only modify the running process. They do not persist changes back to the `.env` file.

The encryption, rotation, and validation methods are still implemented because they are part of the provider contract. However, their corresponding capabilities determine which operations Vault allows.

**Provider compatibility:** `VaultProvider` extends the core `PhestusProvider` interface. If your SDK version requires additional provider metadata or lifecycle members, include those according to the SDK's provider contract.

## 4. Create the Vault Module

Now that we have a provider, we can create the Vault Module.

Create `vault.ts`:

```typescript
import { VaultModule } from "@phestus/vault-module";
import { EnvVaultProvider } from "./env-provider";

const provider = new EnvVaultProvider();

export const vault = new VaultModule(provider);
```

Then register this module inside of the Phestus Config in the root of your project.

That's it!

We now have a Vault instance backed by environment variables.

The module exposes several services:

| Service | Purpose |
|---|---|
| `vault.secrets` | Retrieve, store, delete, and list secrets. |
| `vault.encryptionService` | Encrypt and decrypt values. |
| `vault.rotationService` | Rotate secrets. |
| `vault.validation` | Validate individual or registered secrets. |

The Vault Module can now be used anywhere the configured instance is accessible.

## 5. Register Secrets

Before retrieving secrets, you can register their definitions.

This allows Vault to validate values against the requirements established by your application.

```typescript
import { vault } from "./vault";

vault.registerMany([
    {
        name: "DATABASE_URL",
        required: true,
        validation: {
            minLength: 10,
        },
    },
    {
        name: "STRIPE_SECRET_KEY",
        required: true,
        validation: {
            pattern: /^sk_(test|live)_/,
        },
    },
    {
        name: "JWT_SECRET",
        required: true,
        validation: {
            minLength: 32,
        },
    },
]);
```

You can register individual secrets using `register()` or multiple secrets using `registerMany()`.

A secret definition supports the following properties:

| Property | Type | Description |
|---|---|---|
| `name` | `string` | The secret's identifier. |
| `required` | `boolean` | Whether an empty value is considered invalid. |
| `version` | `string` | Optional version metadata. |
| `validation.minLength` | `number` | Minimum value length. |
| `validation.maxLength` | `number` | Maximum value length. |
| `validation.pattern` | `RegExp` | Required regular expression pattern. |
| `validation.values` | `string[]` | Allowed values. |
| `validation.validate` | `function` | Custom asynchronous validation. |

The `version` property is currently definition metadata; the module does not automatically implement version selection or versioned storage.

## 6. Retrieve Secrets

Once secrets have been registered, retrieving them is straightforward.

```typescript
const vault = phestus.getModule<VaultModule>('module')

const databaseUrl = await vault.secrets.get("DATABASE_URL");
const stripeSecret = await vault.secrets.get("STRIPE_SECRET_KEY");
const jwtSecret = await vault.secrets.get("JWT_SECRET");
```

Each retrieval goes through the Vault Module.

The module:

1. Checks whether the provider supports reading secrets.
2. Retrieves the requested value from the provider.
3. Finds the registered secret definition.
4. Validates the retrieved value.
5. Returns the value if validation succeeds.

If validation fails, Vault throws a `PhestusError` with the `VALIDATION_ERROR` code.

If the provider does not support reading, Vault throws an `UNSUPPORTED_OPERATION` error.

## 7. Integrate with Your Application

You can now use your Vault instance wherever application configuration is needed.

For example:

```typescript
import { vault } from "./vault";

export async function initializeDatabase() {
    const connectionString = await vault.secrets.get("DATABASE_URL");

    // Pass the connection string to your database client.
}
```

For larger applications, you can expose the Vault instance through your application's dependency injection system or register it through your Phestus application/module lifecycle.

The Vault Module itself does not require a particular application framework.

## 8. Validate All Registered Secrets

You can validate every registered secret using:

```typescript
const report = await vault.validation.validateAll();

if (!report.valid) {
    console.error("Vault validation failed:", report.results);
}
```

The returned report contains an overall validity status and individual results for each registered secret.

This is particularly useful during application startup to ensure required configuration values are available and valid.

## What's Next?

Now that Vault is configured, continue to the Examples guide to explore more advanced functionality and alternative provider implementations.

