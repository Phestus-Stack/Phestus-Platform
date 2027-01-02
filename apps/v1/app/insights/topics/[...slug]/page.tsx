
import Link from 'next/link'
import { notFound } from 'next/navigation'

import {
    getInsightsDirectory,
    getAllTopicSlugs,
} from '@/lib/insights'

type Props = {
    params: Promise<{
        slug: string[]
    }>
}

export async function generateStaticParams() {
    const slugs = await getAllTopicSlugs()

    return slugs.map((slug) => ({
        slug,
    }))
}

export const dynamicParams = false

export default async function InsightsTopicPage({ params }: Props) {
    const { slug } = await params

    const directory = await getInsightsDirectory(slug.join('/'))

    if (!directory) {
        notFound()
    }

    return (
        <main className="min-h-[calc(100vh-72px)] bg-[var(--theme-elevation-0)]">

            <section className="mx-auto w-[min(100%-40px,1200px)] py-20 max-[640px]:w-[calc(100%-28px)] max-[640px]:py-14">

                <Link
                    href="/insights"
                    className="text-[12px] font-medium text-[var(--theme-elevation-500)] no-underline transition-colors hover:text-[var(--theme-accent-600)]"
                >
                    ← Back to Insights
                </Link>

                <header className="mt-10 max-w-[720px]">

                    <p className="mb-3 text-[12px] font-medium uppercase tracking-[0.08em] text-[var(--theme-accent-600)]">
                        Explore Topics
                    </p>

                    <h1 className="m-0 font-[var(--font-body)] text-[clamp(36px,5vw,52px)] font-semibold leading-[1.05] tracking-[-0.04em] text-[var(--theme-elevation-950)]">
                        {directory.title}
                    </h1>

                    <p className="mt-5 text-[15px] leading-[1.7] text-[var(--theme-elevation-600)]">
                        Explore articles and perspectives related to {directory.title.toLowerCase()}.
                    </p>

                </header>

                {/* Nested topics */}

                {directory.topics.length > 0 && (
                    <section className="mt-16">

                        <h2 className="mb-6 border-b border-[var(--theme-elevation-150)] pb-4 text-[18px] font-semibold text-[var(--theme-elevation-900)]">
                            Subtopics
                        </h2>

                        <div className="grid grid-cols-3 gap-4 max-[900px]:grid-cols-2 max-[600px]:grid-cols-1">

                            {directory.topics.map((topic) => (
                                <Link
                                    key={topic.slug}
                                    href={`/insights/topics/${topic.slug}`}
                                    className="group flex min-h-[120px] flex-col justify-between rounded-[var(--style-radius-m)] border border-[var(--theme-elevation-150)] p-6 no-underline transition-all hover:-translate-y-0.5 hover:border-[var(--theme-accent-200)] hover:bg-[var(--theme-accent-50)]"
                                >

                                    <span className="text-[11px] text-[var(--theme-elevation-500)]">
                                        {topic.articleCount} {topic.articleCount === 1 ? 'article' : 'articles'}
                                    </span>

                                    <div className="flex items-center justify-between">
                                        <h3 className="m-0 text-[16px] font-semibold text-[var(--theme-elevation-900)] group-hover:text-[var(--theme-accent-700)]">
                                            {topic.title}
                                        </h3>

                                        <span className="text-[var(--theme-elevation-500)]">
                                            →
                                        </span>
                                    </div>

                                </Link>
                            ))}

                        </div>

                    </section>
                )}

                {/* Articles */}

                <section className="mt-16">

                    <div className="mb-7 flex items-center justify-between border-b border-[var(--theme-elevation-150)] pb-4">

                        <h2 className="m-0 text-[18px] font-semibold text-[var(--theme-elevation-900)]">
                            Articles
                        </h2>

                        <span className="text-[12px] text-[var(--theme-elevation-500)]">
                            {directory.articles.length} {directory.articles.length === 1 ? 'article' : 'articles'}
                        </span>

                    </div>

                    {directory.articles.length > 0 ? (
                        <div className="grid grid-cols-2 gap-5 max-[760px]:grid-cols-1">

                            {directory.articles.map((article) => (
                                <Link
                                    key={article.slug}
                                    href={`/insights/${article.slug}`}
                                    className="group rounded-[var(--style-radius-m)] border border-[var(--theme-elevation-150)] p-7 no-underline transition-all hover:-translate-y-0.5 hover:border-[var(--theme-accent-200)] hover:bg-[var(--theme-accent-50)]"
                                >

                                    <div className="flex flex-wrap items-center gap-x-3 gap-y-2">

                                        {article.category && (
                                            <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--theme-accent-600)]">
                                                {article.category}
                                            </span>
                                        )}

                                        {article.date && (
                                            <span className="text-[11px] text-[var(--theme-elevation-500)]">
                                                {new Date(article.date).toLocaleDateString('en-US', {
                                                    month: 'long',
                                                    day: 'numeric',
                                                    year: 'numeric',
                                                })}
                                            </span>
                                        )}

                                    </div>

                                    <h3 className="mt-5 mb-0 text-[21px] font-semibold tracking-[-0.025em] text-[var(--theme-elevation-900)] transition-colors group-hover:text-[var(--theme-accent-700)]">
                                        {article.title}
                                    </h3>

                                    <p className="mt-3 mb-0 text-[14px] leading-[1.7] text-[var(--theme-elevation-550)]">
                                        {article.description}
                                    </p>

                                    <div className="mt-7 flex items-center justify-between">

                                        <span className="text-[11px] text-[var(--theme-elevation-500)]">
                                            {article.readTime} min read
                                        </span>

                                        <span className="text-[12px] font-medium text-[var(--theme-elevation-600)] transition-colors group-hover:text-[var(--theme-accent-600)]">
                                            Read article →
                                        </span>

                                    </div>

                                </Link>
                            ))}

                        </div>
                    ) : (
                        <p className="py-8 text-sm text-[var(--theme-elevation-500)]">
                            There are no articles directly inside this topic yet.
                        </p>
                    )}

                </section>

            </section>

        </main>
    )
}
