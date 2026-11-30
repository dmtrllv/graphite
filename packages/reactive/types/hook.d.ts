import { type ObservableSubscriber, type ObservableInterceptor } from "./state";
import { type InterceptOptions } from "./intercept";
import { type SubscribeOptions } from "./subscribe";
export interface ObservableOptions {
    recursive?: boolean;
}
export declare const useObservable: <T extends object>(value: T | (() => T), options?: ObservableOptions) => T;
export declare const useSubscribe: <T extends object>(target: T, callback: ObservableSubscriber, options?: SubscribeOptions) => void;
export declare const useIntercept: <T extends object>(target: T, callback: ObservableInterceptor, options?: InterceptOptions) => void;
