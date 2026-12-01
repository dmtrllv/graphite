declare const ENUM_TYPE: unique symbol;
export declare const createEnum: <const T extends readonly string[]>(...types: T) => Enum<T>;
export declare const isVariant: <T extends Enum<any>>(type: T, value: any) => value is EnumType<T>;
export type EnumType<T extends Enum<any>> = T extends Enum<infer U> ? U[number] & {
    readonly [ENUM_TYPE]: Enum<U>;
} : never;
export type EnumValue<T extends readonly string[] = readonly string[]> = T[number] & {
    readonly [ENUM_TYPE]: Enum<T>;
};
export type Enum<T extends readonly string[]> = {
    readonly [K in T[number]]: K & {
        readonly [ENUM_TYPE]: Enum<T>;
    };
};
declare const TAGGED_ENUM_TYPE: unique symbol;
declare const TAGGED_ENUM_TAG: unique symbol;
export declare const createTaggedEnum: <const T extends Tags>(types: T) => TaggedEnum<T>;
type Tags = Record<string, (...args: any) => any>;
interface VariantConstructor<T extends Tags, K extends keyof T, V extends (...args: any[]) => any = T[K]> {
    (...args: Parameters<V>): TaggedEnumValue<ReturnType<V>, T, K>;
}
type TaggedEnumValue<Type, T extends Tags, Key extends keyof T> = Type & {
    readonly [TAGGED_ENUM_TYPE]: TaggedEnum<T>;
    readonly [TAGGED_ENUM_TAG]: Key;
};
export type TaggedEnum<T extends Tags> = {
    readonly [K in keyof T]: VariantConstructor<T, K>;
};
export type TaggedEnumType<T extends TaggedEnum<any>> = ReturnType<T[keyof T]>;
export declare const isTaggedVariant: <T extends TaggedEnum<any>, K extends NoInfer<keyof T>>(value: PartialTaggedVariant<T>, variant: K) => value is Extract<TaggedEnumType<T>, {
    readonly [TAGGED_ENUM_TAG]: K;
}>;
type PartialTaggedVariant<T> = {
    readonly [TAGGED_ENUM_TYPE]: T;
    readonly [TAGGED_ENUM_TAG]: keyof T;
};
type EnumMatchArms<R, T extends Enum<any>> = {
    readonly [K in keyof T]: (value: T[K]) => R;
} | ({
    readonly [K in keyof T]?: (value: T[K]) => R;
} & {
    _: () => R;
});
type TaggedEnumMatchArms<R, T extends TaggedEnum<any>> = {
    readonly [K in keyof T]: (value: Extract<TaggedEnumType<T>, {
        readonly [TAGGED_ENUM_TAG]: K;
    }>) => R;
} | ({
    readonly [K in keyof T]?: (value: Extract<TaggedEnumType<T>, {
        readonly [TAGGED_ENUM_TAG]: K;
    }>) => R;
} & {
    _: () => R;
});
export declare function matchEnum<T extends Enum<any>, R>(enumValue: EnumType<T>, arms: EnumMatchArms<R, T>): R;
export declare function matchEnum<T extends TaggedEnum<any>, R>(enumValue: TaggedEnumType<T>, arms: TaggedEnumMatchArms<R, T>): R;
export {};
