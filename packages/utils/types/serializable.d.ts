declare const ARRAY_TYPE: unique symbol;
declare const RECORD_TYPE: unique symbol;
export type RecordDeserializer<T> = (key: string) => SerializedType<T>;
export type ArrayType<T> = {
    readonly [ARRAY_TYPE]: T;
};
export declare const arrayOf: <T extends SerializedType<any>>(type: T) => ArrayType<T>;
export type RecordType<T> = {
    readonly [RECORD_TYPE]: RecordDeserializer<T>;
};
export declare const recordOf: <T>(type: RecordDeserializer<T>) => RecordType<T>;
export declare const serializable: SerializableDecorator;
export declare const serialize: (object: any) => any;
export declare function deserialize<T extends ArrayType<U>, U>(type: T, data: object): DeserializedType<T>;
export declare function deserialize<T extends new (...args: Args) => any, Args extends any[]>(type: T, data: object, ...args: Args): DeserializedType<T>;
export type SerializedType<T> = T extends string ? StringConstructor : T extends number ? NumberConstructor : T extends boolean ? BooleanConstructor : T extends bigint ? BigIntConstructor : T extends Array<infer U> | ReadonlyArray<infer U> ? ArrayType<SerializedType<U>> : T extends object ? (new () => T) : never;
type DeserializedType<T> = T extends string | StringConstructor ? string : T extends number | NumberConstructor ? number : T extends boolean | BooleanConstructor ? boolean : T extends bigint | BigIntConstructor ? bigint : T extends ArrayType<infer U> ? Array<DeserializedType<U>> : T extends (new () => infer U) ? U : never;
type PropertyDecoratorContext<Class, Target> = ClassFieldDecoratorContext<Class, Target> | ClassAccessorDecoratorContext<Class, Target>;
interface SerializableDecorator {
    <Class extends abstract new () => any>(target: Class, ctx: ClassDecoratorContext<Class>): any;
    <Class>(type: RecordType<any>): (target: any, ctx: PropertyDecoratorContext<Class, Record<string, any>>) => any;
    <Class, Target>(type: SerializedType<Target>): (target: any, ctx: PropertyDecoratorContext<Class, Target>) => any;
}
export {};
