import { type ObservableEvent, type ObservableInterceptor } from "./state";
import type { Unsubscribe } from "./subscribe";
export interface InterceptOptions {
    recursive?: boolean;
}
export declare function intercept<T extends object>(target: T, callback: ObservableInterceptor): Unsubscribe;
export declare function intercept<T extends object>(target: T, options: InterceptOptions, callback: ObservableInterceptor): Unsubscribe;
export declare function interceptor<This extends object>(method: (this: This, event: ObservableEvent) => boolean | void, context: ClassMethodDecoratorContext<This, (this: This, event: ObservableEvent) => boolean | void>): void;
