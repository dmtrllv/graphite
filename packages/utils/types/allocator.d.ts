export declare class Allocator<T extends {
    readonly id: number;
}> {
    private readonly items;
    private readonly freeList;
    readonly type: ObjectConstructor<T>;
    constructor(type: ObjectConstructor<T>);
    private nextId;
    private assertType;
    alloc<U extends new (id: number, ...args: Args) => T, Args extends any[]>(type: U, ...args: Args): InstanceType<U>;
    allocAt<U extends new (id: number, ...args: Args) => T, Args extends any[]>(id: number, type: U, ...args: Args): InstanceType<U>;
    get(id: number): T | undefined;
    free(id: number): boolean;
    iter(): IterableIterator<T>;
    all(): T[];
    includes(item: T): boolean;
}
type ObjectConstructor<T extends object, Args extends any[] = any[]> = (new (...args: Args) => T) | (abstract new (...args: Args) => T);
export {};
