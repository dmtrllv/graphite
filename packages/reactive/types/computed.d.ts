type ComputedGetter<This extends object, Value> = (this: This) => Value;
export declare function computed<This extends object, Value>(getter: ComputedGetter<This, Value>, context: ClassGetterDecoratorContext<This, Value>): ComputedGetter<This, Value>;
export declare function computed(): <This extends object, Value>(getter: ComputedGetter<This, Value>, context: ClassGetterDecoratorContext<This, Value>) => ComputedGetter<This, Value>;
export {};
