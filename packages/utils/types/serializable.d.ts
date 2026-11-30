export declare function serializable<T extends new (...args: any) => any>(target: T, ctx: ClassDecoratorContext<T>): any;
export declare function serializable<Class, T>(type: SerializableType<T>): (target: any, ctx: ClassFieldDecoratorContext<Class, T> | ClassAccessorDecoratorContext<Class, T>) => any;
export declare function serializable<T extends new (...args: any) => any>(deserializer: Deserializer<T>): (target: T, ctx: ClassDecoratorContext<T>) => any;
export declare const deserialize: <T, Args extends any[]>(type: SerializableType<T>, data: SerializedData<T>, ...args: Args) => T;
export type Deserializer<T extends new (...args: any) => any, Args extends any[] = []> = (data: SerializedData<InstanceType<T>>, ...args: Args) => any;
type ToJSONObj<T> = {
    toJSON(): T;
};
type FunctionKeys<T> = {
    [K in keyof T]: T[K] extends ((...args: any) => any) | (new (...args: any) => any) ? K : never;
}[keyof T];
export type SerializedData<T> = T extends number | string | boolean ? T : T extends Array<infer U> | ReadonlyArray<infer U> ? SerializedData<U>[] : T extends ToJSONObj<infer U> ? SerializedData<U> : {
    [K in Exclude<keyof T, FunctionKeys<T>>]: SerializedData<T[K]>;
};
declare const ARRAY_TYPE: unique symbol;
export type ArrayType<T> = {
    readonly [ARRAY_TYPE]: SerializableType<T>;
};
export declare const arrayOf: <T>(type: SerializableType<T>) => ArrayType<T>;
export type SerializableType<T> = T extends number ? NumberConstructor : T extends string ? StringConstructor : T extends boolean ? BooleanConstructor : T extends Array<infer U> | ReadonlyArray<infer U> ? ArrayType<U> : T extends {} ? new (...args: any[]) => T : never;
export {};
