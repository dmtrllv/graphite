export declare const ABORT_TOKEN: unique symbol;
export type Abortable<T extends {}> = T | AbortedToken;
export type AbortedToken = {
    readonly [ABORT_TOKEN]: typeof ABORT_TOKEN;
};
export declare const aborted: <T extends {}>() => Abortable<T>;
export declare const isAborted: <T extends {}>(obj: Abortable<T>) => obj is AbortedToken;
