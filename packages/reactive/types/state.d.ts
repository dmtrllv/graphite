export interface ObservableEvent {
    key: unknown;
    path: readonly unknown[];
    oldValue: unknown;
    newValue: unknown;
}
export type ObservableSubscriber = (event: ObservableEvent) => void;
export type ObservableInterceptor = (event: ObservableEvent) => boolean | void;
type ObservableMutation = {
    key: unknown;
    oldValue: unknown;
    newValue: unknown;
};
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
    segment: unknown;
};
type ObservableState = {
    subscribers: Set<SubscriberRegistration>;
    interceptors: Set<InterceptorRegistration>;
    parents: Set<ParentLink>;
    children: Map<unknown, ParentLink>;
    propertyListeners: Map<unknown, Set<() => void>>;
    version: number;
};
export declare const markObservableClass: (type: Function) => void;
export declare const isObservableInstance: (value: unknown) => boolean;
export declare const markObservableContainer: (target: object) => void;
export declare const ensureState: (target: object) => ObservableState;
export declare const getState: (target: object) => ObservableState;
export declare const getVersion: (target: object) => number;
export declare const createEvent: (key: unknown, oldValue: unknown, newValue: unknown) => ObservableMutation;
export declare const dispatchBeforeChange: (source: object, event: ObservableMutation) => boolean;
export declare const dispatchChange: (source: object, event: ObservableMutation) => void;
export declare const dispatchDependency: (target: object, key: unknown) => void;
export declare const setChild: (parent: object, segment: any, value: any) => void;
export declare const removeChild: (parent: object, segment: unknown) => void;
export declare const syncChildren: (parent: object, entries: Iterable<readonly [unknown, unknown]>) => void;
export declare const registerSubscriber: (target: object, callback: ObservableSubscriber, recursive?: boolean) => (() => void);
export declare const registerInterceptor: (target: object, callback: ObservableInterceptor, recursive?: boolean) => (() => void);
export declare const subscribeProperty: (target: object, key: unknown, callback: () => void) => (() => void);
export declare const trackDependency: (target: object, key: unknown) => void;
export declare const collectDependencies: <T>(callback: () => T) => {
    value: T;
    dependencies: Map<object, Set<unknown>>;
};
export {};
