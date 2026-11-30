export declare const eventEmitter: <const T extends Record<string, any>>() => IEventEmitter<NoInfer<T>>;
export type IEventEmitter<T extends Record<string, any>> = {
    readonly emit: <K extends keyof T>(event: K, data: T[K]) => void;
    readonly on: <K extends keyof T>(event: K, handler: EventHandler<T[K]>) => Unsubscriber;
    readonly once: <K extends keyof T>(event: K, handler: EventHandler<T[K]>) => Unsubscriber;
    readonly subscribe: (subscriber: Subscriber<T>) => Unsubscriber;
    readonly dispose: () => void;
};
export type Unsubscriber = () => void;
export type Subscriber<T extends Record<string, any>> = <K extends keyof T>(event: K, data: T[K]) => any;
export type EventHandler<T> = (event: Readonly<T>) => any;
export declare class EventEmitter<const T extends Record<string, any>> implements Omit<IEventEmitter<T>, "emit"> {
    private readonly handlers;
    private readonly onceHandlers;
    private readonly subscribers;
    private _emitCount;
    protected get emitCount(): number;
    private readonly subscribeHandler;
    private readonly getHandlers;
    protected readonly emit: <K extends keyof T>(event: K, data: T[K]) => void;
    readonly on: <K extends keyof T>(event: K, handler: EventHandler<T[K]>) => Unsubscriber;
    readonly once: <K extends keyof T>(event: K, handler: EventHandler<T[K]>) => Unsubscriber;
    readonly subscribe: (subscriber: Subscriber<T>) => Unsubscriber;
    dispose(): void;
}
