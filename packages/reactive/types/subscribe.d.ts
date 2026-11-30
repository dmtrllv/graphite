import { type ObservableEvent, type ObservableSubscriber } from "./state";
export interface SubscribeOptions {
    recursive?: boolean;
}
export type Unsubscribe = () => void;
export declare function subscribe<T extends object>(target: T | null, callback: ObservableSubscriber): Unsubscribe;
export declare function subscribe<T extends object>(target: T | null, options: SubscribeOptions, callback: ObservableSubscriber): Unsubscribe;
export declare function subscriber<This extends object>(method: (this: This, event: ObservableEvent) => void, context: ClassMethodDecoratorContext<This, (this: This, event: ObservableEvent) => void>): void;
