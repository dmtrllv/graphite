export declare class ObservableMap<K, V> implements Iterable<[K, V]> {
    private readonly items;
    constructor(entries?: Iterable<readonly [K, V]> | null);
    get size(): number;
    get(key: K): V | undefined;
    has(key: K): boolean;
    set(key: K, value: V): this;
    delete(key: K): boolean;
    clear(): void;
    keys(): MapIterator<K>;
    values(): MapIterator<V>;
    entries(): MapIterator<[K, V]>;
    forEach(callback: (value: V, key: K, map: this) => void, thisArg?: unknown): void;
    [Symbol.iterator](): MapIterator<[K, V]>;
}
export declare class ObservableSet<T> implements Iterable<T> {
    private readonly items;
    constructor(values?: Iterable<T> | null);
    get size(): number;
    has(value: T): boolean;
    add(value: T): this;
    delete(value: T): boolean;
    clear(): void;
    keys(): SetIterator<T>;
    values(): SetIterator<T>;
    entries(): SetIterator<[T, T]>;
    forEach(callback: (value: T, value2: T, set: this) => void, thisArg?: unknown): void;
    [Symbol.iterator](): SetIterator<T>;
}
export declare class ObservableArray<T> implements Iterable<T> {
    private readonly items;
    constructor(values?: Iterable<T>);
    get length(): number;
    at(index: number): T | undefined;
    get(index: number): T | undefined;
    set(index: number, value: T): void;
    push(...values: T[]): number;
    pop(): T | undefined;
    unshift(...values: T[]): number;
    shift(): T | undefined;
    splice(start: number, deleteCount?: number, ...values: T[]): T[];
    reverse(): this;
    sort(compareFn?: (a: T, b: T) => number): this;
    clear(): void;
    includes(value: T): boolean;
    indexOf(value: T): number;
    find(callback: (value: T, index: number, array: T[]) => unknown): T | undefined;
    findIndex(callback: (value: T, index: number, array: T[]) => unknown): number;
    map<U>(callback: (value: T, index: number, array: T[]) => U): U[];
    filter(callback: (value: T, index: number, array: T[]) => unknown): T[];
    forEach(callback: (value: T, index: number, array: T[]) => void): void;
    slice(start?: number, end?: number): T[];
    toArray(): T[];
    [Symbol.iterator](): ArrayIterator<T>;
    private syncItems;
}
