export type AnnouncementType =
    | 'info'
    | 'success'
    | 'warning'
    | 'error'
    | 'maintenance'
    | 'bug'

export const announcementData = {
    enabled: true,
    type: 'info' as AnnouncementType,
    message: 'Phestus is actively under development. Although many packages are already available to install and use, APIs, features, and interfaces may change as the ecosystem continues to evolve. Please keep this in mind when using Phestus in production.',
    link: {
        label: 'Learn more',
        href: '/docs',
    },
}

export type PackageStatus = 'stable' | 'development' | 'deprecated'

export type PackageEntry = {
    name: string
    description: string
    version: string
    status: PackageStatus
    category: string
    recommended?: boolean
    compatibility?: string
}

export type PackageGroup = {
    title: string
    description: string
    packages: PackageEntry[]
}

export const packageGroups: PackageGroup[] = [
    {
        title: 'Foundation',
        description: 'The core packages that establish the architecture and power the Phestus ecosystem.',
        packages: [
            {
                name: '@phestus/sdk',
                description: 'Defines the shared types, interfaces, contracts, and utilities used throughout Phestus.',
                version: '0.2.0',
                status: 'stable',
                category: 'Foundation',
                compatibility: 'N/A',
            },
            {
                name: '@phestus/core',
                description: 'Manages application composition, dependency resolution, component lifecycles, and runtime state.',
                version: '0.1.0',
                status: 'stable',
                category: 'Foundation',
                compatibility: 'Phestus SDK',
            },
        ],
    },
    {
        title: 'Modules',
        description: 'Composable capabilities that provide standardized interfaces for building application backends.',
        packages: [
            {
                name: '@phestus/event-module',
                description: 'Provides a standardized event system for publishing, subscribing to, and handling application events.',
                version: '0.1.0',
                status: 'stable',
                category: 'Events',
                compatibility: 'Phestus SDK',
            },
            {
                name: '@phestus/queue-module',
                description: 'Defines interfaces for managing queues and processing asynchronous workloads.',
                version: '0.1.0',
                status: 'stable',
                category: 'Queues',
                compatibility: 'Phestus SDK',
            },
            {
                name: '@phestus/job-module',
                description: 'Defines standardized interfaces for creating, managing, and executing background jobs.',
                version: '0.1.0',
                status: 'stable',
                category: 'Jobs',
                compatibility: 'Phestus SDK',
            },
            {
                name: '@phestus/cron-module',
                description: 'Provides scheduling capabilities for defining and managing recurring tasks.',
                version: '0.1.0',
                status: 'stable',
                category: 'Scheduling',
                compatibility: 'Phestus SDK',
            },
            {
                name: '@phestus/cache-module',
                description: 'Defines a unified interface for storing, retrieving, and managing cached data.',
                version: '0.1.0',
                status: 'stable',
                category: 'Caching',
                compatibility: 'Phestus SDK',
            },
            {
                name: '@phestus/workflow-module',
                description: 'Defines reusable workflows that coordinate events, jobs, and asynchronous operations.',
                version: '0.1.0',
                status: 'stable',
                category: 'Workflows',
                compatibility: 'Phestus SDK',
            },
            {
                name: '@phestus/auth-module',
                description: 'Provides authentication, authorization, and access control capabilities for applications.',
                version: '0.1.0',
                status: 'stable',
                category: 'Security',
                compatibility: 'Phestus SDK',
            },
            {
                name: '@phestus/middleware-module',
                description: 'Defines a flexible middleware system for intercepting, processing, and extending application requests.',
                version: '0.1.1',
                status: 'stable',
                category: 'Middleware',
                compatibility: 'Phestus SDK',
            },
            {
                name: '@phestus/api-module',
                description: 'Provides standardized interfaces for defining, managing, and executing API endpoints and handlers.',
                version: '0.2.0',
                status: 'stable',
                category: 'API',
                compatibility: 'Phestus SDK',
            },
            {
                name: '@phestus/api-client-module',
                description: 'Provides typed client-side interfaces and tooling for interacting with APIs.',
                version: '0.2.0',
                status: 'stable',
                category: 'API',
                compatibility: '@phestus/api-module',
            },
            {
                name: '@phestus/worker-module',
                description: 'Defines interfaces for distributed workload processing, worker management, and load balancing.',
                version: '0.1.0',
                status: 'stable',
                category: 'Workers',
                compatibility: 'Phestus SDK',
            },
            {
                name: '@phestus/vault-module',
                description: 'Provides a unified interface for accessing, managing, and validating application secrets.',
                version: '0.1.0',
                status: 'development',
                category: 'Security',
                compatibility: 'Phestus SDK',
            },
            {
                name: '@phestus/storage-module',
                description: 'Defines standardized interfaces for file operations, storage management, and provider integration.',
                version: '0.1.0',
                status: 'development',
                category: 'Storage',
                compatibility: 'Phestus SDK',
            },
        ],
    },
    {
        title: 'Providers',
        description: 'Technology-specific implementations that bring module capabilities to life.',
        packages: [
            {
                name: '@phestus/bullmq',
                description: 'Integrates BullMQ as a queue provider for processing and managing asynchronous workloads.',
                version: '0.1.0',
                status: 'stable',
                category: 'Queue Provider',
                compatibility: '@phestus/queue-module',
            },
            {
                name: '@phestus/express-api',
                description: 'Connects the Phestus API module to Express.js for handling and serving HTTP endpoints.',
                version: '0.2.0',
                status: 'stable',
                category: 'API Provider',
                compatibility: '@phestus/api-module',
            },
            {
                name: '@phestus/env-vault-provider',
                description: 'This vault provider implements core read functionality built for simple base case environments.',
                version: '0.1.0',
                status: 'stable',
                category: 'Security',
                compatibility: '@phestus/vault-module',
            },
        ],
    },
    {
        title: 'Service Adapters',
        description: 'Service implementations that provide the underlying data operations and infrastructure capabilities required by applications.',
        packages: [
            {
                name: 'in-memory',
                description: 'An in-memory service implementation designed for lightweight development, testing, and rapid prototyping.',
                version: '0.1.0',
                status: 'development',
                category: 'Service Adapter',
                compatibility: 'Phestus service interface',
            },
            {
                name: 'postgresql',
                description: 'A PostgreSQL-backed service implementation featuring schema management, document validation, query execution, and integrated migrations.',
                version: '0.1.0',
                status: 'development',
                category: 'Service Adapter',
                compatibility: 'Phestus service interface',
            },
        ],
    },
]

export const ecosystemData = {
    hero: {
        eyebrow: 'Ecosystem',
        title: 'Build with the Phestus ecosystem.',
        description:
            'Phestus is designed around modular capabilities, interchangeable providers, and service adapters that let you build the stack your project needs.',
    },
    modules: [
        {
            name: 'Event',
            slug: '@phestus/event-module',
            description: 'Provides an event-driven communication system for publishing and subscribing to application events.',
        },
        {
            name: 'Queue',
            slug: '@phestus/queue-module',
            description: 'Defines standardized interfaces for managing and processing asynchronous workloads.',
        },
        {
            name: 'Job',
            slug: '@phestus/job-module',
            description: 'Provides standardized interfaces for defining and executing background jobs.',
        },
        {
            name: 'Cron',
            slug: '@phestus/cron-module',
            description: 'Enables scheduling and execution of recurring tasks.',
        },
        {
            name: 'Cache',
            slug: '@phestus/cache-module',
            description: 'Provides standardized caching capabilities through interchangeable providers.',
        },
        {
            name: 'Workflow',
            slug: '@phestus/workflow-module',
            description: 'Coordinates events, jobs, and queues into structured, reusable workflows.',
        },
        {
            name: 'Auth',
            slug: '@phestus/auth-module',
            description: 'Provides authentication and access control capabilities for applications.',
        },
        {
            name: 'Middleware',
            slug: '@phestus/middleware-module',
            description: 'Enables the creation and management of customizable application middleware.',
        },
        {
            name: 'API',
            slug: '@phestus/api-module',
            description: 'Provides standardized interfaces for defining and managing API endpoints and handlers.',
        },
        {
            name: 'API Client',
            slug: '@phestus/api-client-module',
            description: 'Provides typed client-side tooling for interacting with APIs.',
        },
        {
            name: 'Worker',
            slug: '@phestus/worker-module',
            description: 'Provides capabilities for distributed processing, worker management, and load balancing.',
        },
        {
            name: 'Vault',
            slug: '@phestus/vault-module',
            description: 'Provides a unified interface for managing application secrets through interchangeable providers.',
        },
        {
            name: 'Storage',
            slug: '@phestus/storage-module',
            description: 'Defines standardized interfaces for file management, storage operations, and storage providers.',
        },
    ],
    providers: [
        {
            name: 'BullMQ',
            slug: '@phestus/bullmq',
            module: 'Queue',
            description: 'A BullMQ-backed implementation of the Phestus Queue module.',
        },
        {
            name: 'ExpressJS API',
            slug: '@phestus/express-api',
            module: 'API',
            description: 'A ExpressJS api provider that interprets the Phestus API Module for easy deloyment within ExpressJS.',
        },
        {
            name: 'ENV Vault Provider',
            slug: '@phestus/env-vault-provider',
            module: 'API',
            description: 'This vault provider implements core read functionality built for simple base case environments.',
        },
    ],
    serviceAdapters: [
        {
            name: 'In Memory',
            slug: '@phestus/in-memory',
            description: 'A service adapter that is built for in memory usage which allows for convenient testing and fast implementation',
        },
        {
            name: 'PostgreSQL',
            slug: '@phestus/postgresql',
            description: 'The Phestus PostgreSQL adapter is a complete ORM designed to make working with PostgreSQL secure, efficent, reliable, and typesafe.',
        },
    ],
}

export const communityData = {
    hero: {
        eyebrow: 'Community',
        title: 'Build with us.',
        description: 'Phestus is an evolving open platform. Explore the project, contribute ideas, build integrations, and share what you create.',
    },
    notice: {
        title: 'Built with the Assistance of AI',
        paragraphs: [
            'Phestus has been developed with the assistance of artificial intelligence throughout its design, development, documentation, and experimentation. AI is used as a development tool alongside traditional engineering practices, helping with system architecture, problem-solving, code generation, research, and technical validation.',
            'AI has also allowed me to explore ideas, tackle complex engineering challenges, and implement solutions that might otherwise have been beyond my current technical abilities. However, AI-generated output is not treated as inherently correct. All generated code and proposed solutions are subject to review, testing, and evaluation before being incorporated into the project.',
            'I recognize that the use of AI in software development is a subject of differing opinions, and that some developers may prefer projects built entirely without AI assistance. I respect that perspective.',
            'I\'m making this disclosure so that anyone considering using, contributing to, or building with Phestus can make an informed decision. I believe transparency about the tools and processes behind a project is important, and I would rather be upfront about AI\'s involvement than leave room for assumptions.',
        ],
    },
    involvement: [
        {
            title: 'Build',
            description: 'Create modules, providers, plugins, and service adapters that extend the Phestus ecosystem.',
        },
        {
            title: 'Contribute',
            description: 'Help improve the core platform, documentation, examples, and developer experience.',
        },
        {
            title: 'Share',
            description: 'Show the community what you are building with Phestus and share your experience.',
        },
    ],
    projects: [
        /*{
            name: 'Project Alpha',
            description: 'A custom application built around Phestus modules and a Payload CMS service adapter.',
            author: 'Community',
            tags: ['Payload CMS', 'Phestus'],
            href: '#',
        },
        {
            name: 'Project Beta',
            description: 'An event-driven application using Redis events and BullMQ queues.',
            author: 'Community',
            tags: ['Redis', 'BullMQ', 'Events'],
            href: '#',
        },
        {
            name: 'Project Gamma',
            description: 'A custom Phestus service adapter connecting an existing application stack.',
            author: 'Community',
            tags: ['Service Adapter'],
            href: '#',
        },*/
    ],
}

export const featuresData = {
    hero: {
        eyebrow: 'Features',
        title: 'A web stack built around composition.',
        description: 'Phestus gives applications a common runtime and a collection of modular building blocks that can be combined, replaced, and extended.',
    },
    features: [
        {
            title: 'Modular Architecture',
            description: 'Add capabilities through independent modules instead of coupling your application to a single implementation.',
        },
        {
            title: 'Provider System',
            description: 'Swap implementations without changing the module API your application depends on.',
        },
        {
            title: 'Service Adapters',
            description: 'Connect Phestus to a wide variety of SQL based DBMSs. This system is currently being rebuilt and will be updated/added to the docs soon.',
        },
        {
            title: 'Auth & Middleware',
            description: 'Endlessly dynamic and configurable middleware and auth functionality to protect routes, users, and data.',
        },
        {
            title: 'API',
            description: 'Powerfully typed and dynamic API module that allows for easy route deployment and protection.',
        },
        {
            title: 'Event Driven',
            description: 'Publish and consume events throughout your application using a consistent event bus.',
        },
        {
            title: 'Background Jobs',
            description: 'Move asynchronous work out of your request path with queues and jobs.',
        },
        {
            title: 'Cron Jobs/Tasks',
            description: 'Implement and handle scheudling for complex, long running tasks out of the box.',
        },
        {
            title: 'Workflows',
            description: 'Compose events, jobs, and other capabilities into reusable application workflows.',
        },
        {
            title: 'Plugin Architecture',
            description: 'Package modules and providers together into installable plugins.',
        },
        {
            title: 'Developer First',
            description: 'Keep the core runtime small and give developers control over the technologies behind it.',
        },
        {
            title: 'Endless Scalability',
            description: 'Phestus helps you scale when you want, and how you want. We support everything from a monolithic design to a microservice design.',
        },
    ],
}