export interface ObservableEvent {
    target: object;
    source: object;
    key: string;
    path: string;
    paths: readonly string[];
    oldValue: unknown;
    newValue: unknown;
    operation?: Readonly<Record<string, unknown>>;
}
export type ObservableSubscriber = (event: ObservableEvent) => void;
export type ObservableInterceptor = (event: ObservableEvent) => boolean | void;
type SubscriberRegistration = {
    callback: ObservableSubscriber;
    recursive: boolean;
};
type InterceptorRegistration = {
    callback: ObservableInterceptor;
    recursive: boolean;
};
type ParentLink = {
    parent: object;
    child: object;
    segment: string;
};
type ObservableState = {
    subscribers: Set<SubscriberRegistration>;
    interceptors: Set<InterceptorRegistration>;
    parents: Set<ParentLink>;
    children: Map<string, ParentLink>;
    propertyListeners: Map<string, Set<() => void>>;
    version: number;
};
export declare const markObservableClass: (type: Function) => void;
export declare const isObservableInstance: (value: unknown) => value is object;
export declare const ensureState: (target: object) => ObservableState;
export declare const getState: (target: object) => ObservableState;
export declare const getVersion: (target: object) => number;
export declare const createEvent: (source: object, key: string, oldValue: unknown, newValue: unknown, operation?: Readonly<Record<string, unknown>>) => ObservableEvent;
export declare const dispatchBeforeChange: (source: object, event: ObservableEvent) => boolean;
export declare const dispatchChange: (source: object, event: ObservableEvent) => void;
export declare const setChild: (parent: object, segment: string, value: unknown) => void;
export declare const removeChild: (parent: object, segment: string) => void;
export declare const syncChildren: (parent: object, entries: Iterable<readonly [string, unknown]>) => void;
export declare const registerSubscriber: (target: object, callback: ObservableSubscriber, recursive?: boolean) => (() => void);
export declare const registerInterceptor: (target: object, callback: ObservableInterceptor, recursive?: boolean) => (() => void);
export declare const subscribeProperty: (target: object, key: string, callback: () => void) => (() => void);
export declare const trackDependency: (target: object, key: string) => void;
export declare const collectDependencies: <T>(callback: () => T) => {
    value: T;
    dependencies: Map<object, Set<string>>;
};
export {};
