---
title: Introducing Phestus
description: Discover Phestus, a modular backend ecosystem designed to give developers the infrastructure, flexibility, and tools to build scalable applications without imposing technological restrictions.
date: 2027-01-01
author: Phestus
category: Introduction
tags:
  - phestus
  - introduction
  - backend
  - modular-architecture
  - typescript
---

# Introducing Phestus

Software development has never had a shortage of frameworks, libraries, or tools. Developers have access to an enormous ecosystem of technologies designed to simplify application development, accelerate implementation, and solve increasingly complex engineering problems.

Yet, despite this abundance, there is a recurring challenge: finding tools that provide the functionality you need without forcing you into architectural decisions you don't necessarily agree with.

Phestus was born out of this exact problem.

It is an attempt to approach backend development differently: providing developers with a collection of standardized, extensible building blocks that can be combined, expanded, and integrated into existing applications without requiring them to surrender control over their technology stack.

Rather than providing another predefined backend architecture, Phestus aims to provide the infrastructure to build your own.

## Where It Started

Phestus didn't originally begin as a backend ecosystem.

Its origins were in an e-commerce framework built on top of PayloadCMS. The goal was to create a flexible platform capable of supporting a broad range of e-commerce applications, with a collection of independent modules, a dedicated backend worker environment powered by ExpressJS, and a customizable content editing experience incorporating tools such as Puck and GrapesJS.

The ambition was to create something that could support practically any kind of e-commerce application without limiting developers to a predefined set of business requirements.

However, as development progressed, some limitations became increasingly apparent.

Although PayloadCMS provided an excellent foundation, I found myself spending more time working around the framework than building on top of it. Simple changes to the user interface could become unnecessarily difficult, and implementing infrastructure such as workers, native caching, and a more comprehensive event system required additional work.

Having previously worked with MedusaJS, I was already familiar with the trade-offs that come with adopting a highly opinionated framework.

The problem wasn't that these frameworks were poorly designed. They simply made certain architectural decisions on behalf of the developer, and those decisions didn't always align with what I wanted to build.

One particularly important missing piece was a sufficiently flexible event infrastructure. I wanted different parts of an application to communicate through a standardized event system, allowing functionality to be connected without creating unnecessary dependencies between components.

Eventually, the direction of the project changed.

Instead of continuing to build a framework that contained everything, I began exploring the possibility of building the infrastructure that would allow developers to assemble their own systems.

That became the foundation of Phestus.

## What Is Phestus?

Phestus is a modular backend ecosystem built around the idea that developers should have control over how their applications are implemented.

It provides a collection of independent modules, standardized interfaces, provider contracts, and communication infrastructure that can be integrated into existing applications and expanded as requirements grow.

The intention is not to replace the frameworks developers already enjoy using.

Instead, Phestus is designed to complement them.

Whether you're building with Next.js, Express, Fastify, or another compatible environment, the idea is that Phestus can sit alongside your existing application and provide additional backend capabilities without requiring you to rebuild everything around it.

Developers can choose which modules they need, connect their preferred infrastructure, and implement their own functionality on top of the available interfaces.

### A Modular Approach

At the heart of Phestus is a collection of independent modules, each responsible for a particular area of backend functionality.

Rather than combining every capability into one large system, responsibilities are separated into individual modules that can be implemented, configured, and extended independently.

The initial core module ecosystem includes:

| Module | Responsibility |
| --- | --- |
| Event | Provides infrastructure for emitting and subscribing to events. |
| Queue | Enables developers to implement queue systems for asynchronous work and event processing. |
| Job | Provides a system for defining and executing named functions throughout an application. |
| Workflow | Enables developers to build state-enabled workflows composed of individual operations. |
| Cron | Provides scheduled task execution through named jobs. |
| Cache | Provides standardized caching interfaces and configurable caching methodologies. |
| Auth | Provides authentication and access-control capabilities. |
| Middleware | Enables custom functionality and lifecycle management around configured API endpoints. |
| API | Provides infrastructure for defining, managing, and exposing API endpoints and handlers. |
| API Client | Provides typed client-side tooling for interacting with configured APIs. |
| Worker | Enables developers to build distributed backend environments and manage worker processes. |

These modules form the foundation of the ecosystem, but they are not intended to be the limits of what Phestus can offer.

The architecture is designed to accommodate additional modules, allowing developers and third-party contributors to introduce functionality for their own requirements.

### Providers: Implementation Without Restrictions

A particularly important part of Phestus is its provider architecture.

Modules define standardized contracts describing the operations and capabilities they expose. Providers implement those contracts, supplying the underlying functionality.

This creates a separation between what a module offers and how that functionality is actually achieved.

For example, the Queue Module provides a standardized interface for queue operations. A provider can implement that interface using BullMQ, while another provider could use an entirely different queueing technology.

The module doesn't need to dictate how the provider accomplishes its work. It only needs the provider to satisfy the required contract.

This distinction is important because it allows developers to use the technologies they prefer without sacrificing consistency across the wider ecosystem.

The initial ecosystem already includes a BullMQ provider for the Queue Module, with the intention of expanding provider availability over time.

## Communication Across Modules

Independent modules are useful, but modularity becomes considerably more valuable when those modules can communicate without becoming tightly coupled.

Phestus approaches this through a collection of shared communication and execution systems.

Events, jobs, workflows, and queues provide different ways to coordinate functionality across the application.

For example, an application might emit an event after a user completes a purchase. That event could trigger a subscriber, which dispatches a job to process an invoice or starts a workflow responsible for coordinating additional operations.

Alongside its strong support for event-driven architectures, Phestus also enables direct communication between modules. Developers can reference and invoke module-defined methods through standardized interfaces, rather than coupling their implementations to specific provider actions. This abstraction makes it easier to replace or switch providers as requirements evolve, without forcing changes throughout the application or requiring significant refactoring. The result is a more flexible and maintainable architecture, where modules can collaborate directly while remaining independent of their underlying implementations.

Each component can remain independently implemented while participating in a larger application process.

This is one of the central ideas behind Phestus: **independent components should be able to work together without needing to know the internal implementation of one another.**

## Designed to Grow With Your Application

Phestus isn't intended to be something developers adopt once and then work around as their applications grow.

Its architecture is intended to accommodate changing requirements.

A relatively simple application might initially use only a handful of modules. As its requirements increase, additional providers, modules, and infrastructure can be introduced without requiring the entire application to be redesigned around a different backend framework.

The longer-term vision extends beyond simply providing a collection of modules.

I hope Phestus eventually develops into an ecosystem where developers can create and distribute their own modules, providers, and plugins, contributing functionality that others can adopt.

Imagine being able to install a plugin that provisions and configures worker infrastructure, connects caching systems, manages schema operations, and provides the infrastructure needed to process enormous volumes of requests.

The goal is to make these capabilities easier to adopt, while retaining the flexibility to customize how they operate.

This would allow developers to spend less time repeatedly implementing foundational infrastructure and more time focusing on the actual problems their applications are designed to solve.

## Current State of the Ecosystem

Phestus is actively evolving, and its ecosystem currently consists of several foundational packages, modules, providers, and service implementations at different stages of development.

The initial focus has been on establishing the core architecture and creating standardized interfaces that can be used consistently throughout the ecosystem.

### Foundation

The foundation packages establish the shared contracts and runtime infrastructure used by the wider ecosystem.

| Package | Version | Status | Responsibility |
| --- | --- | --- | --- |
| `@phestus/sdk` | 0.2.0 | Stable | Shared types, interfaces, contracts, and utilities. |
| `@phestus/core` | 0.1.0 | Stable | Application composition, dependency resolution, lifecycles, and runtime state. |

### Core Modules

The module ecosystem provides independent capabilities that applications can adopt and extend.

| Module | Version | Status |
| --- | --- | --- |
| Event | 0.1.0 | Stable |
| Queue | 0.1.0 | Stable |
| Job | 0.1.0 | Stable |
| Cron | 0.1.0 | Stable |
| Cache | 0.1.0 | Stable |
| Workflow | 0.1.0 | Stable |
| Auth | 0.1.0 | Stable |
| Middleware | 0.1.1 | Stable |
| API | 0.2.0 | Stable |
| API Client | 0.2.0 | Stable |
| Worker | 0.1.0 | Stable |
| Vault | 0.1.0 | Stable |
| Storage | 0.1.0 | In Development |

The stable modules establish the initial capabilities of the ecosystem, while the Storage module represent additional functionality currently being developed.

### Providers

Providers connect module contracts to specific technologies and implementations.

Current implementations include:

| Provider | Compatible Module | Version | Status |
| --- | --- | --- | --- |
| BullMQ | Queue | 0.1.0 | Stable |
| Express API | API | 0.2.0 | Stable |
| Environment Vault | Vault | 0.1.0 | Stable |

The intention is to continue expanding provider availability so developers have greater freedom in choosing the technologies behind their applications.

### The Phestus Service Layer

An important part of the wider architecture is the Phestus service layer.

While the module ecosystem provides standardized application capabilities, the service layer is intended to provide the underlying data operations and infrastructure interfaces required by applications.

This includes areas such as schema management, document operations, query execution, transactions, and migrations.

**The Phestus service layer is currently under active development.** Its interfaces and implementations are still being established, and it should be considered an evolving part of the ecosystem rather than a completed, production-ready foundation.

Current service implementation work includes:

| Implementation | Version | Status |
| --- | --- | --- |
| In-Memory | 0.1.0 | In Development |
| PostgreSQL | 0.1.0 | In Development |

The broader objective is to support different database management systems through a consistent service interface, allowing developers to select their preferred underlying technology without requiring application logic to become dependent on a particular database implementation.

### What Comes Next?

The immediate priority is to strengthen the existing foundation.

This includes:

- Thoroughly testing module, provider, and plugin implementations.
- Continuing development of Vault and Storage.
- Establishing and refining the Phestus service layer.
- Expanding service implementations and database support.
- Developing practical integration guides and examples.
- Preparing and publishing packages for wider adoption.

Phestus is still in its early stages, and there is considerable room for the ecosystem to grow. The current releases represent the beginning of that process, not the final destination.