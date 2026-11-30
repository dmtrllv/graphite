declare const assertFn: (expr: boolean, error?: string) => void;
declare const notNull: <T>(val: T, msg?: string) => NonNullable<T>;
declare const asyncAssert: (expr: () => Promise<boolean>, error?: string) => Promise<void>;
declare const asyncNotNull: <T>(val: Promise<T>, msg?: string) => Promise<NonNullable<T>>;
export declare const assert: typeof assertFn & {
    notNull: typeof notNull;
    async: typeof asyncAssert & {
        notNull: typeof asyncNotNull;
    };
    isFunction: <R = any, Args extends any[] = any[]>(obj: any) => (...args: Args) => R;
};
export {};
