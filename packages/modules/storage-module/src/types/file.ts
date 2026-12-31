export interface StorageFile {
    name: string;
    key: string;
    path: string;

    mime: string;
    size: number;

    lastModified?: string;
    eTag?: string;

    storage: {
        provider: string;
        location: string;
        container?: string;
    };

    metadata?: Record<string, unknown>;
}

export interface PhestusBlob {
    size: number;
    type?: string;
    arrayBuffer(): Promise<ArrayBuffer>;
    stream?(): PhestusReadableStream;
}

export interface PhestusFile extends PhestusBlob {
    name: string;
    lastModified?: number;
}

export interface PhestusReadableStream {
    getReader(): {
        read(): Promise<{
            done: boolean;
            value?: Uint8Array;
        }>;
        releaseLock?(): void;
    };
}

export interface PhestusAsyncStream {
    [Symbol.asyncIterator](): AsyncIterator<Uint8Array>;
}

export type PhestusStream =
    | PhestusReadableStream
    | PhestusAsyncStream;

export type PhestusFileData =
    | string
    | Uint8Array
    | ArrayBuffer
    | PhestusBlob
    | PhestusStream;

export interface PhestusFileSource {
    data: PhestusFileData;
    name?: string;
    mime?: string;
    size?: number;
}