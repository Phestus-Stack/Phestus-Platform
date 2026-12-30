type CommunityNoticeProps = {
    data: {
        title: string
        paragraphs: string[]
    }
}

export function CommunityNotice({
    data,
}: CommunityNoticeProps) {
    return (
        <section className="border-y border-[var(--theme-elevation-150)]">
            <div className="mx-auto max-w-7xl px-6 py-16 lg:px-8">
                <div className="max-w-3xl">
                    <p className="text-sm font-medium uppercase tracking-wider text-[var(--theme-primary)]">
                        Project Notice
                    </p>

                    <h2 className="mt-3 text-2xl font-semibold">
                        {data.title}
                    </h2>

                    <div className="mt-4 space-y-4 leading-7 opacity-65">
                        {data.paragraphs.map((paragraph, index) => (
                            <p key={index}>
                                {paragraph}
                            </p>
                        ))}
                    </div>
                </div>
            </div>
        </section>
    )
}