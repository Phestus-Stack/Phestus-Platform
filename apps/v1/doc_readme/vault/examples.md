---
title: Examples
description: Practical examples of using Phestus Vaults, including secret management, custom validation, encryption, rotation, and integrating alternative secret storage providers.
tags:
  - phestus
  - vault
  - examples
  - secrets
  - validation
  - encryption
  - security
  - providers
order: 3
---

# Examples

This guide explores some of the different ways you can use the Phestus Vault Module.

The examples assume that you have already created a Vault instance and configured a provider as described in the Setup guide.

## 1. Registering Individual Secrets

You don't have to register all secrets at once.

You can register individual definitions using `register()`:

```typescript
vault.register({
    name: "DATABASE_URL",
    required: true,
    validation: {
        minLength: 10,
    },
});

vault.register({
    name: "API_KEY",
    required: true,
    validation: {
        minLength: 20,
    },
});
```

You can also register multiple definitions together:

```typescript
vault.registerMany([
    {
        name: "DATABASE_URL",
        required: true,
    },
    {
        name: "API_KEY",
        required: true,
    },
    {
        name: "APPLICATION_ENV",
        required: true,
        validation: {
            values: ["development", "production", "testing"],
        },
    },
]);
```

Registration establishes the expected requirements for each secret. It does not immediately retrieve or validate the underlying values.

## 2. Retrieving Secrets

Use `vault.secrets.get()` to retrieve a secret.

```typescript
const apiKey = await vault.secrets.get("API_KEY");
```

Vault automatically validates the retrieved value against its registered definition.

If you attempt to retrieve an unregistered secret, Vault creates a default definition with `required: true`.

This means that even without explicitly registering a secret, empty values will not be accepted.

## 3. Checking Whether a Secret Exists

You can check whether a secret exists without retrieving its value.

```typescript
const exists = await vault.secrets.exists("API_KEY");

if (!exists) {
    console.log("API_KEY is missing.");
}
```

This operation requires the provider to support the `read` capability.

## 4. Listing Available Secrets

You can retrieve the names of available secrets:

```typescript
const secrets = await vault.secrets.list();

console.log(secrets);
```

The returned values depend on the provider implementation.

For example, an environment provider might return environment variable names, while a database provider might return the names of stored secret records.

Note that listing secrets does not automatically retrieve or validate their values.

## 5. Updating and Deleting Secrets

Providers that support writing and deletion allow you to manage stored secrets through the same interface.

### Updating a secret

```typescript
await vault.secrets.set(
    "API_KEY",
    "new-api-key-value"
);
```

### Deleting a secret

```typescript
await vault.secrets.delete("API_KEY");
```

Both operations check the corresponding provider capability before executing.

**Important:** `secrets.set()` delegates directly to the provider. It does not automatically run the registered validation rules against the new value. If you need to validate a value before storing it, perform validation separately or implement that behavior in your application/provider.

## 6. Custom Secret Validation

Vault includes built-in validation rules, but developers can also provide their own asynchronous validation functions.

For example, imagine that you want to verify that an API key follows a particular format and meets an additional application-specific requirement.

```typescript
vault.register({
    name: "API_KEY",
    required: true,
    validation: {
        minLength: 20,

        validate: async (value) => {
            return value.startsWith("api_");
        },
    },
});
```

Custom validation functions can perform more sophisticated checks than the built-in validation engine.

For example, they could:

- Check a value against an internal naming convention.
- Verify a particular configuration format.
- Validate a structured credential.
- Perform application-specific consistency checks.

Custom validation functions are executed when the secret is retrieved or explicitly validated.

They should not expose secret values through logs or error messages.

## 7. Validating Individual Secrets

You can explicitly validate a secret definition using `vault.validation.validate()`.

```typescript
const result = await vault.validation.validate({
    name: "DATABASE_URL",
    required: true,
    validation: {
        minLength: 10,
    },
});

if (!result.valid) {
    console.error("Secret validation failed:", result.issues);
}
```

This retrieves the value from the provider and runs the applicable validation rules.

The result includes:

| Property | Description |
|---|---|
| `valid` | Whether validation succeeded. |
| `secret` | The name of the validated secret. |
| `issues` | Any validation issues encountered. |

Unlike `secrets.get()`, this method returns a validation result rather than throwing an error for ordinary validation failures.

Provider retrieval failures are also represented as unsuccessful validation results, except for existing `PhestusError` instances, which are rethrown.

## 8. Validating All Registered Secrets

For application startup checks, you can validate all registered definitions simultaneously.

```typescript
const report = await vault.validation.validateAll();

if (!report.valid) {
    for (const result of report.results) {
        if (!result.valid) {
            console.error(
                `Invalid secret: ${result.secret}`,
                result.issues
            );
        }
    }
}
```

This is useful for ensuring that your application has all the configuration values it needs before starting.

If the provider supports provider-wide validation, Vault also executes its `validateAll()` implementation.

This allows providers to perform additional checks that aren't associated with individual secret definitions.

## 9. Encryption and Decryption

Providers can optionally implement encryption and decryption.

This is particularly useful when secrets are stored in databases, files, or other persistent storage systems.

For example:

```typescript
const encrypted = await vault.encryptionService.encrypt(
    "my-sensitive-value"
);

const decrypted = await vault.encryptionService.decrypt(
    encrypted
);
```

You can also check whether a value is encrypted:

```typescript
const encrypted = await vault.encryptionService.isEncrypted(
    encryptedValue
);
```

These operations require the appropriate provider capabilities.

A provider that does not support encryption or decryption will cause Vault to throw an `UNSUPPORTED_OPERATION` error.

The Vault Module does not prescribe an encryption algorithm or key management strategy. Those responsibilities belong to the provider.

For production implementations, use established cryptographic libraries and appropriate key management practices rather than implementing cryptography yourself.

## 10. Secret Rotation

Some providers may support secret rotation.

Rotation allows a provider to replace or refresh a secret according to its own implementation.

For example:

```typescript
await vault.rotationService.rotate("API_KEY");
```

The actual rotation process is provider-specific.

A provider might:

- Generate a new credential.
- Request a replacement credential from an external service.
- Update an encrypted database record.
- Maintain multiple active credential versions during a transition.

Vault simply provides a standardized interface for requesting rotation.

It does not automatically generate new credentials or coordinate changes with external services.

## 11. Creating a Database Provider

Environment variables are useful for basic application configuration, but they aren't always suitable for managing secrets dynamically.

For example, an application might need to store user-defined integration credentials, API keys, or service-specific configuration.

In these situations, a database-backed provider could be more appropriate.

The following is an example of how a database provider might implement the Vault contract:

```typescript
import type { VaultProvider } from "@phestus/vault-module";

export class DatabaseVaultProvider implements VaultProvider {
    capabilities = {
        read: true,
        write: true,
        delete: true,
        encryption: true,
        decryption: true,
        rotation: true,
        validation: true,
    };

    constructor(
        private readonly database: DatabaseClient,
        private readonly crypto: EncryptionService,
    ) {}

    secrets = {
        get: async (name: string): Promise<string> => {
            const record = await this.database.secrets.findUnique({
                where: { name },
            });

            if (!record) {
                throw new Error(`Secret "${name}" was not found.`);
            }

            return this.crypto.decrypt(record.value);
        },

        set: async (name: string, value: string): Promise<void> => {
            const encrypted = await this.crypto.encrypt(value);

            await this.database.secrets.upsert({
                where: { name },
                create: {
                    name,
                    value: encrypted,
                },
                update: {
                    value: encrypted,
                },
            });
        },

        delete: async (name: string): Promise<void> => {
            await this.database.secrets.delete({
                where: { name },
            });
        },

        exists: async (name: string): Promise<boolean> => {
            const record = await this.database.secrets.findUnique({
                where: { name },
            });

            return record !== null;
        },

        list: async (): Promise<string[]> => {
            const records = await this.database.secrets.findMany({
                select: { name: true },
            });

            return records.map(record => record.name);
        },
    };

    encryption = {
        encrypt: (value: string) => this.crypto.encrypt(value),

        decrypt: (value: string) => this.crypto.decrypt(value),

        isEncrypted: (value: string) => this.crypto.isEncrypted(value),
    };

    rotation = {
        rotate: async (name: string): Promise<void> => {
            const current = await this.secrets.get(name);

            const replacement = await this.crypto.rotate(current);

            await this.secrets.set(name, replacement);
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

*Note: `DatabaseClient` and `EncryptionService` represent application-defined dependencies, not built-in Phestus classes. The example also assumes the database API and encryption service shown above have been implemented.*

You can then create a Vault Module using this provider:

```typescript
const provider = new DatabaseVaultProvider(
    database,
    encryptionService
);

const vault = new VaultModule(provider);
```

Notice that the application interacts with the Vault Module in exactly the same way as it would with the environment provider.

The underlying storage implementation has changed, but the public API remains consistent.

## 12. Integrating External Secret Management Services

The same approach can be used to integrate external secret management platforms.

For example, you could create providers for:

### HashiCorp Vault

A provider could use the HashiCorp Vault API to retrieve, write, and rotate secrets.

### AWS Secrets Manager

A provider could use the AWS SDK to access secrets stored within an AWS account.

### Azure Key Vault

A provider could integrate with Azure's secret management infrastructure.

### Custom Infrastructure

Organizations can implement providers around their own internal secret management systems.

Each provider would implement the same `VaultProvider` interface and expose the capabilities it actually supports.

This allows applications to move between storage backends without rewriting their secret access logic.

## 13. Handling Unsupported Capabilities

Not every provider supports every operation.

For example, attempting encryption with an environment provider that does not support encryption will result in a `PhestusError`.

You can handle these errors using the standard Phestus error utilities:

```typescript
import {
    PhestusError,
    PhestusErrorCodes,
} from "@phestus/sdk";

try {
    const encrypted = await vault.encryptionService.encrypt(
        "sensitive-value"
    );
} catch (error) {
    if (error instanceof PhestusError) {
        if (error.code === PhestusErrorCodes.UNSUPPORTED_OPERATION) {
            console.error("Encryption is not supported by this provider.");
        }
    }

    throw error;
}
```

This makes it possible to build applications that work with providers offering different capabilities without requiring every provider to implement every feature.

## Final Thoughts

The Vault Module is designed to provide a consistent interface for application secret management while leaving implementation decisions in the hands of developers.

Whether you're working with a simple `.env` file, an encrypted database, or a centralized secret management platform, the same Vault API can be used throughout your application.

As your infrastructure evolves, you can replace or extend your provider without changing the way the rest of your application interacts with secrets.

