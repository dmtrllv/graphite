export declare class Result<T, E> {
    static try<T, E>(callback: () => Result<T, E>, errorMapper: (e: Error) => E): Result<T, E>;
    constructor(obj: OkResult<T> | ErrResult<E>);
    isOk(): this is OkResult<T>;
    isErr(): this is ErrResult<E>;
    inspect(callback: (value: T) => void): this;
}
export declare const Ok: <T, E>(data: T) => Result<T, E>;
export declare const Err: <T, E>(error: E) => Result<T, E>;
type OkResult<T> = {
    readonly data: T;
};
type ErrResult<T> = {
    readonly error: T;
};
export {};
