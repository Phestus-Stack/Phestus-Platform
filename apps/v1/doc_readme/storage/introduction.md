---
title: Introduction
description: An introduction to the Phestus Storage Module, its provider architecture, storage locations, capabilities, and standardized file management operations.
tags:
  - phestus
  - storage
  - introduction
  - providers
  - files
  - architecture
  - sdk
order: 1
---

# Introduction

The **Phestus Storage Module** provides a standardized foundation for file management and storage operations across different storage providers.

Rather than implementing storage infrastructure directly, Phestus establishes a common set of contracts, interfaces, types, and operations that allow developers to build provider-specific implementations while maintaining a consistent integration with the rest of the Phestus ecosystem.

Whether you're integrating cloud storage, a local filesystem, or a custom storage infrastructure, the Storage Module provides a common interface for interacting with these systems.

## Design Philosophy

The Storage Module is intentionally provider-independent.

Phestus does not dictate how a provider handles file validation, authentication, encryption, access control, or internal storage operations. Instead, it defines the expected interfaces and operation contracts that providers must implement.

This separation allows developers to make implementation decisions based on their infrastructure and requirements without introducing unnecessary restrictions at the framework level.

The goal is to provide a consistent foundation while leaving implementation flexibility in the hands of developers.

## Architecture

The Storage Module is organized around three primary concepts:

### Storage Module

The `StorageModule` is the central management and operation-dispatching component.

It manages registered providers and storage locations, resolves the appropriate provider for an operation, checks declared capabilities, and forwards operations to the provider implementation.

The module provides:

- Provider registration, updates, retrieval, and removal.
- Storage location registration, updates, retrieval, and removal.
- Provider and location dependency management.
- Storage location resolution.
- Capability-based operation dispatch.
- Consistent Phestus error handling.

### Storage Providers

Storage providers are the actual implementations responsible for communicating with storage infrastructure.

Every provider implements the `StorageProvider` interface and defines its supported capabilities and storage operations.

Providers can implement their own:

- Authentication and credential management.
- File validation and restrictions.
- Encryption and security mechanisms.
- Metadata handling.
- Storage-specific configuration.
- Error handling and recovery.
- Upload and download strategies.

This allows different storage technologies to integrate with the same module without requiring the module itself to understand their underlying implementations.

### Storage Locations

A storage location represents a named configuration that references a registered provider.

Locations allow developers to organize storage infrastructure into logical destinations without directly coupling application operations to individual providers.

For example, an application might define:

| Location | Provider | Purpose |
| --- | --- | --- |
| `avatars` | S3 | User profile images |
| `documents` | S3 | User documents |
| `backups` | Local | Application backups |
| `media` | R2 | Public application media |

Multiple locations can reference the same provider while maintaining separate configurations.

## Supported Operations

The Storage Module defines a standardized collection of operations:

| Operation | Description |
| --- | --- |
| `upload` | Upload a file to a storage location. |
| `download` | Retrieve a stored file. |
| `delete` | Delete a stored file. |
| `exists` | Check whether a file exists. |
| `metadata` | Retrieve information about a stored file. |
| `list` | List files within a location or path. |
| `copy` | Copy a file to another key. |
| `move` | Move a file to another key. |
| `signedUrl` | Generate a signed upload or download URL. |
| `stream` | Retrieve file data through a streaming operation. |

Providers are not required to support every operation. Instead, they declare their supported operations through the Storage Capabilities interface.

The module checks these capabilities before dispatching operations.

## Provider Capabilities

Capabilities allow providers to communicate which operations they support.

This is particularly useful when integrating storage systems with different feature sets.

For example, a local filesystem provider might not support signed URLs, while a cloud storage provider might support both signed uploads and downloads.

Unsupported operations are rejected by the Storage Module with a Phestus `UNSUPPORTED_OPERATION` error.

## Error Handling

The Storage Module uses the standardized Phestus error system through `PhestusError`.

It provides consistent errors for situations such as:

- Attempting to register an existing provider or location.
- Resolving an unregistered provider or location.
- Removing a provider that still has dependent locations.
- Attempting to execute an unsupported operation.

Provider implementations can also use Phestus errors to maintain consistency across the ecosystem.

## Extensibility

The Storage Module is designed to accommodate different storage implementations without requiring changes to its core architecture.

Developers can create providers for cloud storage platforms, local storage, private infrastructure, or custom storage services.

The module establishes the integration contract; the provider determines how that contract is fulfilled.

This keeps Phestus focused on interoperability, consistency, and extensibility rather than attempting to become a complete storage implementation itself.