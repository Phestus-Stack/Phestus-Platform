
import Link from 'next/link'

import { getInsightsIndex } from '@/lib/insights'

function formatDate(date?: string) {
    if (!date) return 'Undated'

    return new Date(date).toLocaleDateString('en-US', {
        month: 'long',
        year: 'numeric',
    })
}

export default async function InsightsPage() {
    const {
        recentArticles,
        topics,
        totalArticles,
    } = await getInsightsIndex()

    return (
        <main className="min-h-[calc(100vh-72px)] bg-[var(--theme-elevation-0)]">

            <section className="mx-auto w-[min(100%-40px,1200px)] py-24 max-[640px]:w-[calc(100%-28px)] max-[640px]:py-16">

                {/* Introduction */}

                <div className="max-w-[720px]">

                    <p className="mb-3 text-[12px] font-medium uppercase tracking-[0.08em] text-[var(--theme-accent-600)]">
                        Insights & Perspectives
                    </p>

                    <h1 className="m-0 font-[var(--font-body)] text-[clamp(36px,5vw,56px)] font-semibold leading-[1.05] tracking-[-0.04em] text-[var(--theme-elevation-950)]">
                        Ideas behind the engineering.
                    </h1>

                    <p className="mt-5 max-w-[620px] text-[16px] leading-[1.7] text-[var(--theme-elevation-600)]">
                        Explore the ideas, principles, and technical
                        perspectives behind Phestus. From software
                        architecture and development practices to the
                        decisions shaping the ecosystem, these articles
                        offer a closer look at the thinking behind the code.
                    </p>

                </div>

                {/* Recent Articles */}

                <div className="mt-20">

                    <div className="mb-7 flex items-center justify-between border-b border-[var(--theme-elevation-150)] pb-4">

                        <div>
                            <h2 className="m-0 font-[var(--font-body)] text-[18px] font-semibold tracking-[-0.02em] text-[var(--theme-elevation-900)]">
                                Recent articles
                            </h2>

                            <p className="mt-1 text-[12px] text-[var(--theme-elevation-500)]">
                                The latest ideas and developments from Phestus.
                            </p>
                        </div>

                        <span className="text-[12px] text-[var(--theme-elevation-500)]">
                            {totalArticles} {totalArticles === 1 ? 'article' : 'articles'}
                        </span>

                    </div>

                    {recentArticles.length > 0 ? (
                        <div className="grid grid-cols-2 gap-5 max-[760px]:grid-cols-1">

                            {recentArticles.map((article) => (
                                <Link
                                    key={article.slug}
                                    href={`/insights/${article.slug}`}
                                    className="group flex min-h-[230px] flex-col justify-between rounded-[var(--style-radius-m)] border border-[var(--theme-elevation-150)] bg-[var(--theme-elevation-0)] p-7 no-underline transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--theme-accent-200)] hover:bg-[var(--theme-accent-50)]"
                                >

                                    <div>

                                        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">

                                            {article.category && (
                                                <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--theme-accent-600)]">
                                                    {article.category}
                                                </span>
                                            )}

                                            <span className="text-[11px] text-[var(--theme-elevation-400)]">
                                                {formatDate(article.date)}
                                            </span>

                                        </div>

                                        <h3 className="mt-5 mb-0 font-[var(--font-body)] text-[21px] font-semibold tracking-[-0.025em] text-[var(--theme-elevation-900)] transition-colors duration-200 group-hover:text-[var(--theme-accent-700)]">
                                            {article.title}
                                        </h3>

                                        <p className="mt-3 mb-0 text-[14px] leading-[1.7] text-[var(--theme-elevation-550)]">
                                            {article.description}
                                        </p>

                                    </div>

                                    <div className="mt-8 flex items-center justify-between">

                                        <span className="text-[11px] text-[var(--theme-elevation-500)]">
                                            {article.readTime} min read
                                        </span>

                                        <span className="flex items-center gap-2 text-[12px] font-medium text-[var(--theme-elevation-600)] transition-colors duration-200 group-hover:text-[var(--theme-accent-600)]">
                                            Read article

                                            <svg
                                                className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5"
                                                viewBox="0 0 16 16"
                                                fill="none"
                                                stroke="currentColor"
                                                strokeWidth="1.5"
                                                aria-hidden="true"
                                            >
                                                <path d="M3 8h9" />
                                                <path d="m8 4 4 4-4 4" />
                                            </svg>
                                        </span>

                                    </div>

                                </Link>
                            ))}

                        </div>
                    ) : (
                        <p className="py-10 text-sm text-[var(--theme-elevation-500)]">
                            No articles have been published yet.
                        </p>
                    )}

                </div>

                {/* Explore Topics */}

                <div className="mt-24">

                    <div className="mb-7 border-b border-[var(--theme-elevation-150)] pb-4">

                        <h2 className="m-0 font-[var(--font-body)] text-[18px] font-semibold tracking-[-0.02em] text-[var(--theme-elevation-900)]">
                            Explore topics
                        </h2>

                        <p className="mt-1 text-[12px] text-[var(--theme-elevation-500)]">
                            Browse articles by subject and area of interest.
                        </p>

                    </div>

                    {topics.length > 0 ? (
                        <div className="grid grid-cols-3 gap-4 max-[900px]:grid-cols-2 max-[600px]:grid-cols-1">

                            {topics.map((topic) => (
                                <Link
                                    key={topic.slug}
                                    href={`/insights/topics/${topic.slug}`}
                                    className="group flex min-h-[150px] flex-col justify-between rounded-[var(--style-radius-m)] border border-[var(--theme-elevation-150)] p-6 no-underline transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--theme-accent-200)] hover:bg-[var(--theme-accent-50)]"
                                >

                                    <div className="flex items-start justify-between">

                                        <svg
                                            className="h-6 w-6 text-[var(--theme-accent-600)]"
                                            viewBox="0 0 24 24"
                                            fill="none"
                                            stroke="currentColor"
                                            strokeWidth="1.5"
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            aria-hidden="true"
                                        >
                                            <path d="M3 6.5A1.5 1.5 0 0 1 4.5 5H10l2 2h7.5A1.5 1.5 0 0 1 21 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 17.5z" />
                                        </svg>

                                        <span className="text-[11px] text-[var(--theme-elevation-500)]">
                                            {topic.articleCount} {topic.articleCount === 1 ? 'article' : 'articles'}
                                        </span>

                                    </div>

                                    <div className="mt-6 flex items-center justify-between">

                                        <h3 className="m-0 font-[var(--font-body)] text-[17px] font-semibold tracking-[-0.02em] text-[var(--theme-elevation-900)] transition-colors group-hover:text-[var(--theme-accent-700)]">
                                            {topic.title}
                                        </h3>

                                        <span className="text-[var(--theme-elevation-500)] transition-transform group-hover:translate-x-1 group-hover:text-[var(--theme-accent-600)]">
                                            →
                                        </span>

                                    </div>

                                </Link>
                            ))}

                        </div>
                    ) : (
                        <p className="py-6 text-sm text-[var(--theme-elevation-500)]">
                            Topics will appear here as you add folders to your Insights directory.
                        </p>
                    )}

                </div>

            </section>

        </main>
    )
}