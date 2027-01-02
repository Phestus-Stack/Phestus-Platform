
import { notFound } from 'next/navigation'
import type { Metadata } from 'next'

import { MarkdownContent } from '@/components/docs/MarkdownContent'
import { ArticleOnThisPage } from '@/components/insights/ArticleOnThisPage'

import {
    getArticle,
    getAllArticleSlugs,
} from '@/lib/insights'

type Props = {
    params: Promise<{
        slug: string[]
    }>
}

export async function generateStaticParams() {
    const slugs = await getAllArticleSlugs()

    return slugs.map((slug) => ({
        slug,
    }))
}

export const dynamicParams = false

export async function generateMetadata({
    params,
}: Props): Promise<Metadata> {
    const { slug } = await params
    const article = await getArticle(slug.join('/'))

    if (!article) {
        return {}
    }

    const url = `/insights/${article.slug}`

    return {
        title: article.title,
        description: article.description,

        alternates: {
            canonical: url,
        },

        openGraph: {
            type: 'article',
            title: article.title,
            description: article.description,
            url,
            ...(article.image && {
                images: [article.image],
            }),
            ...(article.date && {
                publishedTime: article.date,
            }),
            ...(article.updated && {
                modifiedTime: article.updated,
            }),
            ...(article.author && {
                authors: [article.author],
            }),
            ...(article.tags.length > 0 && {
                tags: article.tags,
            }),
        },

        twitter: {
            card: article.image
                ? 'summary_large_image'
                : 'summary',
            title: article.title,
            description: article.description,
            ...(article.image && {
                images: [article.image],
            }),
        },
    }
}

export default async function ArticlePage({
    params,
}: Props) {
    const { slug } = await params
    const article = await getArticle(slug.join('/'))

    if (!article) {
        notFound()
    }

    const structuredData = {
        '@context': 'https://schema.org',
        '@type': 'Article',
        headline: article.title,
        description: article.description,
        ...(article.image && {
            image: article.image,
        }),
        ...(article.date && {
            datePublished: article.date,
        }),
        ...(article.updated && {
            dateModified: article.updated,
        }),
        ...(article.author && {
            author: {
                '@type': 'Person',
                name: article.author,
            },
        }),
        publisher: {
            '@type': 'Organization',
            name: 'Phestus',
        },
    }

    return (
        <main className="w-full bg-[var(--theme-elevation-0)] font-[var(--font-body)] text-[var(--theme-elevation-800)]">

            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{
                    __html: JSON.stringify(structuredData)
                        .replace(/</g, '\\u003c'),
                }}
            />

            <div className="mx-auto w-full max-w-[1200px] px-6 py-12 sm:px-8 lg:px-10 lg:py-16">

                <div className="mx-auto max-w-[860px]">

                    <header className="mb-12 border-b border-[var(--theme-elevation-150)] pb-10">

                        <div className="mb-5 flex flex-wrap items-center gap-x-3 gap-y-2 text-[12px]">

                            {article.category && (
                                <span className="font-semibold uppercase tracking-[0.08em] text-[var(--theme-accent-600)]">
                                    {article.category}
                                </span>
                            )}

                            {article.date && (
                                <time
                                    dateTime={article.date}
                                    className="text-[var(--theme-elevation-500)]"
                                >
                                    {new Date(article.date).toLocaleDateString(
                                        'en-US',
                                        {
                                            month: 'long',
                                            day: 'numeric',
                                            year: 'numeric',
                                        },
                                    )}
                                </time>
                            )}

                            {article.author && (
                                <span className="text-[var(--theme-elevation-500)]">
                                    By {article.author}
                                </span>
                            )}

                        </div>

                        <h1 className="text-4xl font-semibold tracking-[-0.035em] text-[var(--theme-elevation-950)] sm:text-5xl">
                            {article.title}
                        </h1>

                        {article.description && (
                            <p className="mt-5 max-w-[720px] text-[17px] leading-[1.7] text-[var(--theme-elevation-600)]">
                                {article.description}
                            </p>
                        )}

                        {article.tags.length > 0 && (
                            <div className="mt-6 flex flex-wrap gap-2">
                                {article.tags.map((tag) => (
                                    <span
                                        key={tag}
                                        className="rounded-full border border-[var(--theme-elevation-150)] px-3 py-1 text-[11px] text-[var(--theme-elevation-600)]"
                                    >
                                        {tag}
                                    </span>
                                ))}
                            </div>
                        )}

                    </header>

                    <div className="grid items-start gap-12 lg:grid-cols-[minmax(0,1fr)_190px]">

                        <article className="min-w-0">
                            <div className="text-[16px] leading-7 text-[var(--theme-elevation-700)]">
                                <MarkdownContent content={article.content} />
                            </div>
                        </article>

                        {article.headings.length > 0 && (
                            <aside className="lg:sticky lg:top-8">
                                <ArticleOnThisPage
                                    headings={article.headings}
                                />
                            </aside>
                        )}

                    </div>
                </div>
            </div>
        </main>
    )
}
