export interface StorageCapabilities {
    upload: boolean;
    download: boolean;
    delete: boolean;
    exists: boolean;
    metadata: boolean;
    list: boolean;
    copy: boolean;
    move: boolean;
    signedUrls: boolean;
    streams: boolean;
}