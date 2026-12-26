export interface FindResult<T> {
    docs: T[];

    totalDocs: number;

    limit: number;
    offset: number;

    hasNextPage: boolean;
    hasPrevPage: boolean;
}
