
import fs from 'fs/promises'
import path from 'path'
import matter from 'gray-matter'

import type {
    Article,
    ArticleHeading,
    InsightTopic,
    InsightsDirectory,
    InsightsIndex,
} from './types'

const INSIGHTS_DIR = path.join(
    process.cwd(),
    'insights_readme',
)

function slugToTitle(slug: string) {
    return slug
        .replace(/[-_]/g, ' ')
        .replace(/\b\w/g, (char) => char.toUpperCase())
}

export function createHeadingId(title: string) {
    return title
        .toLowerCase()
        .replace(/[^\w\s-]/g, '')
        .replace(/\s+/g, '-')
        .replace(/-+/g, '-')
}

export function getArticleHeadings(
    content: string,
): ArticleHeading[] {
    const headings: ArticleHeading[] = []

    for (const line of content.split('\n')) {
        const match = line.match(/^(#{2,6})\s+(.+)$/)

        if (!match) continue

        const title = match[2].trim()

        headings.push({
            id: createHeadingId(title),
            title,
            level: match[1].length,
        })
    }

    return headings
}

function formatDate(value: unknown): string | undefined {
    if (!value) return undefined

    const date = value instanceof Date
        ? value
        : new Date(String(value))

    if (Number.isNaN(date.getTime())) {
        return undefined
    }

    return date.toISOString()
}

function calculateReadTime(content: string): number {
    const words = content
        .trim()
        .split(/\s+/)
        .filter(Boolean).length

    return Math.max(1, Math.ceil(words / 200))
}

async function readArticle(
    filePath: string,
    slug: string,
): Promise<Article | null> {
    try {
        const content = await fs.readFile(filePath, 'utf8')
        const parsed = matter(content)

        const filename = path.basename(slug)

        return {
            title:
                parsed.data.title ??
                slugToTitle(filename),

            description:
                parsed.data.description ?? '',

            // Keep the filesystem path as the canonical URL slug.
            slug,

            content: parsed.content,

            tags:
                Array.isArray(parsed.data.tags)
                    ? parsed.data.tags
                    : [],

            category:
                parsed.data.category,

            author:
                parsed.data.author,

            date:
                formatDate(parsed.data.date),

            updated:
                formatDate(parsed.data.updated),

            image:
                parsed.data.image,

            headings:
                getArticleHeadings(parsed.content),

            readTime:
                calculateReadTime(parsed.content),
        }
    } catch (error) {
        console.error(`Failed to read article: ${slug}`, error)
        return null
    }
}

export async function getArticle(
    slug: string,
): Promise<Article | null> {
    const normalizedSlug = slug.replace(/\\/g, '/')

    const filePath = path.resolve(
        INSIGHTS_DIR,
        `${normalizedSlug}.md`,
    )

    if (!filePath.startsWith(`${INSIGHTS_DIR}${path.sep}`)) {
        return null
    }

    return readArticle(filePath, normalizedSlug)
}

export async function getAllArticleSlugs(): Promise<string[][]> {
    const articles = await getAllArticles()

    return articles.map((article) =>
        article.slug.split('/'),
    )
}

export async function getAllTopicSlugs(): Promise<string[][]> {
    async function discover(
        directory: string,
        parentSlug = '',
    ): Promise<string[][]> {
        let entries

        try {
            entries = await fs.readdir(directory, {
                withFileTypes: true,
            })
        } catch {
            return []
        }

        const slugs: string[][] = []

        for (const entry of entries) {
            if (
                !entry.isDirectory() ||
                entry.name.startsWith('.')
            ) {
                continue
            }

            const slug = parentSlug
                ? `${parentSlug}/${entry.name}`
                : entry.name

            slugs.push(slug.split('/'))

            slugs.push(
                ...await discover(
                    path.join(directory, entry.name),
                    slug,
                ),
            )
        }

        return slugs
    }

    return discover(INSIGHTS_DIR)
}

/**
 * Recursively discovers all Markdown articles.
 */
async function getAllArticles(
    directory = INSIGHTS_DIR,
    parentSlug = '',
): Promise<Article[]> {
    let entries

    try {
        entries = await fs.readdir(directory, {
            withFileTypes: true,
        })
    } catch {
        return []
    }

    const articles: Article[] = []

    for (const entry of entries) {
        if (entry.name.startsWith('.')) continue

        const entryPath = path.join(directory, entry.name)

        const slug = parentSlug
            ? `${parentSlug}/${entry.name}`
            : entry.name

        if (entry.isDirectory()) {
            articles.push(
                ...await getAllArticles(entryPath, slug),
            )
        }

        if (
            entry.isFile() &&
            entry.name.toLowerCase().endsWith('.md')
        ) {
            const articleSlug = slug.replace(/\.md$/i, '')

            const article = await readArticle(
                entryPath,
                articleSlug,
            )

            if (article) {
                articles.push(article)
            }
        }
    }

    return articles
}

/**
 * Counts all Markdown files within a directory,
 * including files in nested folders.
 */
async function countArticles(
    directory: string,
): Promise<number> {
    let entries

    try {
        entries = await fs.readdir(directory, {
            withFileTypes: true,
        })
    } catch {
        return 0
    }

    let count = 0

    for (const entry of entries) {
        if (entry.name.startsWith('.')) continue

        const entryPath = path.join(directory, entry.name)

        if (entry.isDirectory()) {
            count += await countArticles(entryPath)
        } else if (
            entry.isFile() &&
            entry.name.toLowerCase().endsWith('.md')
        ) {
            count++
        }
    }

    return count
}

/**
 * Discovers the immediate folders within a directory.
 */
async function getTopics(
    directory: string,
    parentSlug = '',
): Promise<InsightTopic[]> {
    let entries

    try {
        entries = await fs.readdir(directory, {
            withFileTypes: true,
        })
    } catch {
        return []
    }

    const topics: InsightTopic[] = []

    for (const entry of entries) {
        if (!entry.isDirectory() || entry.name.startsWith('.')) {
            continue
        }

        const topicPath = path.join(directory, entry.name)

        const slug = parentSlug
            ? `${parentSlug}/${entry.name}`
            : entry.name

        topics.push({
            title: slugToTitle(entry.name),
            slug,
            articleCount: await countArticles(topicPath),
        })
    }

    return topics.sort((a, b) =>
        a.title.localeCompare(b.title),
    )
}

/**
 * Returns the main Insights page data.
 */
export async function getInsightsIndex(): Promise<InsightsIndex> {
    const articles = await getAllArticles()

    const sortedArticles = [...articles].sort((a, b) => {
        const dateA = a.date
            ? new Date(a.date).getTime()
            : 0

        const dateB = b.date
            ? new Date(b.date).getTime()
            : 0

        return dateB - dateA
    })

    return {
        recentArticles: sortedArticles.slice(0, 6),
        topics: await getTopics(INSIGHTS_DIR),
        totalArticles: articles.length,
    }
}

/**
 * Returns the contents of a topic directory.
 */
export async function getInsightsDirectory(
    slug: string,
): Promise<InsightsDirectory | null> {
    const normalizedSlug = slug.replace(/\\/g, '/')

    const directory = path.resolve(
        INSIGHTS_DIR,
        normalizedSlug,
    )

    if (!directory.startsWith(`${INSIGHTS_DIR}${path.sep}`)) {
        return null
    }

    let entries

    try {
        entries = await fs.readdir(directory, {
            withFileTypes: true,
        })
    } catch {
        return null
    }

    const articles: Article[] = []

    for (const entry of entries) {
        if (
            !entry.isFile() ||
            !entry.name.toLowerCase().endsWith('.md')
        ) {
            continue
        }

        const articleSlug = normalizedSlug
            ? `${normalizedSlug}/${entry.name.replace(/\.md$/i, '')}`
            : entry.name.replace(/\.md$/i, '')

        const article = await readArticle(
            path.join(directory, entry.name),
            articleSlug,
        )

        if (article) {
            articles.push(article)
        }
    }

    articles.sort((a, b) => {
        const dateA = a.date ? new Date(a.date).getTime() : 0
        const dateB = b.date ? new Date(b.date).getTime() : 0

        return dateB - dateA
    })

    const folderName = path.basename(normalizedSlug)

    return {
        title: slugToTitle(folderName),
        slug: normalizedSlug,
        articles,
        topics: await getTopics(directory, normalizedSlug),
    }
}
