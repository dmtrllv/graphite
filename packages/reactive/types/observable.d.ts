export declare function observable<T extends abstract new (...args: any[]) => any>(value: T, context: ClassDecoratorContext): T;
export declare function observable<This, Value>(value: ClassAccessorDecoratorTarget<This, Value>, context: ClassAccessorDecoratorContext<This, Value>): ClassAccessorDecoratorResult<This, Value>;
