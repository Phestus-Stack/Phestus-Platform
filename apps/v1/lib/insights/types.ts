export interface ArticleHeading {
    id: string;
    title: string;
    level: number;
}

export interface Article {
    title: string;
    description: string;
    slug: string;
    content: string;
    tags: string[];
    category?: string;
    author?: string;
    date?: string;
    updated?: string;
    image?: string;
    headings: ArticleHeading[];
    readTime: number;
}

export interface InsightTopic {
    title: string;
    slug: string;
    articleCount: number;
}

export interface InsightsDirectory {
    title: string;
    slug: string;
    articles: Article[];
    topics: InsightTopic[];
}

export interface InsightsIndex {
    recentArticles: Article[];
    topics: InsightTopic[];
    totalArticles: number;
}